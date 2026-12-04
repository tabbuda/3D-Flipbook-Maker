import React, { useState, useMemo } from 'react';
import { TemplatePreset, BookProject } from '../types/flipbook';
import { FLIPBOOK_TEMPLATE_PRESETS } from '../constants/presetTemplates';
import { TemplateCardVisual } from './TemplateCardVisual';
import { Search, Plus, FileText, Upload } from 'lucide-react';

interface TemplateGalleryProps {
  onSelectTemplate: (project: BookProject) => void;
  onPreviewTemplate: (template: TemplatePreset) => void;
  onCreateBlank: () => void;
  onOpenUploadModal: () => void;
  onOpenPdfModal?: () => void;
}

type MacroCategoryFilter =
  | 'all'
  | 'editorial'
  | 'business'
  | 'dining-catalog'
  | 'story-manga'
  | 'events-travel';

const MACRO_GROUPS: Record<Exclude<MacroCategoryFilter, 'all'>, string[]> = {
  editorial: ['magazine', 'lookbook', 'creative', 'poetry', 'newspaper'],
  business: ['business', 'pitch-deck', 'handbook', 'brochure'],
  'dining-catalog': ['restaurant', 'menu', 'recipe', 'catalog', 'automotive', 'architecture'],
  'story-manga': ['storybook', 'comic'],
  'events-travel': ['travel', 'invitation', 'theatre', 'event'],
};

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  onSelectTemplate,
  onPreviewTemplate,
  onCreateBlank,
  onOpenUploadModal,
  onOpenPdfModal,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MacroCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categories: { id: MacroCategoryFilter; label: string; count: number }[] = useMemo(() => {
    const defs: { id: MacroCategoryFilter; label: string }[] = [
      { id: 'all', label: 'All Templates' },
      { id: 'editorial', label: 'Magazines & Press' },
      { id: 'business', label: 'Business & Pitch' },
      { id: 'dining-catalog', label: 'Menus & Catalogs' },
      { id: 'story-manga', label: 'Story & Manga' },
      { id: 'events-travel', label: 'Events & Travel' },
    ];

    return defs.map((cat) => ({
      ...cat,
      count:
        cat.id === 'all'
          ? FLIPBOOK_TEMPLATE_PRESETS.length
          : FLIPBOOK_TEMPLATE_PRESETS.filter((t) =>
              MACRO_GROUPS[cat.id as Exclude<MacroCategoryFilter, 'all'>].includes(t.category)
            ).length,
    }));
  }, []);

  const filteredTemplates = useMemo(() => {
    return FLIPBOOK_TEMPLATE_PRESETS.filter((tpl) => {
      const matchesCategory =
        selectedCategory === 'all' || MACRO_GROUPS[selectedCategory].includes(tpl.category);
      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchesCategory;

      const matchesSearch =
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.categoryLabel.toLowerCase().includes(q) ||
        tpl.tags.some((tag) => tag.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-4 sm:p-6 lg:p-8 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Clean Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
              Publication Templates
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
              Each template includes custom cover artwork and bespoke interior spreads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenPdfModal && (
              <button
                onClick={onOpenPdfModal}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-emerald-700" />
                <span>Import PDF</span>
              </button>
            )}

            <button
              onClick={onOpenUploadModal}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-emerald-700" />
              <span>Upload Images</span>
            </button>

            <button
              onClick={onCreateBlank}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-950 hover:bg-emerald-900 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Blank Book</span>
            </button>
          </div>
        </div>

        {/* Search & Clean Macro Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white shadow-xs overflow-x-auto no-scrollbar">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white rounded-2xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 shadow-xs transition-all"
            />
          </div>
        </div>

        {/* Templates Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl p-8 space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No matching templates</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try clearing your search or switching category tabs.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
            >
              Show All Templates
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredTemplates.map((template) => (
              <TemplateCardVisual
                key={template.id}
                template={template}
                onPreview={onPreviewTemplate}
                onSelect={(tpl) => onSelectTemplate(tpl.project)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
