import React, { useRef, useEffect } from 'react';
import { BookProject, PageContent } from '../types/flipbook';
import { COVER_THEMES } from '../constants/templates';
import { getCoverImageForTemplate } from './CoverArtworkRenderer';
import { Plus, Trash2, Copy, ArrowLeft, ArrowRight, BookOpen, Layers } from 'lucide-react';

interface PageThumbnailStripProps {
  book: BookProject;
  activePageIndex: number;
  onSelectPage: (index: number) => void;
  onAddPage: () => void;
  onDeletePage: (index: number) => void;
  onDuplicatePage: (index: number) => void;
}

export const PageThumbnailStrip: React.FC<PageThumbnailStripProps> = ({
  book,
  activePageIndex,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onDuplicatePage,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = COVER_THEMES[book.themeId] || COVER_THEMES['emerald-gold'];

  // Auto-scroll active thumbnail into view
  useEffect(() => {
    if (!containerRef.current) return;
    const activeEl = containerRef.current.querySelector(`[data-page-index="${activePageIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activePageIndex]);

  return (
    <div className="w-full bg-white/95 backdrop-blur-md border-t border-slate-200/70 px-3 py-2 flex items-center justify-between gap-3 shrink-0 select-none z-30">
      {/* Left Info */}
      <div className="hidden md:flex items-center gap-1.5 pl-1 text-xs text-slate-500 shrink-0 tabular-nums font-medium">
        <Layers className="w-3.5 h-3.5 text-emerald-600" />
        <span>
          {activePageIndex + 1} / {book.pages.length}
        </span>
      </div>

      {/* Thumbnails Carousel */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center gap-2 overflow-x-auto py-0.5 px-1 scrollbar-none"
      >
        {book.pages.map((page, idx) => {
          const isActive = idx === activePageIndex;
          const isCoverFront = idx === 0 || page.template === 'cover-front';
          const isCoverBack = idx === book.pages.length - 1 || page.template === 'cover-back';

          const coverImg = isCoverFront
            ? page.coverImageUrl ||
              page.imageUrl ||
              book.coverImageUrl ||
              getCoverImageForTemplate((page as any).templateId || book.themeId || book.id)
            : null;

          const pageImg = !isCoverFront && !isCoverBack
            ? page.imageUrl || (page.blocks && page.blocks.find((b) => b.imageUrl)?.imageUrl)
            : null;

          return (
            <div
              key={page.id || idx}
              data-page-index={idx}
              onClick={() => onSelectPage(idx)}
              className={`group relative shrink-0 w-14 h-[74px] sm:w-[60px] sm:h-20 rounded-xl cursor-pointer transition-all duration-150 flex flex-col justify-between border overflow-hidden ${
                isActive
                  ? 'border-emerald-600 ring-2 ring-emerald-500/25 shadow-sm scale-[1.03] z-10'
                  : 'border-slate-200 hover:border-slate-400 bg-slate-50'
              }`}
              style={
                isCoverFront && coverImg
                  ? { backgroundColor: '#111' }
                  : isCoverFront || isCoverBack
                  ? {
                      background: theme.bgGradient,
                      borderColor: isActive ? '#059669' : theme.borderColor,
                      color: theme.textColor,
                    }
                  : {
                      backgroundColor: page.editorialDark ? (theme.darkPageBg || '#111827') : (theme.pageBg || '#ffffff'),
                      color: page.editorialDark ? (theme.textColor || '#ffffff') : (theme.pageTextColor || '#0f172a'),
                    }
              }
            >
              {isCoverFront && coverImg ? (
                <div className="relative w-full h-full flex flex-col justify-between overflow-hidden">
                  <img
                    src={coverImg}
                    alt={page.title || book.title}
                    className="absolute inset-0 w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80 flex flex-col justify-between p-1.5 z-1 pointer-events-none">
                    <span className="text-[7px] font-semibold text-white/95 leading-none">
                      Cover
                    </span>
                    <p className="text-[6.5px] font-semibold text-white line-clamp-2 leading-tight">
                      {page.title || book.title}
                    </p>
                  </div>
                </div>
              ) : pageImg ? (
                <div className="relative w-full h-full flex flex-col justify-between overflow-hidden">
                  <img
                    src={pageImg}
                    alt={page.title || `Page ${idx + 1}`}
                    className="absolute inset-0 w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/75 flex flex-col justify-between p-1.5 z-1 pointer-events-none">
                    <span className="text-[7px] font-semibold text-white/95 leading-none tabular-nums">
                      {idx + 1}
                    </span>
                    <p className="text-[6px] font-medium text-white/90 line-clamp-1 leading-tight">
                      {page.title || `Page ${idx + 1}`}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-1.5 w-full h-full flex flex-col justify-between">
                  <span className="text-[7px] font-semibold opacity-60 leading-none tabular-nums">
                    {isCoverFront ? 'Cover' : isCoverBack ? 'Back' : `${idx + 1}`}
                  </span>
                  <div className="my-auto text-center overflow-hidden px-0.5">
                    <p className="text-[6.5px] font-semibold line-clamp-2 leading-tight">
                      {page.title || (page.blocks && page.blocks[0]?.title) || `Page ${idx + 1}`}
                    </p>
                  </div>
                </div>
              )}

              {/* Subtle Hover Quick Actions */}
              <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 p-1 z-20">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicatePage(idx);
                  }}
                  className="p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-900 cursor-pointer"
                  title="Duplicate Page"
                >
                  <Copy className="w-2.5 h-2.5" />
                </button>
                {!isCoverFront && !isCoverBack && book.pages.length > 2 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePage(idx);
                    }}
                    className="p-1.5 rounded-lg bg-white/90 hover:bg-rose-50 text-rose-600 cursor-pointer"
                    title="Delete Page"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Page Tile */}
        <button
          type="button"
          onClick={onAddPage}
          className="shrink-0 w-14 h-[74px] sm:w-[60px] sm:h-20 rounded-xl border border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/50 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer"
          title="Add Page"
        >
          <Plus className="w-4 h-4" />
          <span className="text-[8px] font-semibold">Add</span>
        </button>
      </div>
    </div>
  );
};
