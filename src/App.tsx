import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { INITIAL_CARDS, MemorialCard } from './data/cards';
import {
  buildSheetPairs,
  DEFAULT_PRINT_CONFIG,
  getBoxGeometry,
  getSheetGeometry,
  PrintConfig,
} from './lib/layout';
import { DiagnosticSection } from './components/DiagnosticSection';
import { SheetWorkspace } from './components/SheetWorkspace';
import { BoxWorkspace, SleeveSheet, TraySheet } from './components/BoxSheets';
import { CardGallery } from './components/CardGallery';
import { CardEditorModal } from './components/CardEditorModal';
import { A4Sheet } from './components/A4Sheet';

type PrintTarget = 'cards' | 'box' | 'all';

const STORAGE_CARDS_KEY = 'saba_yosef_hallel_cards_v1';
const STORAGE_CONFIG_KEY = 'saba_yosef_hallel_print_config_v1';

function loadStoredCards(): MemorialCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_CARDS_KEY);
    if (!raw) return INITIAL_CARDS;
    const parsed = JSON.parse(raw) as MemorialCard[];
    if (Array.isArray(parsed) && parsed.length === INITIAL_CARDS.length) {
      return parsed;
    }
    return INITIAL_CARDS;
  } catch {
    return INITIAL_CARDS;
  }
}

function loadStoredConfig(): PrintConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_PRINT_CONFIG;
    return { ...DEFAULT_PRINT_CONFIG, ...(JSON.parse(raw) as Partial<PrintConfig>) };
  } catch {
    return DEFAULT_PRINT_CONFIG;
  }
}

export default function App() {
  const [cards, setCards] = useState<MemorialCard[]>(loadStoredCards);
  const [config, setConfig] = useState<PrintConfig>(loadStoredConfig);
  const [editingCard, setEditingCard] = useState<MemorialCard | null>(null);
  const [printTarget, setPrintTarget] = useState<PrintTarget>('cards');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CARDS_KEY, JSON.stringify(cards));
    } catch {
      // Ignore storage quota issues
    }
  }, [cards]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues
    }
  }, [config]);

  const geometry = useMemo(() => getSheetGeometry(config), [config]);
  const boxGeometry = useMemo(
    () => getBoxGeometry(geometry, config.boxWallHeight),
    [geometry, config.boxWallHeight]
  );
  const sheetPairs = useMemo(
    () => buildSheetPairs(cards, config.flipMode),
    [cards, config.flipMode]
  );

  const handleUpdateConfig = (patch: Partial<PrintConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_PRINT_CONFIG);
  };

  const handleSaveCard = (updated: MemorialCard) => {
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const triggerPrint = (target: PrintTarget) => {
    setPrintTarget(target);
    const originalTitle = document.title;
    const safeTitle =
      target === 'box'
        ? 'Saba_Yosef_Box_A4'
        : target === 'all'
          ? 'Saba_Yosef_Cards_And_Box_A4'
          : 'Saba_Yosef_Cards_A4';
    document.title = safeTitle;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    // Allow React to commit the selected print deck sheets before opening print dialog
    window.setTimeout(() => {
      window.print();
      window.setTimeout(restoreTitle, 3000);
    }, 80);
  };

  const handlePrint = () => triggerPrint('cards');

  const defaultEditingCard = editingCard
    ? INITIAL_CARDS.find((c) => c.id === editingCard.id) ?? editingCard
    : null;

  return (
    <>
      {/* Main interactive web interface (hidden during printing) */}
      <div className="no-print min-h-screen bg-[#F6F4EF] text-[#1C1917] flex flex-col">
        {/* Strict 3-zone single-row top bar */}
        <header className="sticky top-0 z-30 bg-[#F6F4EF]/95 backdrop-blur border-b border-[#DCD6CA]">
          <div className="max-w-6xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="font-editorial text-xl font-bold text-stone-900 whitespace-nowrap shrink-0"
            >
              קלפי סבא יוסף הלל ז״ל
            </a>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700">
              <a
                href="#audit"
                className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
              >
                בדיקת הקובץ
              </a>
              <a
                href="#sheets"
                className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
              >
                תצוגת A4
              </a>
              <a
                href="#box"
                className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
              >
                פריסת קופסה
              </a>
              <a
                href="#cards"
                className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
              >
                כל הקלפים
              </a>
              <a
                href="#guide"
                className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
              >
                הוראות הדפסה
              </a>
            </nav>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1C1917] hover:bg-stone-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              הדפס / שמור PDF
            </button>
          </div>
        </header>

        <main id="top" className="flex-1">
          {/* Focused editorial hero */}
          <section className="max-w-6xl mx-auto px-5 md:px-8 pt-10 pb-10 border-b border-[#DCD6CA]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-medium text-[#7A5200]">
                  מהדורת הדפסה מחודשת · 42 קלפים · 6 דפי A4 דו־צדדיים
                </p>
                <h1
                  className="text-3xl md:text-5xl font-editorial font-bold text-stone-950 leading-[1.15]"
                  style={{ textWrap: 'balance' }}
                >
                  גרסה חדה, גדולה ומיושרת ב־0 מ״מ להדפסה דו־צדדית
                </h1>
                <p className="text-base text-stone-700 leading-relaxed max-w-2xl">
                  כל 42 הקלפים וארבעת דיוקנאות המקור של סבא יוסף הלל ז״ל חולצו מהקובץ המקורי
                  ושוחזרו בגדלים גדולים יותר, בגופנים ברורים ובניגודיות גבוהה להדפסה ביתית או
                  בבית דפוס.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#7A5200] hover:bg-[#5E3F00] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-4 h-4" />
                    הדפס או שמור כ־PDF חד
                  </button>
                  <a
                    href="#sheets"
                    className="inline-flex items-center px-5 py-3 text-sm font-medium text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    דפי קלפים (A4)
                  </a>
                  <a
                    href="#box"
                    className="inline-flex items-center px-5 py-3 text-sm font-medium text-stone-800 bg-white border border-stone-300 hover:bg-stone-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    פריסת קופסה תואמת
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {[
                  { src: '/assets/photos/generosity.jpg', label: 'הנדיבות והחסד', pos: '46% 28%', color: true },
                  { src: '/assets/photos/serenity.jpg', label: 'החוסן והשלווה', pos: '50% 24%', color: false },
                  { src: '/assets/photos/faith.jpg', label: 'האמונה והמשפחה', pos: '46% 32%', color: false },
                  { src: '/assets/photos/chain.jpg', label: 'קלפי הנדידה', pos: '50% 28%', color: false },
                ].map((item) => (
                  <figure
                    key={item.label}
                    className="bg-white border border-[#DCD6CA] rounded-md overflow-hidden"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-stone-100">
                      <img
                        src={item.src}
                        alt={`סבא יוסף הלל ז״ל — ${item.label}`}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover ${
                          item.color ? 'portrait-generosity' : 'portrait-bw'
                        }`}
                        style={{ objectPosition: item.pos }}
                      />
                    </div>
                    <figcaption className="px-2.5 py-1.5 text-xs font-medium text-stone-700 text-center">
                      {item.label}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>

          <DiagnosticSection />

          <SheetWorkspace
            pairs={sheetPairs}
            config={config}
            geometry={geometry}
            onUpdateConfig={handleUpdateConfig}
            onResetConfig={handleResetConfig}
            onPrint={handlePrint}
          />

          <BoxWorkspace
            box={boxGeometry}
            geometry={geometry}
            config={config}
            onUpdateConfig={handleUpdateConfig}
            onPrintBox={() => triggerPrint('box')}
            onPrintAll={() => triggerPrint('all')}
          />

          <CardGallery
            cards={cards}
            config={config}
            geometry={geometry}
            onEditCard={setEditingCard}
          />

          {/* Practical print instructions */}
          <section id="guide" className="max-w-6xl mx-auto px-5 md:px-8 py-12">
            <div className="max-w-3xl mb-6">
              <p className="text-xs font-medium text-[#7A5200] mb-1">הגדרות מומלצות לפני הלחיצה על הדפס</p>
              <h2 className="text-2xl md:text-3xl font-editorial font-bold text-stone-900">
                איך להדפיס כדי שיצא חד ומיושר בפעם הראשונה
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  num: '01',
                  title: 'גודל דף וקנה מידה',
                  body: 'בחרו גודל נייר A4, שוליים: ללא (None), וקנה מידה: 100% (Default). אל תבחרו "התאם לדף" כדי שלא תיווצר סטייה בין הצדדים.',
                },
                {
                  num: '02',
                  title: 'היפוך דו־צדדי נכון',
                  body: `הגדירו הדפסה דו־צדדית במצב "${
                    config.flipMode === 'long' ? 'היפוך בצלע הארוכה' : 'היפוך בצלע הקצרה'
                  }". המלצת ברירת מחדל: צלע ארוכה.`,
                },
                {
                  num: '03',
                  title: 'פתרון לשגיאות HP ואנדרואיד',
                  body: 'אם Print Spooler מציג שגיאת מדפסת או שתמונות נעלמות, הורידו למעלה "PDF תואם HP" או "תמונות JPG" והדפיסו ישירות מהגלריה או מאפליקציית HP Smart.',
                },
                {
                  num: '04',
                  title: 'בדיקה על דף אחד ונייר',
                  body: 'מומלץ להדפיס קודם עמודים 1–2 בלבד כניסיון, להחזיק מול האור ולוודא שהמסגרות חופפות. לאחר מכן הדפיסו על בריסטול 200–250 גרם.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="bg-white border border-[#DCD6CA] rounded-md p-5 space-y-2"
                >
                  <span className="block font-editorial text-lg font-bold text-[#7A5200] tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="text-sm font-bold text-stone-900">{step.title}</h3>
                  <p className="text-xs text-stone-700 leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="border-t border-[#DCD6CA] bg-[#FAF9F6] py-6 px-5 md:px-8">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600">
            <span>לזכרו ולעילוי נשמתו של סבא יוסף הלל ז״ל</span>
            <span className="tabular-nums">42 קלפים · 6 גיליונות A4 · 12 עמודים</span>
          </div>
        </footer>

        {editingCard && defaultEditingCard && (
          <CardEditorModal
            card={editingCard}
            defaultCard={defaultEditingCard}
            onSave={handleSaveCard}
            onClose={() => setEditingCard(null)}
          />
        )}
      </div>

      {/* True-scale millimeter-exact A4 print deck (cards / box / all) */}
      <div className="print-only-deck" aria-hidden="true">
        {(printTarget === 'cards' || printTarget === 'all') &&
          sheetPairs.flatMap((pair) => [
            <A4Sheet
              key={`print-f-${pair.sheetIndex}`}
              grid={pair.frontGrid}
              side="front"
              pageNum={pair.frontPageNum}
              rangeStart={pair.rangeStart}
              rangeEnd={pair.rangeEnd}
              config={config}
              geometry={geometry}
              isPrintMode
            />,
            <A4Sheet
              key={`print-b-${pair.sheetIndex}`}
              grid={pair.backGrid}
              side="back"
              pageNum={pair.backPageNum}
              rangeStart={pair.rangeStart}
              rangeEnd={pair.rangeEnd}
              config={config}
              geometry={geometry}
              isPrintMode
            />,
          ])}
        {(printTarget === 'box' || printTarget === 'all') && (
          <>
            <TraySheet key="print-box-tray" box={boxGeometry} config={config} isPrintMode />
            <SleeveSheet key="print-box-sleeve" box={boxGeometry} config={config} isPrintMode />
          </>
        )}
      </div>
    </>
  );
}
