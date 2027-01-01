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
    <div
      className="w-full h-full overflow-y-auto text-white px-5 py-8 sm:px-8 sm:py-10 lg:px-12 pb-28 md:pb-16"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, #3a5d69 0%, #2a4752 52%, #1f353d 100%)',
      }}
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Clean Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Publication Templates
            </h1>
            <p className="text-xs sm:text-sm text-[#c4d8de] max-w-xl">
              Select any edition below to preview in 3D or start editing inside the studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenPdfModal && (
              <button
                onClick={onOpenPdfModal}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-xs font-semibold backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-[#98d4dd]" />
                <span>Import PDF</span>
              </button>
            )}

            <button
              onClick={onOpenUploadModal}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-xs font-semibold backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-[#98d4dd]" />
              <span>Upload Images</span>
            </button>

            <button
              onClick={onCreateBlank}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#d9eef2] text-[#1a3038] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Blank Book</span>
            </button>
          </div>
        </div>

        {/* Search & Clean Macro Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/15 backdrop-blur-sm overflow-x-auto no-scrollbar">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#1a3038]'
                      : 'text-[#cde0e5] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#b3cdd4] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-black/15 rounded-xl text-xs sm:text-sm text-white placeholder-[#9cb9c2] focus:outline-none focus:ring-2 focus:ring-white/25 transition-all"
            />
          </div>
        </div>

        {/* Floating Books Showcase Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-20 px-8 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-[#b8d2d9] mx-auto">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">No matching templates</h3>
            <p className="text-xs text-[#b8d2d9] max-w-sm mx-auto">
              Try clearing your search or switching category tabs.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer transition-colors"
            >
              Show All Templates
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-10 gap-y-16 pt-4 pb-8 place-items-center">
            {filteredTemplates.map((template) => (
              <TemplateCardVisual
                key={template.id}
                template={template}
                surface="dark"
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
