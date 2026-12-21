import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { MemorialCard, SERIES_MAP } from '../data/cards';

interface CardEditorModalProps {
  card: MemorialCard;
  defaultCard: MemorialCard;
  onSave: (updated: MemorialCard) => void;
  onClose: () => void;
}

export function CardEditorModal({ card, defaultCard, onSave, onClose }: CardEditorModalProps) {
  const [frontText, setFrontText] = useState(card.frontText);
  const [backText, setBackText] = useState(card.backText);
  const [chainIntro, setChainIntro] = useState(card.chainBack?.intro ?? '');
  const [chainHeading, setChainHeading] = useState(card.chainBack?.taskHeading ?? '');
  const [chainBody, setChainBody] = useState(card.chainBack?.taskBody ?? '');
  const [chainNote, setChainNote] = useState(card.chainBack?.note ?? '');

  const series = SERIES_MAP[card.seriesId];
  const isChain = card.seriesId === 'chain';

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleReset = () => {
    setFrontText(defaultCard.frontText);
    setBackText(defaultCard.backText);
    setChainIntro(defaultCard.chainBack?.intro ?? '');
    setChainHeading(defaultCard.chainBack?.taskHeading ?? '');
    setChainBody(defaultCard.chainBack?.taskBody ?? '');
    setChainNote(defaultCard.chainBack?.note ?? '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: MemorialCard = {
      ...card,
      frontText: frontText.trim(),
      backText: isChain ? `${chainIntro}\n\n${chainHeading}\n${chainBody}\n\n${chainNote}` : backText.trim(),
      chainBack: isChain
        ? {
            intro: chainIntro.trim(),
            taskHeading: chainHeading.trim(),
            taskBody: chainBody.trim(),
            note: chainNote.trim(),
          }
        : undefined,
    };
    onSave(updated);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-card-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-white border border-stone-200 rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 bg-[#FAF9F6]">
          <div>
            <h2 id="edit-card-title" className="text-lg font-bold font-editorial text-stone-900">
              עריכת קלף {card.id}
            </h2>
            <p className="text-xs text-stone-600 mt-0.5">{series.label}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חלון עריכה"
            className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div>
            <label htmlFor="front-text" className="block text-sm font-semibold text-stone-800 mb-1.5">
              צד קדמי (טקסט / ציטוט)
            </label>
            <textarea
              id="front-text"
              rows={3}
              value={frontText}
              onChange={(e) => setFrontText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed text-stone-900 bg-white border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A5200]/30 focus:border-[#7A5200]"
            />
          </div>

          {isChain ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="chain-intro" className="block text-sm font-semibold text-stone-800 mb-1.5">
                  צד אחורי — פתיחה
                </label>
                <textarea
                  id="chain-intro"
                  rows={2}
                  value={chainIntro}
                  onChange={(e) => setChainIntro(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-stone-900 border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A5200]/30 focus:border-[#7A5200]"
                />
              </div>
              <div>
                <label htmlFor="chain-heading" className="block text-sm font-semibold text-stone-800 mb-1.5">
                  כותרת המשימה
                </label>
                <input
                  id="chain-heading"
                  type="text"
                  value={chainHeading}
                  onChange={(e) => setChainHeading(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-stone-900 border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A5200]/30 focus:border-[#7A5200]"
                />
              </div>
              <div>
                <label htmlFor="chain-body" className="block text-sm font-semibold text-stone-800 mb-1.5">
                  תיאור המשימה
                </label>
                <textarea
                  id="chain-body"
                  rows={3}
                  value={chainBody}
                  onChange={(e) => setChainBody(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-stone-900 border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A5200]/30 focus:border-[#7A5200]"
                />
              </div>
              <div>
                <label htmlFor="chain-note" className="block text-sm font-semibold text-stone-800 mb-1.5">
                  הערה תחתונה
                </label>
                <input
                  id="chain-note"
                  type="text"
                  value={chainNote}
                  onChange={(e) => setChainNote(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-stone-900 border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A5200]/30 focus:border-[#7A5200]"
                />
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="back-text" className="block text-sm font-semibold text-stone-800 mb-1.5">
                צד אחורי (משימת הטוב היומית)
              </label>
              <textarea
                id="back-text"
                rows={4}
                value={backText}
                onChange={(e) => setBackText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm leading-relaxed text-stone-900 bg-white border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7A5200]/30 focus:border-[#7A5200]"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-stone-200 gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 hover:text-stone-950 hover:bg-stone-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              שחזר נוסח מקורי
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                ביטול
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-[#1C1917] hover:bg-stone-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                שמור שינויים
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
