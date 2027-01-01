import React, { useState, useEffect } from 'react';
import { AppNavView } from '../types/flipbook';
import {
  BookOpen,
  LayoutGrid,
  Layers,
  Home,
  BookMarked,
  Download,
  FileText,
  Crown,
  Tag,
  Columns3,
} from 'lucide-react';
import { getLicenseInfo, onLicenseChange } from '../utils/licenseManager';

interface HeaderProps {
  activeNavView: AppNavView;
  setActiveNavView: (view: AppNavView) => void;
  onOpenShareModal?: () => void;
  onOpenPdfModal?: () => void;
  onOpenLicenseModal?: () => void;
  libraryCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeNavView,
  setActiveNavView,
  onOpenShareModal,
  onOpenPdfModal,
  onOpenLicenseModal,
  libraryCount = 0,
}) => {
  const [license, setLicense] = useState(() => getLicenseInfo());

  useEffect(() => {
    return onLicenseChange((newInfo) => {
      setLicense(newInfo);
    });
  }, []);

  const isPro = license.tier === 'pro';

  const navItems: { id: AppNavView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'templates', label: 'Templates' },
    { id: 'brochure', label: 'Brochure' },
    { id: 'studio', label: 'Studio' },
    { id: 'bookshelf', label: libraryCount > 0 ? `Books (${libraryCount})` : 'Books' },
    { id: 'pricing', label: 'Pricing' },
  ];

  return (
    <header className="relative border-b border-slate-200/70 bg-white/90 backdrop-blur-md shrink-0 z-[2000] select-none text-slate-900">
      <div className="h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Clean Brand Wordmark */}
        <button
          onClick={() => setActiveNavView('home')}
          className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 whitespace-nowrap group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl"
          title="FlipApp 3D Studio"
        >
          <div className="w-8 h-8 rounded-xl bg-slate-950 flex items-center justify-center text-emerald-400 transition-transform duration-150 group-hover:scale-105 shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-[15px] font-bold text-slate-950 tracking-tight whitespace-nowrap">
            FlipApp 3D
          </span>
        </button>

        {/* Zone 2: Minimal Single-Line Navigation (Desktop & Tablet) */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-7 h-full">
          {navItems.map((item) => {
            const isActive = activeNavView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNavView(item.id)}
                className={`relative h-full inline-flex items-center text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none ${
                  isActive
                    ? 'font-semibold text-slate-950'
                    : 'font-medium text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-emerald-600"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: One Focused Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          {activeNavView === 'studio' && onOpenShareModal ? (
            <button
              onClick={onOpenShareModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer min-h-[36px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          ) : isPro ? (
            <button
              onClick={onOpenLicenseModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[36px]"
            >
              <Crown className="w-3.5 h-3.5 text-emerald-700" />
              <span>Pro</span>
            </button>
          ) : (
            <>
              {onOpenPdfModal && (
                <button
                  onClick={onOpenPdfModal}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-slate-600 hover:text-slate-950 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Import PDF</span>
                </button>
              )}
              <button
                onClick={() => setActiveNavView('studio')}
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer min-h-[36px]"
              >
                Open Studio
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

interface MobileBottomNavProps {
  activeNavView: AppNavView;
  setActiveNavView: (view: AppNavView) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeNavView,
  setActiveNavView,
}) => {
  if (activeNavView === 'reader') return null;

  const tabs: { id: AppNavView; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'templates', label: 'Templates', Icon: LayoutGrid },
    { id: 'brochure', label: 'Brochure', Icon: Columns3 },
    { id: 'studio', label: 'Studio', Icon: Layers },
    { id: 'bookshelf', label: 'Books', Icon: BookMarked },
    { id: 'pricing', label: 'Pricing', Icon: Tag },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-[2010] bg-white/95 backdrop-blur-md border-t border-slate-200/70 grid grid-cols-6 h-16 px-0.5 select-none"
    >
      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeNavView === id;
        return (
          <button
            key={id}
            onClick={() => setActiveNavView(id)}
            className="flex flex-col items-center justify-center gap-1 cursor-pointer min-h-[44px] active:scale-95 transition-transform"
          >
            <div
              className={`px-4 py-1 rounded-full transition-colors ${
                isActive ? 'bg-emerald-100/90 text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
            </div>
            <span
              className={`text-[10.5px] leading-none tracking-tight ${
                isActive ? 'font-semibold text-slate-950' : 'font-medium text-slate-500'
              }`}
            >
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
