import { MemorialCard } from '../data/cards';
import { PrintConfig, SheetGeometry } from '../lib/layout';
import { CardFace } from './CardFace';

interface A4SheetProps {
  grid: (MemorialCard | null)[];
  side: 'front' | 'back';
  pageNum: number;
  rangeStart: number;
  rangeEnd: number;
  config: PrintConfig;
  geometry: SheetGeometry;
  /** Optional translucent overlay grid (already mirrored for visual verification) */
  overlayGrid?: (MemorialCard | null)[];
  /** Scale factor for on-screen preview (1 = true 210x297mm print size) */
  scale?: number;
  isPrintMode?: boolean;
}

export function A4Sheet({
  grid,
  side,
  pageNum,
  rangeStart,
  rangeEnd,
  config,
  geometry,
  overlayGrid,
  scale = 1,
  isPrintMode = false,
}: A4SheetProps) {
  const { pageW, pageH, cardW, cardH, gapX, gapY, marginX, marginY } = geometry;

  const sideLabel =
    side === 'front'
      ? 'קדמי'
      : config.flipMode === 'long'
        ? 'אחורי – מראה לצלע ארוכה'
        : 'אחורי – מראה לצלע קצרה';

  const sheetInner = (
    <div
      dir="ltr"
      className={isPrintMode ? 'print-sheet' : 'relative bg-white overflow-hidden'}
      style={{
        width: `${pageW}mm`,
        height: `${pageH}mm`,
        position: 'relative',
        backgroundColor: '#FFFFFF',
        boxSizing: 'border-box',
      }}
    >
      {/* Optional crisp corner crop marks outside card edges */}
      {config.showCropMarks && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: 5 }}
        >
          {Array.from({ length: 4 }, (_, r) =>
            Array.from({ length: 2 }, (_, c) => {
              const card = grid[r * 2 + c];
              if (!card) return null;
              const x = marginX + c * (cardW + gapX);
              const y = marginY + r * (cardH + gapY);
              const markLen = 2.6;
              const offset = 0.7;
              const stroke = '#666666';
              return (
                <div key={`cm-${r}-${c}`}>
                  {/* Top-left */}
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x - offset - markLen}mm`,
                      top: `${y}mm`,
                      width: `${markLen}mm`,
                      height: '0.2mm',
                      backgroundColor: stroke,
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x}mm`,
                      top: `${y - offset - markLen}mm`,
                      width: '0.2mm',
                      height: `${markLen}mm`,
                      backgroundColor: stroke,
                    }}
                  />
                  {/* Top-right */}
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x + cardW + offset}mm`,
                      top: `${y}mm`,
                      width: `${markLen}mm`,
                      height: '0.2mm',
                      backgroundColor: stroke,
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x + cardW}mm`,
                      top: `${y - offset - markLen}mm`,
                      width: '0.2mm',
                      height: `${markLen}mm`,
                      backgroundColor: stroke,
                    }}
                  />
                  {/* Bottom-left */}
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x - offset - markLen}mm`,
                      top: `${y + cardH}mm`,
                      width: `${markLen}mm`,
                      height: '0.2mm',
                      backgroundColor: stroke,
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x}mm`,
                      top: `${y + cardH + offset}mm`,
                      width: '0.2mm',
                      height: `${markLen}mm`,
                      backgroundColor: stroke,
                    }}
                  />
                  {/* Bottom-right */}
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x + cardW + offset}mm`,
                      top: `${y + cardH}mm`,
                      width: `${markLen}mm`,
                      height: '0.2mm',
                      backgroundColor: stroke,
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: `${x + cardW}mm`,
                      top: `${y + cardH + offset}mm`,
                      width: '0.2mm',
                      height: `${markLen}mm`,
                      backgroundColor: stroke,
                    }}
                  />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Primary physical 2×4 grid (exact mm positioning) */}
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          left: `${marginX}mm`,
          top: `${marginY}mm`,
          display: 'grid',
          gridTemplateColumns: `repeat(2, ${cardW}mm)`,
          gridTemplateRows: `repeat(4, ${cardH}mm)`,
          columnGap: `${gapX}mm`,
          rowGap: `${gapY}mm`,
        }}
      >
        {grid.map((card, idx) => (
          <div
            key={idx}
            style={{
              width: `${cardW}mm`,
              height: `${cardH}mm`,
              boxSizing: 'border-box',
            }}
          >
            {card ? (
              <CardFace card={card} side={side} config={config} geometry={geometry} />
            ) : null}
          </div>
        ))}
      </div>

      {/* Optional X-ray alignment verification overlay (on-screen only) */}
      {!isPrintMode && overlayGrid && (
        <div
          dir="ltr"
          aria-hidden="true"
          className="pointer-events-none"
          style={{
            position: 'absolute',
            left: `${marginX}mm`,
            top: `${marginY}mm`,
            display: 'grid',
            gridTemplateColumns: `repeat(2, ${cardW}mm)`,
            gridTemplateRows: `repeat(4, ${cardH}mm)`,
            columnGap: `${gapX}mm`,
            rowGap: `${gapY}mm`,
            zIndex: 10,
          }}
        >
          {overlayGrid.map((card, idx) => (
            <div
              key={`ov-${idx}`}
              className="flex items-center justify-center box-border"
              style={{
                width: `${cardW}mm`,
                height: `${cardH}mm`,
                border: card ? '0.6mm dashed #B91C1C' : 'none',
                borderRadius: '2.6mm',
                backgroundColor: card ? 'rgba(185, 28, 28, 0.08)' : 'transparent',
              }}
            >
              {card && (
                <span
                  dir="rtl"
                  className="font-bold px-2 py-0.5 rounded bg-[#B91C1C] text-white tabular-nums"
                  style={{ fontSize: '8.5pt' }}
                >
                  גב #{card.id}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Subtle footer note centered cleanly inside bottom margin */}
      {config.showFooterNote && (
        <div
          dir="rtl"
          className="w-full text-center font-medium tabular-nums"
          style={{
            position: 'absolute',
            left: 0,
            bottom: `${Math.max(3.5, marginY / 2 - 1.5)}mm`,
            fontSize: '7.5pt',
            color: '#44403C',
            letterSpacing: '0.01em',
          }}
        >
          עמוד {pageNum} ({sideLabel}) · קלפים {rangeStart}–{rangeEnd} · לזכרו של סבא יוסף הלל ז״ל
        </div>
      )}
    </div>
  );

  if (isPrintMode) {
    return sheetInner;
  }

  return (
    <div
      dir="ltr"
      className="relative mx-auto overflow-hidden bg-white border border-stone-300 shadow-[0_6px_28px_rgba(28,25,23,0.08)]"
      style={{
        width: `${pageW * scale}mm`,
        height: `${pageH * scale}mm`,
      }}
    >
      <div
        style={{
          width: `${pageW}mm`,
          height: `${pageH}mm`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {sheetInner}
      </div>
    </div>
  );
}
