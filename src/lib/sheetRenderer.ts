import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { MemorialCard, SERIES_MAP } from '../data/cards';
import { BoxGeometry, PrintConfig, SheetGeometry, SheetPair } from './layout';

const DPI = 240; // 1984 × 2806 px — razor sharp for A4 printing & light on Android/HP memory
const PAGE_W_MM = 210;
const PAGE_H_MM = 297;
const CANVAS_W = Math.round((PAGE_W_MM / 25.4) * DPI);
const CANVAS_H = Math.round((PAGE_H_MM / 25.4) * DPI);
const PX_PER_MM = CANVAS_W / PAGE_W_MM;

function mm(val: number): number {
  return val * PX_PER_MM;
}

function pt(val: number): number {
  return ((val * 25.4) / 72) * PX_PER_MM;
}

const imageCache = new Map<string, HTMLImageElement>();

async function loadFonts(): Promise<void> {
  if (!document.fonts) return;
  await document.fonts.ready;
  await Promise.allSettled([
    document.fonts.load('400 28px "Heebo"'),
    document.fonts.load('500 28px "Heebo"'),
    document.fonts.load('600 28px "Heebo"'),
    document.fonts.load('700 28px "Heebo"'),
    document.fonts.load('500 28px "Frank Ruhl Libre"'),
    document.fonts.load('700 28px "Frank Ruhl Libre"'),
  ]);
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function parseObjectPosition(pos: string): [number, number] {
  const parts = pos.trim().split(/\s+/);
  const px = parts[0]?.endsWith('%') ? parseFloat(parts[0]) / 100 : 0.5;
  const py = parts[1]?.endsWith('%') ? parseFloat(parts[1]) / 100 : 0.5;
  return [
    Number.isFinite(px) ? Math.max(0, Math.min(1, px)) : 0.5,
    Number.isFinite(py) ? Math.max(0, Math.min(1, py)) : 0.5,
  ];
}

function drawCoverCircle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  diameter: number,
  objectPosition: string,
  filterCss: string
): void {
  const r = diameter / 2;
  const [posX, posY] = parseObjectPosition(objectPosition);

  // Compute source crop box matching CSS object-fit: cover + object-position
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const side = Math.min(iw, ih);
  const sx = (iw - side) * posX;
  const sy = (ih - side) * posY;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#F5F5F4';
  ctx.fillRect(cx - r, cy - r, diameter, diameter);

  if (filterCss) {
    try {
      ctx.filter = filterCss;
    } catch {
      // Ignore if canvas filter unsupported on older browser
    }
  }
  ctx.drawImage(img, sx, sy, side, side, cx - r, cy - r, diameter, diameter);
  try {
    ctx.filter = 'none';
  } catch {
    // noop
  }
  ctx.restore();
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawCenteredWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  lineHeightPx: number
): void {
  const lines = wrapTextLines(ctx, text, maxWidth);
  const totalH = lines.length * lineHeightPx;
  let y = centerY - totalH / 2 + lineHeightPx / 2;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of lines) {
    if (line) {
      ctx.fillText(line, centerX, y);
    }
    y += lineHeightPx;
  }
  ctx.restore();
}

function createA4Canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  return [canvas, ctx];
}

function drawCardFaceOnCanvas(
  ctx: CanvasRenderingContext2D,
  card: MemorialCard,
  side: 'front' | 'back',
  x: number,
  y: number,
  w: number,
  h: number,
  config: PrintConfig,
  geometry: SheetGeometry,
  photo: HTMLImageElement | null
): void {
  const series = SERIES_MAP[card.seriesId];
  const isBW = config.colorMode === 'bw';
  const isChain = card.seriesId === 'chain';

  const outerBorder = isBW ? '#111111' : series.borderOuterHex;
  const innerBorder = isBW ? '#555555' : series.borderInnerHex;
  const accentText = isBW ? '#111111' : series.accentHex;
  const bgHex = isBW ? '#FFFFFF' : config.paperSurface === 'cream' ? '#FBF9F4' : '#FFFFFF';
  const headerBg = isBW ? '#F4F4F4' : series.headerBgHex;
  const bodyInk = '#111111';
  const ruleHex = isBW ? '#444444' : series.borderInnerHex;

  // Outer card fill & stroke
  const outerStrokeW = mm(0.55);
  roundedRectPath(
    ctx,
    x + outerStrokeW / 2,
    y + outerStrokeW / 2,
    w - outerStrokeW,
    h - outerStrokeW,
    mm(2.6)
  );
  ctx.fillStyle = bgHex;
  ctx.fill();
  ctx.lineWidth = outerStrokeW;
  ctx.strokeStyle = outerBorder;
  ctx.stroke();

  // Inner double-frame hairline
  const inset = mm(1.7);
  const innerX = x + inset;
  const innerY = y + inset;
  const innerW = w - inset * 2;
  const innerH = h - inset * 2;
  roundedRectPath(ctx, innerX, innerY, innerW, innerH, mm(1.7));
  ctx.lineWidth = mm(0.28);
  ctx.strokeStyle = innerBorder;
  ctx.stroke();

  const centerX = x + w / 2;
  const padX = mm(4.2);
  const contentW = innerW - padX * 2;

  // Bottom number + flanking rules
  const numCenterY = innerY + innerH - mm(3.6);
  const numFontPx = pt(geometry.numPt);
  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = `700 ${numFontPx}px "Heebo", sans-serif`;
  ctx.fillStyle = bodyInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const numText = String(card.id);
  ctx.fillText(numText, centerX, numCenterY);
  const numTextW = ctx.measureText(numText).width;
  const ruleGap = mm(2.5);
  const ruleLen = mm(12);
  ctx.fillStyle = ruleHex;
  ctx.fillRect(centerX - numTextW / 2 - ruleGap - ruleLen, numCenterY - mm(0.14), ruleLen, mm(0.28));
  ctx.fillRect(centerX + numTextW / 2 + ruleGap, numCenterY - mm(0.14), ruleLen, mm(0.28));
  ctx.restore();

  const bodyBottomLimit = numCenterY - mm(3.2);

  if (side === 'front') {
    let cursorY = innerY + mm(2.6);

    if (config.showPortrait) {
      const pDiam = mm(geometry.portraitMm);
      const pCy = cursorY + pDiam / 2;

      // White ring backing + crisp outer border
      ctx.beginPath();
      ctx.arc(centerX, pCy, pDiam / 2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = mm(0.55);
      ctx.strokeStyle = outerBorder;
      ctx.stroke();

      if (photo) {
        const innerDiam = pDiam - mm(1.8);
        const filterCss = isBW
          ? 'grayscale(1) contrast(1.16) brightness(1.04)'
          : series.isColorPhoto
            ? 'contrast(1.12) brightness(1.03) saturate(0.92)'
            : 'grayscale(1) contrast(1.14) brightness(1.03)';
        drawCoverCircle(ctx, photo, centerX, pCy, innerDiam, series.objectPosition, filterCss);
      }

      cursorY += pDiam + mm(1.8);
    }

    // Series label
    if (isChain) {
      const hFontPx = pt(geometry.headerPt);
      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = `700 ${hFontPx}px "Frank Ruhl Libre", Georgia, serif`;
      ctx.fillStyle = accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const hy = cursorY + hFontPx * 0.55;
      ctx.fillText(series.label, centerX, hy);
      ctx.restore();
      cursorY += hFontPx * 1.15 + mm(1.5);
    } else {
      const hFontPx = pt(geometry.headerPt - 0.55);
      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = `600 ${hFontPx}px "Heebo", sans-serif`;
      const labelW = ctx.measureText(series.label).width;
      const pillW = labelW + mm(6.2);
      const pillH = hFontPx + mm(2.0);
      const pillX = centerX - pillW / 2;
      roundedRectPath(ctx, pillX, cursorY, pillW, pillH, pillH / 2);
      ctx.fillStyle = headerBg;
      ctx.fill();
      ctx.lineWidth = mm(0.25);
      ctx.strokeStyle = innerBorder;
      ctx.stroke();

      ctx.fillStyle = accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(series.label, centerX, cursorY + pillH / 2 + mm(0.12));
      ctx.restore();
      cursorY += pillH + mm(1.8);
    }

    // Body text vertically centered in remaining area
    const bodyCenterY = (cursorY + bodyBottomLimit) / 2;
    const bodyFontPx = pt(isChain ? geometry.bodyFontPt - 0.2 : geometry.bodyFontPt);
    ctx.fillStyle = bodyInk;
    ctx.font = isChain
      ? `700 ${bodyFontPx}px "Frank Ruhl Libre", Georgia, serif`
      : `500 ${bodyFontPx}px "Heebo", sans-serif`;
    drawCenteredWrappedText(ctx, card.frontText, centerX, bodyCenterY, contentW, bodyFontPx * 1.42);
  } else {
    // BACK SIDE
    let cursorY = innerY + mm(3.2);
    const headerFontPx = pt(isChain ? geometry.headerPt + 0.1 : geometry.headerPt);
    ctx.save();
    ctx.direction = 'rtl';
    ctx.font = `700 ${headerFontPx}px "Frank Ruhl Libre", Georgia, serif`;
    ctx.fillStyle = accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const headerLines = series.backHeaderTitle.split('\n');
    const hLineH = headerFontPx * 1.24;
    let maxHeaderW = 0;
    for (const hl of headerLines) {
      maxHeaderW = Math.max(maxHeaderW, ctx.measureText(hl).width);
      ctx.fillText(hl, centerX, cursorY + hLineH / 2);
      cursorY += hLineH;
    }
    cursorY += mm(1.2);

    // Header underline
    const uW = isChain ? contentW : Math.min(contentW, maxHeaderW + mm(6));
    ctx.fillStyle = innerBorder;
    ctx.fillRect(centerX - uW / 2, cursorY, uW, mm(0.26));
    ctx.restore();
    cursorY += mm(1.8);

    const bodyCenterY = (cursorY + bodyBottomLimit) / 2;

    if (isChain && card.chainBack) {
      const basePx = pt(geometry.chainBackPt);
      const headingPx = pt(geometry.chainBackPt + 0.6);
      const notePx = pt(geometry.chainBackPt - 0.85);

      ctx.font = `500 ${basePx}px "Heebo", sans-serif`;
      const introLines = wrapTextLines(ctx, card.chainBack.intro, contentW);
      const bodyLines = wrapTextLines(ctx, card.chainBack.taskBody, contentW);
      ctx.font = `500 italic ${notePx}px "Heebo", sans-serif`;
      const noteLines = wrapTextLines(ctx, card.chainBack.note, contentW);

      const gap = mm(1.5);
      const totalH =
        introLines.length * (basePx * 1.36) +
        gap +
        headingPx * 1.3 +
        gap +
        bodyLines.length * (basePx * 1.36) +
        gap +
        noteLines.length * (notePx * 1.32);

      let yCur = bodyCenterY - totalH / 2;
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = `500 ${basePx}px "Heebo", sans-serif`;
      ctx.fillStyle = bodyInk;
      for (const l of introLines) {
        ctx.fillText(l, centerX, yCur + (basePx * 1.36) / 2);
        yCur += basePx * 1.36;
      }
      yCur += gap;

      ctx.font = `700 ${headingPx}px "Heebo", sans-serif`;
      ctx.fillStyle = accentText;
      ctx.fillText(card.chainBack.taskHeading, centerX, yCur + (headingPx * 1.3) / 2);
      yCur += headingPx * 1.3 + gap;

      ctx.font = `500 ${basePx}px "Heebo", sans-serif`;
      ctx.fillStyle = bodyInk;
      for (const l of bodyLines) {
        ctx.fillText(l, centerX, yCur + (basePx * 1.36) / 2);
        yCur += basePx * 1.36;
      }
      yCur += gap;

      ctx.font = `500 italic ${notePx}px "Heebo", sans-serif`;
      ctx.fillStyle = isBW ? '#222222' : '#3F3A36';
      for (const l of noteLines) {
        ctx.fillText(l, centerX, yCur + (notePx * 1.32) / 2);
        yCur += notePx * 1.32;
      }
      ctx.restore();
    } else {
      const bodyFontPx = pt(geometry.bodyFontPt);
      ctx.fillStyle = bodyInk;
      ctx.font = `500 ${bodyFontPx}px "Heebo", sans-serif`;
      drawCenteredWrappedText(ctx, card.backText, centerX, bodyCenterY, contentW, bodyFontPx * 1.46);
    }
  }
}

export async function renderCardSheetCanvas(
  pair: SheetPair,
  side: 'front' | 'back',
  config: PrintConfig,
  geometry: SheetGeometry
): Promise<HTMLCanvasElement> {
  await loadFonts();
  const [canvas, ctx] = createA4Canvas();
  const grid = side === 'front' ? pair.frontGrid : pair.backGrid;

  // Preload all needed portraits in parallel
  const uniquePhotos = Array.from(
    new Set(
      grid
        .filter((c): c is MemorialCard => c !== null && side === 'front' && config.showPortrait)
        .map((c) => SERIES_MAP[c.seriesId].photo)
    )
  );
  const photoEntries = await Promise.all(uniquePhotos.map(async (p) => [p, await loadImage(p)] as const));
  const photoMap = new Map(photoEntries);

  const { cardW, cardH, gapX, gapY, marginX, marginY } = geometry;

  // Crop marks
  if (config.showCropMarks) {
    ctx.fillStyle = '#555555';
    const markLen = mm(2.6);
    const offset = mm(0.7);
    const thick = Math.max(1.2, mm(0.2));

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        const card = grid[r * 2 + c];
        if (!card) continue;
        const x = mm(marginX + c * (cardW + gapX));
        const y = mm(marginY + r * (cardH + gapY));
        const cw = mm(cardW);
        const ch = mm(cardH);
        // Top-left
        ctx.fillRect(x - offset - markLen, y, markLen, thick);
        ctx.fillRect(x, y - offset - markLen, thick, markLen);
        // Top-right
        ctx.fillRect(x + cw + offset, y, markLen, thick);
        ctx.fillRect(x + cw - thick, y - offset - markLen, thick, markLen);
        // Bottom-left
        ctx.fillRect(x - offset - markLen, y + ch - thick, markLen, thick);
        ctx.fillRect(x, y + ch + offset, thick, markLen);
        // Bottom-right
        ctx.fillRect(x + cw + offset, y + ch - thick, markLen, thick);
        ctx.fillRect(x + cw - thick, y + ch + offset, thick, markLen);
      }
    }
  }

  // Draw cards
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      const card = grid[r * 2 + c];
      if (!card) continue;
      const x = mm(marginX + c * (cardW + gapX));
      const y = mm(marginY + r * (cardH + gapY));
      const photo = photoMap.get(SERIES_MAP[card.seriesId].photo) ?? null;
      drawCardFaceOnCanvas(ctx, card, side, x, y, mm(cardW), mm(cardH), config, geometry, photo);
    }
  }

  // Footer note
  if (config.showFooterNote) {
    const pageNum = side === 'front' ? pair.frontPageNum : pair.backPageNum;
    const sideLabel =
      side === 'front'
        ? 'קדמי'
        : config.flipMode === 'long'
          ? 'אחורי – מראה לצלע ארוכה'
          : 'אחורי – מראה לצלע קצרה';
    const footText = `עמוד ${pageNum} (${sideLabel}) · קלפים ${pair.rangeStart}–${pair.rangeEnd} · לזכרו של סבא יוסף הלל ז״ל`;
    ctx.save();
    ctx.direction = 'rtl';
    ctx.font = `500 ${pt(7.5)}px "Heebo", sans-serif`;
    ctx.fillStyle = '#44403C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const bottomY = CANVAS_H - mm(Math.max(4.5, marginY / 2));
    ctx.fillText(footText, CANVAS_W / 2, bottomY);
    ctx.restore();
  }

  return canvas;
}

export async function renderTraySheetCanvas(
  box: BoxGeometry,
  config: PrintConfig
): Promise<HTMLCanvasElement> {
  await loadFonts();
  const [canvas, ctx] = createA4Canvas();

  const isBW = config.colorMode === 'bw';
  const baseBg = isBW ? '#FFFFFF' : '#F4F1E8';
  const wallBg = isBW ? '#FFFFFF' : '#F8F6F0';
  const tabBg = isBW ? '#F3F3F3' : '#ECF1EC';
  const cutStroke = '#1C1917';
  const foldStroke = isBW ? '#444444' : '#5E584F';
  const ink = '#1C1917';
  const muted = isBW ? '#333333' : '#4E4A44';
  const cm = (v: number) => `${(v / 10).toFixed(1)} ס״מ`;

  // Header
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${pt(15)}px "Frank Ruhl Libre", Georgia, serif`;
  ctx.fillStyle = ink;
  ctx.fillText('עמוד 1 מתוך 2: המגירה הפנימית', CANVAS_W / 2, mm(16));

  ctx.font = `400 ${pt(8.5)}px "Heebo", sans-serif`;
  ctx.fillStyle = muted;
  ctx.fillText(
    `מידות חיצוניות של הפריסה: ${cm(box.trayTotalW)} × ${cm(box.trayTotalH)} · בסיס: ${cm(box.baseW)} × ${cm(box.baseH)} · גובה דפנות: ${cm(box.wallH)}`,
    CANVAS_W / 2,
    mm(22.5)
  );

  ctx.font = `600 ${pt(7.8)}px "Heebo", sans-serif`;
  ctx.fillStyle = isBW ? '#333333' : '#6E4700';
  ctx.fillText(
    `מותאם לקלפים בגודל ${box.cardW} × ${box.cardH} מ״מ (כולל מרווח החלקה נוח של 3 מ״מ)`,
    CANVAS_W / 2,
    mm(27.5)
  );
  ctx.restore();

  // Centered 3×3 dieline
  const totalW = mm(box.trayTotalW);
  const totalH = mm(box.trayTotalH);
  const wallPx = mm(box.wallH);
  const baseWpx = mm(box.baseW);
  const baseHpx = mm(box.baseH);
  const startX = (CANVAS_W - totalW) / 2;
  const startY = (CANVAS_H - totalH) / 2 + mm(2);

  // Dimension labels
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${pt(8.5)}px "Heebo", sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText(`סה״כ רוחב פריסה: ${cm(box.trayTotalW)}`, CANVAS_W / 2, startY - mm(5));

  ctx.translate(startX - mm(6.5), startY + totalH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(`סה״כ גובה פריסה: ${cm(box.trayTotalH)}`, 0, 0);
  ctx.restore();

  // Cell fills
  const fillCell = (cx: number, cy: number, cw: number, ch: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(cx, cy, cw, ch);
  };
  // Tabs
  fillCell(startX, startY, wallPx, wallPx, tabBg);
  fillCell(startX + wallPx + baseWpx, startY, wallPx, wallPx, tabBg);
  fillCell(startX, startY + wallPx + baseHpx, wallPx, wallPx, tabBg);
  fillCell(startX + wallPx + baseWpx, startY + wallPx + baseHpx, wallPx, wallPx, tabBg);
  // Walls
  fillCell(startX + wallPx, startY, baseWpx, wallPx, wallBg);
  fillCell(startX + wallPx, startY + wallPx + baseHpx, baseWpx, wallPx, wallBg);
  fillCell(startX, startY + wallPx, wallPx, baseHpx, wallBg);
  fillCell(startX + wallPx + baseWpx, startY + wallPx, wallPx, baseHpx, wallBg);
  // Base
  fillCell(startX + wallPx, startY + wallPx, baseWpx, baseHpx, baseBg);

  // Dashed inner fold lines
  ctx.save();
  ctx.strokeStyle = foldStroke;
  ctx.lineWidth = mm(0.35);
  ctx.setLineDash([mm(1.6), mm(1.2)]);
  ctx.beginPath();
  // Vertical fold lines
  ctx.moveTo(startX + wallPx, startY);
  ctx.lineTo(startX + wallPx, startY + totalH);
  ctx.moveTo(startX + wallPx + baseWpx, startY);
  ctx.lineTo(startX + wallPx + baseWpx, startY + totalH);
  // Horizontal fold lines
  ctx.moveTo(startX, startY + wallPx);
  ctx.lineTo(startX + totalW, startY + wallPx);
  ctx.moveTo(startX, startY + wallPx + baseHpx);
  ctx.lineTo(startX + totalW, startY + wallPx + baseHpx);
  ctx.stroke();

  // Inner dashed card footprint box
  const footPad = mm(3.5);
  ctx.strokeStyle = isBW ? '#666666' : '#8A8275';
  ctx.lineWidth = mm(0.3);
  ctx.setLineDash([mm(1.4), mm(1.1)]);
  roundedRectPath(
    ctx,
    startX + wallPx + footPad,
    startY + wallPx + footPad,
    baseWpx - footPad * 2,
    baseHpx - footPad * 2,
    mm(1.5)
  );
  ctx.stroke();
  ctx.restore();

  // Solid outer cut border
  ctx.strokeStyle = cutStroke;
  ctx.lineWidth = mm(0.45);
  ctx.strokeRect(startX, startY, totalW, totalH);

  // Labels inside tabs, walls, base
  const drawTab = (cx: number, cy: number) => {
    ctx.font = `500 ${pt(7.5)}px "Heebo", sans-serif`;
    ctx.fillStyle = muted;
    drawCenteredWrappedText(ctx, 'לשונית\nהדבקה', cx, cy, wallPx - mm(2), pt(9.2));
  };
  drawTab(startX + wallPx / 2, startY + wallPx / 2);
  drawTab(startX + wallPx + baseWpx + wallPx / 2, startY + wallPx / 2);
  drawTab(startX + wallPx / 2, startY + wallPx + baseHpx + wallPx / 2);
  drawTab(startX + wallPx + baseWpx + wallPx / 2, startY + wallPx + baseHpx + wallPx / 2);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = `500 ${pt(7.8)}px "Heebo", sans-serif`;
  ctx.fillText(
    `דופן עליונה (${(box.baseW / 10).toFixed(1)} × ${(box.wallH / 10).toFixed(1)} ס״מ)`,
    startX + wallPx + baseWpx / 2,
    startY + wallPx / 2
  );
  ctx.fillText(
    `דופן תחתונה (${(box.baseW / 10).toFixed(1)} × ${(box.wallH / 10).toFixed(1)} ס״מ)`,
    startX + wallPx + baseWpx / 2,
    startY + wallPx + baseHpx + wallPx / 2
  );

  // Left & right rotated wall labels
  ctx.save();
  ctx.translate(startX + wallPx / 2, startY + wallPx + baseHpx / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = `500 ${pt(7.6)}px "Heebo", sans-serif`;
  ctx.fillText(`דופן שמאל (${(box.baseH / 10).toFixed(1)} × ${(box.wallH / 10).toFixed(1)} ס״מ)`, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(startX + wallPx + baseWpx + wallPx / 2, startY + wallPx + baseHpx / 2);
  ctx.rotate(Math.PI / 2);
  ctx.font = `500 ${pt(7.6)}px "Heebo", sans-serif`;
  ctx.fillText(`דופן ימין (${(box.baseH / 10).toFixed(1)} × ${(box.wallH / 10).toFixed(1)} ס״מ)`, 0, 0);
  ctx.restore();

  // Base center text
  const bcx = startX + wallPx + baseWpx / 2;
  const bcy = startY + wallPx + baseHpx / 2;
  ctx.font = `700 ${pt(9.5)}px "Heebo", sans-serif`;
  ctx.fillStyle = ink;
  ctx.fillText('בסיס המגירה', bcx, bcy - mm(6.5));
  ctx.font = `600 ${pt(8.6)}px "Heebo", sans-serif`;
  ctx.fillText(`${(box.baseW / 10).toFixed(1)} × ${(box.baseH / 10).toFixed(1)} ס״מ`, bcx, bcy - mm(1.8));
  ctx.fillStyle = isBW ? '#555555' : '#8A8275';
  ctx.fillRect(bcx - mm(4), bcy + mm(1.2), mm(8), mm(0.25));
  ctx.font = `500 ${pt(8)}px "Heebo", sans-serif`;
  ctx.fillStyle = muted;
  ctx.fillText('כאן מניחים את 42 הקלפים', bcx, bcy + mm(5.2));
  ctx.font = `400 ${pt(6.9)}px "Heebo", sans-serif`;
  ctx.fillText(`(גודל קלף: ${box.cardW}×${box.cardH} מ״מ)`, bcx, bcy + mm(9.2));
  ctx.restore();

  // Short folding instructions below
  ctx.fillStyle = muted;
  ctx.font = `400 ${pt(7.8)}px "Heebo", sans-serif`;
  drawCenteredWrappedText(
    ctx,
    'הוראות קצרות: גזרו סביב הקו השחור החיצוני בלבד · קפלו את ארבע הדפנות כלפי מעלה לאורך הקווים המקווקווים · מרחו דבק על 4 הלשוניות והדביקו אותן בצמוד לחלק הפנימי של הדופן העליונה והתחתונה.',
    CANVAS_W / 2,
    startY + totalH + mm(12),
    mm(146),
    pt(11.6)
  );

  // Legend
  drawCutFoldLegend(ctx, mm(12), cutStroke, foldStroke, ink);
  return canvas;
}

export async function renderSleeveSheetCanvas(
  box: BoxGeometry,
  config: PrintConfig
): Promise<HTMLCanvasElement> {
  await loadFonts();
  const [canvas, ctx] = createA4Canvas();
  const coverPhoto = await loadImage('/assets/photos/box_cover.jpg');

  const isBW = config.colorMode === 'bw';
  const sleeveOlive = isBW ? '#1C1917' : '#2E4032';
  const goldAccent = isBW ? '#111111' : '#7A5200';
  const panelBg = isBW ? '#FFFFFF' : '#FCFBF8';
  const innerBorder = isBW ? '#555555' : '#8A8275';
  const cutStroke = '#1C1917';
  const foldStroke = isBW ? '#444444' : '#6E685F';
  const ink = '#111111';
  const muted = isBW ? '#333333' : '#57534E';
  const cm = (v: number) => `${(v / 10).toFixed(1)} ס״מ`;

  // Top header
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${pt(13.5)}px "Frank Ruhl Libre", Georgia, serif`;
  ctx.fillStyle = ink;
  ctx.fillText(`עמוד 2 מתוך 2: השרוול החיצוני (רוחב ${cm(box.sleeveW)})`, CANVAS_W / 2, mm(7.5));
  ctx.font = `400 ${pt(7.8)}px "Heebo", sans-serif`;
  ctx.fillStyle = muted;
  ctx.fillText(
    `סה״כ אורך הפריסה: ${cm(box.sleeveTotalH)} (5 מקטעים ברצף) · עוטף את המגירה הפנימית`,
    CANVAS_W / 2,
    mm(12.2)
  );
  ctx.restore();

  const sw = mm(box.sleeveW);
  const sx = (CANVAS_W - sw) / 2;
  let sy = mm(17.5);
  const topY = sy;

  const drawDashedSep = (y: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = mm(0.35);
    ctx.setLineDash([mm(1.5), mm(1.1)]);
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx + sw, y);
    ctx.stroke();
    ctx.restore();
  };

  // 1. Front Cover Panel
  const frontH = mm(box.sleeveFrontH);
  ctx.fillStyle = panelBg;
  ctx.fillRect(sx, sy, sw, frontH);
  roundedRectPath(ctx, sx + mm(2.2), sy + mm(2.2), sw - mm(4.4), frontH - mm(4.4), mm(1.2));
  ctx.strokeStyle = sleeveOlive;
  ctx.lineWidth = mm(0.4);
  ctx.stroke();

  const pDiam = mm(box.sleeveW >= 67 ? 38 : 34);
  const pCy = sy + mm(5.6) + pDiam / 2;
  ctx.beginPath();
  ctx.arc(CANVAS_W / 2, pCy, pDiam / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = mm(0.95);
  ctx.strokeStyle = goldAccent;
  ctx.stroke();
  if (coverPhoto) {
    drawCoverCircle(
      ctx,
      coverPhoto,
      CANVAS_W / 2,
      pCy,
      pDiam - mm(2.5),
      '50% 24%',
      isBW ? 'grayscale(1) contrast(1.16) brightness(1.04)' : ''
    );
  }

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleBaseY = sy + frontH - mm(21);
  ctx.font = `700 ${pt(12.2)}px "Frank Ruhl Libre", Georgia, serif`;
  ctx.fillStyle = ink;
  drawCenteredWrappedText(ctx, 'ערכת קלפי השראה ומעשה', CANVAS_W / 2, titleBaseY, sw - mm(10), pt(14.8));
  ctx.fillStyle = goldAccent;
  ctx.fillRect(CANVAS_W / 2 - mm(8), titleBaseY + mm(6.8), mm(16), mm(0.35));
  ctx.font = `600 ${pt(9.3)}px "Heebo", sans-serif`;
  ctx.fillStyle = isBW ? '#222222' : '#4A3728';
  ctx.fillText('לזכרו של סבא יוסף הלל ז״ל', CANVAS_W / 2, titleBaseY + mm(11.6));
  ctx.restore();

  sy += frontH;
  drawDashedSep(sy, foldStroke);

  // 2. Right Side Spine
  const sideH = mm(box.sleeveSideH);
  ctx.fillStyle = sleeveOlive;
  ctx.fillRect(sx, sy, sw, sideH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${pt(10)}px "Frank Ruhl Libre", Georgia, serif`;
  drawCenteredWrappedText(ctx, '42 קלפים של חסד,\nשלווה ואמונה', CANVAS_W / 2, sy + sideH / 2, sw - mm(8), pt(12.4));
  sy += sideH;
  drawDashedSep(sy, isBW ? '#AAAAAA' : '#C8C1B4');

  // 3. Back Cover Panel
  const backH = mm(box.sleeveBackH);
  ctx.fillStyle = panelBg;
  ctx.fillRect(sx, sy, sw, backH);

  ctx.save();
  if (config.rotateSleeveBack) {
    ctx.translate(CANVAS_W / 2, sy + backH / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-CANVAS_W / 2, -(sy + backH / 2));
  }

  roundedRectPath(ctx, sx + mm(2.2), sy + mm(2.2), sw - mm(4.4), backH - mm(4.4), mm(1.2));
  ctx.strokeStyle = innerBorder;
  ctx.lineWidth = mm(0.4);
  ctx.stroke();

  const bW = sw - mm(12);
  ctx.fillStyle = ink;
  ctx.font = `700 ${pt(11.4)}px "Frank Ruhl Libre", Georgia, serif`;
  drawCenteredWrappedText(ctx, 'שרשרת של טוב בעולם', CANVAS_W / 2, sy + mm(22), bW, pt(13.5));

  ctx.fillStyle = ink;
  ctx.font = `500 ${pt(8.6)}px "Heebo", sans-serif`;
  drawCenteredWrappedText(
    ctx,
    'בכל יום שלפו קלף, קראו זיכרון מדרכו של סבא יוסף הלל ז״ל, וצאו לעשות מעשה טוב בעולם.',
    CANVAS_W / 2,
    sy + mm(44),
    bW,
    pt(12.6)
  );

  ctx.fillStyle = isBW ? '#222222' : '#3F3A36';
  ctx.font = `500 ${pt(8.4)}px "Heebo", sans-serif`;
  drawCenteredWrappedText(
    ctx,
    'הערכה כוללת 6 קלפי נדידה מיוחדים – אל תשברו את הגלגל, העבירו את הטוב הלאה!',
    CANVAS_W / 2,
    sy + mm(66),
    bW,
    pt(12.4)
  );

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = goldAccent;
  ctx.font = `700 ${pt(9.8)}px "Frank Ruhl Libre", Georgia, serif`;
  ctx.fillText('ת.נ.צ.ב.ה', CANVAS_W / 2, sy + backH - mm(12));
  ctx.restore();
  ctx.restore();

  sy += backH;
  drawDashedSep(sy, foldStroke);

  // 4. Left Side Spine
  ctx.fillStyle = sleeveOlive;
  ctx.fillRect(sx, sy, sw, sideH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${pt(10)}px "Frank Ruhl Libre", Georgia, serif`;
  drawCenteredWrappedText(ctx, 'לעילוי נשמת\nסבא יוסף הלל ז״ל', CANVAS_W / 2, sy + sideH / 2, sw - mm(8), pt(12.4));
  sy += sideH;
  drawDashedSep(sy, isBW ? '#AAAAAA' : '#C8C1B4');

  // 5. Glue Flap
  const glueH = mm(box.sleeveGlueH);
  ctx.fillStyle = isBW ? '#F4F4F4' : '#ECEAE4';
  ctx.fillRect(sx, sy, sw, glueH);
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = muted;
  ctx.font = `500 ${pt(7.8)}px "Heebo", sans-serif`;
  ctx.fillText(`לשונית הדבקה נסתרת (${(box.sleeveGlueH / 10).toFixed(1)} ס״מ)`, CANVAS_W / 2, sy + glueH / 2);
  ctx.restore();

  // Outer cut line around entire sleeve
  ctx.strokeStyle = cutStroke;
  ctx.lineWidth = mm(0.45);
  ctx.strokeRect(sx, topY, sw, mm(box.sleeveTotalH));

  // Side measurement annotations cleanly outside sleeve in the wide right margin
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${pt(7.2)}px "Heebo", sans-serif`;
  ctx.fillStyle = muted;
  const annX = sx + sw + mm(4);
  let ay = topY;
  ctx.fillText(`← חזית: ${cm(box.sleeveFrontH)}`, annX, ay + frontH / 2);
  ay += frontH;
  ctx.fillText(`← צד ימין: ${cm(box.sleeveSideH)}`, annX, ay + sideH / 2);
  ay += sideH;
  ctx.fillText(
    `← גב${config.rotateSleeveBack ? ' (הפוך לקיפול)' : ''}: ${cm(box.sleeveBackH)}`,
    annX,
    ay + backH / 2
  );
  ay += backH;
  ctx.fillText(`← צד שמאל: ${cm(box.sleeveSideH)}`, annX, ay + sideH / 2);
  ay += sideH;
  ctx.fillText(`← הדבקה: ${cm(box.sleeveGlueH)}`, annX, ay + glueH / 2);
  ctx.restore();

  // Compact bottom legend
  drawCutFoldLegend(ctx, mm(6.2), cutStroke, foldStroke, ink);
  return canvas;
}

function drawCutFoldLegend(
  ctx: CanvasRenderingContext2D,
  bottomOffsetPx: number,
  cutStroke: string,
  foldStroke: string,
  ink: string
): void {
  const y = CANVAS_H - bottomOffsetPx;
  ctx.strokeStyle = '#C8C1B4';
  ctx.lineWidth = mm(0.25);
  ctx.beginPath();
  ctx.moveTo(mm(18), y - mm(3.2));
  ctx.lineTo(CANVAS_W - mm(18), y - mm(3.2));
  ctx.stroke();

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = `500 ${pt(7.8)}px "Heebo", sans-serif`;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Cut line sample
  ctx.fillStyle = cutStroke;
  ctx.fillRect(CANVAS_W / 2 + mm(22), y - mm(0.25), mm(8), mm(0.5));
  ctx.fillStyle = ink;
  ctx.fillText('קו רציף: חיתוך', CANVAS_W / 2 + mm(10), y);

  // Fold line sample
  ctx.save();
  ctx.strokeStyle = foldStroke;
  ctx.lineWidth = mm(0.45);
  ctx.setLineDash([mm(1.6), mm(1.1)]);
  ctx.beginPath();
  ctx.moveTo(CANVAS_W / 2 - mm(8), y);
  ctx.lineTo(CANVAS_W / 2 - mm(16), y);
  ctx.stroke();
  ctx.restore();
  ctx.fillText('קו מקווקו: קיפול', CANVAS_W / 2 - mm(28), y);
  ctx.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement, quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode image'));
      },
      'image/jpeg',
      quality
    );
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export interface ExportSheetTask {
  filename: string;
  render: () => Promise<HTMLCanvasElement>;
}

export async function downloadSingleSheetJpg(task: ExportSheetTask): Promise<void> {
  const canvas = await task.render();
  const blob = await canvasToBlob(canvas, 0.92);
  triggerBlobDownload(blob, task.filename);
}

export async function downloadZipOfJpgs(
  tasks: ExportSheetTask[],
  zipFilename: string,
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const zip = new JSZip();
  for (let i = 0; i < tasks.length; i++) {
    const canvas = await tasks[i].render();
    const blob = await canvasToBlob(canvas, 0.9);
    zip.file(tasks[i].filename, blob);
    onProgress?.(i + 1, tasks.length);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, zipFilename);
}

/**
 * Generates a pure flat-image A4 PDF (one clean RGB JPEG per page, zero live fonts,
 * zero CSS filters, zero transparency masks) so HP Smart Tank / Android Print Spooler
 * and third-party PDF viewers render identically without printer errors or missing photos.
 */
export async function downloadFlattenedPdf(
  tasks: ExportSheetTask[],
  pdfFilename: string,
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let i = 0; i < tasks.length; i++) {
    if (i > 0) pdf.addPage('a4', 'portrait');
    const canvas = await tasks[i].render();
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    pdf.addImage(dataUrl, 'JPEG', 0, 0, PAGE_W_MM, PAGE_H_MM, undefined, 'FAST');
    onProgress?.(i + 1, tasks.length);
  }

  pdf.save(pdfFilename);
}
