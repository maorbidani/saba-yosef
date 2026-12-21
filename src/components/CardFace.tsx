import { MemorialCard, SERIES_MAP } from '../data/cards';
import { PrintConfig, SheetGeometry } from '../lib/layout';

interface CardFaceProps {
  card: MemorialCard;
  side: 'front' | 'back';
  config: PrintConfig;
  geometry: SheetGeometry;
}

export function CardFace({ card, side, config, geometry }: CardFaceProps) {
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

  const isPortraitShown = side === 'front' && config.showPortrait;

  return (
    <div
      dir="rtl"
      className="relative w-full h-full box-border overflow-hidden select-none"
      style={{
        backgroundColor: bgHex,
        border: `0.55mm solid ${outerBorder}`,
        borderRadius: '2.6mm',
        padding: '1.15mm',
      }}
    >
      {/* Inner crisp double-frame hairline */}
      <div
        className="w-full h-full box-border flex flex-col items-center justify-between"
        style={{
          border: `0.28mm solid ${innerBorder}`,
          borderRadius: '1.7mm',
          padding: `${side === 'front' ? '2.4mm' : '3.0mm'} 4.2mm 2.2mm 4.2mm`,
        }}
      >
        {side === 'front' ? (
          <>
            {/* Top group: portrait + crisp series header */}
            <div className="flex flex-col items-center w-full shrink-0" style={{ gap: '1.5mm' }}>
              {isPortraitShown && (
                <div
                  className="rounded-full overflow-hidden shrink-0 box-border"
                  style={{
                    width: `${geometry.portraitMm}mm`,
                    height: `${geometry.portraitMm}mm`,
                    border: `0.55mm solid ${outerBorder}`,
                    padding: '0.45mm',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-stone-100">
                    <img
                      src={series.photo}
                      alt={`דיוקן סבא יוסף הלל ז״ל — ${series.shortLabel}`}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        isBW
                          ? 'portrait-bw'
                          : series.isColorPhoto
                            ? 'portrait-generosity'
                            : 'portrait-bw'
                      }`}
                      style={{ objectPosition: series.objectPosition }}
                    />
                  </div>
                </div>
              )}

              {isChain ? (
                <div
                  className="text-center font-bold tracking-normal leading-tight"
                  style={{
                    fontSize: `${geometry.headerPt}pt`,
                    color: accentText,
                    fontFamily: 'var(--font-serif)',
                  }}
                >
                  {series.label}
                </div>
              ) : (
                <div
                  className="text-center font-semibold leading-none whitespace-nowrap"
                  style={{
                    fontSize: `${geometry.headerPt - 0.6}pt`,
                    color: accentText,
                    backgroundColor: headerBg,
                    border: `0.25mm solid ${innerBorder}`,
                    borderRadius: '999px',
                    padding: '0.9mm 3.0mm',
                  }}
                >
                  {series.label}
                </div>
              )}
            </div>

            {/* Middle: high-contrast main quote/reflection */}
            <div className="flex-1 flex items-center justify-center w-full px-1 overflow-hidden">
              <p
                className="text-center font-medium m-0"
                style={{
                  fontSize: `${isChain ? geometry.bodyFontPt - 0.2 : geometry.bodyFontPt}pt`,
                  lineHeight: 1.42,
                  color: bodyInk,
                  fontFamily: isChain ? 'var(--font-serif)' : 'var(--font-sans)',
                  fontWeight: isChain ? 700 : 500,
                  textWrap: 'balance',
                }}
              >
                {card.frontText}
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Back header */}
            <div className="w-full shrink-0 text-center">
              {isChain ? (
                <div
                  className="font-bold leading-snug pb-1"
                  style={{
                    fontSize: `${geometry.headerPt + 0.1}pt`,
                    color: accentText,
                    fontFamily: 'var(--font-serif)',
                    borderBottom: `0.25mm solid ${innerBorder}`,
                  }}
                >
                  {series.backHeaderTitle}
                </div>
              ) : (
                <div
                  className="inline-block font-bold leading-tight whitespace-pre-line pb-1"
                  style={{
                    fontSize: `${geometry.headerPt}pt`,
                    color: accentText,
                    fontFamily: 'var(--font-serif)',
                    borderBottom: `0.25mm solid ${innerBorder}`,
                    paddingLeft: '3mm',
                    paddingRight: '3mm',
                  }}
                >
                  {series.backHeaderTitle}
                </div>
              )}
            </div>

            {/* Back body */}
            {isChain && card.chainBack ? (
              <div
                className="flex-1 flex flex-col items-center justify-center w-full text-center overflow-hidden"
                style={{
                  gap: '1.6mm',
                  color: bodyInk,
                  fontSize: `${geometry.chainBackPt}pt`,
                  lineHeight: 1.38,
                }}
              >
                <p className="m-0 font-medium" style={{ textWrap: 'balance' }}>
                  {card.chainBack.intro}
                </p>
                <p
                  className="m-0 font-bold"
                  style={{ color: accentText, fontSize: `${geometry.chainBackPt + 0.6}pt` }}
                >
                  {card.chainBack.taskHeading}
                </p>
                <p className="m-0 font-medium" style={{ textWrap: 'balance' }}>
                  {card.chainBack.taskBody}
                </p>
                <p
                  className="m-0 italic font-medium"
                  style={{
                    fontSize: `${geometry.chainBackPt - 0.9}pt`,
                    color: isBW ? '#222222' : '#3F3A36',
                  }}
                >
                  {card.chainBack.note}
                </p>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center w-full px-1 overflow-hidden">
                <p
                  className="text-center font-medium m-0"
                  style={{
                    fontSize: `${geometry.bodyFontPt}pt`,
                    lineHeight: 1.46,
                    color: bodyInk,
                    textWrap: 'balance',
                  }}
                >
                  {card.backText}
                </p>
              </div>
            )}
          </>
        )}

        {/* Bottom card number with crisp flanking rules */}
        <div
          className="w-full flex items-center justify-center shrink-0"
          style={{ gap: '2.5mm', marginTop: '0.8mm' }}
        >
          <span
            className="block"
            style={{
              width: '12mm',
              height: '0.28mm',
              backgroundColor: ruleHex,
            }}
          />
          <span
            className="font-bold tabular-nums leading-none"
            style={{
              fontSize: `${geometry.numPt}pt`,
              color: bodyInk,
            }}
          >
            {card.id}
          </span>
          <span
            className="block"
            style={{
              width: '12mm',
              height: '0.28mm',
              backgroundColor: ruleHex,
            }}
          />
        </div>
      </div>
    </div>
  );
}
