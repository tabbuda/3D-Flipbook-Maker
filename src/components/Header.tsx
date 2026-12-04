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
    { id: 'studio', label: 'Studio' },
    { id: 'bookshelf', label: libraryCount > 0 ? `Books (${libraryCount})` : 'Books' },
    { id: 'pricing', label: 'Pricing' },
  ];

  return (
    <header className="relative border-b border-slate-200/80 bg-white/95 backdrop-blur-md shrink-0 z-[2000] select-none text-slate-900">
      <div className="h-14 sm:h-15 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Clean Brand Wordmark */}
        <button
          onClick={() => setActiveNavView('home')}
          className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 whitespace-nowrap group"
          title="FlipApp 3D Studio"
        >
          <div className="w-8 h-8 rounded-xl bg-slate-950 flex items-center justify-center text-emerald-400 transition-transform duration-150 group-hover:scale-105 shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="text-base font-extrabold text-slate-950 tracking-tight whitespace-nowrap">
            FlipApp 3D
          </span>
        </button>

        {/* Zone 2: Minimal Single-Line Text Navigation (Desktop & Tablet) */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {navItems.map((item) => {
            const isActive = activeNavView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNavView(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Focused Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {onOpenPdfModal && activeNavView !== 'studio' && (
            <button
              onClick={onOpenPdfModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-700" />
              <span>Import PDF</span>
            </button>
          )}

          {activeNavView === 'studio' && onOpenShareModal ? (
            <button
              onClick={onOpenShareModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          ) : isPro ? (
            <button
              onClick={onOpenLicenseModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-emerald-700" />
              <span>Pro Active</span>
            </button>
          ) : (
            <button
              onClick={() => setActiveNavView('studio')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-emerald-900 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Open Studio</span>
            </button>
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
    { id: 'studio', label: 'Studio', Icon: Layers },
    { id: 'bookshelf', label: 'Books', Icon: BookMarked },
    { id: 'pricing', label: 'Pricing', Icon: Tag },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-[2010] bg-white/95 backdrop-blur-md border-t border-slate-200/80 grid grid-cols-5 h-16 px-1 select-none"
    >
      {tabs.map(({ id, label, Icon }) => {
        const isActive = activeNavView === id;
        return (
          <button
            key={id}
            onClick={() => setActiveNavView(id)}
            className="flex flex-col items-center justify-center gap-1 cursor-pointer min-h-[44px]"
          >
            <div
              className={`px-3.5 py-1 rounded-full transition-colors ${
                isActive ? 'bg-emerald-100 text-emerald-800' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <span
              className={`text-[10px] leading-none tracking-tight ${
                isActive ? 'font-bold text-slate-950' : 'font-medium text-slate-500'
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
