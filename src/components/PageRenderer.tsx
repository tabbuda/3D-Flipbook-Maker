import React from 'react';
import { PageContent, CoverTheme } from '../types/flipbook';
import { PageBlockRenderer } from './PageBlockRenderer';
import { CoverArtworkRenderer } from './CoverArtworkRenderer';
import { UltraMagazinePage } from './UltraMagazinePage';
import {
  Sparkles,
  BookOpen,
  Quote,
  CheckCircle2,
  ChevronRight,
  Layers,
  Award,
  Globe,
  Star,
  Music,
  Shield,
  Smartphone,
  Download,
  Share2,
  Code,
  Cloud,
  BarChart,
  User,
  Check,
  Lock,
  Terminal,
  Cpu,
  Gauge,
  Wine,
  Feather,
  Flame,
  Zap,
  Compass,
  ShoppingBag,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';

interface PageRendererProps {
  page?: PageContent;
  theme: CoverTheme;
  bookTitle: string;
  bookAuthor: string;
  pageNumber: number;
  coverImageUrl?: string;
  onNavigateToPage?: (pageNum: number) => void;
}

export const PageRenderer: React.FC<PageRendererProps> = React.memo(({
  page,
  theme,
  bookTitle,
  bookAuthor,
  pageNumber,
  coverImageUrl,
  onNavigateToPage,
}) => {
  if (!page) {
    return (
      <div className="page-content-wrapper flex items-center justify-center text-slate-300 font-serif italic text-sm">
        (End of Book)
      </div>
    );
  }

  // Dedicated TheUltra Magazine renderer (handles cover-front, cover-back & all interior spreads)
  if (page.ultra) {
    return (
      <div
        className="page-content-wrapper relative w-full h-full overflow-hidden select-none"
        style={{ padding: 0, margin: 0, backgroundColor: page.ultra.bgColor || '#fbe2ec' }}
      >
        <UltraMagazinePage
          page={page}
          pageNumber={pageNumber}
          onNavigateToPage={onNavigateToPage}
        />
      </div>
    );
  }

  // Helper: Subtle architectural thin circle ornament (Left page = Top circle, Right page = Bottom-Right circle)
  const isLeftPage = pageNumber % 2 === 0;
  const isDarkPageBg = /^#(0|1|2)/i.test((theme.pageBg || '').trim());
  const circleStrokeColor = isDarkPageBg
    ? 'rgba(255, 255, 255, 0.22)'
    : 'rgba(15, 23, 42, 0.25)';

  const renderSubtlePageGeometry = () => {
    if (page.template === 'cover-front' || page.template === 'cover-back') return null;
    return (
      <div
        data-pdf-ornament-circle="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[5]"
      >
        {isLeftPage ? (
          /* Left Page: Thin delicate circle at the top (clipped by top edge, matching screenshot) */
          <div
            data-pdf-ornament-circle="true"
            className="absolute rounded-full pointer-events-none"
            style={{
              width: '56%',
              aspectRatio: '1 / 1',
              top: '-16%',
              right: '10%',
              border: `1px solid ${circleStrokeColor}`,
            }}
          />
        ) : (
          /* Right Page: Thin delicate circle at the bottom-right corner (clipped by bottom & right edges) */
          <div
            data-pdf-ornament-circle="true"
            className="absolute rounded-full pointer-events-none"
            style={{
              width: '58%',
              aspectRatio: '1 / 1',
              bottom: '-18%',
              right: '-12%',
              border: `1px solid ${circleStrokeColor}`,
            }}
          />
        )}
      </div>
    );
  };

  // Helper: Render sharp, modern interactive action buttons (handled via delegated DOM listener on FlipbookPreview & exportHtml)
  const renderEditorialActions = (actions?: typeof page.editorialActions, darkSurface = false) => {
    if (!actions || actions.length === 0) return null;
    const goldAccent = theme.accentColor || '#c9ae72';
    return (
      <div className="flex flex-wrap items-center gap-2.5 pt-1 relative z-20 pointer-events-auto">
        {actions.map((action) => {
          const isPrimary = action.variant === 'primary' || (!action.variant && action.kind === 'cart');
          const isText = action.variant === 'text';
          const baseCls = isText
            ? 'inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide underline-offset-4 hover:underline cursor-pointer transition-opacity hover:opacity-80 whitespace-nowrap'
            : 'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[11px] font-medium tracking-[0.06em] uppercase cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap';

          const styleObj: React.CSSProperties = isText
            ? {
                color: darkSurface ? '#f3f0ea' : '#1a1917',
                background: 'transparent',
                border: 'none',
                padding: '2px 0',
              }
            : isPrimary
            ? {
                backgroundColor: goldAccent,
                color: '#0f1011',
                border: `1px solid ${goldAccent}`,
                borderRadius: '2px',
              }
            : {
                backgroundColor: darkSurface ? 'rgba(14,17,16,0.55)' : 'transparent',
                color: darkSurface ? '#f3efe6' : '#1c1917',
                border: darkSurface
                  ? '1px solid rgba(243,239,230,0.4)'
                  : '1px solid rgba(28,25,23,0.28)',
                borderRadius: '2px',
              };

          const iconEl =
            action.kind === 'cart' ? (
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            ) : action.kind === 'download' ? (
              <Download className="w-3.5 h-3.5 shrink-0" />
            ) : action.kind === 'link' ? (
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            );

          if (action.kind === 'link') {
            return (
              <a
                key={action.id}
                href={action.href || '#'}
                target="_blank"
                rel="noopener noreferrer"
                data-book-link={action.href || ''}
                className={baseCls}
                style={{ ...styleObj, textDecoration: isText ? 'underline' : 'none' }}
              >
                <span>{action.label}</span>
                {iconEl}
              </a>
            );
          }

          if (action.kind === 'download') {
            return (
              <button
                key={action.id}
                type="button"
                data-book-download="true"
                data-download-name={action.downloadFileName || `${bookTitle.replace(/\s+/g, '-')}.txt`}
                data-download-content={action.downloadContent || `${bookTitle}\n${bookAuthor}\n`}
                className={baseCls}
                style={styleObj}
              >
                {iconEl}
                <span>{action.label}</span>
              </button>
            );
          }

          if (action.kind === 'cart') {
            return (
              <button
                key={action.id}
                type="button"
                data-book-cart="true"
                data-cart-title={action.itemTitle || bookTitle}
                data-cart-price={action.price || page.priceTag || '$55.00'}
                data-cart-sku={action.sku || page.isbn || bookTitle}
                data-original-label={action.label}
                className={baseCls}
                style={styleObj}
              >
                {iconEl}
                <span>{action.label}</span>
              </button>
            );
          }

          return (
            <button
              key={action.id}
              type="button"
              data-book-page={action.targetPage || 1}
              className={baseCls}
              style={styleObj}
            >
              <span>{action.label}</span>
              {iconEl}
            </button>
          );
        })}
      </div>
    );
  };

  // 0.0 FULL-BLEED EDITORIAL PLATE / SHOP PAGE (Edge-to-Edge Visual, Minimal Copy)
  if (page.fullBleedMode === 'plate' || page.fullBleedMode === 'shop') {
    const isShop = page.fullBleedMode === 'shop';
    const goldAccent = theme.accentColor || '#c9ae72';
    return (
      <div
        className="page-content-wrapper relative w-full h-full overflow-hidden select-none"
        style={{
          backgroundColor: '#0f1011',
          padding: 0,
          margin: 0,
        }}
      >
        {page.imageUrl && (
          <img
            src={page.imageUrl}
            alt={page.title || `Plate ${pageNumber}`}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          />
        )}

        {/* Subtle Top Kicker & Page Number */}
        <div
          className="absolute top-0 inset-x-0 z-10 flex items-center justify-between px-6 py-5 pointer-events-none"
          style={{
            background: 'linear-gradient(to bottom, rgba(10,10,11,0.62) 0%, rgba(10,10,11,0) 100%)',
          }}
        >
          <span
            className="text-[10px] tracking-[0.22em] uppercase font-medium"
            style={{ color: 'rgba(243,240,234,0.82)' }}
          >
            {page.headerTag || bookTitle}
          </span>
          <span
            className="text-[10px] tracking-[0.18em] tabular-nums"
            style={{ color: 'rgba(243,240,234,0.72)' }}
          >
            {String(pageNumber).padStart(2, '0')}
          </span>
        </div>

        {/* Measured Bottom Contrast Scrim + Minimal Caption / Shop Actions */}
        <div
          className="absolute bottom-0 inset-x-0 z-20 px-6 pb-7 pt-20 flex flex-col justify-end"
          style={{
            background: isShop
              ? 'linear-gradient(to top, rgba(10,10,11,0.92) 0%, rgba(10,10,11,0.68) 48%, rgba(10,10,11,0) 100%)'
              : 'linear-gradient(to top, rgba(10,10,11,0.82) 0%, rgba(10,10,11,0.34) 55%, rgba(10,10,11,0) 100%)',
          }}
        >
          {page.chapterNumber && (
            <div
              className="text-[10px] tracking-[0.24em] uppercase mb-1.5 font-medium"
              style={{ color: goldAccent }}
            >
              {page.chapterNumber}
            </div>
          )}
          {page.title && (
            <h2
              className="font-serif font-normal leading-[1.12] tracking-tight"
              style={{
                color: '#f7f4ec',
                fontSize: isShop ? '26px' : '22px',
                textWrap: 'balance',
              }}
            >
              {page.title}
            </h2>
          )}
          {(page.subtitle || page.priceTag) && (
            <div
              className="mt-1.5 flex items-center gap-2.5 text-[11.5px] leading-relaxed"
              style={{ color: 'rgba(243,239,230,0.8)' }}
            >
              {page.subtitle && <span>{page.subtitle}</span>}
              {page.subtitle && page.priceTag && <span aria-hidden="true">·</span>}
              {page.priceTag && (
                <span className="font-medium tabular-nums" style={{ color: '#f7f4ec' }}>
                  {page.priceTag}
                </span>
              )}
            </div>
          )}
          {page.editorialActions && page.editorialActions.length > 0 && (
            <div className="mt-4">
              {renderEditorialActions(page.editorialActions, true)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 0.05 CLEAN MODERN MINIMAL EDITORIAL PAGE (Generous Whitespace, Hairline Lists, Actions)
  if (page.template === 'editorial-minimal') {
    const isDark = !!page.editorialDark;
    const bg = isDark ? (theme.darkPageBg || '#0f1011') : (theme.pageBg || '#f4f1ea');
    const fg = isDark ? (theme.textColor || '#f3f0ea') : (theme.pageTextColor || '#1a1917');
    const muted = isDark ? 'rgba(246,244,239,0.66)' : 'rgba(28,25,22,0.58)';
    const line = isDark ? 'rgba(246,244,239,0.16)' : 'rgba(28,25,22,0.12)';
    const goldAccent = theme.accentColor || '#c9ae72';

    return (
      <div
        className="page-content-wrapper relative w-full h-full flex flex-col justify-between overflow-hidden select-none"
        style={{
          backgroundColor: bg,
          color: fg,
          padding: '28px 30px 26px',
        }}
      >
        {/* Top Minimal Running Line */}
        <div
          className="flex items-center justify-between pb-3 text-[9.5px] tracking-[0.22em] uppercase shrink-0"
          style={{ borderBottom: `1px solid ${line}`, color: muted }}
        >
          <span className="truncate max-w-[75%]">{page.headerTag || bookTitle}</span>
          <span className="tabular-nums">{String(pageNumber).padStart(2, '0')}</span>
        </div>

        {/* Center Airy Editorial Content */}
        <div className="my-auto py-5 flex flex-col gap-5">
          <div>
            {page.chapterNumber && (
              <div
                className="text-[10px] tracking-[0.24em] uppercase font-medium mb-2"
                style={{ color: goldAccent }}
              >
                {page.chapterNumber}
              </div>
            )}
            {page.title && (
              <h2
                className="font-serif font-normal leading-[1.15] tracking-tight"
                style={{ color: fg, fontSize: '25px', textWrap: 'balance' }}
              >
                {page.title}
              </h2>
            )}
            {page.subtitle && (
              <p
                className="mt-2.5 text-[12px] leading-[1.7] max-w-[36ch]"
                style={{ color: muted }}
              >
                {page.subtitle}
              </p>
            )}
          </div>

          {page.quoteText && (
            <blockquote className="py-4" style={{ borderTop: `1px solid ${line}`, borderBottom: `1px solid ${line}` }}>
              <p
                className="font-serif italic text-[17px] leading-[1.45]"
                style={{ color: fg, textWrap: 'balance' }}
              >
                “{page.quoteText}”
              </p>
              {page.quoteAuthor && (
                <footer
                  className="mt-3 text-[10px] tracking-[0.18em] uppercase"
                  style={{ color: goldAccent }}
                >
                  {page.quoteAuthor}
                </footer>
              )}
            </blockquote>
          )}

          {page.editorialLinks && page.editorialLinks.length > 0 && (
            <div className="flex flex-col relative z-20 pointer-events-auto" style={{ borderTop: `1px solid ${line}` }}>
              {page.editorialLinks.map((link) => {
                const inner = (
                  <>
                    <span className="text-[12.5px] font-medium tracking-tight" style={{ color: fg }}>
                      {link.label}
                    </span>
                    <span className="flex items-center gap-2 shrink-0 text-[10.5px] tracking-[0.12em] tabular-nums" style={{ color: muted }}>
                      {link.meta && <span>{link.meta}</span>}
                      <ArrowRight className="w-3.5 h-3.5" style={{ color: goldAccent }} />
                    </span>
                  </>
                );
                if (link.href) {
                  return (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-book-link={link.href}
                      className="flex items-center justify-between py-2.5 cursor-pointer transition-opacity hover:opacity-75 no-underline"
                      style={{ borderBottom: `1px solid ${line}` }}
                    >
                      {inner}
                    </a>
                  );
                }
                return (
                  <button
                    key={link.id}
                    type="button"
                    data-book-page={link.targetPage || 1}
                    className="w-full flex items-center justify-between py-2.5 text-left bg-transparent border-0 cursor-pointer transition-opacity hover:opacity-75"
                    style={{ borderBottom: `1px solid ${line}` }}
                  >
                    {inner}
                  </button>
                );
              })}
            </div>
          )}

          {page.editorialSpecs && page.editorialSpecs.length > 0 && (
            <dl className="flex flex-col" style={{ borderTop: `1px solid ${line}` }}>
              {page.editorialSpecs.map((spec, sIdx) => (
                <div
                  key={sIdx}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                  style={{ borderBottom: `1px solid ${line}` }}
                >
                  <dt
                    className="text-[10px] tracking-[0.18em] uppercase shrink-0"
                    style={{ color: muted }}
                  >
                    {spec.label}
                  </dt>
                  <dd
                    className="text-[11.5px] font-medium text-right tabular-nums"
                    style={{ color: fg }}
                  >
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {page.editorialActions && page.editorialActions.length > 0 && (
            <div className="pt-1">
              {renderEditorialActions(page.editorialActions, isDark)}
            </div>
          )}
        </div>

        {/* Minimal Footer */}
        <div
          className="flex items-center justify-between pt-3 text-[9.5px] tracking-[0.16em] uppercase shrink-0"
          style={{ borderTop: `1px solid ${line}`, color: muted }}
        >
          <span className="truncate max-w-[70%]">{page.footerNote || bookAuthor}</span>
          <span>{page.priceTag || `Page ${pageNumber}`}</span>
        </div>
      </div>
    );
  }

  // 0. FULL BLEED PDF / DOCUMENT PAGE RENDERING
  if (
    page.template === 'pdf-page' ||
    (page.isPdfPage && page.imageUrl && page.template !== 'cover-front' && page.template !== 'cover-back')
  ) {
    return (
      <div
        className="page-content-wrapper relative w-full h-full overflow-hidden flex items-center justify-center bg-white select-none"
        style={{
          backgroundColor: '#ffffff',
          padding: 0,
          margin: 0,
        }}
      >
        {renderSubtlePageGeometry()}
        {page.imageUrl ? (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-white">
            <img
              src={page.imageUrl}
              alt={page.title || `Page ${pageNumber}`}
              className="w-full h-full object-contain pointer-events-none select-none"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400">
            <span className="text-sm font-medium">Page {pageNumber}</span>
          </div>
        )}
      </div>
    );
  }

  if (page.id === 'p-inside-back-blank') {
    return (
      <div
        className="page-content-wrapper relative overflow-hidden box-border h-full w-full"
        style={{
          backgroundColor: theme.pageBg || '#ffffff',
        }}
      />
    );
  }

  // 0.1 BLANK INSIDE ENDPAPER or EMPTY BLOCKS (Never apply to covers or image pages)
  if (
    page.template !== 'cover-front' &&
    page.template !== 'cover-back' &&
    !page.imageUrl &&
    ((page.template as string) === 'blank' ||
      (page.blocks !== undefined && page.blocks.length === 0) ||
      (!page.blocks?.length &&
        !page.title &&
        !page.paragraph1 &&
        !page.bulletItems?.length &&
        !page.gridCards?.length))
  ) {
    return (
      <div
        className="page-content-wrapper flex flex-col justify-between items-center text-center relative overflow-hidden box-border h-full"
        style={{
          backgroundColor: theme.pageBg,
          color: theme.pageTextColor,
        }}
      >
        {renderSubtlePageGeometry()}
        <div className="text-[9px] uppercase tracking-widest opacity-35 font-mono relative z-10">
          {page.headerTag || bookTitle}
        </div>
        <div className="my-auto opacity-20 flex flex-col items-center relative z-10">
          <Sparkles className="w-8 h-8" style={{ color: theme.accentColor }} />
        </div>
        <div className="text-[9px] uppercase tracking-widest opacity-35 font-mono relative z-10">
          Page {pageNumber}
        </div>
      </div>
    );
  }

  // 1. DYNAMIC COMPONENT BLOCKS RENDERING (If page has blocks)
  if (page.blocks && page.blocks.length > 0 && page.template !== 'cover-front' && page.template !== 'cover-back') {
    return (
      <div
        className="page-content-wrapper relative overflow-hidden flex flex-col justify-between h-full select-none"
        style={{
          backgroundColor: theme.pageBg,
          color: theme.pageTextColor,
        }}
      >
        {renderSubtlePageGeometry()}

        {/* Header Tag */}
        <div
          className="flex justify-between items-center pb-1.5 mb-2 text-[9px] font-bold tracking-[1.5px] uppercase opacity-60 shrink-0 relative z-10"
          style={{
            borderBottom: `1px solid ${theme.borderColor || 'rgba(0,0,0,0.08)'}`,
            color: theme.accentColor || '#64748b',
          }}
        >
          <span className="truncate max-w-[70%]">{page.headerTag || bookTitle}</span>
          <span>Page {pageNumber}</span>
        </div>

        {/* Content Blocks */}
        <div className="flex-1 overflow-hidden flex flex-col justify-center space-y-1 relative z-10">
          {page.blocks.map((block) => (
            <PageBlockRenderer
              key={block.id}
              block={block}
              themeAccentColor={theme.accentColor}
              themeTextColor={theme.pageTextColor}
              themePageBg={theme.pageBg}
            />
          ))}
        </div>

        {/* Footer */}
        <div
          className="flex justify-between items-center pt-1.5 mt-2 text-[8.5px] tracking-wider uppercase opacity-40 font-mono shrink-0 border-t border-black/5 relative z-10"
          style={{ color: theme.pageTextColor }}
        >
          <span>{bookAuthor}</span>
          <span>• {pageNumber} •</span>
        </div>
      </div>
    );
  }

  // 2. FRONT COVER WITH DIVERSE THEME ARCHETYPES
  if (page.template === 'cover-front') {
    // If it's a PDF page converted with exact cover image and user hasn't switched to text
    if (page.isPdfPage && page.imageUrl) {
      return (
        <div
          className="page-content-wrapper relative w-full h-full overflow-hidden flex items-center justify-center bg-white select-none"
          style={{
            backgroundColor: '#ffffff',
            padding: 0,
            margin: 0,
          }}
        >
          <img
            src={page.imageUrl}
            alt={page.title || bookTitle}
            className="w-full h-full object-contain pointer-events-none select-none"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
          {/* Realistic 3D Hardcover Spine Hinge Groove & Bevel */}
          <div
            className="absolute inset-y-0 left-0 w-[22px] pointer-events-none z-10"
            style={{
              background:
                'linear-gradient(to right, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.25) 18%, rgba(0,0,0,0.04) 40%, rgba(0,0,0,0.38) 68%, rgba(255,255,255,0.22) 82%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none z-10"
            style={{
              background:
                'linear-gradient(130deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 28%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.14) 100%)',
              boxShadow:
                'inset 0 1.5px 1px rgba(255,255,255,0.4), inset -1.5px 0 2px rgba(0,0,0,0.15), inset 0 -2px 3px rgba(0,0,0,0.3)',
            }}
          />
        </div>
      );
    }

    // Resolve matched template ID to render the exact matching bespoke visual cover
    const bTitle = (page.title || bookTitle || '').toLowerCase();
    const matchedTemplateId =
      page.coverStyle ||
      (page as any).templateId ||
      (bTitle.includes('digital mastery') || bTitle.includes('art of digital') ? 'tpl-digital-mastery' :
       bTitle.includes('atelier') || bTitle.includes('couture') || bTitle.includes('lookbook') || bTitle.includes('fashion') ? 'tpl-vogue-fashion' :
       bTitle.includes('autonomous') || bTitle.includes('spatial systems') || bTitle.includes('whitepaper') || bTitle.includes('aurelian') ? 'tpl-ai-tech' :
       bTitle.includes('étoile') || bTitle.includes('bistro') || bTitle.includes('degustation') || bTitle.includes('gourmet') ? 'tpl-gourmet-menu' :
       bTitle.includes('haven') || bTitle.includes('urban sanctuaries') || bTitle.includes('monolithic') || bTitle.includes('architectural') || bTitle.includes('residences') ? 'tpl-architectural-digest' :
       bTitle.includes('enchanted tales') || bTitle.includes('whispering forest') || bTitle.includes('enchanted') || bTitle.includes('storybook') || bTitle.includes('fairy tale') ? 'tpl-mystic-storybook' :
       bTitle.includes('wild horizons') || bTitle.includes('expedition') || bTitle.includes('wildlife') || bTitle.includes('nomad') ? 'tpl-creative-agency' :
       bTitle.includes('vertex') || bTitle.includes('saas metrics') || bTitle.includes('q3 performance') || bTitle.includes('eternal bloom') || bTitle.includes('wedding') || bTitle.includes('sakura') ? 'tpl-sakura-wedding' :
       bTitle.includes('chronicle') || bTitle.includes('newspaper') || bTitle.includes('broadsheet') || bTitle.includes('gazette') ? 'tpl-vintage-newspaper' :
       bTitle.includes('nordic') || bTitle.includes('furniture') || bTitle.includes('living catalog') || bTitle.includes('scandi') ? 'tpl-scandi-catalog' :
       bTitle.includes('metropolis') || bTitle.includes('infrastructure') || bTitle.includes('corporate brochure') || bTitle.includes('building the future') ? 'tpl-corporate-brochure' :
       bTitle.includes('forno') || bTitle.includes('toscana') || bTitle.includes('artisan cookbook') || bTitle.includes('cookbook') || bTitle.includes('cucina') ? 'tpl-artisan-cookbook' :
       bTitle.includes('amalfi') || bTitle.includes('capri') || bTitle.includes('dolce vita') || bTitle.includes('travel guide') ? 'tpl-amalfi-guide' :
       bTitle.includes('nexus') || bTitle.includes('cognition') || bTitle.includes('pitch deck') || bTitle.includes('series a') || bTitle.includes('series-a') ? 'tpl-venture-pitch' :
       bTitle.includes('veridian') || bTitle.includes('security & culture') || bTitle.includes('company handbook') || bTitle.includes('employee handbook') ? 'tpl-company-handbook' :
       bTitle.includes('balbianello') || bTitle.includes('summer gala') || bTitle.includes('royal invitation') || bTitle.includes('masquerade') ? 'tpl-royal-invitation' :
       bTitle.includes('philharmonic') || bTitle.includes('albert hall') || bTitle.includes('playbill') || bTitle.includes('mahler') || bTitle.includes('concert') ? 'tpl-theatre-playbill' :
       bTitle.includes('cyber blade') || bTitle.includes('shonen') || bTitle.includes('manga') || bTitle.includes('neon nemesis') ? 'tpl-manga-shonen' :
       bTitle.includes('apex') || bTitle.includes('gt-r') || bTitle.includes('hypercar') || bTitle.includes('supercar') ? 'tpl-supercar-apex' :
       theme.id === 'obsidian-gold' || theme.id === 'emerald-gold' ? 'tpl-digital-mastery' :
       theme.id === 'couture-taupe' || theme.id === 'editorial-ivory' ? 'tpl-vogue-fashion' :
       theme.id === 'spatial-navy' || theme.id === 'cyber-matrix' ? 'tpl-ai-tech' :
       theme.id === 'bistro-obsidian' || theme.id === 'gourmet-bistro' ? 'tpl-gourmet-menu' :
       theme.id === 'haven-slate' || theme.id === 'nordic-sage' ? 'tpl-architectural-digest' :
       theme.id === 'enchanted-plum' || theme.id === 'vintage-leather' ? 'tpl-mystic-storybook' :
       theme.id === 'wild-graphite' || theme.id === 'midnight-sapphire' ? 'tpl-creative-agency' :
       theme.id === 'vertex-indigo' || theme.id === 'sakura-blush' || theme.id === 'minimal-slate' ? 'tpl-sakura-wedding' :
       theme.id === 'chronicle-sepia' || theme.id === 'newspaper-broadsheet' ? 'tpl-vintage-newspaper' :
       theme.id === 'nordic-sand' || theme.id === 'catalog-minimal' ? 'tpl-scandi-catalog' :
       theme.id === 'metropolis-steel' || theme.id === 'brochure-corporate' ? 'tpl-corporate-brochure' :
       theme.id === 'toscana-terracotta' || theme.id === 'recipe-artisan' || theme.id === 'cookbook-rustic' ? 'tpl-artisan-cookbook' :
       theme.id === 'amalfi-turquoise' || theme.id === 'guidebook-travel' || theme.id === 'travel-mediterranean' ? 'tpl-amalfi-guide' :
       theme.id === 'nexus-cyber' || theme.id === 'presentation-pitch' || theme.id === 'deck-pitch' || theme.id === 'obsidian-neon' ? 'tpl-venture-pitch' :
       theme.id === 'veridian-emerald' || theme.id === 'handbook-slate' ? 'tpl-company-handbook' :
       theme.id === 'balbianello-gold' || theme.id === 'invitation-luxury' || theme.id === 'royal-gold' ? 'tpl-royal-invitation' :
       theme.id === 'philharmonic-brass' || theme.id === 'booklet-theatre' ? 'tpl-theatre-playbill' :
       theme.id === 'cyberblade-violet' || theme.id === 'manga-popart' ? 'tpl-manga-shonen' :
       theme.id === 'apex-crimson' || theme.id === 'supercar-carbon' ? 'tpl-supercar-apex' :
       'tpl-digital-mastery');

    return (
      <div className="w-full h-full relative box-border overflow-hidden select-none">
        <CoverArtworkRenderer
          templateId={matchedTemplateId}
          title={page.title || bookTitle}
          subtitle={page.subtitle}
          author={page.footerNote || bookAuthor}
          headerTag={page.headerTag}
          footerNote={page.footerNote}
          coverImageUrl={page.imageUrl || page.coverImageUrl || coverImageUrl}
          isInteractiveCover={true}
        />
      </div>
    );
  }

  // 2. BACK COVER
  if (page.template === 'cover-back') {
    if (page.isPdfPage && page.imageUrl) {
      return (
        <div
          className="page-content-wrapper relative w-full h-full overflow-hidden flex items-center justify-center bg-white select-none"
          style={{
            backgroundColor: '#ffffff',
            padding: 0,
            margin: 0,
          }}
        >
          <img
            src={page.imageUrl}
            alt={page.title || 'Back Cover'}
            className="w-full h-full object-contain pointer-events-none select-none"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
          {/* Right-side Spine Hinge Groove for Back Cover */}
          <div
            className="absolute inset-y-0 right-0 w-[22px] pointer-events-none z-10"
            style={{
              background:
                'linear-gradient(to left, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.25) 18%, rgba(0,0,0,0.04) 40%, rgba(0,0,0,0.38) 68%, rgba(255,255,255,0.22) 82%, transparent 100%)',
            }}
          />
        </div>
      );
    }

    const spineAndSheen = (
      <>
        {/* Right-side Spine Binding & French Groove on Back Cover */}
        <div
          className="absolute inset-y-0 right-0 w-[24px] pointer-events-none z-20"
          style={{
            background:
              'linear-gradient(to left, rgba(0,0,0,0.7) 0%, rgba(255,255,255,0.16) 18%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.48) 68%, rgba(0,0,0,0.22) 76%, rgba(255,255,255,0.12) 84%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none z-20"
          style={{
            background:
              'linear-gradient(230deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.01) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.24) 100%)',
            boxShadow:
              'inset 0 1px 1px rgba(255,255,255,0.2), inset 0 -2px 3px rgba(0,0,0,0.48)',
          }}
        />
      </>
    );

    // 1. Museum Plinth Colophon — The Art of Digital Mastery (obsidian-gold)
    if (theme.id === 'obsidian-gold') {
      return (
        <div
          className="w-full h-full px-8 py-9 flex flex-col justify-between items-center text-center relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-50"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(10,10,10,0.52) 0%, rgba(7,7,7,0.82) 72%, rgba(5,5,5,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          <div className="relative z-10 flex flex-col items-center gap-2">
            <div className="w-px h-7" style={{ backgroundColor: theme.accentColor }} />
            <span className="text-[9px] tracking-[0.34em] uppercase font-medium" style={{ color: theme.accentColor }}>
              First Edition · 2026
            </span>
          </div>

          <div className="relative z-10 my-auto max-w-[260px] py-6 border-y" style={{ borderColor: 'rgba(201,174,114,0.24)' }}>
            <p className="font-serif italic text-[14.5px] leading-[1.65]" style={{ color: theme.textColor }}>
              “{page.paragraph1 || 'A quiet monograph uniting classical proportion with enduring digital craft.'}”
            </p>
            <div className="mt-4 text-[9.5px] tracking-[0.22em] uppercase" style={{ color: theme.accentColor }}>
              {page.authorName || 'Alexander Sterling'}
            </div>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-2">
            <div
              className="w-24 h-4 opacity-80"
              style={{
                background:
                  'repeating-linear-gradient(to right, #f3f0ea 0, #f3f0ea 1.5px, transparent 1.5px, transparent 4px, #f3f0ea 4px, #f3f0ea 6.5px, transparent 6.5px, transparent 9px)',
              }}
            />
            <span className="text-[8.5px] font-mono tracking-[0.18em] opacity-65">
              {page.isbn || 'ISBN 978-0-201-89683-1'}
            </span>
            <span className="text-[9px] tracking-[0.18em] uppercase opacity-50">
              {page.publisherName || 'Lumina Press International'}
            </span>
          </div>
        </div>
      );
    }

    // 2. Parisian Asymmetric Fashion Masthead — L’Atelier Haute Couture (couture-taupe)
    if (theme.id === 'couture-taupe') {
      return (
        <div
          className="w-full h-full px-8 py-9 flex flex-col justify-between items-start text-left relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-[50%_18%] pointer-events-none select-none z-0 opacity-85"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(28,24,22,0.78) 0%, rgba(28,24,22,0.22) 34%, rgba(28,24,22,0.34) 58%, rgba(22,19,17,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          <div className="relative z-10 w-full flex items-start justify-between pr-3">
            <div>
              <div className="font-serif text-[32px] tracking-[0.06em] leading-none font-normal" style={{ color: theme.textColor }}>
                L’ATELIER
              </div>
              <div className="mt-2 text-[9px] tracking-[0.34em] uppercase" style={{ color: theme.accentColor }}>
                Haute Couture · Paris
              </div>
            </div>
            <span className="font-serif text-sm tracking-[0.1em] pt-1" style={{ color: theme.accentColor }}>
              N° 28
            </span>
          </div>

          <div className="relative z-10 w-full pr-4">
            <div className="w-12 h-px mb-5" style={{ backgroundColor: theme.accentColor }} />
            <p className="font-serif italic text-[13.5px] leading-[1.68] max-w-[26ch] opacity-90">
              {page.paragraph1 || 'A quiet portrait of Parisian savoir-faire — sculpted black taffeta, warm champagne gold, and alabaster wool.'}
            </p>
            <div className="mt-4 text-[9.5px] tracking-[0.2em] uppercase" style={{ color: theme.accentColor }}>
              {page.authorName || '— Hélène Vance'}
            </div>
            <div className="mt-6 pt-3 border-t flex items-center justify-between text-[8.5px] tracking-[0.18em] uppercase opacity-60" style={{ borderColor: 'rgba(246,244,239,0.16)' }}>
              <span>{page.publisherName || 'Maison L’Atelier Paris'}</span>
              <span>{page.isbn || 'ISSN 2459-8828'}</span>
            </div>
          </div>
        </div>
      );
    }

    // 3. Aerospace Technical Dossier — Autonomous Spatial Systems (spatial-navy)
    if (theme.id === 'spatial-navy') {
      return (
        <div
          className="w-full h-full px-7 py-8 flex flex-col justify-between items-start text-left relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-45"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(6,16,34,0.8) 0%, rgba(6,16,34,0.52) 48%, rgba(5,12,26,0.9) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          {/* Precision grid crosshair */}
          <div className="absolute top-6 right-9 w-5 h-5 border-t border-r pointer-events-none z-10 opacity-45" style={{ borderColor: theme.accentColor }} />
          <div className="absolute bottom-6 left-7 w-5 h-5 border-b border-l pointer-events-none z-10 opacity-45" style={{ borderColor: theme.accentColor }} />

          <div className="relative z-10 w-full pr-4 flex items-center justify-between text-[9px] font-mono tracking-[0.2em] uppercase pb-3 border-b" style={{ borderColor: 'rgba(124,180,245,0.22)', color: theme.accentColor }}>
            <span>DOC // {page.isbn || 'AUR-WP-2026-04'}</span>
            <span>v4.2</span>
          </div>

          <div className="relative z-10 my-auto w-full pr-4 space-y-5">
            <div className="font-mono text-[9.5px] tracking-[0.16em] leading-[1.9] opacity-65">
              <div>LAT &nbsp;37.7749° N</div>
              <div>LON &nbsp;122.4194° W</div>
              <div>ALT &nbsp;512.4 m MSL</div>
              <div>REF &nbsp;PRPA-SPATIAL-CORE</div>
            </div>
            <div className="pl-3.5 border-l-2" style={{ borderColor: theme.accentColor }}>
              <p className="text-[12.5px] leading-[1.68] opacity-90 max-w-[30ch]">
                {page.paragraph1 || 'A concise architectural briefing on orbital Earth observation, LiDAR terrain fusion, and resilient autonomous execution.'}
              </p>
              <div className="mt-3 text-[9.5px] font-mono tracking-[0.14em] uppercase" style={{ color: theme.accentColor }}>
                {page.authorName || '— Dr. Evelyn Chen'}
              </div>
            </div>
          </div>

          <div className="relative z-10 w-full pr-4 pt-3 border-t flex items-center justify-between text-[8.5px] font-mono tracking-[0.16em] uppercase opacity-55" style={{ borderColor: 'rgba(124,180,245,0.18)' }}>
            <span>{page.publisherName || 'Aurelian Systems, Inc.'}</span>
            <span>{page.priceTag || '$45.00 USD'}</span>
          </div>
        </div>
      );
    }

    // 4. Candlelit Michelin Crest Card — L’Étoile Bistro & Wine (bistro-obsidian)
    if (theme.id === 'bistro-obsidian') {
      return (
        <div
          className="w-full h-full p-5 flex flex-col relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-48"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(16,12,10,0.62) 0%, rgba(10,8,6,0.84) 75%, rgba(6,5,4,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          <div className="relative z-10 w-full h-full border p-1.5 box-border flex flex-col" style={{ borderColor: 'rgba(209,178,114,0.45)', backgroundColor: 'rgba(10,8,6,0.34)' }}>
            <div className="w-full h-full border px-6 py-7 flex flex-col justify-between items-center text-center box-border" style={{ borderColor: 'rgba(209,178,114,0.2)' }}>
              <div className="flex items-center gap-3 text-sm tracking-[0.25em]" style={{ color: theme.accentColor }}>
                <span>✦</span><span>✦</span><span>✦</span>
              </div>

              <div className="my-auto space-y-3">
                <div className="font-serif text-[22px] tracking-[0.16em] uppercase" style={{ color: theme.accentColor }}>
                  L’ÉTOILE
                </div>
                <div className="text-[8.5px] tracking-[0.34em] uppercase opacity-65">
                  Bistro &amp; Wine · Paris
                </div>
                <div className="w-10 h-px mx-auto my-3" style={{ backgroundColor: theme.accentColor, opacity: 0.6 }} />
                <p className="font-serif italic text-[13px] leading-[1.68] opacity-88 max-w-[24ch] mx-auto">
                  {page.paragraph1 || 'Three Michelin stars of classic Parisian warmth — seasonal courses, Grand Cru pairings, and candlelit hospitality.'}
                </p>
              </div>

              <div className="space-y-1.5 text-[8.5px] tracking-[0.2em] uppercase opacity-60">
                <div>14 Rue du Faubourg Saint-Honoré</div>
                <div style={{ color: theme.accentColor }}>Tue – Sun · 19:00 · {page.priceTag || '€285'}</div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 5. Architectural Coastal Folio — Haven Luxury Residences (haven-slate)
    if (theme.id === 'haven-slate') {
      return (
        <div
          className="w-full h-full px-8 py-9 flex flex-col justify-between items-start text-left relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-85"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(13,20,26,0.72) 0%, rgba(13,20,26,0.18) 36%, rgba(13,20,26,0.45) 60%, rgba(10,16,22,0.94) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          {/* Architectural vertical sunset-amber margin rule */}
          <div className="absolute left-5 top-9 bottom-9 w-[2px] z-10 pointer-events-none" style={{ backgroundColor: theme.accentColor, opacity: 0.7 }} />

          <div className="relative z-10 pl-3 w-full pr-3">
            <div className="text-[30px] font-light tracking-[0.36em] leading-none" style={{ color: theme.textColor }}>
              HAVEN
            </div>
            <div className="mt-2.5 text-[8.5px] tracking-[0.28em] uppercase" style={{ color: theme.accentColor }}>
              Coastal Estates · Portfolio 2026
            </div>
          </div>

          <div className="relative z-10 pl-3 w-full pr-4 flex flex-col gap-5">
            <p className="font-serif italic text-[13px] leading-[1.65] max-w-[26ch] opacity-88">
              {page.paragraph1 || 'A quiet study of cantilevered coastal architecture, honed travertine, and sunset light.'}
            </p>
            <div className="flex items-end justify-between gap-3 pt-4 border-t" style={{ borderColor: 'rgba(217,179,132,0.22)' }}>
              <div className="space-y-1 text-[8.5px] tracking-[0.18em] uppercase opacity-65">
                <div>{page.authorName || 'Kengo Studio'}</div>
                <div>{page.publisherName || 'Haven Private Estates'}</div>
              </div>
              <div className="bg-white/95 px-2.5 py-1 flex flex-col items-center shrink-0" style={{ borderRadius: '1px' }}>
                <div
                  className="w-20 h-3.5"
                  style={{
                    background:
                      'repeating-linear-gradient(to right, #0d141a 0, #0d141a 1.5px, #fff 1.5px, #fff 3.5px, #0d141a 3.5px, #0d141a 6px, #fff 6px, #fff 8px)',
                  }}
                />
                <span className="text-[7px] font-mono text-[#0d141a] tracking-wider mt-0.5">
                  {page.isbn || 'HVN-2026-CA'}
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 6. Fairy-Tale Storybook Arch Keepsake — Enchanted Tales (enchanted-plum)
    if (theme.id === 'enchanted-plum') {
      return (
        <div
          className="w-full h-full px-7 py-7 flex flex-col items-center justify-center relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-[50%_58%] scale-[1.12] pointer-events-none select-none z-0 opacity-50"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 42%, rgba(36,22,48,0.58) 0%, rgba(24,14,34,0.82) 72%, rgba(16,9,24,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          {/* Soft firefly lantern radial glow */}
          <div
            className="absolute inset-0 pointer-events-none z-[2]"
            style={{
              background:
                'radial-gradient(circle at 50% 34%, rgba(244,208,125,0.16) 0%, rgba(244,208,125,0.04) 36%, transparent 66%)',
            }}
          />
          {/* Rounded-top storybook arch frame */}
          <div
            className="relative z-10 w-full h-full border px-6 py-8 flex flex-col justify-between items-center text-center box-border"
            style={{
              borderColor: 'rgba(244,208,125,0.42)',
              borderRadius: '999px 999px 10px 10px',
            }}
          >
            <div className="flex flex-col items-center gap-2 pt-3">
              <div className="flex items-center gap-2 text-xs" style={{ color: theme.accentColor }}>
                <span>✧</span>
                <span className="text-[15px]">☾</span>
                <span>✧</span>
              </div>
              <div className="text-[8.5px] tracking-[0.28em] uppercase opacity-75" style={{ color: theme.accentColor }}>
                Woodland Fable
              </div>
            </div>

            <div className="my-auto flex flex-col items-center gap-3">
              <div className="font-serif text-[23px] leading-tight tracking-[0.04em]" style={{ color: theme.textColor }}>
                Enchanted Tales
              </div>
              <div className="flex items-center gap-2 opacity-65" style={{ color: theme.accentColor }}>
                <span className="w-6 h-px" style={{ backgroundColor: theme.accentColor }} />
                <span className="text-[10px]">✿</span>
                <span className="w-6 h-px" style={{ backgroundColor: theme.accentColor }} />
              </div>
              <p className="font-serif italic text-[13px] leading-[1.7] max-w-[23ch] opacity-90">
                {page.paragraph1 || 'Stories grow where magic lives — follow Pippin beneath glowing toadstools and starry skies.'}
              </p>
              <div className="text-[9px] tracking-[0.18em] uppercase opacity-80" style={{ color: theme.accentColor }}>
                {page.authorName || 'Clara & Timothy Nightingale'}
              </div>
            </div>

            <div className="space-y-1 text-[8px] tracking-[0.2em] uppercase opacity-65">
              <div>First Illustrated Edition · Ages 4–10</div>
              <div style={{ color: theme.accentColor }}>{page.publisherName || 'Fable & Quill Press · London'}</div>
            </div>
          </div>
        </div>
      );
    }

    // 7. Field Journal Yellow Portal Frame — Wild Horizons (wild-graphite)
    if (theme.id === 'wild-graphite') {
      return (
        <div
          className="w-full h-full px-7 py-8 flex flex-col justify-between items-start text-left relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {spineAndSheen}
          {/* Iconic crisp yellow magazine frame emblem header */}
          <div className="relative z-10 w-full flex items-center gap-3.5 pb-3.5 border-b" style={{ borderColor: 'rgba(242,197,44,0.32)' }}>
            <div className="w-5 h-8 border-[3px] shrink-0" style={{ borderColor: theme.accentColor }} />
            <div>
              <div className="text-[18px] font-extrabold tracking-[0.14em] leading-none uppercase" style={{ color: theme.textColor }}>
                WILD HORIZONS
              </div>
              <div className="mt-1 text-[8px] tracking-[0.26em] uppercase opacity-75">
                Wildlife Journal · Vol. VI
              </div>
            </div>
          </div>

          {page.imageUrl && (
            <div
              className="relative z-10 w-full h-[38%] my-3 overflow-hidden border-[2px]"
              style={{ borderColor: theme.accentColor, boxShadow: '0 10px 26px rgba(0,0,0,0.45)' }}
            >
              <img
                src={page.imageUrl}
                alt="Wild Horizons field dispatch"
                className="w-full h-full object-cover object-[50%_72%] pointer-events-none select-none block"
              />
            </div>
          )}

          <div className="relative z-10 my-auto w-full space-y-3 pr-2">
            <p className="text-[12px] leading-[1.6] font-medium max-w-[30ch] opacity-92">
              {page.paragraph1 || 'Forty-two days above 4,850 meters in Ladakh tracking the elusive Himalayan snow leopard.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 px-2.5 border-l-[3px] font-mono text-[8px] tracking-[0.16em] uppercase" style={{ borderColor: theme.accentColor, backgroundColor: 'rgba(255,255,255,0.05)', color: theme.accentColor }}>
              <span>{page.headerTag || '4,850M · 600MM F/4 · ISO 800 · LADAKH'}</span>
            </div>
            <div className="text-[8.5px] tracking-[0.2em] uppercase opacity-70">
              Photo Dispatch — {page.authorName || 'Marcus Vance, FRGS'}
            </div>
          </div>

          <div className="relative z-10 w-full flex items-end justify-between gap-3 pt-4 border-t" style={{ borderColor: 'rgba(242,245,247,0.14)' }}>
            <div className="space-y-1 text-[8px] tracking-[0.18em] uppercase opacity-65">
              <div>{page.publisherName || 'Wild Horizons Society Press'}</div>
              <div style={{ color: theme.accentColor }}>30% Supports Snow Leopard Trust</div>
            </div>
            <div className="bg-white px-2.5 py-1.5 flex flex-col items-center shrink-0" style={{ borderRadius: '1px' }}>
              <div className="text-[7px] font-bold tracking-widest text-[#111] mb-0.5">{page.priceTag || 'USD 9.99'}</div>
              <div
                className="w-20 h-4"
                style={{
                  background:
                    'repeating-linear-gradient(to right, #111 0, #111 1.5px, #fff 1.5px, #fff 3.5px, #111 3.5px, #111 5.5px, #fff 5.5px, #fff 8px)',
                }}
              />
              <span className="text-[6.5px] font-mono text-[#111] tracking-wider mt-0.5">
                {page.isbn || '978-1-84976-552-1'}
              </span>
            </div>
          </div>
        </div>
      );
    }

    // 8. Executive Glassmorphic KPI Scorecard — Vertex SaaS (vertex-indigo)
    if (theme.id === 'vertex-indigo') {
      const kpis = [
        { label: 'ARR', val: '$48.7M', delta: '+28.4%' },
        { label: 'CUSTOMERS', val: '3,842', delta: '+21.7%' },
        { label: 'REVENUE', val: '$12.9M', delta: '+26.3%' },
        { label: 'NRR', val: '118%', delta: '+6.5pp' },
      ];
      return (
        <div
          className="w-full h-full px-7 py-8 flex flex-col justify-between items-start text-left relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-38"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(13,18,40,0.78) 0%, rgba(13,18,40,0.68) 48%, rgba(9,12,28,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          <div
            className="absolute -top-12 -right-12 w-48 h-48 rounded-full pointer-events-none z-[2]"
            style={{ background: 'radial-gradient(circle, rgba(167,139,250,0.22) 0%, transparent 70%)' }}
          />
          <div className="relative z-10 w-full flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-6 h-6 flex items-center justify-center font-bold text-xs"
                style={{
                  background: 'linear-gradient(135deg, #a78bfa, #38bdf8)',
                  color: '#090c18',
                  clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)',
                }}
              />
              <div>
                <div className="text-sm font-bold tracking-[0.2em] uppercase leading-none">VERTEX</div>
                <div className="text-[7.5px] tracking-[0.3em] uppercase opacity-60 mt-1">Q3 Report</div>
              </div>
            </div>
            <span className="text-[8.5px] font-mono tracking-[0.18em] px-2 py-0.5 border" style={{ borderColor: 'rgba(167,139,250,0.35)', color: theme.accentColor, borderRadius: '2px' }}>
              {page.headerTag || 'NYSE: VRTX'}
            </span>
          </div>

          <div className="relative z-10 w-full my-auto space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-3.5 border"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    borderColor: 'rgba(167,139,250,0.22)',
                    borderRadius: '4px',
                  }}
                >
                  <div className="text-[7.5px] tracking-[0.22em] uppercase opacity-60">{kpi.label}</div>
                  <div className="text-[20px] font-bold tracking-tight mt-1 leading-none">{kpi.val}</div>
                  <div className="text-[8.5px] font-mono mt-1.5" style={{ color: theme.accentColor }}>
                    ↑ {kpi.delta}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11.5px] leading-[1.6] opacity-75 max-w-[32ch]">
              {page.paragraph1 || 'Driving sustainable growth and delivering lasting value through unified enterprise telemetry.'}
            </p>
          </div>

          <div className="relative z-10 w-full pt-3 border-t flex items-center justify-between text-[7.5px] font-mono tracking-[0.16em] uppercase opacity-55" style={{ borderColor: 'rgba(241,244,255,0.14)' }}>
            <span>{page.publisherName || 'Vertex Enterprise Cloud Inc.'}</span>
            <span>{page.priceTag || 'Form 10-Q'}</span>
          </div>
        </div>
      );
    }

    // 9. 1920 Light Newsprint Broadsheet Back Page — The Chronicle (chronicle-sepia)
    if (theme.id === 'chronicle-sepia') {
      return (
        <div
          className="w-full h-full px-6 py-7 flex flex-col justify-between items-stretch text-left relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {spineAndSheen}
          {/* Double-ruled newspaper masthead */}
          <div className="relative z-10 border-t-[2.5px] border-b border-double pb-2 pt-2 text-center" style={{ borderColor: theme.textColor }}>
            <div className="font-serif text-[23px] font-bold tracking-[0.06em] leading-none" style={{ color: theme.textColor }}>
              The Chronicle
            </div>
            <div className="mt-1.5 pt-1 border-t flex items-center justify-between text-[7.5px] tracking-[0.18em] uppercase font-serif" style={{ borderColor: 'rgba(31,26,20,0.35)' }}>
              <span>Est. 1810</span>
              <span>Tuesday, May 18, 1920</span>
              <span>{page.priceTag || 'One Penny'}</span>
            </div>
          </div>

          {/* Authentic archival engraving window */}
          {page.imageUrl && (
            <div className="relative z-10 my-2.5 p-1 border" style={{ borderColor: theme.textColor, backgroundColor: '#efe5cf' }}>
              <div className="w-full h-[142px] overflow-hidden border" style={{ borderColor: 'rgba(31,26,20,0.45)' }}>
                <img
                  src={page.imageUrl}
                  alt="London archival engraving"
                  className="w-full h-full object-cover object-center scale-[1.06] pointer-events-none select-none block sepia-[0.25] contrast-[1.05]"
                />
              </div>
              <div className="text-[6.5px] font-serif italic tracking-[0.12em] uppercase text-center pt-1 opacity-75">
                London · St. Paul&apos;s Cathedral &amp; Thames Bridge, 1920
              </div>
            </div>
          )}

          {/* Authentic 2-column broadsheet back page */}
          <div className="relative z-10 my-auto grid grid-cols-2 gap-3.5 py-2.5 font-serif">
            <div className="pr-3 border-r space-y-2" style={{ borderColor: 'rgba(31,26,20,0.28)' }}>
              <div className="text-[7.5px] font-bold tracking-[0.2em] uppercase pb-1 border-b" style={{ borderColor: 'rgba(31,26,20,0.25)' }}>
                Editorial Notice
              </div>
              <p className="text-[10px] leading-[1.52] opacity-88">
                {page.paragraph1 || 'Published every morning at Ludgate Circus with special Reuter cables, Westminster sketches, and Royal Exchange quotations.'}
              </p>
              <div className="text-[7.5px] italic opacity-70 pt-0.5">
                {page.authorName || 'A. Sterling, Editor'}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-[7.5px] font-bold tracking-[0.2em] uppercase pb-1 border-b" style={{ borderColor: 'rgba(31,26,20,0.25)' }}>
                Postal Rates
              </div>
              <div className="text-[9px] leading-[1.58] space-y-0.5 opacity-85">
                <div className="flex justify-between"><span>London Daily</span><span className="font-mono">1d</span></div>
                <div className="flex justify-between"><span>Inland Post</span><span className="font-mono">1½d</span></div>
                <div className="flex justify-between"><span>Imperial Mail</span><span className="font-mono">2d</span></div>
                <div className="flex justify-between"><span>Air-Mail Paris</span><span className="font-mono">6d</span></div>
              </div>
              <div className="text-[7px] tracking-[0.14em] uppercase pt-1.5 border-t opacity-70" style={{ borderColor: 'rgba(31,26,20,0.22)' }}>
                {page.isbn || 'ISSN 0963-1810'}
              </div>
            </div>
          </div>

          {/* Boxed printer's imprint */}
          <div className="relative z-10 border px-4 py-2.5 text-center font-serif" style={{ borderColor: theme.textColor }}>
            <div className="text-[7.5px] font-bold tracking-[0.2em] uppercase">
              {page.publisherName || 'The Chronicle Printing House'}
            </div>
            <div className="text-[7.5px] tracking-[0.14em] opacity-75 mt-0.5">
              142 Fleet Street, Ludgate Circus, London EC4 · Telegrams: CHRONICLE LONDON
            </div>
          </div>
        </div>
      );
    }

    // 10. Minimalist Circular Monogram Stamp (N / E) — Nordic Essentials (nordic-sand)
    if (theme.id === 'nordic-sand') {
      return (
        <div
          className="w-full h-full px-8 py-8 flex flex-col justify-between items-center text-center relative box-border overflow-hidden select-none"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-[38%_center] pointer-events-none select-none z-0 opacity-62"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(232,223,207,0.82) 0%, rgba(226,216,198,0.58) 54%, rgba(214,202,182,0.72) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}
          {/* 4-corner micro labels */}
          <div className="relative z-10 w-full flex items-center justify-between text-[8px] tracking-[0.26em] uppercase opacity-75">
            <span>Stockholm</span>
            <span>Copenhagen</span>
          </div>

          {/* Center N / E circular hairline emblem */}
          <div className="relative z-10 my-auto flex flex-col items-center gap-6">
            <div
              className="w-28 h-28 rounded-full border flex flex-col items-center justify-center backdrop-blur-[1px]"
              style={{ borderColor: theme.textColor, backgroundColor: 'rgba(241,235,223,0.42)' }}
            >
              <span className="text-[26px] font-light tracking-[0.2em] leading-none pl-[0.2em]">N</span>
              <span className="w-10 h-px my-2" style={{ backgroundColor: theme.textColor }} />
              <span className="text-[26px] font-light tracking-[0.2em] leading-none pl-[0.2em]">E</span>
            </div>
            <div className="space-y-2">
              <div className="text-[11px] font-medium tracking-[0.26em] uppercase">
                {page.title || 'Nordic Essentials'}
              </div>
              <p className="text-[11.5px] leading-[1.6] opacity-78 max-w-[26ch] mx-auto">
                {page.paragraph1 || 'Inspired by nature. Made for modern life.'}
              </p>
            </div>
          </div>

          <div className="relative z-10 w-full flex items-center justify-between text-[8px] tracking-[0.22em] uppercase opacity-65 pt-3 border-t" style={{ borderColor: 'rgba(44,39,31,0.18)' }}>
            <span>Birger Jarlsgatan 18</span>
            <span>Collection 2026</span>
          </div>
        </div>
      );
    }

    if (theme.id === 'metropolis-steel') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between relative box-border overflow-hidden select-none p-7 md:p-9"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none select-none z-0 opacity-50"
              />
              <div
                className="absolute inset-0 pointer-events-none z-0"
                style={{
                  background:
                    'linear-gradient(155deg, rgba(10,24,42,0.88) 0%, rgba(12,30,51,0.52) 48%, rgba(10,22,38,0.82) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Subtle diagonal slash highlight behind metallic ribbon */}
          <div
            className="absolute inset-0 pointer-events-none z-[1]"
            style={{
              background: 'linear-gradient(135deg, rgba(77,163,232,0.42) 0%, rgba(215,221,228,0.5) 100%)',
              clipPath: 'polygon(100% 31%, 100% 34%, 16% 100%, 12.5% 100%)',
            }}
          />

          {/* Brushed silver diagonal corporate ribbon */}
          <div
            className="absolute inset-0 pointer-events-none z-[2]"
            style={{
              background: 'linear-gradient(135deg, #d7dde4 0%, #b3bdc8 55%, #8f9ba8 100%)',
              clipPath: 'polygon(100% 34%, 100% 100%, 16% 100%)',
            }}
          />

          {/* Top-left corporate masthead on steel navy */}
          <div className="relative z-10 max-w-[78%] space-y-4">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-sm border flex items-center justify-center shrink-0"
                style={{ borderColor: 'rgba(201,209,218,0.5)', backgroundColor: 'rgba(77,163,232,0.12)' }}
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#f2f6fa" strokeWidth="1.9" strokeLinecap="square" strokeLinejoin="miter">
                  <path d="M4 19V5l8 9 8-9v14" />
                </svg>
              </div>
              <div className="leading-none">
                <div className="text-[12px] font-bold tracking-[0.26em] uppercase">Metropolis</div>
                <div className="text-[9px] tracking-[0.3em] uppercase opacity-75 mt-1">Enterprises</div>
              </div>
            </div>

            <div className="w-10 h-[2px]" style={{ backgroundColor: theme.accentColor }} />

            <p className="text-[12px] leading-[1.6] font-normal opacity-85 max-w-[26ch]">
              {page.paragraph1 || 'Building the future through clean energy, mobility, and global infrastructure.'}
            </p>
          </div>

          {/* Bottom-right pillars on brushed silver ribbon (navy ink) */}
          <div
            className="relative z-10 self-end text-right flex flex-col items-end gap-2.5 pb-0.5"
            style={{ color: '#0c1e33' }}
          >
            <div className="space-y-1 text-[8.5px] font-bold tracking-[0.2em] uppercase">
              <div>Strategic Growth</div>
              <div>Innovative Solutions</div>
              <div>Global Impact</div>
            </div>
            <div className="w-8 h-[1.5px] opacity-40" style={{ backgroundColor: '#0c1e33' }} />
            <div className="text-[7.5px] font-semibold tracking-[0.2em] uppercase opacity-75">
              {page.footerNote || 'LSE: MTP · NYSE: MTPE'}
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'toscana-terracotta') {
      return (
        <div
          className="w-full h-full flex items-center justify-center relative box-border overflow-hidden select-none p-7 md:p-9"
          style={{ background: theme.bgGradient, color: '#261810' }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-85"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(42,22,12,0.34) 0%, rgba(28,14,8,0.7) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Centered warm parchment Tuscan recipe card inset */}
          <div
            className="relative z-10 w-full h-full max-w-[92%] max-h-[88%] rounded-[4px] p-1.5 flex flex-col box-border"
            style={{
              backgroundColor: '#f2e6d0',
              boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
            }}
          >
            <div
              className="w-full h-full border-[1.5px] rounded-[2px] px-5 py-6 flex flex-col justify-between items-center text-center relative box-border"
              style={{ borderColor: '#c46d45' }}
            >
              <div className="w-full space-y-2">
                <div className="text-[7.5px] font-bold tracking-[0.26em] uppercase" style={{ color: '#c46d45' }}>
                  {page.headerTag || 'Ricette della Tradizione'}
                </div>
                <div className="flex items-center justify-center gap-2 opacity-60">
                  <span className="w-7 h-px" style={{ backgroundColor: '#c46d45' }} />
                  <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: '#c46d45' }} />
                  <span className="w-7 h-px" style={{ backgroundColor: '#c46d45' }} />
                </div>
              </div>

              <div className="space-y-3 my-auto">
                <div>
                  <div className="text-[18px] md:text-[20px] font-bold tracking-[0.08em] leading-tight uppercase font-serif">
                    Il Forno
                  </div>
                  <div className="text-[10px] italic tracking-[0.14em] opacity-75 font-serif">
                    della Toscana
                  </div>
                </div>
                <p className="text-[12px] italic leading-[1.6] font-serif opacity-85 max-w-[22ch] mx-auto">
                  “{page.paragraph1 || 'La buona tavola è il cuore della casa.'}”
                </p>
                <div className="text-[8px] tracking-[0.18em] uppercase opacity-65">
                  {page.authorName || 'Nonna Beatrice & Marco'}
                </div>
              </div>

              <div className="w-full pt-3 border-t flex items-center justify-between text-[7px] font-semibold tracking-[0.18em] uppercase opacity-75" style={{ borderColor: 'rgba(196,109,69,0.35)' }}>
                <span>Chianti</span>
                <span>Est. 1934</span>
                <span>Firenze</span>
              </div>

              {/* Terracotta wax-style seal stamp */}
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center absolute -bottom-5 left-1/2 -translate-x-1/2 border-2"
                style={{
                  backgroundColor: '#b85c36',
                  borderColor: '#f2e6d0',
                  boxShadow: '0 6px 14px rgba(0,0,0,0.38)',
                  color: '#f7eee0',
                }}
              >
                <span className="text-[6px] font-bold tracking-[0.14em] uppercase leading-tight text-center">
                  Cucina<br />1934
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'amalfi-turquoise') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between relative box-border overflow-hidden select-none p-7 md:p-8"
          style={{
            background: 'linear-gradient(155deg, #f6efe2 0%, #ede3d0 100%)',
            color: '#0f293d',
          }}
        >
          {spineAndSheen}

          {/* Subtle coastal top ribbon */}
          <div className="relative z-10 w-full flex items-center justify-between pb-3 border-b" style={{ borderColor: 'rgba(15,41,61,0.18)' }}>
            <div>
              <div className="text-[8px] font-bold tracking-[0.26em] uppercase" style={{ color: '#0d5c6e' }}>
                Carte Postale
              </div>
              <div className="text-[7px] tracking-[0.22em] uppercase opacity-55 mt-0.5">
                Positano · Isola di Capri
              </div>
            </div>

            {/* Postage stamp + wavy cancellation mark */}
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 36 16" className="w-8 h-3.5 opacity-60" fill="none" stroke="#c82b6e" strokeWidth="1.2">
                <path d="M1 4c4-3 8 3 12 0s8 3 12 0 6 2 10 0" />
                <path d="M1 9c4-3 8 3 12 0s8 3 12 0 6 2 10 0" />
                <path d="M1 14c4-3 8 3 12 0s8 3 12 0 6 2 10 0" />
              </svg>
              <div
                className="w-12 h-14 p-1 border border-dashed flex flex-col items-center justify-between text-center rounded-[1px]"
                style={{ borderColor: '#0d5c6e', backgroundColor: '#faf7f1' }}
              >
                <div className="w-full h-8 flex items-center justify-center" style={{ background: 'linear-gradient(160deg, #16869b 0%, #0b3c53 100%)', color: '#faf7f1' }}>
                  <span className="text-[6.5px] font-bold tracking-[0.14em]">40°N</span>
                </div>
                <div className="text-[5.5px] font-bold tracking-[0.18em] uppercase leading-none" style={{ color: '#0f293d' }}>
                  Italia
                </div>
              </div>
            </div>
          </div>

          {/* Framed Amalfi Coast postcard photo strip */}
          {page.imageUrl && (
            <div className="relative z-10 w-full my-3 p-1 bg-white/90 border shadow-sm" style={{ borderColor: 'rgba(15,41,61,0.18)' }}>
              <div className="w-full h-[142px] overflow-hidden">
                <img
                  src={page.imageUrl}
                  alt="Amalfi Coast & Capri"
                  className="w-full h-full object-cover object-[50%_56%] pointer-events-none select-none block"
                />
              </div>
            </div>
          )}

          {/* Two-column vintage postcard body */}
          <div className="relative z-10 grid grid-cols-[1.1fr_0.9fr] gap-4 my-auto py-2">
            <div className="flex flex-col justify-between pr-3 border-r" style={{ borderColor: 'rgba(15,41,61,0.18)' }}>
              <div className="text-[15px] font-serif font-semibold leading-tight tracking-[0.02em]">
                Amalfi Coast<br />
                <span style={{ color: '#c29e53' }}>&amp; Capri</span>
              </div>
              <p className="text-[10.5px] italic font-serif leading-[1.52] opacity-80 my-2">
                “{page.paragraph1 || 'Clifftop villages, turquoise seas, private coves & timeless Italian beauty.'}”
              </p>
              <div className="text-[7px] tracking-[0.18em] uppercase opacity-60">
                {page.authorName || 'Matteo Rossi · Sorrento'}
              </div>
            </div>

            <div className="flex flex-col justify-center space-y-2.5 text-[9px]">
              <div className="pb-1 border-b font-medium tracking-[0.04em]" style={{ borderColor: 'rgba(15,41,61,0.28)' }}>
                {page.publisherName || 'Tuscany Publishing'}
              </div>
              <div className="pb-1 border-b opacity-80" style={{ borderColor: 'rgba(15,41,61,0.28)' }}>
                Via dei Mulini, Positano
              </div>
              <div className="pb-1 border-b opacity-80" style={{ borderColor: 'rgba(15,41,61,0.28)' }}>
                84017 Salerno · Italia
              </div>
              <div className="text-[7px] font-semibold tracking-[0.2em] uppercase pt-1" style={{ color: '#c82b6e' }}>
                Par Avion · Summer 2026
              </div>
            </div>
          </div>

          {/* Bottom turquoise & gold coastal rule */}
          <div className="relative z-10 w-full space-y-2">
            <div className="w-full h-[3px] flex">
              <div className="w-2/3 h-full" style={{ backgroundColor: '#0d5c6e' }} />
              <div className="w-1/3 h-full" style={{ backgroundColor: '#c29e53' }} />
            </div>
            <div className="flex items-center justify-between text-[7.5px] font-semibold tracking-[0.2em] uppercase opacity-70">
              <span>Live La Dolce Vita</span>
              <span>{page.isbn || 'ISBN 978-88-341-9982-3'}</span>
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'nexus-cyber') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between items-center text-center relative box-border overflow-hidden select-none p-7 md:p-9"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-45"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(8,12,26,0.48) 0%, rgba(6,9,20,0.82) 72%, rgba(4,6,14,0.94) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Subtle neural ambient glow */}
          <div
            className="absolute inset-0 pointer-events-none z-[2]"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(34,211,238,0.16) 0%, rgba(124,58,237,0.12) 34%, transparent 66%)',
            }}
          />

          {/* Top header */}
          <div className="relative z-10 w-full flex items-center justify-between text-[7.5px] font-mono tracking-[0.22em] uppercase opacity-65">
            <span>Series-A Deck</span>
            <span style={{ color: '#22d3ee' }}>FY 2026</span>
          </div>

          {/* Centered concentric orbital rings with glowing cyan-violet N monogram */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto w-full">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border border-dashed opacity-35"
                style={{ borderColor: '#22d3ee' }}
              />
              <div
                className="absolute inset-5 rounded-full border opacity-45"
                style={{ borderColor: '#8b5cf6' }}
              />
              <div
                className="absolute inset-11 rounded-full border opacity-35"
                style={{ borderColor: 'rgba(244,247,255,0.4)' }}
              />
              {/* Orbital nodes */}
              <span className="w-2 h-2 rounded-full absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ backgroundColor: '#22d3ee', boxShadow: '0 0 10px #22d3ee' }} />
              <span className="w-1.5 h-1.5 rounded-full absolute bottom-5 right-7" style={{ backgroundColor: '#8b5cf6', boxShadow: '0 0 8px #8b5cf6' }} />

              {/* Center gradient N mark */}
              <svg viewBox="0 0 40 40" className="w-12 h-12 relative z-10" fill="none">
                <defs>
                  <linearGradient id="nexusBackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
                <path
                  d="M9 32V8l22 24V8"
                  stroke="url(#nexusBackGrad)"
                  strokeWidth="4.2"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="text-[14px] font-bold tracking-[0.28em] uppercase">Nexus</div>
              <div
                className="text-[9px] font-semibold tracking-[0.34em] uppercase"
                style={{
                  backgroundImage: 'linear-gradient(90deg, #22d3ee, #8b5cf6)',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                Cognition
              </div>
              <p className="text-[11px] leading-[1.6] opacity-75 max-w-[26ch] mx-auto pt-2">
                {page.paragraph1 || 'Advancing intelligence. Transforming enterprise decisions.'}
              </p>
            </div>

            {/* 4-node telemetry row */}
            <div className="w-full max-w-[240px] grid grid-cols-4 gap-1 pt-5 text-[6.5px] font-mono tracking-[0.14em] uppercase opacity-65">
              <div><span className="block text-[#22d3ee] mb-0.5">01</span>Insights</div>
              <div><span className="block text-[#38bdf8] mb-0.5">02</span>Adapt</div>
              <div><span className="block text-[#6366f1] mb-0.5">03</span>Scale</div>
              <div><span className="block text-[#8b5cf6] mb-0.5">04</span>Secure</div>
            </div>
          </div>

          {/* Bottom gradient hairline & footer */}
          <div className="relative z-10 w-full space-y-2.5">
            <div
              className="w-full h-px"
              style={{ background: 'linear-gradient(90deg, transparent, #22d3ee, #8b5cf6, transparent)' }}
            />
            <div className="flex items-center justify-between text-[7.5px] font-mono tracking-[0.18em] uppercase opacity-60">
              <span>San Francisco</span>
              <span>{page.priceTag || 'Series-A · $25M'}</span>
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'veridian-emerald') {
      const pillars = [
        { num: '01', label: 'Integrity', sub: 'Always' },
        { num: '02', label: 'Respect', sub: 'Everyone' },
        { num: '03', label: 'Accountability', sub: 'Own It' },
        { num: '04', label: 'Innovation', sub: 'Together' },
        { num: '05', label: 'Excellence', sub: 'Every Day' },
      ];
      return (
        <div
          className="w-full h-full flex flex-col justify-between relative box-border overflow-hidden select-none p-7 md:p-9 pl-8 md:pl-10"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-32"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(160deg, rgba(6,24,19,0.82) 0%, rgba(5,18,14,0.78) 52%, rgba(4,14,11,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Emerald security edge bar */}
          <div
            className="absolute top-0 bottom-0 left-0 w-[4px] z-20"
            style={{ background: 'linear-gradient(180deg, #34d399 0%, #10b981 60%, #065f46 100%)' }}
          />

          {/* Top-left emblem */}
          <div className="relative z-10 flex items-center gap-3">
            <div
              className="w-9 h-9 flex items-center justify-center rounded-[4px] border"
              style={{ borderColor: 'rgba(16,185,129,0.55)', backgroundColor: 'rgba(16,185,129,0.1)' }}
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#34d399" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M12 2.5L20 6v6c0 4.6-3.4 8.2-8 9.5-4.6-1.3-8-4.9-8-9.5V6l8-3.5z" />
                <path d="M9.2 12l2 2 3.8-4" />
              </svg>
            </div>
            <div className="leading-none">
              <div className="text-[12px] font-semibold tracking-[0.22em] uppercase">Veridian</div>
              <div className="text-[8px] tracking-[0.28em] uppercase opacity-65 mt-1">Enterprises</div>
            </div>
          </div>

          {/* Center five-pillar value matrix */}
          <div className="relative z-10 w-full my-auto py-4">
            <div className="text-[7.5px] font-semibold tracking-[0.26em] uppercase mb-3" style={{ color: '#34d399' }}>
              Five Core Values
            </div>
            <div className="divide-y" style={{ borderColor: 'rgba(16,185,129,0.2)' }}>
              {pillars.map((p) => (
                <div
                  key={p.num}
                  className="py-2.5 flex items-center justify-between border-b"
                  style={{ borderColor: 'rgba(239,247,244,0.1)' }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[8px] font-mono" style={{ color: '#10b981' }}>{p.num}</span>
                    <span className="text-[11px] font-medium tracking-[0.16em] uppercase">{p.label}</span>
                  </div>
                  <span className="text-[9.5px] italic opacity-65 font-serif">{p.sub}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom compliance strip */}
          <div className="relative z-10 w-full space-y-2">
            <p className="text-[10.5px] leading-[1.5] opacity-70">
              {page.paragraph1 || 'Our foundation. Our responsibility. Our enterprise.'}
            </p>
            <div
              className="pt-2.5 border-t flex items-center justify-between text-[7px] font-mono tracking-[0.18em] uppercase opacity-60"
              style={{ borderColor: 'rgba(16,185,129,0.25)' }}
            >
              <span>SOC 2 Type II · ISO 27001</span>
              <span>{page.priceTag || 'Rev. 2026'}</span>
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'balbianello-gold') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between items-center text-center relative box-border overflow-hidden select-none p-5 md:p-7"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-[50%_40%] pointer-events-none select-none z-0 opacity-50"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,18,34,0.76) 0%, rgba(10,18,34,0.5) 45%, rgba(8,14,28,0.88) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Outer hairline gilt border */}
          <div
            className="relative z-10 w-full h-full border px-5 py-7 flex flex-col justify-between items-center box-border"
            style={{ borderColor: 'rgba(212, 174, 94, 0.45)' }}
          >
            <div className="text-[8px] font-medium tracking-[0.28em] uppercase" style={{ color: '#d4ae5e' }}>
              {page.headerTag || 'June 21 · Lake Como'}
            </div>

            {/* Rotated diamond lozenge medallion housing upright VB crest */}
            <div className="flex flex-col items-center my-auto gap-7">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <div
                  className="absolute inset-1.5 border rotate-45"
                  style={{ borderColor: '#d4ae5e', backgroundColor: 'rgba(212,174,94,0.06)' }}
                />
                <div
                  className="absolute inset-3.5 border rotate-45"
                  style={{ borderColor: 'rgba(212,174,94,0.45)' }}
                />
                <div className="relative z-10 flex flex-col items-center">
                  <span className="w-1.5 h-1.5 rounded-full mb-1.5" style={{ backgroundColor: '#d4ae5e' }} />
                  <span className="text-[24px] font-serif tracking-[0.06em] leading-none" style={{ color: '#e8cb82' }}>
                    VB
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[12px] font-serif tracking-[0.26em] uppercase" style={{ color: '#e8cb82' }}>
                  Villa Balbianello
                </div>
                <p className="text-[11px] italic font-serif leading-[1.6] opacity-80 max-w-[24ch] mx-auto">
                  {page.paragraph1 || 'Strictly by personal invitation. Black Tie / Couture Evening.'}
                </p>
              </div>
            </div>

            <div className="w-full pt-3 border-t space-y-1" style={{ borderColor: 'rgba(212,174,94,0.28)' }}>
              <div className="text-[7.5px] tracking-[0.22em] uppercase opacity-75">
                {page.publisherName || 'Villa del Balbianello · Tremezzina'}
              </div>
              <div className="text-[7px] tracking-[0.2em] uppercase opacity-55">
                {page.footerNote || 'rsvp@balbianellogala.it'}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'philharmonic-brass') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between items-center text-center relative box-border overflow-hidden select-none p-6 md:p-8"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-38"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(20,16,12,0.58) 0%, rgba(12,10,8,0.86) 76%, rgba(8,7,6,0.94) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Corner hairline bracket ticks */}
          <div className="absolute top-4 left-4 w-3.5 h-3.5 border-t border-l pointer-events-none z-[2]" style={{ borderColor: 'rgba(201,168,97,0.55)' }} />
          <div className="absolute top-4 right-4 w-3.5 h-3.5 border-t border-r pointer-events-none z-[2]" style={{ borderColor: 'rgba(201,168,97,0.55)' }} />
          <div className="absolute bottom-4 left-4 w-3.5 h-3.5 border-b border-l pointer-events-none z-[2]" style={{ borderColor: 'rgba(201,168,97,0.55)' }} />
          <div className="absolute bottom-4 right-4 w-3.5 h-3.5 border-b border-r pointer-events-none z-[2]" style={{ borderColor: 'rgba(201,168,97,0.55)' }} />

          <div className="relative z-10 w-full flex flex-col items-center">
            <div className="text-[7.5px] font-medium tracking-[0.32em] uppercase" style={{ color: '#c9a861' }}>
              {page.headerTag || 'SEASON 2024 / 2025'}
            </div>
            <div className="w-8 h-px mt-2" style={{ backgroundColor: 'rgba(201,168,97,0.45)' }} />
          </div>

          {/* Albert Hall Proscenium Dome Arch */}
          <div
            className="relative z-10 flex flex-col items-center justify-center px-7 pt-10 pb-8 w-[76%] max-w-[230px]"
            style={{
              border: '1px solid rgba(201,168,97,0.5)',
              borderRadius: '999px 999px 4px 4px',
              background: 'linear-gradient(180deg, rgba(201,168,97,0.08) 0%, rgba(201,168,97,0.01) 100%)',
            }}
          >
            <div
              className="absolute inset-1.5 pointer-events-none"
              style={{
                border: '1px solid rgba(201,168,97,0.2)',
                borderRadius: '999px 999px 2px 2px',
              }}
            />
            <span className="w-1.5 h-1.5 rounded-full mb-3" style={{ backgroundColor: '#c9a861' }} />
            <div className="text-[28px] font-serif tracking-[0.18em] leading-none pl-[0.18em]" style={{ color: '#dfc07b' }}>
              RPO
            </div>
            {/* Minimalist 3-bar conductor staff mark */}
            <div className="flex flex-col gap-[3px] w-14 my-4 opacity-55">
              <div className="w-full h-px" style={{ backgroundColor: '#c9a861' }} />
              <div className="w-full h-px" style={{ backgroundColor: '#c9a861' }} />
              <div className="w-full h-px" style={{ backgroundColor: '#c9a861' }} />
            </div>
            <div className="text-[8px] tracking-[0.26em] uppercase opacity-75 mb-3">
              Official Programme
            </div>
            <p className="text-[10.5px] font-serif italic leading-[1.55] opacity-80 max-w-[20ch]">
              “{page.paragraph1 || 'A symphony must be like the world. It must contain everything.'}”
            </p>
          </div>

          {/* Perforated concert ticket stub footer */}
          <div className="relative z-10 w-full pt-3 border-t border-dashed" style={{ borderColor: 'rgba(201,168,97,0.38)' }}>
            <div className="flex items-center justify-between text-[7.5px] tracking-[0.22em] uppercase">
              <span className="opacity-75">{page.footerNote || 'Royal Albert Hall · London'}</span>
              <span style={{ color: '#dfc07b' }}>{page.priceTag || '£15.00'}</span>
            </div>
            <div className="text-[6.5px] tracking-[0.2em] uppercase opacity-45 mt-1.5 text-center">
              {page.publisherName || 'Royal Concert Hall Press'}
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'cyberblade-violet') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between relative box-border overflow-hidden select-none p-5 md:p-6"
          style={{ background: theme.bgGradient, color: theme.textColor }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-50"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(160deg, rgba(16,6,26,0.72) 0%, rgba(9,6,15,0.55) 48%, rgba(28,6,18,0.86) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Diagonal crimson-to-violet katana slash stripe */}
          <div
            className="absolute -left-16 -right-16 top-[44%] h-[2px] -rotate-[16deg] pointer-events-none z-[2]"
            style={{ background: 'linear-gradient(90deg, transparent 0%, #ef233c 25%, #a855f7 65%, transparent 100%)', boxShadow: '0 0 18px rgba(168,85,247,0.75)' }}
          />
          <div
            className="absolute -left-16 -right-16 top-[45.5%] h-[28px] -rotate-[16deg] pointer-events-none opacity-15 z-[2]"
            style={{ background: 'linear-gradient(90deg, transparent 0%, #a855f7 45%, #ef233c 80%, transparent 100%)' }}
          />

          {/* Top Shonen Next badge row */}
          <div className="relative z-10 flex items-start justify-between w-full">
            <div className="px-2 py-1 text-[8px] font-black tracking-[0.16em] uppercase leading-tight text-left" style={{ backgroundColor: '#ffffff', color: '#09060f' }}>
              SHŌNEN<br />NEXT
            </div>
            <div className="flex flex-col items-end">
              <div className="text-[11px] font-black tracking-[0.18em]" style={{ color: '#ef233c' }}>
                VOL. 01
              </div>
              <div className="text-[9px] tracking-[0.22em] opacity-80 mt-0.5" style={{ color: '#c084fc' }}>
                未来東京
              </div>
            </div>
          </div>

          {/* Center stark action plate + vertical slash kanji */}
          <div className="relative z-10 flex items-center justify-between gap-3 my-auto w-full">
            <div
              className="flex-1 text-left p-4 border-2"
              style={{
                borderColor: '#f5f2ff',
                backgroundColor: 'rgba(9,6,15,0.88)',
                boxShadow: '5px 5px 0px #ef233c',
              }}
            >
              <div className="text-[8px] font-mono tracking-[0.24em] uppercase mb-1.5" style={{ color: '#c084fc' }}>
                RAIKIRI · 12,000V
              </div>
              <div className="text-[20px] font-black italic tracking-[-0.02em] leading-[0.95] uppercase" style={{ color: '#ffffff' }}>
                {page.title || 'CYBER BLADE'}
              </div>
              <div className="text-[9px] font-bold tracking-[0.2em] uppercase mt-1" style={{ color: '#ef233c' }}>
                NEON NEMESIS
              </div>
              <p className="text-[10.5px] leading-[1.45] opacity-85 mt-3 pt-2.5 border-t" style={{ borderColor: 'rgba(168,85,247,0.35)' }}>
                {page.paragraph1 || 'The future is cut in violet lightning.'}
              </p>
            </div>

            <div className="flex flex-col items-center select-none pr-0.5">
              <span className="text-[38px] font-black leading-none" style={{ color: '#ef233c', textShadow: '0 0 18px rgba(239,35,60,0.45)' }}>
                斬
              </span>
              <span className="text-[7px] font-mono tracking-[0.28em] uppercase mt-1.5 opacity-60">
                MACH 2.8
              </span>
            </div>
          </div>

          {/* Authentic white Manga Obi barcode strip */}
          <div
            className="relative z-10 w-full px-3.5 py-2.5 flex items-center justify-between gap-3"
            style={{ backgroundColor: '#f5f2ff', color: '#09060f' }}
          >
            <div className="flex flex-col items-start text-left">
              <span className="text-[11px] font-black tracking-[0.04em] leading-none">{page.priceTag || '¥630'}</span>
              <span className="text-[6.5px] font-mono tracking-[0.14em] uppercase opacity-65 mt-1">
                {page.publisherName || 'Studio Mirai Tokyo'}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <div className="flex items-stretch gap-[2px] h-5">
                {[2,1,3,1,1,2,1,3,2,1,1,2,3,1,2,1].map((w, i) => (
                  <span key={i} className="block bg-[#09060f]" style={{ width: `${w}px` }} />
                ))}
              </div>
              <span className="text-[6px] font-mono tracking-[0.14em] opacity-75 mt-1">
                {page.isbn || '978-4-08-872911-3'}
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (theme.id === 'apex-crimson') {
      return (
        <div
          className="w-full h-full flex flex-col justify-between relative box-border overflow-hidden select-none p-5 md:p-7"
          style={{
            background: theme.bgGradient,
            color: theme.textColor,
          }}
        >
          {page.imageUrl && (
            <>
              <img
                src={page.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none z-0 opacity-38 grayscale contrast-125"
              />
              <div
                className="absolute inset-0 pointer-events-none z-[1]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(14,14,16,0.78) 0%, rgba(16,14,16,0.56) 46%, rgba(10,10,12,0.92) 100%)',
                }}
              />
            </>
          )}
          {spineAndSheen}

          {/* Subtle autoclave carbon weave texture */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.06] z-[2]"
            style={{
              backgroundImage: 'repeating-linear-gradient(135deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 8px)',
            }}
          />

          {/* Top crimson redline accent stripe */}
          <div className="absolute top-0 left-0 right-0 h-1 z-[3]" style={{ backgroundColor: '#dc2626' }} />

          <div className="relative z-10 flex items-center justify-between w-full pt-1">
            <span className="text-[8.5px] font-bold tracking-[0.26em] uppercase opacity-80">
              {page.headerTag || 'APEX MOTORWORKS'}
            </span>
            <span
              className="text-[8px] font-mono tracking-[0.18em] px-2 py-0.5 border"
              style={{ borderColor: 'rgba(220,38,38,0.65)', color: '#fca5a5' }}
            >
              {page.isbn || '001 / 300'}
            </span>
          </div>

          {/* Center riveted brushed-titanium chassis plaque */}
          <div className="relative z-10 my-auto w-full flex flex-col gap-4">
            <div
              className="relative w-full px-5 py-6 border text-left"
              style={{
                borderColor: 'rgba(229,231,235,0.28)',
                background: 'linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.015) 100%)',
              }}
            >
              {/* 4 corner Allen-bolt rivets */}
              <span className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-white/30" />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white/30" />
              <span className="absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-white/30" />
              <span className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-white/30" />

              <div className="text-[7px] font-mono tracking-[0.26em] uppercase opacity-55 mb-2">
                LIMITED PRODUCTION · CHASSIS PLAQUE
              </div>
              <div className="text-[28px] font-black italic tracking-[-0.03em] leading-none">
                GT-<span style={{ color: '#dc2626' }}>R</span>
              </div>
              <p className="text-[10px] tracking-[0.04em] opacity-70 mt-2.5">
                {page.paragraph1 || 'Limited production. Unlimited potential.'}
              </p>
            </div>

            {/* 3-column motorsport telemetry readout strip */}
            <div
              className="grid grid-cols-3 border-t border-b py-3"
              style={{ borderColor: 'rgba(229,231,235,0.16)' }}
            >
              <div className="text-left">
                <div className="text-[6.5px] font-mono tracking-[0.18em] uppercase opacity-45">0–100</div>
                <div className="text-[13px] font-bold tracking-tight mt-0.5">2.5s</div>
              </div>
              <div className="text-center border-x" style={{ borderColor: 'rgba(229,231,235,0.12)' }}>
                <div className="text-[6.5px] font-mono tracking-[0.18em] uppercase opacity-45">Power</div>
                <div className="text-[13px] font-bold tracking-tight mt-0.5" style={{ color: '#ef4444' }}>1,050 HP</div>
              </div>
              <div className="text-right">
                <div className="text-[6.5px] font-mono tracking-[0.18em] uppercase opacity-45">V-Max</div>
                <div className="text-[13px] font-bold tracking-tight mt-0.5">385 km/h</div>
              </div>
            </div>
          </div>

          <div className="relative z-10 w-full flex items-center justify-between pt-3 border-t" style={{ borderColor: 'rgba(220,38,38,0.35)' }}>
            <span className="text-[7px] font-mono tracking-[0.2em] uppercase opacity-65">
              NORDSCHLEIFE <strong className="text-white/95 font-semibold">{page.priceTag || '6:38.247'}</strong>
            </span>
            <span className="text-[7px] font-mono tracking-[0.18em] uppercase" style={{ color: '#ef4444' }}>
              {page.footerNote || 'APEXMOTORWORKS.COM'}
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-full p-5 md:p-7 flex flex-col justify-between items-center text-center relative box-border overflow-hidden select-none">
        {spineAndSheen}

        <div
          className="w-full h-full border rounded p-5 flex flex-col justify-between items-center relative z-10 box-border"
          style={{ borderColor: theme.borderColor }}
        >
          {/* 4 Corner Ornaments */}
          <div className="cover-corner-ornament tl" style={{ borderColor: theme.accentColor }} />
          <div className="cover-corner-ornament tr" style={{ borderColor: theme.accentColor }} />
          <div className="cover-corner-ornament bl" style={{ borderColor: theme.accentColor }} />
          <div className="cover-corner-ornament br" style={{ borderColor: theme.accentColor }} />

          <div
            className="text-[10px] tracking-[2.5px] font-bold uppercase"
            style={{ color: theme.accentColor }}
          >
            CRITICAL ACCLAIM & SYNOPSIS
          </div>

          <div className="my-auto py-2 max-w-[90%]">
            <Quote
              className="w-6 h-6 mx-auto mb-2 opacity-50"
              style={{ color: theme.accentColor }}
            />
            <p className="text-xs md:text-sm italic leading-relaxed mb-3 opacity-90 font-serif">
              {page.paragraph1 ||
                '“A landmark publication seamlessly blending historical physical craftsmanship with bleeding-edge digital interaction.”'}
            </p>
            <div
              className="text-[11px] font-bold tracking-wide"
              style={{ color: theme.accentColor }}
            >
              {page.authorName || '— Editorial Board, Digital Arts Quarterly'}
            </div>
          </div>

          {/* Barcode & ISBN */}
          <div className="w-full pt-2 flex flex-col items-center gap-1.5 border-t border-white/10">
            <div className="bg-white px-4 py-1.5 rounded shadow-sm flex flex-col items-center">
              <div
                className="w-28 h-5"
                style={{
                  background:
                    'repeating-linear-gradient(to right, #000 0, #000 2px, #fff 2px, #fff 4px, #000 4px, #000 6px, #fff 6px, #fff 8px, #000 8px, #000 11px)',
                }}
              />
              <span className="text-[8px] font-mono text-black font-semibold tracking-wider mt-0.5">
                {page.isbn || 'ISBN 978-0-123456-78-9'}
              </span>
            </div>

            <div className="text-[9px] opacity-60">
              {page.publisherName || 'Lumina Press International'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. INSIDE STANDARD PAGES - Clean, Modular Content Wrapper
  return (
    <div
      className="page-content-wrapper relative overflow-hidden"
      style={{
        backgroundColor: theme.pageBg,
        color: theme.pageTextColor,
      }}
    >
      {renderSubtlePageGeometry()}

      {/* Page Header */}
      <div
        className="flex justify-between items-center pb-2 mb-3 text-[9.5px] font-bold tracking-[1.5px] uppercase opacity-60 relative z-10"
        style={{
          borderBottom: `1px solid ${theme.borderColor || 'rgba(0,0,0,0.08)'}`,
          color: theme.accentColor || '#64748b',
        }}
      >
        <span className="truncate max-w-[70%]">{page.headerTag || bookTitle}</span>
        <span>Page {pageNumber}</span>
      </div>

      {/* Page Body Content */}
      <div className="flex-1 overflow-hidden flex flex-col justify-center relative z-10">
        {/* Title & Subtitle if present */}
        {page.title && (
          <h2
            className="text-lg md:text-xl font-bold font-serif leading-tight mb-1"
            style={{ color: theme.pageTextColor }}
          >
            {page.title}
          </h2>
        )}
        {page.subtitle && (
          <p
            className="text-xs mb-3 leading-relaxed opacity-75 font-medium"
            style={{ color: theme.pageTextColor }}
          >
            {page.subtitle}
          </p>
        )}

        {/* Template Specific Inner Layouts */}
        {page.template === 'table-of-contents' && (
          <div className="flex flex-col gap-1.5 my-auto overflow-hidden relative z-20 pointer-events-auto">
            {(page.bulletItems || []).map((item, idx) => {
              const parsedMatch = String(item.description || '').match(/\d+/);
              const targetPage =
                item.targetPage && item.targetPage > 0
                  ? item.targetPage
                  : parsedMatch
                  ? parseInt(parsedMatch[0], 10)
                  : idx + 2;
              return (
                <button
                  key={item.id || idx}
                  type="button"
                  data-book-page={targetPage}
                  onClick={() => onNavigateToPage && onNavigateToPage(Math.max(0, targetPage - 1))}
                  className="toc-item w-full text-left flex items-center justify-between px-3 py-2.5 transition-opacity cursor-pointer border-0 border-b hover:opacity-75 bg-transparent"
                  style={{
                    borderColor: theme.borderColor || 'rgba(0,0,0,0.12)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="text-[11px] font-mono font-bold tabular-nums shrink-0"
                      style={{ color: theme.accentColor }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-semibold truncate" style={{ color: theme.pageTextColor }}>
                      {item.title}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-mono opacity-65 shrink-0 ml-2 flex items-center gap-1" style={{ color: theme.pageTextColor }}>
                    <span>{item.description || `p. ${targetPage}`}</span>
                    <ArrowRight className="w-3 h-3" style={{ color: theme.accentColor }} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {page.template === 'chapter-intro' && (
          <div className="my-auto flex flex-col gap-2">
            {page.chapterNumber && (
              <div
                className="text-2xl md:text-3xl font-serif font-black"
                style={{ color: theme.accentColor }}
              >
                {page.chapterNumber}
              </div>
            )}
            {page.quoteText && (
              <blockquote
                className="border-l-2 pl-3 py-1 my-1 italic text-xs leading-relaxed opacity-90"
                style={{ borderColor: theme.accentColor }}
              >
                {page.quoteText}
                {page.quoteAuthor && (
                  <cite className="block text-[10px] not-italic font-bold mt-1 opacity-70">
                    — {page.quoteAuthor}
                  </cite>
                )}
              </blockquote>
            )}
            {page.paragraph1 && (
              <p className="text-xs leading-relaxed opacity-85">{page.paragraph1}</p>
            )}
          </div>
        )}

        {page.template === 'story-article' && (
          <div className="my-auto text-xs leading-relaxed flex flex-col gap-2 opacity-90 overflow-hidden">
            {page.paragraph1 && (
              <p>
                {page.dropCap ? (
                  <>
                    <span
                      className="float-left text-3xl font-serif font-bold leading-none pr-1.5 pt-0.5"
                      style={{ color: theme.accentColor }}
                    >
                      {page.paragraph1[0]}
                    </span>
                    {page.paragraph1.slice(1)}
                  </>
                ) : (
                  page.paragraph1
                )}
              </p>
            )}
            {page.paragraph2 && <p>{page.paragraph2}</p>}
            {page.paragraph3 && <p>{page.paragraph3}</p>}
          </div>
        )}

        {page.template === 'feature-list' && (
          <div className="flex flex-col gap-2 my-auto">
            {(page.bulletItems || []).map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-start gap-2.5 p-2 rounded-lg border"
                style={{
                  backgroundColor: 'rgba(125, 125, 125, 0.04)',
                  borderColor: theme.borderColor || 'rgba(0,0,0,0.06)',
                }}
              >
                <div
                  className="w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: '#000000',
                  }}
                >
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold" style={{ color: theme.pageTextColor }}>
                    {item.title}
                  </h4>
                  <p className="text-[11px] leading-tight opacity-75 mt-0.5">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {page.template === 'image-showcase' && (
          <div className="my-auto flex flex-col gap-2">
            {page.imageUrl ? (
              <div
                className="w-full rounded-lg overflow-hidden shadow-xs border flex items-center justify-center bg-black/[0.02]"
                style={{ borderColor: theme.borderColor || 'rgba(0,0,0,0.1)' }}
              >
                <img
                  src={page.imageUrl}
                  alt={page.imageCaption || page.title || 'Page visual'}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-56 object-contain block mx-auto"
                />
              </div>
            ) : (
              <div
                className="w-full h-36 md:h-44 rounded-lg flex flex-col items-center justify-center border border-dashed text-center p-3 opacity-60"
                style={{ borderColor: theme.borderColor || 'rgba(0,0,0,0.2)' }}
              >
                <Layers className="w-8 h-8 mb-1 opacity-50" />
                <span className="text-xs font-medium">Showcase Illustration</span>
              </div>
            )}
            {page.imageCaption && (
              <p className="text-[10px] italic text-center opacity-70">
                {page.imageCaption}
              </p>
            )}
            {page.paragraph1 && (
              <p className="text-xs leading-relaxed opacity-85 mt-1">{page.paragraph1}</p>
            )}
          </div>
        )}

        {page.template === 'quote-highlight' && (
          <div className="my-auto flex flex-col items-center justify-center text-center p-4">
            <Quote
              className="w-10 h-10 mb-2 opacity-40"
              style={{ color: theme.accentColor }}
            />
            <blockquote className="text-sm md:text-base font-serif italic leading-relaxed mb-3">
              “{page.quoteText || 'Design is not just what it looks like and feels like. Design is how it works.'}”
            </blockquote>
            {page.quoteAuthor && (
              <div
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: theme.accentColor }}
              >
                {page.quoteAuthor}
              </div>
            )}
            {page.quoteRole && (
              <div className="text-[10px] opacity-60">{page.quoteRole}</div>
            )}
          </div>
        )}

        {page.template === 'key-points-grid' && (
          <div className="grid grid-cols-2 gap-2 my-auto">
            {(page.gridCards || []).map((card, idx) => (
              <div
                key={card.id || idx}
                className="p-2.5 rounded-lg border flex flex-col justify-between"
                style={{
                  backgroundColor: 'rgba(125, 125, 125, 0.05)',
                  borderColor: theme.borderColor || 'rgba(0,0,0,0.06)',
                }}
              >
                <div>
                  <div className="text-[9px] font-mono font-bold uppercase opacity-60">
                    {card.tag}
                  </div>
                  <h4 className="text-xs font-bold mt-0.5" style={{ color: theme.pageTextColor }}>
                    {card.title}
                  </h4>
                  <p className="text-[10px] leading-tight mt-1 opacity-75" style={{ color: theme.pageTextColor }}>
                    {card.description}
                  </p>
                </div>
                {card.highlight && (
                  <div className="text-[11px] font-bold mt-2 font-mono" style={{ color: theme.accentColor }}>
                    {card.highlight}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {page.template === 'author-bio' && (
          <div className="my-auto flex flex-col items-center text-center p-2">
            {page.authorAvatarUrl ? (
              <img
                src={page.authorAvatarUrl}
                alt={page.authorName || 'Author'}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 shadow mb-2"
                style={{ borderColor: theme.accentColor }}
              />
            ) : (
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-2 font-bold font-serif text-lg border"
                style={{
                  backgroundColor: 'rgba(125, 125, 125, 0.1)',
                  borderColor: theme.accentColor,
                  color: theme.pageTextColor,
                }}
              >
                {(page.authorName || 'A')[0]}
              </div>
            )}

            <h3 className="text-sm font-bold font-serif" style={{ color: theme.pageTextColor }}>
              {page.authorName || bookAuthor}
            </h3>
            <p className="text-xs leading-relaxed my-2 max-w-[90%] opacity-85" style={{ color: theme.pageTextColor }}>
              {page.authorBio ||
                'Author & designer committed to crafting immersive virtual reading experiences.'}
            </p>
            {page.authorSocials && (
              <div className="text-[10px] font-mono opacity-60 mt-1">
                {page.authorSocials}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Page Footer */}
      <div
        className="flex justify-between items-center pt-2 mt-3 text-[10px] font-medium opacity-60 relative z-10"
        style={{
          borderTop: `1px solid ${theme.borderColor || 'rgba(0,0,0,0.08)'}`,
        }}
      >
        <span>{bookAuthor}</span>
        <span>Page {pageNumber}</span>
      </div>
    </div>
  );
});
