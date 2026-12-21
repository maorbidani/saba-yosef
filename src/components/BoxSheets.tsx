import { useEffect, useRef, useState } from 'react';
import { FileDown, Image as ImageIcon, Printer } from 'lucide-react';
import { BoxGeometry, PrintConfig, SheetGeometry } from '../lib/layout';
import {
  downloadFlattenedPdf,
  downloadSingleSheetJpg,
  renderSleeveSheetCanvas,
  renderTraySheetCanvas,
} from '../lib/sheetRenderer';

const MM_TO_PX = 96 / 25.4;

function cmLabel(mm: number): string {
  return `${(mm / 10).toFixed(1)} ס״מ`;
}

interface TraySheetProps {
  box: BoxGeometry;
  config: PrintConfig;
  scale?: number;
  isPrintMode?: boolean;
}

export function TraySheet({ box, config, scale = 1, isPrintMode = false }: TraySheetProps) {
  const isBW = config.colorMode === 'bw';
  const baseBg = isBW ? '#FFFFFF' : '#F4F1E8';
  const wallBg = isBW ? '#FFFFFF' : '#F8F6F0';
  const tabBg = isBW ? '#F3F3F3' : '#ECF1EC';
  const cutStroke = '#1C1917';
  const foldStroke = isBW ? '#444444' : '#5E584F';
  const ink = '#1C1917';
  const muted = isBW ? '#333333' : '#4E4A44';

  const sheetInner = (
    <div
      dir="ltr"
      className={isPrintMode ? 'print-sheet' : 'relative bg-white overflow-hidden'}
      style={{
        width: '210mm',
        height: '297mm',
        position: 'relative',
        backgroundColor: '#FFFFFF',
        boxSizing: 'border-box',
      }}
    >
      {/* Page header */}
      <div
        dir="rtl"
        className="w-full text-center"
        style={{
          position: 'absolute',
          top: '13mm',
          left: 0,
          right: 0,
          paddingLeft: '12mm',
          paddingRight: '12mm',
        }}
      >
        <h3
          className="font-editorial font-bold m-0"
          style={{ fontSize: '15pt', color: ink, lineHeight: 1.2 }}
        >
          עמוד 1 מתוך 2: המגירה הפנימית
        </h3>
        <p
          className="m-0 tabular-nums"
          style={{ fontSize: '8.5pt', color: muted, marginTop: '1.8mm' }}
        >
          מידות חיצוניות של הפריסה: {cmLabel(box.trayTotalW)} × {cmLabel(box.trayTotalH)} · בסיס:{' '}
          {cmLabel(box.baseW)} × {cmLabel(box.baseH)} · גובה דפנות: {cmLabel(box.wallH)}
        </p>
        <p
          className="m-0 tabular-nums"
          style={{ fontSize: '7.8pt', color: isBW ? '#333333' : '#6E4700', marginTop: '1mm', fontWeight: 600 }}
        >
          מותאם לקלפים בגודל {box.cardW} × {box.cardH} מ״מ (כולל מרווח החלקה נוח של 3 מ״מ)
        </p>
      </div>

      {/* Centered flat-pattern wrapper */}
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -48%)',
        }}
      >
        {/* Width dimension label above pattern */}
        <div
          dir="rtl"
          className="text-center font-semibold tabular-nums"
          style={{ fontSize: '8.5pt', color: ink, marginBottom: '3.5mm' }}
        >
          סה״כ רוחב פריסה: {cmLabel(box.trayTotalW)}
        </div>

        <div className="relative flex items-center">
          {/* Height dimension label rotated on left side */}
          <div
            dir="rtl"
            className="font-semibold tabular-nums whitespace-nowrap"
            style={{
              position: 'absolute',
              right: 'calc(100% + 5mm)',
              top: '50%',
              transform: 'translateY(-50%) rotate(-90deg)',
              transformOrigin: 'center center',
              fontSize: '8.5pt',
              color: ink,
            }}
          >
            סה״כ גובה פריסה: {cmLabel(box.trayTotalH)}
          </div>

          {/* 3×3 tray dieline grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${box.wallH}mm ${box.baseW}mm ${box.wallH}mm`,
              gridTemplateRows: `${box.wallH}mm ${box.baseH}mm ${box.wallH}mm`,
              border: `0.45mm solid ${cutStroke}`,
              boxSizing: 'border-box',
              backgroundColor: '#FFFFFF',
            }}
          >
            {/* Row 1, Col 1: Top-left glue tab */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center font-medium"
              style={{
                backgroundColor: tabBg,
                borderRight: `0.35mm dashed ${foldStroke}`,
                borderBottom: `0.35mm dashed ${foldStroke}`,
                fontSize: '7.5pt',
                lineHeight: 1.25,
                color: muted,
              }}
            >
              לשונית
              <br />
              הדבקה
            </div>

            {/* Row 1, Col 2: Top wall */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center font-medium tabular-nums"
              style={{
                backgroundColor: wallBg,
                borderBottom: `0.35mm dashed ${foldStroke}`,
                fontSize: '7.8pt',
                color: ink,
              }}
            >
              דופן עליונה ({(box.baseW / 10).toFixed(1)} × {(box.wallH / 10).toFixed(1)} ס״מ)
            </div>

            {/* Row 1, Col 3: Top-right glue tab */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center font-medium"
              style={{
                backgroundColor: tabBg,
                borderLeft: `0.35mm dashed ${foldStroke}`,
                borderBottom: `0.35mm dashed ${foldStroke}`,
                fontSize: '7.5pt',
                lineHeight: 1.25,
                color: muted,
              }}
            >
              לשונית
              <br />
              הדבקה
            </div>

            {/* Row 2, Col 1: Left wall */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center overflow-hidden"
              style={{
                backgroundColor: wallBg,
                borderRight: `0.35mm dashed ${foldStroke}`,
              }}
            >
              <span
                className="font-medium tabular-nums whitespace-nowrap"
                style={{
                  display: 'inline-block',
                  transform: 'rotate(-90deg)',
                  fontSize: '7.6pt',
                  color: ink,
                }}
              >
                דופן שמאל ({(box.baseH / 10).toFixed(1)} × {(box.wallH / 10).toFixed(1)} ס״מ)
              </span>
            </div>

            {/* Row 2, Col 2: Base of tray */}
            <div
              dir="rtl"
              className="relative flex items-center justify-center box-border"
              style={{
                backgroundColor: baseBg,
                padding: '3.5mm',
              }}
            >
              {/* Inner dashed rectangle indicating exact card footprint */}
              <div
                className="w-full h-full flex flex-col items-center justify-center text-center box-border"
                style={{
                  border: `0.3mm dashed ${isBW ? '#666666' : '#8A8275'}`,
                  borderRadius: '1.5mm',
                  padding: '2mm',
                }}
              >
                <span className="font-bold" style={{ fontSize: '9.2pt', color: ink }}>
                  בסיס המגירה
                </span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ fontSize: '8.5pt', color: ink, marginTop: '0.8mm' }}
                >
                  {(box.baseW / 10).toFixed(1)} × {(box.baseH / 10).toFixed(1)} ס״מ
                </span>
                <span
                  style={{
                    display: 'block',
                    width: '8mm',
                    height: '0.25mm',
                    backgroundColor: isBW ? '#555555' : '#8A8275',
                    margin: '2mm 0',
                  }}
                />
                <span className="font-medium" style={{ fontSize: '8pt', color: muted }}>
                  כאן מניחים את 42 הקלפים
                </span>
                <span
                  className="tabular-nums"
                  style={{ fontSize: '6.8pt', color: muted, marginTop: '0.6mm' }}
                >
                  (גודל קלף: {box.cardW}×{box.cardH} מ״מ)
                </span>
              </div>
            </div>

            {/* Row 2, Col 3: Right wall */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center overflow-hidden"
              style={{
                backgroundColor: wallBg,
                borderLeft: `0.35mm dashed ${foldStroke}`,
              }}
            >
              <span
                className="font-medium tabular-nums whitespace-nowrap"
                style={{
                  display: 'inline-block',
                  transform: 'rotate(90deg)',
                  fontSize: '7.6pt',
                  color: ink,
                }}
              >
                דופן ימין ({(box.baseH / 10).toFixed(1)} × {(box.wallH / 10).toFixed(1)} ס״מ)
              </span>
            </div>

            {/* Row 3, Col 1: Bottom-left glue tab */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center font-medium"
              style={{
                backgroundColor: tabBg,
                borderRight: `0.35mm dashed ${foldStroke}`,
                borderTop: `0.35mm dashed ${foldStroke}`,
                fontSize: '7.5pt',
                lineHeight: 1.25,
                color: muted,
              }}
            >
              לשונית
              <br />
              הדבקה
            </div>

            {/* Row 3, Col 2: Bottom wall */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center font-medium tabular-nums"
              style={{
                backgroundColor: wallBg,
                borderTop: `0.35mm dashed ${foldStroke}`,
                fontSize: '7.8pt',
                color: ink,
              }}
            >
              דופן תחתונה ({(box.baseW / 10).toFixed(1)} × {(box.wallH / 10).toFixed(1)} ס״מ)
            </div>

            {/* Row 3, Col 3: Bottom-right glue tab */}
            <div
              dir="rtl"
              className="flex items-center justify-center text-center font-medium"
              style={{
                backgroundColor: tabBg,
                borderLeft: `0.35mm dashed ${foldStroke}`,
                borderTop: `0.35mm dashed ${foldStroke}`,
                fontSize: '7.5pt',
                lineHeight: 1.25,
                color: muted,
              }}
            >
              לשונית
              <br />
              הדבקה
            </div>
          </div>
        </div>

        {/* Helpful tiny folding note beneath the tray */}
        <p
          dir="rtl"
          className="text-center m-0"
          style={{ fontSize: '7.8pt', color: muted, marginTop: '7mm', lineHeight: 1.5 }}
        >
          הוראות קצרות: גזרו סביב הקו השחור החיצוני בלבד · קפלו את ארבע הדפנות כלפי מעלה לאורך הקווים
          המקווקווים · מרחו דבק על 4 הלשוניות והדביקו אותן בצמוד לחלק הפנימי של הדופן העליונה והתחתונה.
        </p>
      </div>

      {/* Bottom cut/fold legend */}
      <div
        dir="rtl"
        className="w-full flex items-center justify-center gap-6"
        style={{
          position: 'absolute',
          bottom: '10mm',
          left: '16mm',
          right: '16mm',
          borderTop: '0.25mm solid #C8C1B4',
          paddingTop: '3mm',
          fontSize: '8.2pt',
          color: ink,
        }}
      >
        <span className="inline-flex items-center gap-2">
          <span
            style={{ display: 'inline-block', width: '9mm', height: '0.5mm', backgroundColor: cutStroke }}
          />
          קו רציף: חיתוך
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            style={{
              display: 'inline-block',
              width: '9mm',
              borderTop: `0.45mm dashed ${foldStroke}`,
            }}
          />
          קו מקווקו: קיפול
        </span>
      </div>
    </div>
  );

  if (isPrintMode) return sheetInner;

  return (
    <div
      dir="ltr"
      className="relative mx-auto overflow-hidden bg-white border border-stone-300 shadow-[0_6px_28px_rgba(28,25,23,0.08)]"
      style={{
        width: `${210 * scale}mm`,
        height: `${297 * scale}mm`,
      }}
    >
      <div
        style={{
          width: '210mm',
          height: '297mm',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {sheetInner}
      </div>
    </div>
  );
}

interface SleeveSheetProps {
  box: BoxGeometry;
  config: PrintConfig;
  scale?: number;
  isPrintMode?: boolean;
}

export function SleeveSheet({ box, config, scale = 1, isPrintMode = false }: SleeveSheetProps) {
  const isBW = config.colorMode === 'bw';
  const sleeveOlive = isBW ? '#1C1917' : '#2E4032';
  const goldAccent = isBW ? '#111111' : '#7A5200';
  const panelBg = isBW ? '#FFFFFF' : '#FCFBF8';
  const innerBorder = isBW ? '#555555' : '#8A8275';
  const cutStroke = '#1C1917';
  const foldStroke = isBW ? '#444444' : '#6E685F';
  const ink = '#111111';
  const muted = isBW ? '#333333' : '#57534E';

  // Position sleeve centered horizontally, slightly below compact header with safe bottom margin for legend
  const availableTopMm = 17.5;

  const sheetInner = (
    <div
      dir="ltr"
      className={isPrintMode ? 'print-sheet' : 'relative bg-white overflow-hidden'}
      style={{
        width: '210mm',
        height: '297mm',
        position: 'relative',
        backgroundColor: '#FFFFFF',
        boxSizing: 'border-box',
      }}
    >
      {/* Compact top title inside safe margin (never overlaps sleeve!) */}
      <div
        dir="rtl"
        className="w-full text-center"
        style={{
          position: 'absolute',
          top: '4.5mm',
          left: 0,
          right: 0,
        }}
      >
        <h3
          className="font-editorial font-bold m-0 tabular-nums"
          style={{ fontSize: '13.5pt', color: ink, lineHeight: 1.15 }}
        >
          עמוד 2 מתוך 2: השרוול החיצוני (רוחב {cmLabel(box.sleeveW)})
        </h3>
        <p
          className="m-0 tabular-nums"
          style={{ fontSize: '7.8pt', color: muted, marginTop: '0.9mm' }}
        >
          סה״כ אורך הפריסה: {cmLabel(box.sleeveTotalH)} (5 מקטעים ברצף) · עוטף את המגירה הפנימית
        </p>
      </div>

      {/* Exact millimeter outer sleeve dieline centered horizontally */}
      <div
        dir="ltr"
        style={{
          position: 'absolute',
          top: `${availableTopMm}mm`,
          left: '50%',
          transform: 'translateX(-50%)',
          width: `${box.sleeveW}mm`,
          height: `${box.sleeveTotalH}mm`,
          border: `0.45mm solid ${cutStroke}`,
          boxSizing: 'border-box',
          backgroundColor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* 1. Front cover panel */}
        <div
          dir="rtl"
          className="relative box-border overflow-hidden"
          style={{
            height: `${box.sleeveFrontH}mm`,
            width: '100%',
            backgroundColor: panelBg,
            borderBottom: `0.35mm dashed ${foldStroke}`,
            padding: '2.2mm',
            flexShrink: 0,
          }}
        >
          <div
            className="w-full h-full box-border flex flex-col items-center justify-between"
            style={{
              border: `0.4mm solid ${sleeveOlive}`,
              borderRadius: '1.2mm',
              padding: '3.2mm 3.5mm 3.2mm 3.5mm',
            }}
          >
            {/* Circular portrait framed inside bronze ring */}
            <div
              className="rounded-full overflow-hidden shrink-0 box-border"
              style={{
                width: `${box.sleeveW >= 67 ? 38 : 34}mm`,
                height: `${box.sleeveW >= 67 ? 38 : 34}mm`,
                border: `0.95mm solid ${goldAccent}`,
                padding: '0.6mm',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-stone-100">
                <img
                  src="/assets/photos/box_cover.jpg"
                  alt="סבא יוסף הלל ז״ל"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${isBW ? 'portrait-bw' : ''}`}
                  style={{ objectPosition: '50% 24%' }}
                />
              </div>
            </div>

            <div className="text-center space-y-1.5">
              <div
                className="font-editorial font-bold leading-tight"
                style={{ fontSize: '12.5pt', color: ink }}
              >
                ערכת קלפי השראה ומעשה
              </div>
              <div
                className="mx-auto"
                style={{ width: '16mm', height: '0.35mm', backgroundColor: goldAccent }}
              />
              <div
                className="font-semibold"
                style={{ fontSize: '9.5pt', color: isBW ? '#222222' : '#4A3728' }}
              >
                לזכרו של סבא יוסף הלל ז״ל
              </div>
            </div>
          </div>
        </div>

        {/* 2. Right side spine panel */}
        <div
          dir="rtl"
          className="relative flex items-center justify-center text-center box-border"
          style={{
            height: `${box.sleeveSideH}mm`,
            width: '100%',
            backgroundColor: sleeveOlive,
            borderBottom: `0.35mm dashed ${isBW ? '#AAAAAA' : '#C8C1B4'}`,
            flexShrink: 0,
            padding: '2mm 4mm',
          }}
        >
          <span
            className="font-editorial font-bold leading-snug text-white"
            style={{ fontSize: '10.2pt', textWrap: 'balance' }}
          >
            42 קלפים של חסד,
            <br />
            שלווה ואמונה
          </span>
        </div>

        {/* 3. Back cover panel */}
        <div
          dir="rtl"
          className="relative box-border overflow-hidden"
          style={{
            height: `${box.sleeveBackH}mm`,
            width: '100%',
            backgroundColor: panelBg,
            borderBottom: `0.35mm dashed ${foldStroke}`,
            padding: '2.2mm',
            flexShrink: 0,
          }}
        >
          <div
            className="w-full h-full box-border flex flex-col items-center justify-center text-center"
            style={{
              border: `0.4mm solid ${innerBorder}`,
              borderRadius: '1.2mm',
              padding: '4mm 4.5mm',
              gap: '2.6mm',
              transform: config.rotateSleeveBack ? 'rotate(180deg)' : 'none',
              transformOrigin: 'center center',
            }}
          >
            <div
              className="font-editorial font-bold"
              style={{ fontSize: '11.5pt', color: ink }}
            >
              שרשרת של טוב בעולם
            </div>
            <p
              className="m-0 font-medium"
              style={{ fontSize: '8.7pt', lineHeight: 1.5, color: ink, textWrap: 'balance' }}
            >
              בכל יום שלפו קלף, קראו זיכרון מדרכו של סבא יוסף הלל ז״ל, וצאו לעשות מעשה טוב
              בעולם.
            </p>
            <p
              className="m-0 font-medium"
              style={{ fontSize: '8.5pt', lineHeight: 1.48, color: isBW ? '#222222' : '#3F3A36', textWrap: 'balance' }}
            >
              הערכה כוללת 6 קלפי נדידה מיוחדים – אל תשברו את הגלגל, העבירו את הטוב הלאה!
            </p>
            <div
              className="font-editorial font-bold"
              style={{ fontSize: '9.8pt', color: goldAccent, letterSpacing: '0.06em', marginTop: '0.8mm' }}
            >
              ת.נ.צ.ב.ה
            </div>
          </div>
        </div>

        {/* 4. Left side spine panel */}
        <div
          dir="rtl"
          className="relative flex items-center justify-center text-center box-border"
          style={{
            height: `${box.sleeveSideH}mm`,
            width: '100%',
            backgroundColor: sleeveOlive,
            borderBottom: `0.35mm dashed ${isBW ? '#AAAAAA' : '#C8C1B4'}`,
            flexShrink: 0,
            padding: '2mm 4mm',
          }}
        >
          <span
            className="font-editorial font-bold leading-snug text-white"
            style={{ fontSize: '10.2pt', textWrap: 'balance' }}
          >
            לעילוי נשמת
            <br />
            סבא יוסף הלל ז״ל
          </span>
        </div>

        {/* 5. Hidden glue flap */}
        <div
          dir="rtl"
          className="flex items-center justify-center text-center box-border font-medium tabular-nums"
          style={{
            height: `${box.sleeveGlueH}mm`,
            width: '100%',
            backgroundColor: isBW ? '#F4F4F4' : '#ECEAE4',
            fontSize: '7.8pt',
            color: muted,
            flexShrink: 0,
          }}
        >
          לשונית הדבקה נסתרת ({(box.sleeveGlueH / 10).toFixed(1)} ס״מ)
        </div>
      </div>

      {/* Side measurement annotations (placed cleanly OUTSIDE the sleeve in the wide side margins!) */}
      <div
        aria-hidden="true"
        dir="rtl"
        className="pointer-events-none tabular-nums"
        style={{
          position: 'absolute',
          top: `${availableTopMm}mm`,
          left: 'calc(50% + ' + (box.sleeveW / 2 + 4) + 'mm)',
          width: '54mm',
          display: 'flex',
          flexDirection: 'column',
          fontSize: '7.2pt',
          color: muted,
          textAlign: 'right',
        }}
      >
        <div style={{ height: `${box.sleeveFrontH}mm` }} className="flex items-center">
          ← חזית: {cmLabel(box.sleeveFrontH)}
        </div>
        <div style={{ height: `${box.sleeveSideH}mm` }} className="flex items-center">
          ← צד ימין: {cmLabel(box.sleeveSideH)}
        </div>
        <div style={{ height: `${box.sleeveBackH}mm` }} className="flex items-center">
          ← גב{config.rotateSleeveBack ? ' (הפוך לקיפול)' : ''}: {cmLabel(box.sleeveBackH)}
        </div>
        <div style={{ height: `${box.sleeveSideH}mm` }} className="flex items-center">
          ← צד שמאל: {cmLabel(box.sleeveSideH)}
        </div>
        <div style={{ height: `${box.sleeveGlueH}mm` }} className="flex items-center">
          ← הדבקה: {cmLabel(box.sleeveGlueH)}
        </div>
      </div>

      {/* Compact cut/fold legend safely inside bottom margin */}
      <div
        dir="rtl"
        className="w-full flex items-center justify-center gap-6"
        style={{
          position: 'absolute',
          bottom: '4.5mm',
          left: '18mm',
          right: '18mm',
          borderTop: '0.25mm solid #C8C1B4',
          paddingTop: '1.8mm',
          fontSize: '7.8pt',
          color: ink,
        }}
      >
        <span className="inline-flex items-center gap-2">
          <span
            style={{ display: 'inline-block', width: '8mm', height: '0.5mm', backgroundColor: cutStroke }}
          />
          קו רציף: חיתוך
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            style={{
              display: 'inline-block',
              width: '8mm',
              borderTop: `0.45mm dashed ${foldStroke}`,
            }}
          />
          קו מקווקו: קיפול
        </span>
      </div>
    </div>
  );

  if (isPrintMode) return sheetInner;

  return (
    <div
      dir="ltr"
      className="relative mx-auto overflow-hidden bg-white border border-stone-300 shadow-[0_6px_28px_rgba(28,25,23,0.08)]"
      style={{
        width: `${210 * scale}mm`,
        height: `${297 * scale}mm`,
      }}
    >
      <div
        style={{
          width: '210mm',
          height: '297mm',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {sheetInner}
      </div>
    </div>
  );
}

interface BoxWorkspaceProps {
  box: BoxGeometry;
  geometry: SheetGeometry;
  config: PrintConfig;
  onUpdateConfig: (patch: Partial<PrintConfig>) => void;
  onPrintBox: () => void;
  onPrintAll: () => void;
}

export function BoxWorkspace({
  box,
  geometry,
  config,
  onUpdateConfig,
  onPrintBox,
  onPrintAll,
}: BoxWorkspaceProps) {
  const [previewScale, setPreviewScale] = useState<number>(0.56);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const computeScale = () => {
      const width = el.clientWidth;
      if (!width) return;
      const isTwoColumn = width >= 760;
      const gapPx = isTwoColumn ? 28 : 0;
      const availPerSheet = isTwoColumn ? (width - gapPx) / 2 : width;
      const sheetPxAt1 = 210 * MM_TO_PX;
      setPreviewScale(Math.max(0.32, Math.min(0.64, availPerSheet / sheetPxAt1)));
    };

    computeScale();
    const ro = new ResizeObserver(computeScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleDownloadBoxPdf = async () => {
    setExportError(null);
    setBusyKey('pdf');
    try {
      setExportStatus('מכין PDF לקופסה (0/2)...');
      await downloadFlattenedPdf(
        [
          { filename: 'saba-yosef-box-1-tray.jpg', render: () => renderTraySheetCanvas(box, config) },
          { filename: 'saba-yosef-box-2-sleeve.jpg', render: () => renderSleeveSheetCanvas(box, config) },
        ],
        'saba-yosef-hallel-box-a4.pdf',
        (done, total) => setExportStatus(`מכין PDF לקופסה (${done}/${total})...`)
      );
      setExportStatus('קובץ ה-PDF של הקופסה ירד בהצלחה — מותאם להדפסה נקייה במדפסות HP ואנדרואיד.');
    } catch {
      setExportError('לא הצלחנו ליצור PDF לקופסה. נסה להוריד את שתי התמונות בנפרד (JPG).');
      setExportStatus(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadBoxSingle = async (kind: 'tray' | 'sleeve') => {
    setExportError(null);
    setBusyKey(kind);
    try {
      setExportStatus(kind === 'tray' ? 'מייצא תמונת מגירה...' : 'מייצא תמונת שרוול...');
      await downloadSingleSheetJpg({
        filename: kind === 'tray' ? 'saba-yosef-box-1-tray.jpg' : 'saba-yosef-box-2-sleeve.jpg',
        render: () =>
          kind === 'tray'
            ? renderTraySheetCanvas(box, config)
            : renderSleeveSheetCanvas(box, config),
      });
      setExportStatus(
        kind === 'tray'
          ? 'תמונת המגירה ירדה — מוכנה להדפסה מהגלריה או מ-HP Smart.'
          : 'תמונת השרוול ירדה — מוכנה להדפסה מהגלריה או מ-HP Smart.'
      );
    } catch {
      setExportError('שגיאה בהורדת התמונה.');
      setExportStatus(null);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section
      id="box"
      className="max-w-6xl mx-auto px-5 md:px-8 py-12 border-b border-[#DCD6CA]"
    >
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#7A5200] mb-1 tabular-nums">
              קופסת גפרורים תואמת · 2 עמודי A4 · מותאם אוטומטית לקלפים {geometry.cardW}×{geometry.cardH} מ״מ
            </p>
            <h2 className="text-2xl md:text-3xl font-editorial font-bold text-stone-900 leading-tight">
              פריסת קופסה ושרוול חיצוני מותאמים לגודל הקלפים
            </h2>
            <p className="text-sm text-stone-700 mt-1.5 max-w-2xl">
              הקופסה המקורית התאימה לקלפים הקטנים (6.5 ס״מ). הגרסה הזו מחושבת מחדש כך ש־42 הקלפים
              הגדולים והברורים יחליקו בקלות לתוך המגירה, עם תמונת השער המקורית של סבא יוסף הלל ז״ל
              בחדות גבוהה וללא חפיפות טקסט.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={handleDownloadBoxPdf}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2E4032] hover:bg-[#1F2E22] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4" />
            {busyKey === 'pdf' ? 'מייצא PDF...' : 'הורד PDF לקופסה תואם HP (2 עמודים)'}
          </button>
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={onPrintBox}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            הדפס קופסה ישירות
          </button>
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={onPrintAll}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            הדפס הכל (14 עמודים)
          </button>
        </div>

        {exportStatus && (
          <p className="text-xs font-medium text-[#1F3B2C] m-0 tabular-nums">{exportStatus}</p>
        )}
        {exportError && (
          <p className="text-xs font-medium text-[#991B1B] m-0">{exportError}</p>
        )}
      </div>

      {/* Controls + live computed measurements */}
      <div className="bg-white border border-[#DCD6CA] rounded-md p-4 md:p-5 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5">
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-1.5">
              גובה דפנות המגירה (לפי עובי הנייר)
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F1EA] rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ boxWallHeight: 26 })}
                className={`py-1.5 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.boxWallHeight === 26
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                2.6 ס״מ (בריסטול עבה / למינציה)
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ boxWallHeight: 20 })}
                className={`py-1.5 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.boxWallHeight === 20
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                2.0 ס״מ (בריסטול 200 גרם)
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-1.5">
              כיוון גב האריזה (לקיפול)
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F1EA] rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ rotateSleeveBack: true })}
                className={`py-1.5 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.rotateSleeveBack
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                הפוך על הדף (ישר באריזה)
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ rotateSleeveBack: false })}
                className={`py-1.5 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  !config.rotateSleeveBack
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                ישר על הדף
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-xs tabular-nums border-t lg:border-t-0 lg:border-r border-stone-200 pt-3 lg:pt-0 lg:pr-6">
          <div>
            <span className="block text-stone-500">בסיס המגירה</span>
            <span className="font-bold text-stone-900">
              {(box.baseW / 10).toFixed(1)} × {(box.baseH / 10).toFixed(1)} ס״מ
            </span>
          </div>
          <div>
            <span className="block text-stone-500">פריסת מגירה</span>
            <span className="font-bold text-stone-900">
              {(box.trayTotalW / 10).toFixed(1)} × {(box.trayTotalH / 10).toFixed(1)} ס״מ
            </span>
          </div>
          <div>
            <span className="block text-stone-500">רוחב שרוול</span>
            <span className="font-bold text-stone-900">{cmLabel(box.sleeveW)}</span>
          </div>
          <div>
            <span className="block text-stone-500">אורך שרוול</span>
            <span className="font-bold text-stone-900">{cmLabel(box.sleeveTotalH)}</span>
          </div>
        </div>
      </div>

      {/* Side-by-side preview of Tray + Sleeve */}
      <div ref={stageRef} className="grid grid-cols-1 md:grid-cols-2 gap-7 items-start">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-stone-700 px-0.5 tabular-nums">
            <span className="font-semibold">עמוד 1 — המגירה הפנימית</span>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => handleDownloadBoxSingle('tray')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-stone-300 text-stone-800 hover:bg-stone-50 disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {busyKey === 'tray' ? 'מייצא...' : 'הורד JPG'}
            </button>
          </div>
          <TraySheet box={box} config={config} scale={previewScale} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-stone-700 px-0.5 tabular-nums">
            <span className="font-semibold">עמוד 2 — השרוול החיצוני</span>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => handleDownloadBoxSingle('sleeve')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-stone-300 text-stone-800 hover:bg-stone-50 disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {busyKey === 'sleeve' ? 'מייצא...' : 'הורד JPG'}
            </button>
          </div>
          <SleeveSheet box={box} config={config} scale={previewScale} />
        </div>
      </div>

      <p className="text-xs text-stone-600 mt-5 leading-relaxed">
        הערה להדפסת הקופסה: הקופסה היא <strong>חד־צדדית</strong> (מומלץ על בריסטול 250–300 גרם) ב־100%
        קנה מידה, ללא שוליים, עם גרפיקת רקע מופעלת. המידות מחושבות אוטומטית לפי גודל הקלפים שבחרת למעלה
        ({config.cardSize === 'large' ? 'גדול 92×64 מ״מ' : 'בינוני 85×60 מ״מ'}).
      </p>
    </section>
  );
}
