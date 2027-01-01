import React, { useState } from 'react';
import { BookProject, TemplatePreset } from '../types/flipbook';
import { FLIPBOOK_TEMPLATE_PRESETS } from '../constants/presetTemplates';
import { INITIAL_BOOK_PROJECT } from '../constants/templates';
import { FlipbookPreview } from './FlipbookPreview';
import { TemplateCardVisual } from './TemplateCardVisual';
import {
  BookOpen,
  ArrowRight,
  ChevronDown,
  Layers,
  FileText,
  Crown,
  FileCode,
  ShieldCheck,
  Volume2,
  UploadCloud,
  Smartphone,
} from 'lucide-react';

interface HomePageProps {
  onStartCreating: () => void;
  onOpenTemplates: () => void;
  onOpenBookshelf?: () => void;
  onOpenPricing?: () => void;
  onSelectTemplate: (project: BookProject) => void;
  onPreviewTemplate: (template: TemplatePreset) => void;
  onOpenUploadModal?: () => void;
  onOpenInstallModal?: () => void;
  onOpenPdfModal?: () => void;
  onOpenLicenseModal?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onStartCreating,
  onOpenTemplates,
  onOpenBookshelf,
  onOpenPricing,
  onSelectTemplate,
  onPreviewTemplate,
  onOpenUploadModal,
  onOpenInstallModal,
  onOpenPdfModal,
  onOpenLicenseModal,
}) => {
  const demoPresets = [
    {
      id: 'luxury-mag',
      label: 'Magazine',
      project: FLIPBOOK_TEMPLATE_PRESETS[0]?.project || INITIAL_BOOK_PROJECT,
    },
    {
      id: 'gourmet-menu',
      label: 'Menu',
      project: FLIPBOOK_TEMPLATE_PRESETS[2]?.project || INITIAL_BOOK_PROJECT,
    },
    {
      id: 'tech-pitch',
      label: 'Pitch Deck',
      project: FLIPBOOK_TEMPLATE_PRESETS[12]?.project || FLIPBOOK_TEMPLATE_PRESETS[4]?.project || INITIAL_BOOK_PROJECT,
    },
    {
      id: 'kids-story',
      label: 'Storybook',
      project: FLIPBOOK_TEMPLATE_PRESETS[4]?.project || INITIAL_BOOK_PROJECT,
    },
    {
      id: 'newspaper',
      label: 'Broadsheet',
      project: FLIPBOOK_TEMPLATE_PRESETS[7]?.project || INITIAL_BOOK_PROJECT,
    },
  ];

  const [selectedDemoIndex, setSelectedDemoIndex] = useState<number>(0);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeDemoBook = demoPresets[selectedDemoIndex]?.project || INITIAL_BOOK_PROJECT;

  const categoryFilters = [
    { id: 'all', label: 'All' },
    { id: 'magazine', label: 'Magazines' },
    { id: 'menu', label: 'Menus & Food' },
    { id: 'business', label: 'Business' },
    { id: 'storybook', label: 'Story & Manga' },
  ];

  const filteredTemplates =
    activeCategoryFilter === 'all'
      ? FLIPBOOK_TEMPLATE_PRESETS.slice(0, 6)
      : FLIPBOOK_TEMPLATE_PRESETS.filter((t) => {
          if (activeCategoryFilter === 'magazine') return t.category === 'magazine' || t.category === 'lookbook';
          if (activeCategoryFilter === 'menu') return t.category === 'menu' || t.category === 'restaurant' || t.category === 'recipe';
          if (activeCategoryFilter === 'storybook') return t.category === 'storybook' || t.category === 'comic';
          if (activeCategoryFilter === 'business') return t.category === 'business' || t.category === 'pitch-deck' || t.category === 'handbook';
          return true;
        }).slice(0, 6);

  const faqs = [
    {
      q: 'What is included in the Free Monthly plan?',
      a: 'Every user can create and export 1 free 3D book every month (including 1 PDF import up to 15 pages and 1 HTML or Vector PDF export). Your free allowance automatically resets on the 1st of every calendar month.',
    },
    {
      q: 'How does the Standalone Offline HTML5 export work?',
      a: 'Clicking Export compiles your entire 3D publication—page physics, cover textures, artwork, and paper audio—into a single self-contained .html file that runs offline or embeds on WordPress, Shopify, and Webflow.',
    },
    {
      q: 'Are confidential PDF documents kept private?',
      a: 'Yes. 100% of PDF parsing and rendering runs locally inside your browser using WebAssembly. Your files are never uploaded to any external server.',
    },
    {
      q: 'What does the $19 Pro Lifetime license unlock?',
      a: 'A one-time $19 payment unlocks unlimited books every month, PDFs up to 150 pages, unlimited white-label HTML & PDF exports without badges, and custom brand logo + website links.',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 scroll-smooth pb-20 md:pb-0">
      {/* 1. FLUTTER-INSPIRED SPLIT HERO WITH FLOATING LIVE 3D STAGE */}
      <section className="bg-white border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy & Focused Actions */}
            <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                3D Digital Publishing Studio
              </p>

              <h1
                className="font-extrabold text-slate-950 tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' } as React.CSSProperties}
              >
                Turn PDFs &amp; Content Into{' '}
                <span className="font-serif-editorial italic font-normal text-emerald-800">
                  Tactile 3D Books
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
                Convert magazines, menus, catalogs, and pitch decks into realistic 3D flipbooks with sound and single-file offline HTML export—100% inside your browser.
              </p>

              {/* Focused 2-Button CTA Row */}
              <div className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 pt-1">
                <button
                  onClick={onStartCreating}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-950 hover:bg-emerald-900 text-white text-sm font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Open 3D Studio</span>
                  <ArrowRight className="w-4 h-4 text-emerald-400" />
                </button>

                {onOpenPdfModal && (
                  <button
                    onClick={onOpenPdfModal}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-sm font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4 text-emerald-700" />
                    <span>Import PDF</span>
                  </button>
                )}
              </div>

              {/* Quiet Utility Row */}
              <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <button
                  onClick={onOpenTemplates}
                  className="hover:text-slate-950 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Browse Templates</span>
                </button>
                {onOpenBookshelf && (
                  <button
                    onClick={onOpenBookshelf}
                    className="hover:text-slate-950 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                    <span>My Books</span>
                  </button>
                )}
                {onOpenPricing && (
                  <button
                    onClick={onOpenPricing}
                    className="hover:text-slate-950 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-600" />
                    <span>1 Free Book / Month</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Clean Floating Live 3D Book Stage */}
            <div className="lg:col-span-7 space-y-3">
              {/* Genre Switcher + Quick Edit */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 overflow-x-auto no-scrollbar">
                  {demoPresets.map((preset, index) => (
                    <button
                      key={preset.id}
                      onClick={() => setSelectedDemoIndex(index)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        selectedDemoIndex === index
                          ? 'bg-white text-slate-950 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => onSelectTemplate(activeDemoBook)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Customize</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Clean Studio Stage (No fake browser header dots) */}
              <div
                className="w-full h-[380px] sm:h-[460px] lg:h-[500px] rounded-3xl overflow-hidden relative shadow-sm border border-slate-200/70"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, #ffffff 0%, #eef2f6 65%, #e2e8f0 100%)',
                }}
              >
                <FlipbookPreview
                  book={activeDemoBook}
                  onExportHtml={() => {}}
                  onEditPage={() => onSelectTemplate(activeDemoBook)}
                  isMobileLayoutProp={false}
                  readOnly={false}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CLEAN 3-STEP WORKFLOW CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <div className="rounded-3xl bg-white p-6 shadow-xs space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-950">01. Private Local Engine</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              PDFs and images process strictly in your browser. Zero cloud uploads or server lock-in.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xs space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center">
              <Volume2 className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-950">02. Tactile 3D &amp; Audio</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              60 FPS double-sided page turning with spine shadows and realistic paper rustle acoustics.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xs space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center">
              <FileCode className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-950">03. Single-File Export</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Download one portable .HTML file, print-ready Vector PDF, or embed code with QR.
            </p>
          </div>
        </div>
      </section>

      {/* 3. CURATED TEMPLATES SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-18">
        <div
          className="rounded-3xl px-6 py-10 sm:px-10 sm:py-14 space-y-10"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, #3a5d69 0%, #2a4752 58%, #1f353d 100%)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Curated 3D Templates
              </h2>
              <p className="text-xs sm:text-sm text-[#c4d8de]">
                Click any book to preview in 3D or start editing right away.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/15 backdrop-blur-sm overflow-x-auto no-scrollbar">
              {categoryFilters.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    activeCategoryFilter === cat.id
                      ? 'bg-white text-[#1a3038]'
                      : 'text-[#cde0e5] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14 place-items-center py-2">
            {filteredTemplates.map((tpl) => (
              <TemplateCardVisual
                key={tpl.id}
                template={tpl}
                surface="dark"
                onPreview={onPreviewTemplate}
                onSelect={(t) => onSelectTemplate(t.project)}
              />
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onOpenTemplates}
              className="px-6 py-3 rounded-xl bg-white hover:bg-[#d9eef2] text-[#1a3038] text-xs sm:text-sm font-bold transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span>Explore All Templates</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {onOpenUploadModal && (
              <button
                onClick={onOpenUploadModal}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <UploadCloud className="w-4 h-4 text-[#98d4dd]" />
                <span>Batch Upload Images</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. DEDICATED PRICING CALLOUT BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-18">
        <div className="rounded-3xl bg-slate-950 text-white p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold text-emerald-400">
              Start Free Every Month
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Create 1 Free Book Monthly — or Own Pro Lifetime for $19
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Test the studio free every month, or unlock unlimited books, 150-page PDFs, and white-label exports forever with zero recurring subscriptions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onOpenPricing || onOpenLicenseModal}
              className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Crown className="w-4 h-4" />
              <span>View Pricing &amp; Plans</span>
            </button>

            {onOpenInstallModal && (
              <button
                onClick={onOpenInstallModal}
                className="px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>Install App</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 5. COMPACT FAQ */}
      <section
        id="faq"
        itemScope
        itemType="https://schema.org/FAQPage"
        className="bg-white border-t border-slate-200/70 py-12 sm:py-16 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
            Frequently Asked Questions
          </h2>

          <div className="divide-y divide-slate-100 border-y border-slate-100">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  itemScope
                  itemProp="mainEntity"
                  itemType="https://schema.org/Question"
                  className="py-4"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full text-left flex items-center justify-between gap-4 font-bold text-slate-900 hover:text-emerald-800 text-sm cursor-pointer py-1"
                  >
                    <span itemProp="name">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-emerald-700' : ''
                      }`}
                    />
                  </button>

                  <div
                    itemScope
                    itemProp="acceptedAnswer"
                    itemType="https://schema.org/Answer"
                    className={isOpen ? 'pt-2 pb-1 block' : 'sr-only'}
                  >
                    <p itemProp="text" className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.a}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. QUIET FOOTER */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 bg-slate-950 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-white">FlipApp 3D</span>
            <span className="text-slate-600">·</span>
            <span>Client-Side 3D Publishing Studio</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button onClick={onStartCreating} className="hover:text-white transition-colors cursor-pointer">
              Studio
            </button>
            <button onClick={onOpenTemplates} className="hover:text-white transition-colors cursor-pointer">
              Templates
            </button>
            {onOpenPricing && (
              <button onClick={onOpenPricing} className="hover:text-white transition-colors cursor-pointer">
                Pricing
              </button>
            )}
            <a
              href="https://tabrej6.gumroad.com/l/3d-flipbook-pro"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Get Pro ($19)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
