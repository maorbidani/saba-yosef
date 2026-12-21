import { useEffect, useRef, useState } from 'react';
import { Download, Eye, FileDown, Image as ImageIcon, Layers, Printer, RotateCcw } from 'lucide-react';
import { PrintConfig, SheetGeometry, SheetPair } from '../lib/layout';
import {
  downloadFlattenedPdf,
  downloadSingleSheetJpg,
  downloadZipOfJpgs,
  ExportSheetTask,
  renderCardSheetCanvas,
} from '../lib/sheetRenderer';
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
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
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

  const buildAllTasks = (): ExportSheetTask[] =>
    pairs.flatMap((pair) => [
      {
        filename: `saba-yosef-page-${String(pair.frontPageNum).padStart(2, '0')}-front.jpg`,
        render: () => renderCardSheetCanvas(pair, 'front', config, geometry),
      },
      {
        filename: `saba-yosef-page-${String(pair.backPageNum).padStart(2, '0')}-back.jpg`,
        render: () => renderCardSheetCanvas(pair, 'back', config, geometry),
      },
    ]);

  const handleExportPdf = async () => {
    setExportError(null);
    setBusyKey('pdf');
    try {
      const tasks = buildAllTasks();
      setExportStatus(`מכין PDF תואם מדפסת (0/${tasks.length})...`);
      await downloadFlattenedPdf(tasks, 'saba-yosef-hallel-cards-a4.pdf', (done, total) => {
        setExportStatus(`מכין PDF תואם מדפסת (${done}/${total})...`);
      });
      setExportStatus('קובץ ה-PDF ירד בהצלחה — מותאם להדפסה נקייה במדפסות HP ואנדרואיד.');
    } catch {
      setExportError('לא הצלחנו לייצא את קובץ ה-PDF. נסה להוריד את התמונות בנפרד (JPG).');
      setExportStatus(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportZip = async () => {
    setExportError(null);
    setBusyKey('zip');
    try {
      const tasks = buildAllTasks();
      setExportStatus(`מכין תמונות להדפסה (0/${tasks.length})...`);
      await downloadZipOfJpgs(tasks, 'saba-yosef-hallel-cards-jpg.zip', (done, total) => {
        setExportStatus(`מכין תמונות להדפסה (${done}/${total})...`);
      });
      setExportStatus('כל 12 התמונות ירדו בקובץ ZIP. פתחו בגלריה והדפיסו כתמונות A4 רגילות.');
    } catch {
      setExportError('שגיאה ביצירת קובץ ה-ZIP. נסה להוריד עמוד בודד.');
      setExportStatus(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportSingle = async (pair: SheetPair, side: 'front' | 'back') => {
    const pageNum = side === 'front' ? pair.frontPageNum : pair.backPageNum;
    const key = `single-${pageNum}`;
    setExportError(null);
    setBusyKey(key);
    try {
      setExportStatus(`מייצא תמונה לעמוד ${pageNum}...`);
      await downloadSingleSheetJpg({
        filename: `saba-yosef-page-${String(pageNum).padStart(2, '0')}-${side}.jpg`,
        render: () => renderCardSheetCanvas(pair, side, config, geometry),
      });
      setExportStatus(`תמונת עמוד ${pageNum} ירדה בהצלחה — מוכנה להדפסה מהגלריה או מ-HP Smart.`);
    } catch {
      setExportError(`שגיאה בהורדת תמונת עמוד ${pageNum}.`);
      setExportStatus(null);
    } finally {
      setBusyKey(null);
    }
  };

  const visiblePairs = showAllSheets ? pairs : [pairs[activeSheet] ?? pairs[0]];

  return (
    <section
      id="sheets"
      className="max-w-6xl mx-auto px-5 md:px-8 py-12 border-b border-[#DCD6CA]"
    >
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#7A5200] mb-1 tabular-nums">
              6 גיליונות דו־צדדיים · 12 עמודי A4 · מידות קלף {geometry.cardW}×{geometry.cardH} מ״מ
            </p>
            <h2 className="text-2xl md:text-3xl font-editorial font-bold text-stone-900 leading-tight">
              תצוגה מקדימה והורדה להדפסה ללא שגיאות
            </h2>
          </div>
        </div>

        {/* Dedicated HP / Android-safe export action bar */}
        <div className="bg-[#FAF8F3] border border-[#D4CBB8] rounded-md p-4 flex flex-col gap-3">
          <div className="text-xs text-stone-800 leading-relaxed">
            <strong>שגיאת מדפסת במדפסות HP או באנדרואיד?</strong> הדפסה ישירה מהדפדפן עלולה להיכשל
            או לאבד תמונות במדפסות רשת. השתמשו באחד מכפתורי ההורדה הבאים שמייצרים תמונות A4 חדות
            ונקיות (240 DPI) — בדיוק כמו הדפסת תמונה רגילה:
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={handleExportPdf}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7A5200] hover:bg-[#5E3F00] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" />
              {busyKey === 'pdf' ? 'מייצא PDF...' : 'הורד PDF תואם HP (12 עמודים)'}
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={handleExportZip}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1C1917] hover:bg-stone-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              {busyKey === 'zip' ? 'אורז תמונות...' : 'הורד 12 תמונות JPG (ZIP)'}
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={onPrint}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              הדפסה ישירה מהדפדפן
            </button>
          </div>
          {exportStatus && (
            <p className="text-xs font-medium text-[#1F3B2C] m-0 tabular-nums">{exportStatus}</p>
          )}
          {exportError && (
            <p className="text-xs font-medium text-[#991B1B] m-0">{exportError}</p>
          )}
        </div>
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
                <div className="flex items-center justify-between gap-2 text-xs text-stone-700 px-0.5 tabular-nums">
                  <div>
                    <span className="font-semibold">עמוד {pair.frontPageNum} — צד קדמי</span>
                    <span className="text-stone-500 mr-2">ימין→שמאל</span>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => handleExportSingle(pair, 'front')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-stone-300 text-stone-800 hover:bg-stone-50 disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    {busyKey === `single-${pair.frontPageNum}` ? 'מייצא...' : 'הורד JPG'}
                  </button>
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
                <div className="flex items-center justify-between gap-2 text-xs text-stone-700 px-0.5 tabular-nums">
                  <div>
                    <span className="font-semibold">
                      עמוד {pair.backPageNum} — צד אחורי (
                      {config.flipMode === 'long' ? 'מראה לצלע ארוכה' : 'מראה לצלע קצרה'})
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => handleExportSingle(pair, 'back')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-stone-300 text-stone-800 hover:bg-stone-50 disabled:opacity-60 rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    {busyKey === `single-${pair.backPageNum}` ? 'מייצא...' : 'הורד JPG'}
                  </button>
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
