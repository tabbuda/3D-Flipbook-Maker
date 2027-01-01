import React from 'react';
import { BrochureFoldType } from '../types/brochure';

interface FoldDiagramIconProps {
  foldType: BrochureFoldType;
  className?: string;
}

/** Crisp architectural line-art icons matching the 11 classic print fold types. */
export const FoldDiagramIcon: React.FC<FoldDiagramIconProps> = ({
  foldType,
  className = 'w-14 h-10',
}) => {
  const stroke = 'currentColor';
  const sw = 1.65;

  return (
    <svg
      viewBox="0 0 80 56"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {foldType === 'no-fold' && (
        <rect x="20" y="7" width="40" height="42" stroke={stroke} strokeWidth={sw} fill="white" fillOpacity="0.14" />
      )}

      {foldType === 'bi-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="16,10 40,16 40,48 16,42" fill="white" fillOpacity="0.18" />
          <polygon points="40,16 62,10 62,42 40,48" fill="white" fillOpacity="0.06" />
          <line x1="40" y1="16" x2="40" y2="48" />
        </g>
      )}

      {foldType === 'tri-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="14,10 34,17 34,47 14,40" fill="white" fillOpacity="0.2" />
          <polygon points="34,17 50,11 50,41 34,47" fill="white" fillOpacity="0.08" />
          <polygon points="50,11 66,14 66,44 50,41" fill="white" fillOpacity="0.14" />
        </g>
      )}

      {foldType === 'open-gate-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <rect x="18" y="9" width="44" height="38" fill="white" fillOpacity="0.05" />
          <polygon points="18,9 36,16 36,49 18,47" fill="white" fillOpacity="0.22" />
          <polygon points="62,9 44,16 44,49 62,47" fill="white" fillOpacity="0.22" />
        </g>
      )}

      {foldType === 'closed-gate-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="16,13 38,20 38,50 16,43" fill="white" fillOpacity="0.2" />
          <polygon points="38,20 62,11 62,41 38,50" fill="white" fillOpacity="0.06" />
          <polygon points="24,14 39,19 39,44 24,39" fill="white" fillOpacity="0.14" />
          <polygon points="54,13 39,19 39,44 54,39" fill="white" fillOpacity="0.12" />
        </g>
      )}

      {foldType === 'barrel-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="14,12 36,17 36,49 14,44" fill="white" fillOpacity="0.22" />
          <polygon points="14,12 40,8 60,12 36,17" fill="white" fillOpacity="0.08" />
          <polygon points="40,8 62,13 62,45 40,40" fill="white" fillOpacity="0.14" />
          <polygon points="36,17 62,13 62,45 36,49" fill="white" fillOpacity="0.08" />
        </g>
      )}

      {foldType === 'z-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="14,14 34,20 34,49 14,43" fill="white" fillOpacity="0.22" />
          <polygon points="34,20 50,12 50,41 34,49" fill="white" fillOpacity="0.06" />
          <polygon points="50,12 66,18 66,47 50,41" fill="white" fillOpacity="0.18" />
        </g>
      )}

      {foldType === 'double-parallel-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="14,12 36,18 36,49 14,43" fill="white" fillOpacity="0.2" />
          <polygon points="36,18 52,13 52,44 36,49" fill="white" fillOpacity="0.08" />
          <polygon points="52,13 66,17 66,48 52,44" fill="white" fillOpacity="0.16" />
          <line x1="25" y1="15" x2="25" y2="46" strokeDasharray="3 2" opacity="0.65" />
        </g>
      )}

      {foldType === 'accordion-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="12,18 28,23 28,50 12,45" fill="white" fillOpacity="0.24" />
          <polygon points="28,23 44,14 44,41 28,50" fill="white" fillOpacity="0.06" />
          <polygon points="44,14 56,19 56,46 44,41" fill="white" fillOpacity="0.18" />
          <polygon points="56,19 68,11 68,38 56,46" fill="white" fillOpacity="0.09" />
        </g>
      )}

      {foldType === 'half-and-half-fold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="16,10 40,17 40,49 16,42" fill="white" fillOpacity="0.22" />
          <polygon points="40,17 64,12 64,44 40,49" fill="white" fillOpacity="0.08" />
          <line x1="16" y1="26" x2="64" y2="30" strokeDasharray="3 2" opacity="0.7" />
        </g>
      )}

      {foldType === 'half-and-trifold' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinejoin="round">
          <polygon points="12,11 28,17 28,47 12,41" fill="white" fillOpacity="0.18" />
          <rect x="28" y="17" width="24" height="30" fill="white" fillOpacity="0.08" />
          <polygon points="52,17 68,11 68,41 52,47" fill="white" fillOpacity="0.18" />
          <line x1="12" y1="33" x2="28" y2="38" strokeDasharray="3 2" opacity="0.7" />
          <line x1="28" y1="38" x2="52" y2="38" strokeDasharray="3 2" opacity="0.7" />
          <line x1="52" y1="38" x2="68" y2="33" strokeDasharray="3 2" opacity="0.7" />
        </g>
      )}
    </svg>
  );
};
