import { Check, AlertTriangle } from 'lucide-react';

interface AuditRow {
  item: string;
  original: string;
  improved: string;
  status: 'ok' | 'fixed';
}

const AUDIT_ROWS: AuditRow[] = [
  {
    item: 'סדר שיקוף דו-צדדי (מראה)',
    original: 'תקין להיפוך בצלע הארוכה (ימין↔שמאל בכל 6 הדפים)',
    improved: 'מדויק מתמטית לשני המצבים: צלע ארוכה וגם צלע קצרה',
    status: 'ok',
  },
  {
    item: 'יישור שוליים ימין / שמאל',
    original: 'סטייה של 0.7 מ״מ (שמאל 36.3 מ״מ, ימין 35.6 מ״מ)',
    improved: 'סימטרי בדיוק של 0.00 מ״מ (10.0 מ״מ בכל צד)',
    status: 'fixed',
  },
  {
    item: 'גודל כל קלף בדף A4',
    original: 'קטן מדי: רוחב 64.9 מ״מ (מעל 72 מ״מ שטח ריק מבוזבז)',
    improved: 'גדול וברור: 92 × 64 מ״מ (+42% יותר רוחב!)',
    status: 'fixed',
  },
  {
    item: 'גודל ועובי הטקסט',
    original: 'זעיר ודק מדי: 7.2–10.6 pt (דהוי ובלתי קריא בהדפסה)',
    improved: 'חד וקריא: 11.4–12.6 pt בגופן Heebo / Frank Ruhl Libre',
    status: 'fixed',
  },
  {
    item: 'ניגודיות צבעים ורקע',
    original: 'צהוב־זהב וקרם חיוורים שנעלמים על נייר רגיל',
    improved: 'דיו כהה (#111111) על רקע לבן נקי עם מסגרות חדות',
    status: 'fixed',
  },
  {
    item: 'איכות התמונות וגודלן',
    original: 'דיוקנאות קטנים (~18 מ״מ) ותמונת צבע חיוורת',
    improved: 'תמונות המקור (1080px) מוגדלות ומחודדות ל־23.5 מ״מ',
    status: 'fixed',
  },
  {
    item: 'סימני חיתוך (קווים)',
    original: 'חסרים — קשה לגזור במדויק וביושר',
    improved: 'סימני חיתוך חיצוניים דקים בכל פינה של כל קלף',
    status: 'fixed',
  },
];

export function DiagnosticSection() {
  return (
    <section
      id="audit"
      className="max-w-6xl mx-auto px-5 md:px-8 pt-10 pb-12 border-b border-[#DCD6CA]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-medium text-[#7A5200]">בדיקת הקובץ המקורי · 42 קלפים (12 עמודי A4)</p>
          <h2
            className="text-2xl md:text-3xl font-editorial font-bold text-stone-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            סדר הדו־צדדי היה תקין, אך העיצוב והגודל פגעו בהדפסה
          </h2>
          <p className="text-sm text-stone-700 leading-relaxed">
            הקובץ המקורי שהעלית שומר על סדר מראה נכון להדפסה דו־צדדית בהיפוך בצלע הארוכה — כך שקלף 1
            בצד ימין אכן נופל בדיוק מאחורי קלף 1 בצד שמאל. הסיבה שהוא יצא לא ברור בהדפסה היא גופן
            זעיר (עד 7.2pt), ניגודיות נמוכה, שוליים רחבים שמכווצים כל קלף ל־65 מ״מ בלבד וסטייה קלה
            ביישור.
          </p>
        </div>

        <div className="lg:col-span-8 bg-white border border-[#DCD6CA] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[#DCD6CA] bg-[#FAF9F6]">
                  <th className="py-3 px-4 text-xs font-semibold text-stone-700 whitespace-nowrap">
                    פרמטר הדפסה
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-stone-700">בקובץ המקורי</th>
                  <th className="py-3 px-4 text-xs font-semibold text-stone-900">בגרסה החדשה</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/80 text-sm">
                {AUDIT_ROWS.map((row) => (
                  <tr key={row.item} className="align-top">
                    <td className="py-3 px-4 font-semibold text-stone-900 whitespace-nowrap">
                      {row.item}
                    </td>
                    <td className="py-3 px-4 text-stone-600 leading-snug">
                      <span className="inline-flex items-start gap-1.5">
                        {row.status === 'ok' ? (
                          <Check className="w-4 h-4 text-[#1F3B2C] shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-[#8B4513] shrink-0 mt-0.5" />
                        )}
                        <span>{row.original}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-900 font-medium leading-snug tabular-nums">
                      {row.improved}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
