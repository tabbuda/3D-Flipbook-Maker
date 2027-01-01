import React from 'react';
import { BrochurePanelContent } from '../types/brochure';

interface BrochurePanelFaceProps {
  panel: BrochurePanelContent;
  /** Darkness tint overlay driven by fold angle (0 = bright flat, 0.45 = deeply shaded fold) */
  shadeOpacity?: number;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
}

export const BrochurePanelFace: React.FC<BrochurePanelFaceProps> = ({
  panel,
  shadeOpacity = 0,
  selected = false,
  onClick,
  compact = false,
}) => {
  const safeImg = panel.imageUrl;
  const imgPos = panel.imagePosition || 'center';

  return (
    <div
      onClick={onClick}
      className={`relative w-full h-full overflow-hidden select-none flex flex-col justify-between box-border ${
        onClick ? 'cursor-pointer' : ''
      } ${selected ? 'ring-2 ring-inset ring-emerald-500' : ''}`}
      style={{
        backgroundColor: panel.bgColor,
        color: panel.textColor,
      }}
    >
      {/* Subtle Matte Stock Fiber Texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
          backgroundSize: '140px 140px',
          mixBlendMode: 'multiply',
        }}
      />

      {/* Style: Diagonal Corporate Cover (Homage to Image 1) */}
      {panel.style === 'cover-diagonal' && (
        <>
          {safeImg && (
            <img
              src={safeImg}
              alt={panel.heading}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none"
              style={{ objectPosition: imgPos }}
            />
          )}
          <div
            className="absolute inset-0 z-[1] pointer-events-none"
            style={{
              background: `linear-gradient(180deg, ${panel.bgColor}99 0%, ${panel.bgColor}75 50%, ${panel.bgColor}e6 100%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 bottom-[18%] h-[54%] z-[2] pointer-events-none"
            style={{
              backgroundColor: panel.accentColor,
              opacity: 0.9,
              clipPath: 'polygon(0 26%, 100% 0, 100% 72%, 0 100%)',
            }}
          />
          <div
            className={`relative z-10 flex flex-col justify-between h-full ${compact ? 'p-3' : 'p-5'}`}
            style={{ color: panel.textColor }}
          >
            <div className="flex items-center justify-between">
              <span className={`${compact ? 'text-[6px]' : 'text-[8px]'} font-bold tracking-[0.22em] uppercase opacity-90`}>
                {panel.kicker || 'CORPORATE'}
              </span>
              <span
                className="w-4 h-1 rounded-none"
                style={{ backgroundColor: panel.accentColor }}
              />
            </div>

            <div className="my-auto pt-4">
              <h3
                className={`${
                  compact ? 'text-[13px] leading-[1.02]' : 'text-[24px] leading-[1.02]'
                } font-extrabold uppercase tracking-tight`}
              >
                {panel.heading}
              </h3>
              {panel.subheading && (
                <p className={`${compact ? 'text-[7px] mt-1' : 'text-[10px] mt-2'} font-semibold tracking-wide text-slate-950`}>
                  {panel.subheading}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              {!compact && (
                <p className="text-[9.5px] leading-snug opacity-90 line-clamp-3">
                  {panel.body}
                </p>
              )}
              <div
                className={`pt-2 border-t border-current/25 ${compact ? 'text-[5.5px]' : 'text-[7.5px]'} font-bold tracking-[0.2em] uppercase opacity-85`}
              >
                {panel.footerText || 'PUBLICATION'}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Style: Bold Cover with Accent Band & Photography (Homage to Image 2) */}
      {panel.style === 'cover-bold' && (
        <>
          {safeImg && (
            <img
              src={safeImg}
              alt={panel.heading}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none"
              style={{ objectPosition: imgPos }}
            />
          )}
          <div
            className="absolute inset-0 z-[1] pointer-events-none"
            style={{
              background: `linear-gradient(180deg, ${panel.bgColor}b8 0%, ${panel.bgColor}66 48%, ${panel.bgColor}eb 100%)`,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -right-6 top-[16%] w-24 h-24 z-[2] pointer-events-none"
            style={{
              backgroundColor: panel.accentColor,
              clipPath: 'polygon(100% 0, 0 50%, 100% 100%)',
              opacity: 0.92,
            }}
          />
          <div
            className={`relative z-10 flex flex-col justify-between h-full ${compact ? 'p-3' : 'p-5'}`}
            style={{ color: panel.textColor }}
          >
            <div>
              <span
                className={`${compact ? 'text-[6px]' : 'text-[8px]'} font-bold tracking-[0.22em] uppercase`}
                style={{ color: panel.accentColor }}
              >
                {panel.kicker || 'EDITION'}
              </span>
              <div className="w-7 h-[2px] mt-1.5" style={{ backgroundColor: panel.accentColor }} />
            </div>

            <div className="my-auto">
              <h3
                className={`${
                  compact ? 'text-[13px] leading-[1.06]' : 'text-[23px] leading-[1.06]'
                } font-serif-editorial font-bold`}
                style={{ textWrap: 'balance' }}
              >
                {panel.heading}
              </h3>
              {panel.subheading && (
                <p className={`${compact ? 'text-[7px] mt-1' : 'text-[10px] mt-2'} opacity-85 font-medium`}>
                  {panel.subheading}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              {!compact && (
                <p className="text-[9.5px] leading-snug opacity-85 line-clamp-3">
                  {panel.body}
                </p>
              )}
              <div className={`pt-2 border-t border-current/25 ${compact ? 'text-[5.5px]' : 'text-[7.5px]'} font-semibold tracking-[0.2em] uppercase opacity-80`}>
                {panel.footerText || 'COLLECTION'}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Style: Geometric Split (Homage to Image 2 interior white + angular photo chevron) */}
      {panel.style === 'geometric-split' && (
        <div className={`relative z-10 flex flex-col justify-between h-full ${compact ? 'p-2.5' : 'p-4'}`}>
          <div className="space-y-1">
            <span
              className={`${compact ? 'text-[5.5px]' : 'text-[7.5px]'} font-bold tracking-[0.22em] uppercase`}
              style={{ color: panel.accentColor }}
            >
              {panel.kicker || 'OVERVIEW'}
            </span>
            <h4 className={`${compact ? 'text-[10px] leading-tight' : 'text-[16px] leading-tight'} font-extrabold tracking-tight`}>
              {panel.heading}
            </h4>
            {!compact && (
              <p className="text-[9.5px] leading-relaxed opacity-75 line-clamp-3 pt-1">
                {panel.body}
              </p>
            )}
          </div>

          {safeImg && (
            <div className={`relative my-2 flex-1 min-h-[70px] overflow-hidden`}>
              <img
                src={safeImg}
                alt={panel.heading}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pointer-events-none"
                style={{
                  objectPosition: imgPos,
                  clipPath: 'polygon(0 12%, 100% 0, 100% 88%, 0 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute right-0 top-0 w-10 h-10 pointer-events-none"
                style={{
                  backgroundColor: panel.accentColor,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
                  opacity: 0.9,
                }}
              />
            </div>
          )}

          {panel.bullets && !compact && (
            <div className="space-y-1.5 pb-1">
              {panel.bullets.slice(0, 2).map((b, idx) => (
                <div key={idx} className="text-[8.5px] leading-snug">
                  <span className="font-bold">{b.title}: </span>
                  <span className="opacity-75">{b.body}</span>
                </div>
              ))}
            </div>
          )}

          <div
            className={`pt-1.5 border-t ${compact ? 'text-[5.5px]' : 'text-[7px]'} font-bold tracking-[0.2em] uppercase opacity-60`}
            style={{ borderColor: 'currentColor' }}
          >
            {panel.footerText || 'EDITION'}
          </div>
        </div>
      )}

      {/* Style: Service Grid / Bullet Rows */}
      {panel.style === 'service-grid' && (
        <div className={`relative z-10 flex flex-col justify-between h-full ${compact ? 'p-2.5' : 'p-4'}`}>
          <div className="space-y-1">
            <div
              className="w-full h-[3px] mb-2"
              style={{ backgroundColor: panel.accentColor }}
            />
            <span
              className={`${compact ? 'text-[5.5px]' : 'text-[7.5px]'} font-bold tracking-[0.22em] uppercase opacity-70`}
            >
              {panel.kicker || 'SERVICES'}
            </span>
            <h4 className={`${compact ? 'text-[10px] leading-tight' : 'text-[15.5px] leading-tight'} font-extrabold tracking-tight`}>
              {panel.heading}
            </h4>
            {!compact && (
              <p className="text-[9px] leading-relaxed opacity-75 line-clamp-3 pt-1">
                {panel.body}
              </p>
            )}
          </div>

          {safeImg && !compact && (
            <div className="h-[88px] w-full overflow-hidden my-2 bg-slate-200/50">
              <img
                src={safeImg}
                alt={panel.heading}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pointer-events-none"
                style={{ objectPosition: imgPos }}
              />
            </div>
          )}

          {panel.bullets && (
            <div className={`${compact ? 'space-y-1 my-auto' : 'space-y-2 my-auto'}`}>
              {panel.bullets.slice(0, compact ? 2 : 3).map((b, idx) => (
                <div
                  key={idx}
                  className="pt-1.5 border-t border-black/10"
                >
                  <div className={`${compact ? 'text-[6.5px]' : 'text-[9px]'} font-bold`}>
                    {b.title}
                  </div>
                  {!compact && (
                    <div className="text-[8.5px] leading-snug opacity-75">
                      {b.body}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className={`pt-1.5 border-t border-black/10 ${compact ? 'text-[5.5px]' : 'text-[7px]'} font-bold tracking-[0.2em] uppercase opacity-60`}>
            {panel.footerText || 'DETAILS'}
          </div>
        </div>
      )}

      {/* Style: Dark Accent Panel */}
      {panel.style === 'dark-accent' && (
        <>
          {safeImg && (
            <img
              src={safeImg}
              alt={panel.heading}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover z-0 opacity-30 pointer-events-none"
              style={{ objectPosition: imgPos }}
            />
          )}
          <div
            className="absolute inset-0 z-[1] pointer-events-none"
            style={{
              background: `linear-gradient(180deg, ${panel.bgColor}d1 0%, ${panel.bgColor}ad 50%, ${panel.bgColor}eb 100%)`,
            }}
          />
          <div
            className={`relative z-10 flex flex-col justify-between h-full ${compact ? 'p-2.5' : 'p-4'}`}
            style={{ color: panel.textColor }}
          >
            <div>
              <span
                className={`${compact ? 'text-[5.5px]' : 'text-[7.5px]'} font-bold tracking-[0.22em] uppercase`}
                style={{ color: panel.accentColor }}
              >
                {panel.kicker || 'HIGHLIGHT'}
              </span>
              <h4 className={`${compact ? 'text-[10.5px] leading-tight mt-1' : 'text-[17px] leading-tight mt-1.5'} font-serif-editorial font-semibold`}>
                {panel.heading}
              </h4>
            </div>

            <div className="my-auto space-y-2.5">
              {!compact && (
                <p className="text-[9.5px] leading-relaxed opacity-85">
                  {panel.body}
                </p>
              )}
              {panel.bullets && !compact && (
                <div className="space-y-1.5 pt-2 border-t border-current/20">
                  {panel.bullets.slice(0, 3).map((b, idx) => (
                    <div key={idx} className="text-[8.5px]">
                      <span className="font-semibold" style={{ color: panel.accentColor }}>
                        {b.title}
                      </span>
                      <span className="opacity-80"> — {b.body}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`pt-2 border-t border-current/20 ${compact ? 'text-[5.5px]' : 'text-[7px]'} font-bold tracking-[0.2em] uppercase opacity-70`}>
              {panel.footerText || 'SUMMARY'}
            </div>
          </div>
        </>
      )}

      {/* Style: Editorial Clean & Minimal Card */}
      {(panel.style === 'editorial-clean' || panel.style === 'minimal-card') && (
        <div className={`relative z-10 flex flex-col justify-between h-full ${compact ? 'p-2.5' : 'p-4'}`}>
          <div className="space-y-1">
            <span
              className={`${compact ? 'text-[5.5px]' : 'text-[7.5px]'} font-bold tracking-[0.22em] uppercase`}
              style={{ color: panel.accentColor }}
            >
              {panel.kicker || 'NOTE'}
            </span>
            <h4 className={`${compact ? 'text-[10px] leading-tight' : 'text-[16px] leading-tight'} font-serif-editorial font-bold`}>
              {panel.heading}
            </h4>
          </div>

          {safeImg && (
            <div className={`w-full ${compact ? 'h-[42%]' : 'h-[112px]'} overflow-hidden my-2 bg-black/5`}>
              <img
                src={safeImg}
                alt={panel.heading}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pointer-events-none"
                style={{ objectPosition: imgPos }}
              />
            </div>
          )}

          <div className="my-auto space-y-2">
            {!compact && (
              <p className="text-[9.5px] leading-relaxed opacity-80 line-clamp-4">
                {panel.body}
              </p>
            )}
            {panel.bullets && !compact && (
              <div className="space-y-1.5 pt-2 border-t border-black/10">
                {panel.bullets.slice(0, 3).map((b, idx) => (
                  <div key={idx} className="flex flex-col text-[8.5px]">
                    <span className="font-bold">{b.title}</span>
                    <span className="opacity-70">{b.body}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`pt-1.5 border-t border-black/10 ${compact ? 'text-[5.5px]' : 'text-[7px]'} font-bold tracking-[0.2em] uppercase opacity-60`}>
            {panel.footerText || panel.roleLabel}
          </div>
        </div>
      )}

      {/* Physical Fold Lighting & Crease Shading */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          backgroundColor: '#000000',
          opacity: Math.max(0, Math.min(0.45, shadeOpacity)),
          transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
};
