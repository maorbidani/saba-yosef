import { useMemo, useState } from 'react';
import { Pencil, RotateCw, Search } from 'lucide-react';
import { MemorialCard, SERIES_LIST, SeriesId } from '../data/cards';
import { PrintConfig, SheetGeometry } from '../lib/layout';
import { CardFace } from './CardFace';

interface CardGalleryProps {
  cards: MemorialCard[];
  config: PrintConfig;
  geometry: SheetGeometry;
  onEditCard: (card: MemorialCard) => void;
}

export function CardGallery({ cards, config, geometry, onEditCard }: CardGalleryProps) {
  const [seriesFilter, setSeriesFilter] = useState<SeriesId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [flippedIds, setFlippedIds] = useState<Record<number, boolean>>({});
  const [showAllBacks, setShowAllBacks] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (seriesFilter !== 'all' && card.seriesId !== seriesFilter) return false;
      if (!q) return true;
      return (
        String(card.id) === q ||
        card.frontText.toLowerCase().includes(q) ||
        card.backText.toLowerCase().includes(q)
      );
    });
  }, [cards, seriesFilter, searchQuery]);

  const toggleFlip = (id: number) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="cards"
      className="max-w-6xl mx-auto px-5 md:px-8 py-12 border-b border-[#DCD6CA]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#7A5200] mb-1 tabular-nums">
            {filtered.length} מתוך {cards.length} קלפים · לחץ על קלף כדי להפוך אותו
          </p>
          <h2 className="text-2xl md:text-3xl font-editorial font-bold text-stone-900 leading-tight">
            כל 42 הקלפים לעיון ועריכה
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowAllBacks((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-stone-300 text-stone-800 hover:bg-stone-50 rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <RotateCw className="w-3.5 h-3.5" />
          {showAllBacks ? 'הצג את הצד הקדמי' : 'הפוך את כל הקלפים'}
        </button>
      </div>

      {/* Filter bar + search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-7">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE6DC] rounded-md">
          <button
            type="button"
            onClick={() => setSeriesFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              seriesFilter === 'all'
                ? 'bg-white text-stone-950 shadow-sm'
                : 'text-stone-700 hover:text-stone-950'
            }`}
          >
            הכל (42)
          </button>
          {SERIES_LIST.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSeriesFilter(s.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                seriesFilter === s.id
                  ? 'bg-white text-stone-950 shadow-sm'
                  : 'text-stone-700 hover:text-stone-950'
              }`}
            >
              {s.shortLabel}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="חיפוש לפי טקסט או מספר..."
            aria-label="חיפוש קלפים"
            className="w-full pr-9 pl-3 py-2 text-xs bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#7A5200]/25 focus:border-[#7A5200]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-white border border-stone-200 rounded-md">
          <p className="text-sm text-stone-600">לא נמצאו קלפים התואמים לחיפוש.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSeriesFilter('all');
            }}
            className="mt-3 px-4 py-1.5 text-xs font-semibold text-[#7A5200] hover:underline"
          >
            הצג את כל הקלפים
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((card) => {
            const isFlipped = showAllBacks ? !flippedIds[card.id] : !!flippedIds[card.id];
            // Render each card at exact scaled aspect ratio of a true print card
            const displayW = 300;
            const displayH = displayW * (geometry.cardH / geometry.cardW);
            const cardPxW = geometry.cardW * (96 / 25.4);
            const cardScale = displayW / cardPxW;

            return (
              <div key={card.id} className="flex flex-col gap-2">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleFlip(card.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleFlip(card.id);
                    }
                  }}
                  aria-label={`קלף ${card.id} — לחץ להיפוך`}
                  className="perspective-1000 cursor-pointer mx-auto w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7A5200] rounded-md"
                  style={{ maxWidth: `${displayW}px`, height: `${displayH}px` }}
                >
                  <div
                    className={`relative w-full h-full transition-transform duration-300 transform-style-3d ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* Front */}
                    <div className="absolute inset-0 backface-hidden overflow-hidden rounded-md shadow-sm bg-white">
                      <div
                        className="absolute top-0 right-0"
                        style={{
                          width: `${geometry.cardW}mm`,
                          height: `${geometry.cardH}mm`,
                          transform: `scale(${cardScale})`,
                          transformOrigin: 'top right',
                        }}
                      >
                        <CardFace card={card} side="front" config={config} geometry={geometry} />
                      </div>
                    </div>

                    {/* Back */}
                    <div className="absolute inset-0 backface-hidden rotate-y-180 overflow-hidden rounded-md shadow-sm bg-white">
                      <div
                        className="absolute top-0 right-0"
                        style={{
                          width: `${geometry.cardW}mm`,
                          height: `${geometry.cardH}mm`,
                          transform: `scale(${cardScale})`,
                          transformOrigin: 'top right',
                        }}
                      >
                        <CardFace card={card} side="back" config={config} geometry={geometry} />
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between text-xs text-stone-600 mx-auto w-full px-0.5 tabular-nums"
                  style={{ maxWidth: `${displayW}px` }}
                >
                  <span>
                    קלף {card.id} · {isFlipped ? 'צד אחורי' : 'צד קדמי'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditCard(card)}
                    className="inline-flex items-center gap-1 font-medium text-stone-700 hover:text-[#7A5200] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    עריכה
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
