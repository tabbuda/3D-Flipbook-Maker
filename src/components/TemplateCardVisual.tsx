import React from 'react';
import { TemplatePreset } from '../types/flipbook';
import { Eye, ArrowRight } from 'lucide-react';
import { CoverArtworkRenderer } from './CoverArtworkRenderer';

interface TemplateCardVisualProps {
  template: TemplatePreset;
  onPreview: (template: TemplatePreset) => void;
  onSelect: (template: TemplatePreset) => void;
}

export const TemplateCardVisual: React.FC<TemplateCardVisualProps> = ({
  template,
  onPreview,
  onSelect,
}) => {
  return (
    <div className="group flex flex-col bg-white rounded-3xl overflow-hidden transition-all duration-200 shadow-xs hover:shadow-lg hover:-translate-y-0.5">
      {/* Cover Visual */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-950">
        <CoverArtworkRenderer
          templateId={template.id}
          title={template.title}
          subtitle={template.description}
          author={template.project.author}
          headerTag={template.categoryLabel}
          coverImageUrl={template.coverImageUrl}
          isInteractiveCover={false}
        />

        {/* Quick Hover Action Overlay */}
        <div className="absolute inset-0 z-30 bg-slate-950/70 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2.5 p-5">
          <button
            onClick={() => onPreview(template)}
            className="w-full max-w-[170px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-300" />
            <span>Preview 3D</span>
          </button>

          <button
            onClick={() => onSelect(template)}
            className="w-full max-w-[170px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <span>Use Template</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Clean Metadata & Footer */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3 bg-white">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
            <span className="text-emerald-800 font-semibold">{template.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{template.pageCount} Pages</span>
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-950 group-hover:text-emerald-800 transition-colors line-clamp-1">
            {template.title}
          </h3>

          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {template.description}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            onClick={() => onPreview(template)}
            className="text-xs text-slate-600 hover:text-slate-950 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-700" />
            <span>Preview</span>
          </button>

          <button
            onClick={() => onSelect(template)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-700 text-slate-900 hover:text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Use</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
