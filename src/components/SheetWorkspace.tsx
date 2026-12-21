import { useEffect, useRef, useState } from 'react';
import { Eye, Layers, Printer, RotateCcw } from 'lucide-react';
import { PrintConfig, SheetGeometry, SheetPair } from '../lib/layout';
import { A4Sheet } from './A4Sheet';

interface SheetWorkspaceProps {
  pairs: SheetPair[];
  config: PrintConfig;
  geometry: SheetGeometry;
  onUpdateConfig: (patch: Partial<PrintConfig>) => void;
  onResetConfig: () => void;
  onPrint: () => void;
}

const MM_TO_PX = 96 / 25.4;

export function SheetWorkspace({
  pairs,
  config,
  geometry,
  onUpdateConfig,
  onResetConfig,
  onPrint,
}: SheetWorkspaceProps) {
  const [activeSheet, setActiveSheet] = useState<number>(0);
  const [showAllSheets, setShowAllSheets] = useState<boolean>(false);
  const [showOverlay, setShowOverlay] = useState<boolean>(false);
  const [previewScale, setPreviewScale] = useState<number>(0.58);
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
      const raw = availPerSheet / sheetPxAt1;
      setPreviewScale(Math.max(0.32, Math.min(0.68, raw)));
    };

    computeScale();
    const ro = new ResizeObserver(computeScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visiblePairs = showAllSheets ? pairs : [pairs[activeSheet] ?? pairs[0]];

  return (
    <section
      id="sheets"
      className="max-w-6xl mx-auto px-5 md:px-8 py-12 border-b border-[#DCD6CA]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#7A5200] mb-1 tabular-nums">
            6 גיליונות דו־צדדיים · 12 עמודי A4 · מידות קלף {geometry.cardW}×{geometry.cardH} מ״מ
          </p>
          <h2 className="text-2xl md:text-3xl font-editorial font-bold text-stone-900 leading-tight">
            תצוגה מקדימה להדפסה דו־צדדית
          </h2>
        </div>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7A5200] hover:bg-[#5E3F00] rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Printer className="w-4 h-4" />
          הדפס או שמור PDF (12 עמודים)
        </button>
      </div>

      {/* Print Settings Toolbar */}
      <div className="bg-white border border-[#DCD6CA] rounded-md p-4 md:p-5 mb-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card size */}
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-1.5">גודל קלף</span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F1EA] rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ cardSize: 'large' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.cardSize === 'large'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                גדול 92×64
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ cardSize: 'classic' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.cardSize === 'classic'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                בינוני 85×60
              </button>
            </div>
          </div>

          {/* Flip mode */}
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-1.5">
              היפוך בהדפסה דו־צדדית
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F1EA] rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ flipMode: 'long' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.flipMode === 'long'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                צלע ארוכה
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ flipMode: 'short' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.flipMode === 'short'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                צלע קצרה
              </button>
            </div>
          </div>

          {/* Color mode */}
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-1.5">סגנון צבע ודיו</span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F1EA] rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ colorMode: 'color' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.colorMode === 'color'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                צבעוני כהה
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ colorMode: 'bw' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.colorMode === 'bw'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                שחור־לבן חד
              </button>
            </div>
          </div>

          {/* Text size */}
          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-1.5">גודל גופן</span>
            <div className="flex items-center gap-1 p-1 bg-[#F4F1EA] rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ textScale: 'clear' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.textScale === 'clear'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                ברור ({geometry.bodyFontPt.toFixed(1)}pt)
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ textScale: 'xlarge' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  config.textScale === 'xlarge'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                גדול במיוחד
              </button>
            </div>
          </div>
        </div>

        {/* Fine-grain print toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-200/80">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-stone-800">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.showCropMarks}
                onChange={(e) => onUpdateConfig({ showCropMarks: e.target.checked })}
                className="w-4 h-4 accent-[#7A5200]"
              />
              סימני חיתוך בפינות
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.showPortrait}
                onChange={(e) => onUpdateConfig({ showPortrait: e.target.checked })}
                className="w-4 h-4 accent-[#7A5200]"
              />
              תמונות דיוקן
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.paperSurface === 'cream'}
                onChange={(e) =>
                  onUpdateConfig({ paperSurface: e.target.checked ? 'cream' : 'white' })
                }
                disabled={config.colorMode === 'bw'}
                className="w-4 h-4 accent-[#7A5200] disabled:opacity-40"
              />
              רקע שמנת עדין (מומלץ להשאיר לבן להדפסה חדה)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.showFooterNote}
                onChange={(e) => onUpdateConfig({ showFooterNote: e.target.checked })}
                className="w-4 h-4 accent-[#7A5200]"
              />
              כותרת תחתונה לעמוד
            </label>
          </div>

          <button
            type="button"
            onClick={onResetConfig}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-950 hover:bg-stone-100 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            הגדרות מומלצות
          </button>
        </div>
      </div>

      {/* Sheet selector + X-ray verification toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6DC] rounded-md">
          {pairs.map((pair, idx) => {
            const active = !showAllSheets && activeSheet === idx;
            return (
              <button
                key={pair.sheetIndex}
                type="button"
                onClick={() => {
                  setShowAllSheets(false);
                  setActiveSheet(idx);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                דף {idx + 1} ({pair.rangeStart}–{pair.rangeEnd})
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowAllSheets((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              showAllSheets
                ? 'bg-[#1C1917] text-white'
                : 'text-stone-700 hover:text-stone-950'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            כל 6 הדפים
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowOverlay((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border rounded-md transition-colors whitespace-nowrap shrink-0 ${
            showOverlay
              ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
              : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          {showOverlay ? 'הסתר בדיקת חפיפה' : 'בדוק חפיפה דו־צדדית'}
        </button>
      </div>

      {showOverlay && (
        <p className="text-xs text-[#991B1B] font-medium mb-4">
          מצב בדיקת חפיפה פעיל: המסגרות האדומות המנוקדות מציגות היכן נוחת הגב מאחורי כל קלף לאחר
          הפיכת הדף ({config.flipMode === 'long' ? 'היפוך בצלע הארוכה' : 'היפוך בצלע הקצרה'}). כל
          מספר גב תואם בדיוק למספר הקלף הקדמי.
        </p>
      )}

      {/* A4 side-by-side stage */}
      <div ref={stageRef} className="space-y-10">
        {visiblePairs.map((pair) => (
          <div key={pair.sheetIndex} className="space-y-3">
            <div className="flex items-center justify-between text-xs text-stone-600 tabular-nums border-b border-stone-300/70 pb-1.5">
              <span className="font-semibold text-stone-900">
                גיליון {pair.sheetIndex + 1} מתוך {pairs.length} · קלפים {pair.rangeStart}–
                {pair.rangeEnd}
              </span>
              <span>
                שוליים סימטריים: צדדים {geometry.marginX.toFixed(1)} מ״מ · מעלה/מטה{' '}
                {geometry.marginY.toFixed(1)} מ״מ
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7 items-start">
              {/* Front side */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-700 px-0.5 tabular-nums">
                  <span className="font-semibold">עמוד {pair.frontPageNum} — צד קדמי</span>
                  <span className="text-stone-500">מיקום ימין→שמאל</span>
                </div>
                <A4Sheet
                  grid={pair.frontGrid}
                  side="front"
                  pageNum={pair.frontPageNum}
                  rangeStart={pair.rangeStart}
                  rangeEnd={pair.rangeEnd}
                  config={config}
                  geometry={geometry}
                  overlayGrid={showOverlay ? pair.frontGrid : undefined}
                  scale={previewScale}
                />
              </div>

              {/* Back side */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-700 px-0.5 tabular-nums">
                  <span className="font-semibold">
                    עמוד {pair.backPageNum} — צד אחורי (
                    {config.flipMode === 'long' ? 'מראה לצלע ארוכה' : 'מראה לצלע קצרה'})
                  </span>
                  <span className="text-stone-500">
                    {config.flipMode === 'long' ? 'ימין↔שמאל' : 'מעלה↔מטה'}
                  </span>
                </div>
                <A4Sheet
                  grid={pair.backGrid}
                  side="back"
                  pageNum={pair.backPageNum}
                  rangeStart={pair.rangeStart}
                  rangeEnd={pair.rangeEnd}
                  config={config}
                  geometry={geometry}
                  scale={previewScale}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
