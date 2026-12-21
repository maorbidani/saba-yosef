import { MemorialCard } from '../data/cards';

export type CardSizePreset = 'large' | 'classic';
export type DuplexFlipMode = 'long' | 'short';
export type PrintColorMode = 'color' | 'bw';
export type TextScalePreset = 'clear' | 'xlarge';
export type PaperSurface = 'white' | 'cream';
export type BoxWallHeight = 26 | 20;

export interface PrintConfig {
  cardSize: CardSizePreset;
  flipMode: DuplexFlipMode;
  colorMode: PrintColorMode;
  textScale: TextScalePreset;
  paperSurface: PaperSurface;
  showCropMarks: boolean;
  showFooterNote: boolean;
  showPortrait: boolean;
  boxWallHeight: BoxWallHeight;
  rotateSleeveBack: boolean;
}

export const DEFAULT_PRINT_CONFIG: PrintConfig = {
  cardSize: 'large',
  flipMode: 'long',
  colorMode: 'color',
  textScale: 'clear',
  paperSurface: 'white',
  showCropMarks: true,
  showFooterNote: true,
  showPortrait: true,
  boxWallHeight: 26,
  rotateSleeveBack: true,
};

export interface SheetGeometry {
  pageW: number;
  pageH: number;
  cols: number;
  rows: number;
  cardW: number;
  cardH: number;
  gapX: number;
  gapY: number;
  marginX: number;
  marginY: number;
  portraitMm: number;
  bodyFontPt: number;
  chainBackPt: number;
  headerPt: number;
  numPt: number;
}

/**
 * Computes mathematically symmetric A4 (210 × 297 mm) coordinates so front and back
 * pages have 0.00 mm geometric drift when printed double-sided.
 */
export function getSheetGeometry(config: PrintConfig): SheetGeometry {
  const pageW = 210;
  const pageH = 297;
  const cols = 2;
  const rows = 4;

  const isLarge = config.cardSize === 'large';
  const cardW = isLarge ? 92 : 85;
  const cardH = isLarge ? 64 : 60;
  const gapX = isLarge ? 6 : 8;
  const gapY = isLarge ? 5 : 6;

  const gridW = cols * cardW + (cols - 1) * gapX;
  const gridH = rows * cardH + (rows - 1) * gapY;

  const marginX = (pageW - gridW) / 2; // 10.0mm (large) | 16.0mm (classic)
  const marginY = (pageH - gridH) / 2; // 13.0mm (large) | 19.5mm (classic)

  const isXL = config.textScale === 'xlarge';

  return {
    pageW,
    pageH,
    cols,
    rows,
    cardW,
    cardH,
    gapX,
    gapY,
    marginX,
    marginY,
    portraitMm: isLarge ? 23.5 : 21,
    bodyFontPt: isLarge ? (isXL ? 12.6 : 11.4) : isXL ? 11.4 : 10.4,
    chainBackPt: isLarge ? (isXL ? 9.8 : 9.0) : isXL ? 9.0 : 8.4,
    headerPt: isLarge ? 8.8 : 8.2,
    numPt: isLarge ? 9.2 : 8.6,
  };
}

export interface SheetPair {
  sheetIndex: number; // 0..5
  frontPageNum: number; // 1, 3, 5, 7, 9, 11
  backPageNum: number; // 2, 4, 6, 8, 10, 12
  rangeStart: number;
  rangeEnd: number;
  /** Physical 2×4 grid indexed as [row * 2 + col], where col 0 = LEFT, col 1 = RIGHT */
  frontGrid: (MemorialCard | null)[];
  backGrid: (MemorialCard | null)[];
}

/**
 * Arranges cards into A4 2×4 duplex sheet pairs.
 * Physical coordinates are always LTR (col 0 = left, col 1 = right):
 * - On Front: odd cards sit on the RIGHT (col 1), even cards on the LEFT (col 0) — Hebrew reading order.
 * - On Back (long-edge flip): mirror horizontally (col -> 1 - col, row unchanged).
 * - On Back (short-edge flip): mirror vertically (row -> 3 - row, col unchanged).
 */
export function buildSheetPairs(cards: MemorialCard[], flipMode: DuplexFlipMode): SheetPair[] {
  const perSheet = 8;
  const totalSheets = Math.ceil(cards.length / perSheet);
  const pairs: SheetPair[] = [];

  for (let s = 0; s < totalSheets; s++) {
    const slice = cards.slice(s * perSheet, (s + 1) * perSheet);
    const frontGrid: (MemorialCard | null)[] = Array(8).fill(null);
    const backGrid: (MemorialCard | null)[] = Array(8).fill(null);

    slice.forEach((card, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2 === 0 ? 1 : 0; // RTL placement on physical front sheet
      frontGrid[row * 2 + col] = card;

      const backRow = flipMode === 'short' ? 3 - row : row;
      const backCol = flipMode === 'long' ? 1 - col : col;
      backGrid[backRow * 2 + backCol] = card;
    });

    pairs.push({
      sheetIndex: s,
      frontPageNum: s * 2 + 1,
      backPageNum: s * 2 + 2,
      rangeStart: slice[0]?.id ?? s * perSheet + 1,
      rangeEnd: slice[slice.length - 1]?.id ?? (s + 1) * perSheet,
      frontGrid,
      backGrid,
    });
  }

  return pairs;
}

export interface BoxGeometry {
  cardW: number;
  cardH: number;
  baseW: number;
  baseH: number;
  wallH: number;
  trayTotalW: number;
  trayTotalH: number;
  sleeveW: number;
  sleeveFrontH: number;
  sleeveSideH: number;
  sleeveBackH: number;
  sleeveGlueH: number;
  sleeveTotalH: number;
}

/**
 * Computes exact matchbox inner tray & outer sleeve dimensions (in mm) so the
 * selected card size slides comfortably inside the drawer and the drawer slides
 * smoothly inside the sleeve.
 * Matches the original template tolerances:
 * - Inner tray base = card + 3mm clearance on both axes
 * - Sleeve width = tray base short axis + 2mm
 * - Sleeve front/back = tray base long axis + 2mm
 * - Sleeve sides = tray wall height + 2mm
 */
export function getBoxGeometry(cardGeom: SheetGeometry, wallH: BoxWallHeight): BoxGeometry {
  const baseW = cardGeom.cardW + 3; // 95mm (large) | 88mm (classic)
  const baseH = cardGeom.cardH + 3; // 67mm (large) | 63mm (classic)
  const trayTotalW = baseW + 2 * wallH;
  const trayTotalH = baseH + 2 * wallH;

  const sleeveW = baseH + 2; // 69mm (large) | 65mm (classic)
  const sleeveFrontH = baseW + 2; // 97mm (large) | 90mm (classic)
  const sleeveBackH = baseW + 2;
  const sleeveSideH = wallH + 2; // 28mm (wall=26) | 22mm (wall=20)
  // Keep total sleeve height comfortably within A4 (297mm) with safe print margins
  const rawLenNoGlue = sleeveFrontH + sleeveSideH + sleeveBackH + sleeveSideH;
  const sleeveGlueH = rawLenNoGlue >= 246 ? 16 : 18;
  const sleeveTotalH = rawLenNoGlue + sleeveGlueH;

  return {
    cardW: cardGeom.cardW,
    cardH: cardGeom.cardH,
    baseW,
    baseH,
    wallH,
    trayTotalW,
    trayTotalH,
    sleeveW,
    sleeveFrontH,
    sleeveSideH,
    sleeveBackH,
    sleeveGlueH,
    sleeveTotalH,
  };
}

