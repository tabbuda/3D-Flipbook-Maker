import React, { useState, useEffect, useRef } from 'react';
import { BookProject, AppNavView, TemplatePreset, PageContent } from './types/flipbook';
import { INITIAL_BOOK_PROJECT } from './constants/templates';
import { FLIPBOOK_TEMPLATE_PRESETS } from './constants/presetTemplates';
import { StudioSidebar } from './components/StudioSidebar';
import { FlipbookPreview } from './components/FlipbookPreview';
import { Header, MobileBottomNav } from './components/Header';
import { HomePage } from './components/HomePage';
import { TemplateGallery } from './components/TemplateGallery';
import { BrochureSection } from './components/BrochureSection';
import { MyBookshelf } from './components/MyBookshelf';
import { PricingPage } from './components/PricingPage';
import { LiveTemplatePreviewModal } from './components/LiveTemplatePreviewModal';
import { ShareExportHub } from './components/ShareExportHub';
import { ImageUploadModal } from './components/ImageUploadModal';
import { PdfImportModal } from './components/PdfImportModal';
import { InstallAppModal } from './components/InstallAppModal';
import { LicenseActivationModal } from './components/LicenseActivationModal';
import { PageThumbnailStrip } from './components/PageThumbnailStrip';
import { DedicatedReaderView } from './components/DedicatedReaderView';
import { generateStandaloneFlipbookHtmlAsync } from './utils/exportHtml';
import { usePWAInstall } from './hooks/usePWAInstall';
import { loadActiveBook, saveActiveBook, getLibrary } from './utils/bookStorage';
import { loadBookFromIndexedDB, saveBookToIndexedDB } from './utils/indexedDbStorage';
import { canExportHtml, recordExportHtml, canCreateBook, recordBookCreated } from './utils/licenseManager';
import { PenTool, BookOpen as BookIcon } from 'lucide-react';

export default function App() {
  // Initialize with last worked project from localStorage if exists
  const [book, setBookState] = useState<BookProject>(() => {
    return loadActiveBook() || INITIAL_BOOK_PROJECT;
  });

  // Undo / Redo History Stack for Studio Editor
  const [historyPast, setHistoryPast] = useState<BookProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<BookProject[]>([]);
  const lastHistoryPushRef = useRef<number>(0);

  // Wrapper around setBookState that records Undo history
  const setBook: React.Dispatch<React.SetStateAction<BookProject>> = React.useCallback(
    (updater) => {
      setBookState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next === prev) return prev;

        const now = Date.now();
        const isStructuralChange =
          next.pages.length !== prev.pages.length ||
          next.themeId !== prev.themeId ||
          next.pages.some(
            (p, idx) => (p.blocks?.length || 0) !== (prev.pages[idx]?.blocks?.length || 0)
          );

        // Always push snapshot on structural change or if > 450ms since last keystroke snapshot
        if (isStructuralChange || now - lastHistoryPushRef.current > 450) {
          const snapshot: BookProject = JSON.parse(JSON.stringify(prev));
          setHistoryPast((past) => [...past.slice(-39), snapshot]);
          setHistoryFuture([]);
          lastHistoryPushRef.current = now;
        }

        return next;
      });
    },
    []
  );

  // Reset book without pushing old book to history (e.g. when opening another project/template)
  const resetBookProject = React.useCallback((newBook: BookProject) => {
    setHistoryPast([]);
    setHistoryFuture([]);
    lastHistoryPushRef.current = 0;
    setBookState(newBook);
  }, []);

  const handleUndo = React.useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setBookState((current) => {
        setHistoryFuture((future) => [JSON.parse(JSON.stringify(current)), ...future.slice(0, 39)]);
        return previous;
      });
      lastHistoryPushRef.current = 0;
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = React.useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setBookState((current) => {
        setHistoryPast((past) => [...past.slice(-39), JSON.parse(JSON.stringify(current))]);
        return next;
      });
      lastHistoryPushRef.current = 0;
      return future.slice(1);
    });
  }, []);

  const [activeNavView, setActiveNavView] = useState<AppNavView>('home');
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [isMobilePreviewMode, setIsMobilePreviewMode] = useState<boolean>(false);
  const [mobileViewTab, setMobileViewTab] = useState<'editor' | 'preview'>('preview');
  const [libraryCount, setLibraryCount] = useState<number>(() => getLibrary().length);

  // Global Keyboard Shortcuts for Undo (Ctrl+Z / Cmd+Z) & Redo (Ctrl+Y / Cmd+Shift+Z) in Studio
  useEffect(() => {
    if (activeNavView !== 'studio') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;
      if (!isCtrlOrCmd) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNavView, handleUndo, handleRedo]);

  // PWA Install State & Utilities
  const { isInstallable, isInstalled, platform, promptInstall } = usePWAInstall();

  // Modals
  const [previewingTemplate, setPreviewingTemplate] = useState<TemplatePreset | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState<boolean>(false);

  // URL Deep-Linking, SEO View Routing (?view=templates | pdf-to-flipbook | studio) & Public Reader Detection (?read=book-id)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    const readId = params.get('read') || params.get('id');
    const pageParam = params.get('p') || params.get('page');

    // Handle Sitemap & Search Engine Deep-Linked Views first
    if (viewParam === 'templates') {
      setActiveNavView('templates');
      return;
    }
    if (viewParam === 'brochure') {
      setActiveNavView('brochure');
      return;
    }
    if (viewParam === 'studio') {
      setActiveNavView('studio');
      return;
    }
    if (viewParam === 'bookshelf') {
      setActiveNavView('bookshelf');
      return;
    }
    if (viewParam === 'pdf-to-flipbook') {
      setActiveNavView('home');
      setIsPdfModalOpen(true);
      return;
    }

    const targetBookId = readId || viewParam;
    if (targetBookId) {
      // Attempt loading from IndexedDB
      loadBookFromIndexedDB(targetBookId).then((loaded) => {
        if (loaded) {
          resetBookProject(loaded);
          if (pageParam) {
            const pageNum = parseInt(pageParam, 10);
            if (!isNaN(pageNum)) setActivePageIndex(Math.max(0, pageNum - 1));
          }
          setActiveNavView('reader');
        } else {
          // If not in IndexedDB, check local library
          const lib = getLibrary();
          const found = lib.find((b) => b.id === targetBookId);
          if (found) {
            resetBookProject(found.project);
            setActiveNavView('reader');
          }
        }
      });
    }
  }, [resetBookProject]);

  // Dynamic SEO Title & Meta Description Synchronization per View / Use Case
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const usecase = params.get('usecase');

    let pageTitle = '3D Flipbook Maker (FlipApp 3D) | Free PDF to 3D Flipbook Converter';
    let pageDesc =
      'Free online 3D Flipbook Maker (FlipApp 3D). Convert PDF catalogs, magazines, brochures, menus, and lookbooks into realistic 3D page-turning flipbooks with sound and standalone offline HTML export.';

    if (activeNavView === 'templates') {
      pageTitle = 'Interactive 3D Flipbook Templates | Magazines, Menus & Catalogs — FlipApp 3D';
      pageDesc =
        'Browse ready-to-publish 3D flipbook templates including luxury magazines, fine-dining QR menus, product lookbooks, investor pitch decks, and storybooks.';
    } else if (activeNavView === 'brochure') {
      pageTitle = '3D Foldable Brochure Maker | Tri-Fold, Z-Fold, Gate & Accordion — FlipApp 3D';
      pageDesc =
        'Create interactive 3D foldable brochures across all 11 print fold types including Tri-Fold, Z-Fold, Open Gate, Closed Gate, Barrel, and Accordion folds.';
    } else if (activeNavView === 'studio') {
      pageTitle = `${book.title || 'Untitled Book'} — 3D Flipbook Studio Editor | FlipApp 3D`;
      pageDesc =
        'Design interactive 3D digital publications with double-sided page physics, hardcover foil shaders, Web Audio paper sound, and 1-click standalone HTML5 export.';
    } else if (activeNavView === 'bookshelf') {
      pageTitle = 'My Saved 3D Bookshelf | FlipApp 3D Digital Publishing Studio';
    } else if (activeNavView === 'pricing') {
      pageTitle = 'Pricing & Lifetime License | FlipApp 3D Flipbook Maker';
      pageDesc =
        'Start with 1 free 3D book every month or unlock unlimited books, 150-page PDF conversion, and white-label HTML exports with a one-time license.';
    } else if (usecase === 'flipsnack-alternative') {
      pageTitle = 'Best Free Flipsnack & Issuu Alternative (Standalone HTML5, No Monthly Fee) | FlipApp 3D';
      pageDesc =
        'Switch from expensive monthly cloud subscriptions to FlipApp 3D. Convert PDFs to self-hosted standalone HTML5 3D flipbooks with 100% client-side privacy and a $19 lifetime license.';
    } else if (usecase === 'digital-catalog-maker') {
      pageTitle = 'Interactive 3D Digital Catalog & Lookbook Maker for Shopify & WordPress | FlipApp 3D';
    } else if (usecase === 'restaurant-qr-menu') {
      pageTitle = '3D Interactive Restaurant QR Menu Maker (Standalone HTML & Print QR) | FlipApp 3D';
    } else if (usecase === 'digital-magazine-creator') {
      pageTitle = 'Online 3D Digital Magazine & eBook Creator (HTML5 & Vector PDF) | FlipApp 3D';
    } else if (usecase === 'pitch-deck-flipbook') {
      pageTitle = '100% Private Investor Pitch Deck to 3D Flipbook Converter (Zero Cloud) | FlipApp 3D';
    }

    document.title = pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', pageDesc);
    }
  }, [activeNavView, book.title]);

  // AUTOMATIC PERSISTENCE & AUTOSAVE (Debounced to avoid disk spam)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const timer = setTimeout(() => {
      saveActiveBook(book);
      saveBookToIndexedDB(book).catch(() => {});
      setLibraryCount(getLibrary().length);
    }, 600);

    return () => clearTimeout(timer);
  }, [book]);

  const [isExportingHtml, setIsExportingHtml] = useState<boolean>(false);

  // One-Click Standalone HTML Export & Download with automatic Base64 packaging
  const handleExportHtml = async () => {
    // Check Free Plan limit: only 1 free HTML export allowed!
    const exportCheck = canExportHtml();
    if (!exportCheck.allowed) {
      setIsLicenseModalOpen(true);
      return;
    }

    try {
      setIsExportingHtml(true);
      const htmlContent = await generateStandaloneFlipbookHtmlAsync(book, 0);
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${book.title.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'flipbook'}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      // Track usage for free tier
      recordExportHtml();
    } catch (err) {
      console.error('Failed to export HTML with Base64:', err);
    } finally {
      setIsExportingHtml(false);
    }
  };

  // Load a template into the studio (always accessible to browse & edit)
  const handleSelectTemplate = (selectedProject: BookProject) => {
    const cloned: BookProject = {
      ...JSON.parse(JSON.stringify(selectedProject)),
      id: `book-${Date.now()}`,
    };
    resetBookProject(cloned);
    saveActiveBook(cloned);
    setLibraryCount(getLibrary().length);
    setActivePageIndex(0);
    setActiveNavView('studio');
  };

  // Load an existing draft from user's bookshelf (always free to re-open)
  const handleOpenBookFromShelf = (shelfBook: BookProject) => {
    resetBookProject(shelfBook);
    saveActiveBook(shelfBook);
    setActivePageIndex(0);
    setActiveNavView('studio');
  };

  // Create a clean blank book project (respects 1 free book / month rule)
  const handleCreateBlank = () => {
    const createCheck = canCreateBook();
    if (!createCheck.allowed) {
      setIsLicenseModalOpen(true);
      return;
    }
    recordBookCreated();
    const blankBook: BookProject = {
      id: `book-${Date.now()}`,
      title: 'UNTITLED PUBLICATION',
      subtitle: 'Modern Digital Publication',
      author: 'Author Name',
      edition: 'First Edition',
      year: new Date().getFullYear().toString(),
      publisher: 'Studio Press',
      themeId: 'emerald-gold',
      soundEnabled: true,
      pageTurnSpeed: 'normal',
      pages: [
        {
          id: `p-cov-${Date.now()}`,
          template: 'cover-front',
          title: 'UNTITLED PUBLICATION',
          subtitle: 'Modern Digital Publication',
          headerTag: 'VOLUME I',
          footerNote: 'FIRST PRINTING',
        },
        {
          id: `p-ch1-${Date.now()}`,
          template: 'chapter-intro',
          chapterNumber: '01',
          title: 'Chapter One',
          subtitle: 'The Beginning',
          blocks: [
            {
              id: `b-ch-${Date.now()}`,
              type: 'chapter-header',
              chapterNumber: 'CHAPTER 01',
              title: 'The Beginning',
            },
            {
              id: `b-dp-${Date.now()}`,
              type: 'dropcap-paragraph',
              paragraph1:
                'Start writing your publication here. Add modular cards, images, quotes, or split column layouts using the sidebar editor.',
            },
          ],
        },
        {
          id: `p-img-${Date.now()}`,
          template: 'image-showcase',
          title: 'Visual Feature',
          imageUrl:
            'https://images.unsplash.com/photo-1507842229451-79b1be886a27?w=1000&auto=format&fit=crop&q=80',
          imageCaption: 'The silent beauty of modern editorial composition.',
          blocks: [
            {
              id: `b-img-${Date.now()}`,
              type: 'image-block',
              imageUrl:
                'https://images.unsplash.com/photo-1507842229451-79b1be886a27?w=1000&auto=format&fit=crop&q=80',
              imageCaption: 'The silent beauty of modern editorial composition.',
            },
          ],
        },
        {
          id: `p-back-${Date.now()}`,
          template: 'cover-back',
          title: 'UNTITLED PUBLICATION',
          subtitle: 'Thank you for reading.',
          footerNote: 'PRINTED WITH 3D FLIPBOOK ENGINE',
          isbn: '978-3-16-148410-0',
        },
      ],
    };

    resetBookProject(blankBook);
    saveActiveBook(blankBook);
    setLibraryCount(getLibrary().length);
    setActivePageIndex(0);
    setActiveNavView('studio');
  };

  // Batch Image upload -> Append as new pages
  const handleAddPagesFromImages = (newPages: PageContent[]) => {
    setBook((prev) => {
      // Insert right before back cover if back cover exists
      const pages = [...prev.pages];
      const backIndex = pages.findIndex((p) => p.template === 'cover-back');
      if (backIndex !== -1) {
        pages.splice(backIndex, 0, ...newPages);
      } else {
        pages.push(...newPages);
      }
      return { ...prev, pages };
    });

    setActiveNavView('studio');
  };

  // PDF to 3D Flipbook Import Handler
  const handlePdfImportComplete = (importedProject: BookProject, mode: 'new' | 'append') => {
    if (mode === 'new') {
      resetBookProject(importedProject);
      saveActiveBook(importedProject);
      setLibraryCount(getLibrary().length);
      setActivePageIndex(0);
    } else {
      // Append pages to current book
      setBook((prev) => {
        const pages = [...prev.pages];
        const backIndex = pages.findIndex((p) => p.template === 'cover-back');
        if (backIndex !== -1) {
          pages.splice(backIndex, 0, ...importedProject.pages);
        } else {
          pages.push(...importedProject.pages);
        }
        const updated = { ...prev, pages };
        saveActiveBook(updated);
        return updated;
      });
    }
    setActiveNavView('studio');
  };

  // Thumbnail Strip page reordering / actions
  const handleAddPage = () => {
    const newPageId = `p-${Date.now()}`;
    const newPage: PageContent = {
      id: newPageId,
      template: 'story-article',
      title: 'New Page',
      subtitle: 'Editorial section',
      paragraph1: 'Type your editorial text here. Customize with sidebar blocks.',
      blocks: [
        {
          id: `b-${Date.now()}-h`,
          type: 'chapter-header',
          title: 'New Page Section',
        },
        {
          id: `b-${Date.now()}-p`,
          type: 'dropcap-paragraph',
          paragraph1: 'Continue writing your publication content.',
        },
      ],
    };

    setBook((prev) => {
      const pages = [...prev.pages];
      // Insert before back cover if exists
      const backIndex = pages.findIndex((p) => p.template === 'cover-back');
      if (backIndex !== -1) {
        pages.splice(backIndex, 0, newPage);
      } else {
        pages.push(newPage);
      }
      return { ...prev, pages };
    });

    setActivePageIndex(book.pages.length > 0 ? book.pages.length - 1 : 0);
  };

  const handleDeletePage = (index: number) => {
    if (book.pages.length <= 2) {
      return;
    }
    setBook((prev) => {
      const updated = prev.pages.filter((_, idx) => idx !== index);
      return { ...prev, pages: updated };
    });
    if (activePageIndex >= index && activePageIndex > 0) {
      setActivePageIndex(activePageIndex - 1);
    }
  };

  const handleDuplicatePage = (index: number) => {
    const target = book.pages[index];
    if (!target) return;
    const duplicated: PageContent = {
      ...JSON.parse(JSON.stringify(target)),
      id: `p-dup-${Date.now()}`,
      title: `${target.title || 'Page'} (Copy)`,
    };
    setBook((prev) => {
      const updated = [...prev.pages];
      updated.splice(index + 1, 0, duplicated);
      return { ...prev, pages: updated };
    });
    setActivePageIndex(index + 1);
  };

  return (
    <div className="w-screen h-screen h-[100dvh] flex flex-col bg-[#F8FAFC] overflow-hidden font-sans select-none text-slate-800">
      {/* Top Minimal Flutter-Style Header */}
      <Header
        activeNavView={activeNavView}
        setActiveNavView={(view) => {
          setActiveNavView(view);
          if (view === 'bookshelf') {
            setLibraryCount(getLibrary().length);
          }
        }}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenPdfModal={() => setIsPdfModalOpen(true)}
        onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
        libraryCount={libraryCount}
      />

      {/* Main View Router */}
      {activeNavView === 'home' && (
        <div className="flex-1 overflow-hidden">
          <HomePage
            onStartCreating={() => setActiveNavView('studio')}
            onOpenTemplates={() => setActiveNavView('templates')}
            onOpenBookshelf={() => setActiveNavView('bookshelf')}
            onOpenPricing={() => setActiveNavView('pricing')}
            onSelectTemplate={handleSelectTemplate}
            onPreviewTemplate={(tpl) => setPreviewingTemplate(tpl)}
            onOpenUploadModal={() => setIsUploadModalOpen(true)}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onOpenPdfModal={() => setIsPdfModalOpen(true)}
            onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
          />
        </div>
      )}

      {activeNavView === 'templates' && (
        <div className="flex-1 overflow-hidden">
          <TemplateGallery
            onSelectTemplate={handleSelectTemplate}
            onPreviewTemplate={(tpl) => setPreviewingTemplate(tpl)}
            onCreateBlank={handleCreateBlank}
            onOpenUploadModal={() => setIsUploadModalOpen(true)}
            onOpenPdfModal={() => setIsPdfModalOpen(true)}
          />
        </div>
      )}

      {activeNavView === 'brochure' && (
        <div className="flex-1 overflow-hidden">
          <BrochureSection />
        </div>
      )}

      {activeNavView === 'bookshelf' && (
        <div className="flex-1 overflow-hidden">
          <MyBookshelf
            onOpenBook={handleOpenBookFromShelf}
            onCreateNewBook={handleCreateBlank}
            onBrowseTemplates={() => setActiveNavView('templates')}
            onOpenPdfModal={() => setIsPdfModalOpen(true)}
            onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
          />
        </div>
      )}

      {activeNavView === 'pricing' && (
        <div className="flex-1 overflow-hidden">
          <PricingPage
            onStartCreating={() => setActiveNavView('studio')}
            onOpenPdfModal={() => setIsPdfModalOpen(true)}
          />
        </div>
      )}

      {activeNavView === 'studio' && (
        <div className="flex-1 flex flex-col overflow-hidden relative bg-[#F4F6F9] pb-16 md:pb-0">
          {/* Mobile Edit / 3D Preview Segmented Bar */}
          <div className="lg:hidden px-4 py-2 bg-white border-b border-slate-200/70 flex items-center justify-center shrink-0">
            <div className="grid grid-cols-2 w-full max-w-xs bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setMobileViewTab('editor')}
                className={`flex items-center justify-center gap-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mobileViewTab === 'editor'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span className="tabular-nums">Edit · {activePageIndex + 1}/{book.pages.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileViewTab('preview')}
                className={`flex items-center justify-center gap-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  mobileViewTab === 'preview'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                <BookIcon className="w-3.5 h-3.5" />
                <span>3D View</span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden relative">
            {/* Clean Flutter-Style Inspector Rail */}
            <aside
              className={`
                w-full lg:w-[324px] xl:w-[344px] shrink-0 h-full z-20 transition-all duration-200
                ${mobileViewTab === 'editor' ? 'block' : 'hidden lg:block'}
              `}
            >
              <StudioSidebar
                book={book}
                setBook={setBook}
                activePageIndex={activePageIndex}
                setActivePageIndex={setActivePageIndex}
                onExportHtml={handleExportHtml}
                onOpenPdfModal={() => setIsPdfModalOpen(true)}
                onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={historyPast.length > 0}
                canRedo={historyFuture.length > 0}
              />
            </aside>

            {/* Primary 3D Canvas Stage (80% Canvas Space) */}
            <main
              className={`
                flex-1 h-full relative overflow-hidden flex flex-col
                ${mobileViewTab === 'preview' ? 'flex' : 'hidden lg:flex'}
              `}
            >
              <div className="flex-1 relative overflow-hidden">
                <FlipbookPreview
                  book={book}
                  activePageIndex={activePageIndex}
                  onPageSelect={setActivePageIndex}
                  isMobilePreviewMode={isMobilePreviewMode}
                  onTogglePreviewMode={() => setIsMobilePreviewMode((v) => !v)}
                  onOpenReader={() => setActiveNavView('reader')}
                />
              </div>

              {/* Compact Page Thumbnail Strip */}
              <PageThumbnailStrip
                book={book}
                activePageIndex={activePageIndex}
                onSelectPage={setActivePageIndex}
                onAddPage={handleAddPage}
                onDeletePage={handleDeletePage}
                onDuplicatePage={handleDuplicatePage}
              />
            </main>
          </div>
        </div>
      )}

      {activeNavView === 'reader' && (
        <div className="flex-1 overflow-hidden fixed inset-0 z-40">
          <DedicatedReaderView
            book={book}
            initialPageIndex={activePageIndex}
            onExitReader={() => setActiveNavView('studio')}
            onOpenStudio={() => setActiveNavView('studio')}
            onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
          />
        </div>
      )}

      {/* Mobile Flutter Bottom Navigation Bar */}
      <MobileBottomNav
        activeNavView={activeNavView}
        setActiveNavView={(view) => {
          setActiveNavView(view);
          if (view === 'bookshelf') {
            setLibraryCount(getLibrary().length);
          }
        }}
      />

      {/* Modals */}
      <LiveTemplatePreviewModal
        template={previewingTemplate}
        isOpen={!!previewingTemplate}
        onClose={() => setPreviewingTemplate(null)}
        onApplyTemplate={handleSelectTemplate}
      />

      <ShareExportHub
        book={book}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onExportHtml={handleExportHtml}
        onLoadProjectJson={(loaded) => {
          setBook(loaded);
          saveActiveBook(loaded);
          setActivePageIndex(0);
        }}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onOpenReader={() => setActiveNavView('reader')}
        onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
      />

      <InstallAppModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        platform={platform}
        onPromptInstall={promptInstall}
      />

      <ImageUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onAddPagesFromImages={handleAddPagesFromImages}
      />

      <PdfImportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        onImportComplete={handlePdfImportComplete}
        onOpenLicenseModal={() => setIsLicenseModalOpen(true)}
        currentBookPageCount={book.pages.length}
      />

      <LicenseActivationModal
        isOpen={isLicenseModalOpen}
        onClose={() => setIsLicenseModalOpen(false)}
      />

      {/* Standalone HTML Packaging & Base64 Converter Overlay */}
      {isExportingHtml && (
        <div className="fixed inset-0 z-[100000] bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-white text-center animate-in fade-in duration-200">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600/20 border-2 border-emerald-500 flex items-center justify-center mb-4 shadow-lg shadow-emerald-900/40">
            <div className="w-7 h-7 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-1.5">Packaging Standalone 3D Flipbook</h3>
          <p className="text-sm text-emerald-300 font-medium max-w-md mb-1">
            Converting cover artwork & page images into self-contained Base64 Data URLs...
          </p>
          <p className="text-xs text-slate-400">
            Your exported HTML will be 100% offline portable without any broken links.
          </p>
        </div>
      )}
    </div>
  );
}
