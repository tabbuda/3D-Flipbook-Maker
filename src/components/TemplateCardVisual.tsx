import React, { useEffect, useRef, useState } from 'react';
import { TemplatePreset } from '../types/flipbook';
import { Eye, ArrowRight } from 'lucide-react';
import { CoverArtworkRenderer } from './CoverArtworkRenderer';
import { UltraMagazinePage } from './UltraMagazinePage';

const ScaledUltraCover: React.FC<{ page: NonNullable<TemplatePreset['project']['pages'][0]> }> = ({
  page,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.68);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / 400);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="w-full h-full relative overflow-hidden pointer-events-none select-none">
      <div
        style={{
          width: '400px',
          height: '533px',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <UltraMagazinePage page={page} pageNumber={1} />
      </div>
    </div>
  );
};

const BOOK_SIGNATURES: Record<string, { main: string; script: string }> = {
  'tpl-the-ultra-magazine': { main: 'TheUltra', script: 'Magazine' },
  'tpl-digital-mastery': { main: 'Digital Mastery', script: 'Monograph' },
  'tpl-vogue-fashion': { main: 'L’Atelier', script: 'Couture' },
  'tpl-ai-tech': { main: 'Aurelian', script: 'Whitepaper' },
  'tpl-gourmet-menu': { main: 'L’Étoile', script: 'Bistro' },
  'tpl-architectural-digest': { main: 'Haven', script: 'Architecture' },
  'tpl-mystic-storybook': { main: 'Enchanted', script: 'Storybook' },
  'tpl-creative-agency': { main: 'Wild Horizons', script: 'Journal' },
  'tpl-sakura-wedding': { main: 'Vertex', script: 'Report' },
  'tpl-vintage-newspaper': { main: 'The Chronicle', script: 'Broadsheet' },
  'tpl-scandi-catalog': { main: 'Nordic', script: 'Catalog' },
  'tpl-corporate-brochure': { main: 'Metropolis', script: 'Annual' },
  'tpl-artisan-cookbook': { main: 'Il Forno', script: 'Cookbook' },
  'tpl-amalfi-guide': { main: 'Amalfi Coast', script: 'Travel Guide' },
  'tpl-venture-pitch': { main: 'Nexus', script: 'Pitch Deck' },
  'tpl-company-handbook': { main: 'Veridian', script: 'Handbook' },
  'tpl-royal-invitation': { main: 'Balbianello', script: 'Invitation' },
  'tpl-theatre-playbill': { main: 'Philharmonic', script: 'Programme' },
  'tpl-manga-shonen': { main: 'Cyber Blade', script: 'Manga' },
  'tpl-supercar-apex': { main: 'Apex GT-R', script: 'Catalog' },
};

function getBookSignature(template: TemplatePreset): { main: string; script: string } {
  const mapped = BOOK_SIGNATURES[template.id];
  if (mapped) return mapped;
  const shortMain = template.title.split(/[:—–-]/)[0].trim();
  const shortScript = template.categoryLabel.split(' ').slice(-1)[0] || 'Edition';
  return { main: shortMain, script: shortScript };
}

interface TemplateCardVisualProps {
  template: TemplatePreset;
  onPreview: (template: TemplatePreset) => void;
  onSelect: (template: TemplatePreset) => void;
  surface?: 'dark' | 'light';
}

export const TemplateCardVisual: React.FC<TemplateCardVisualProps> = ({
  template,
  onPreview,
  onSelect,
  surface = 'dark',
}) => {
  const firstPage = template.project.pages?.[0];
  const signature = getBookSignature(template);
  const isLight = surface === 'light';

  return (
    <article className="group flex flex-col items-center">
      {/* Floating Flat-Front Physical Book — zero outer card box */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Preview ${template.title}`}
        onClick={() => onPreview(template)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPreview(template);
          }
        }}
        className="relative w-full max-w-[268px] aspect-[3/4] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#29454f] transition-transform duration-300 ease-out group-hover:-translate-y-2.5 group-hover:scale-[1.025]"
        style={{
          borderRadius: '1px 3px 3px 1px',
          boxShadow: isLight
            ? '-14px 24px 36px -10px rgba(15, 23, 42, 0.34), -4px 8px 14px -4px rgba(15, 23, 42, 0.22)'
            : '-16px 28px 40px -8px rgba(4, 12, 16, 0.62), -5px 10px 16px -4px rgba(4, 12, 16, 0.45)',
        }}
      >
        {/* Book Cover Face */}
        <div
          className="relative w-full h-full overflow-hidden bg-slate-900"
          style={{ borderRadius: '1px 3px 3px 1px' }}
        >
          {firstPage?.ultra ? (
            <ScaledUltraCover page={firstPage} />
          ) : (
            <CoverArtworkRenderer
              templateId={template.id}
              title={template.title}
              subtitle={template.description}
              author={template.project.author}
              headerTag={template.categoryLabel}
              coverImageUrl={template.coverImageUrl}
              isInteractiveCover={false}
            />
          )}

          {/* Realistic left spine hinge groove & soft edge highlight (skips ultra cover which already has 3D spine) */}
          {!firstPage?.ultra && (
            <>
              <div
                className="pointer-events-none absolute top-0 bottom-0 left-0 w-[16px] z-20"
                style={{
                  background:
                    'linear-gradient(to right, rgba(0,0,0,0.34) 0%, rgba(255,255,255,0.16) 22%, rgba(0,0,0,0.22) 55%, rgba(255,255,255,0.08) 72%, rgba(0,0,0,0) 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0) 40%, rgba(0,0,0,0.12) 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.22), inset -1px 0 0 rgba(255,255,255,0.08), inset 0 -1px 2px rgba(0,0,0,0.28)',
                }}
              />
            </>
          )}

          {/* Minimal Hover Action Strip */}
          <div className="absolute inset-0 z-30 bg-[#0d1f26]/55 backdrop-blur-[1.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-center gap-2 p-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreview(template);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(template);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-white text-[#172c34] hover:bg-emerald-100 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Use</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Minimal Stylish Signature Name Below Book */}
      <button
        type="button"
        onClick={() => onPreview(template)}
        className="mt-6 flex flex-col items-center text-center cursor-pointer group/label focus:outline-none focus-visible:underline"
      >
        <span
          className={`text-[18px] sm:text-[19px] font-extrabold tracking-[-0.025em] leading-[1.02] transition-opacity duration-200 group-hover:opacity-100 ${
            isLight ? 'text-slate-900 opacity-90' : 'text-white opacity-95'
          }`}
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          {signature.main}
        </span>
        <span
          className={`text-[21px] sm:text-[22px] font-medium leading-[1.02] -mt-0.5 transition-opacity duration-200 group-hover:opacity-100 ${
            isLight ? 'text-slate-600' : 'text-[#cbe0e5]/90'
          }`}
          style={{ fontFamily: "'Dancing Script', 'Playfair Display', serif" }}
        >
          {signature.script}
        </span>
      </button>
    </article>
  );
};
