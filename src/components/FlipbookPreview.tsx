import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { PageFlip } from 'page-flip';
import { BookProject, StageBackdrop } from '../types/flipbook';
import { COVER_THEMES } from '../constants/templates';
import { PageRenderer } from './PageRenderer';
import {
  playPageTurnSound,
  playCoverFlipSound,
  startCurlSound,
  updateCurlSound,
  stopCurlSound,
  isCurlSoundActive,
  warmUpAudio,
  FlipDirection,
} from '../utils/audio';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  Monitor,
  Smartphone,
  Eye,
  List,
  X,
} from 'lucide-react';

interface FlipbookPreviewProps {
  book: BookProject;
  activePageIndex?: number;
  onPageSelect?: (index: number) => void;
  isMobilePreviewMode?: boolean;
  onTogglePreviewMode?: () => void;
  onOpenReader?: () => void;
  onExportHtml?: () => void;
  onEditPage?: () => void;
  isMobileLayoutProp?: boolean;
  readOnly?: boolean;
  hideInternalControls?: boolean;
}

export const BASE_A4_WIDTH = 480;
export const BASE_A4_HEIGHT = 679; // Math.round(480 * Math.SQRT2)

export const FlipbookPreview: React.FC<FlipbookPreviewProps> = ({
  book,
  activePageIndex = 0,
  onPageSelect,
  isMobilePreviewMode = false,
  onTogglePreviewMode,
  onOpenReader,
  hideInternalControls = false,
}) => {
  const theme = COVER_THEMES[book.themeId] || COVER_THEMES['emerald-gold'];
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [pageJumpInput, setPageJumpInput] = useState<string>('1');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(book.soundEnabled !== false);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [autoPlayInterval] = useState<number>(5); // in seconds
  const [stageBackdrop] = useState<StageBackdrop>('studio');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [isIndexOpen, setIsIndexOpen] = useState<boolean>(false);
  const actionToastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cartCountRef = useRef<number>(0);

  const showActionToast = useCallback((msg: string) => {
    setActionToast(msg);
    if (actionToastTimerRef.current) clearTimeout(actionToastTimerRef.current);
    actionToastTimerRef.current = setTimeout(() => {
      setActionToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    setPageJumpInput(String(currentPageIndex + 1));
  }, [currentPageIndex]);

  const [dims, setDims] = useState<{
    pageW: number;
    pageH: number;
    pageScale: number;
    isMobileLayout: boolean;
  }>({
    pageW: 400,
    pageH: 566,
    pageScale: 400 / BASE_A4_WIDTH,
    isMobileLayout: false,
  });

  const wrapperRef = useRef<HTMLDivElement>(null);
  const bookStageRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const pagesTemplateRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);

  const currentPageIndexRef = useRef<number>(0);
  const onPageSelectRef = useRef(onPageSelect);
  onPageSelectRef.current = onPageSelect;

  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastFlipTimeRef = useRef<number>(0);

  // Mobile Portrait Native Corner-Curl Turn-Back & 3D Back Cover Flip Controller
  const backCurlCtrlRef = useRef<{
    triggerFlipPrev: (corner?: 'top' | 'bottom') => void;
    triggerLastClose: (corner?: 'top' | 'bottom') => boolean;
    triggerBack3DFlip: (fromIdx: number, toIdx: number, direction: 'forward' | 'backward') => boolean;
    cancel: () => void;
    finishIfActive: () => void;
  } | null>(null);
  // Desktop 3D Rigid Hardcover Flip Controller (Front & Back Covers)
  const desktopCoverCtrlRef = useRef<{
    triggerFront: (direction: 'forward' | 'backward') => boolean;
    triggerBack: (direction: 'forward' | 'backward') => boolean;
    cancel: () => void;
  } | null>(null);
  const isMobileLayoutRef = useRef<boolean>(dims.isMobileLayout);
  isMobileLayoutRef.current = dims.isMobileLayout;

  // Dynamic page list:
  // On desktop: ensures Back Cover is always on the last even spread index (solo left page when closed)
  // On mobile: keeps the full page list including the Back Cover (no auto blank flyleaf)
  const pages = useMemo(() => {
    const list = [...(book.pages || [])];
    if (list.length > 1 && !dims.isMobileLayout && list.length % 2 !== 0) {
      list.splice(list.length - 1, 0, {
        id: 'p-inside-back-blank',
        template: 'blank' as any,
        title: '',
        subtitle: '',
        headerTag: '',
        footerNote: '',
      });
    }
    return list;
  }, [book.pages, dims.isMobileLayout]);

  const totalPages = pages.length;

  // Sound handler (links directly to page flip velocity & direction)
  const triggerAudio = useCallback((rapidSpeed?: number, direction: FlipDirection = 'neutral') => {
    if (soundEnabledRef.current) {
      playPageTurnSound(rapidSpeed, direction);
    }
  }, []);

  // Turn forward action (supports rapid clicking without lag or dropped sound)
  const flipNext = useCallback(() => {
    const pf = pageFlipRef.current;
    if (!pf) return;
    const now = Date.now();
    const dt = now - lastFlipTimeRef.current;
    if (dt < 75) return;

    backCurlCtrlRef.current?.finishIfActive();

    if (currentPageIndexRef.current >= totalPages - 1) {
      if (isAutoPlaying) {
        lastFlipTimeRef.current = now;
        triggerAudio(dt < 220 ? 1.25 : 1, 'forward');
        pf.turnToPage(0);
        currentPageIndexRef.current = 0;
        setCurrentPageIndex(0);
        onPageSelectRef.current?.(0);
        return;
      }
      if (isMobileLayoutRef.current && backCurlCtrlRef.current) {
        backCurlCtrlRef.current.triggerLastClose('bottom');
      }
      return;
    }

    if (
      isMobileLayoutRef.current &&
      backCurlCtrlRef.current &&
      totalPages >= 3 &&
      currentPageIndexRef.current === 0
    ) {
      if (backCurlCtrlRef.current.triggerBack3DFlip(0, 1, 'forward')) {
        return;
      }
    }

    if (
      isMobileLayoutRef.current &&
      backCurlCtrlRef.current &&
      totalPages >= 2 &&
      currentPageIndexRef.current === totalPages - 2
    ) {
      if (backCurlCtrlRef.current.triggerBack3DFlip(totalPages - 2, totalPages - 1, 'forward')) {
        return;
      }
    }

    if (
      !isMobileLayoutRef.current &&
      desktopCoverCtrlRef.current &&
      totalPages >= 3 &&
      currentPageIndexRef.current === 0
    ) {
      if (desktopCoverCtrlRef.current.triggerFront('forward')) return;
    }

    if (
      !isMobileLayoutRef.current &&
      desktopCoverCtrlRef.current &&
      totalPages >= 4 &&
      currentPageIndexRef.current >= totalPages - 3 &&
      currentPageIndexRef.current < totalPages - 1
    ) {
      if (desktopCoverCtrlRef.current.triggerBack('forward')) return;
    }

    lastFlipTimeRef.current = now;
    triggerAudio(dt < 220 ? 1.25 : 1, 'forward');
    pf.flipNext('bottom');
  }, [totalPages, triggerAudio, isAutoPlaying]);

  const dimsRef = useRef(dims);
  dimsRef.current = dims;

  // Turn backward action
  const flipPrev = useCallback(() => {
    if (isMobileLayoutRef.current && backCurlCtrlRef.current) {
      backCurlCtrlRef.current.triggerFlipPrev('bottom');
      return;
    }
    const pf = pageFlipRef.current;
    if (!pf) return;
    const now = Date.now();
    const dt = now - lastFlipTimeRef.current;
    if (dt < 75) return;
    if (currentPageIndexRef.current <= 0) return;

    if (!isMobileLayoutRef.current && desktopCoverCtrlRef.current) {
      const cur = currentPageIndexRef.current;
      if (totalPages >= 3 && (cur === 1 || cur === 2)) {
        if (desktopCoverCtrlRef.current.triggerFront('backward')) return;
      }
      if (totalPages >= 4 && cur >= totalPages - 1) {
        if (desktopCoverCtrlRef.current.triggerBack('backward')) return;
      }
    }

    lastFlipTimeRef.current = now;
    triggerAudio(dt < 220 ? 1.25 : 1, 'backward');
    pf.flipPrev('bottom');
  }, [triggerAudio, totalPages]);

  // Direct jump to a specific page index (0-based)
  const goToPageIndex = useCallback(
    (targetPageIdx: number) => {
      const pf = pageFlipRef.current;
      if (!pf) return;
      const clamped = Math.max(0, Math.min(totalPages - 1, targetPageIdx));
      if (clamped !== currentPageIndexRef.current) {
        backCurlCtrlRef.current?.cancel();
        desktopCoverCtrlRef.current?.cancel();
        lastFlipTimeRef.current = Date.now();
        triggerAudio(1, clamped > currentPageIndexRef.current ? 'forward' : 'backward');
        pf.turnToPage(clamped);
        currentPageIndexRef.current = clamped;
        setCurrentPageIndex(clamped);
        const actualMaxIdx = Math.max(0, (book.pages?.length || totalPages) - 1);
        onPageSelectRef.current?.(Math.min(actualMaxIdx, clamped));
      }
    },
    [totalPages, book.pages?.length, triggerAudio]
  );

  const goToPageIndexRef = useRef(goToPageIndex);
  goToPageIndexRef.current = goToPageIndex;

  const handleStableNavigateToPage = useCallback((num: number) => {
    goToPageIndexRef.current(Math.max(0, num - 1));
  }, []);

  // Pre-decode visible + adjacent page images (plus covers) so compressed WebP/JPEG PDF pages never decode mid-flip
  const decodedImgCacheRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (typeof window === 'undefined' || !pages.length) return;
    const indicesToWarm = new Set<number>([0, pages.length - 1]);
    for (let offset = -2; offset <= 5; offset++) {
      const idx = currentPageIndex + offset;
      if (idx >= 0 && idx < pages.length) indicesToWarm.add(idx);
    }

    const decodeQueue: string[] = [];
    indicesToWarm.forEach((idx) => {
      const src = pages[idx]?.imageUrl;
      if (src && !decodedImgCacheRef.current.has(src)) {
        decodedImgCacheRef.current.add(src);
        decodeQueue.push(src);
      }
    });

    if (decodeQueue.length === 0) return;
    decodeQueue.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }, [pages, currentPageIndex]);

  // Auto-play slideshow effect
  useEffect(() => {
    if (!isAutoPlaying) {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setInterval(() => {
      flipNext();
    }, autoPlayInterval * 1000);

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [isAutoPlaying, autoPlayInterval, flipNext]);

  // Sync when user selects a page in the Studio left sidebar
  useEffect(() => {
    const pf = pageFlipRef.current;
    if (!pf || activePageIndex < 0) return;

    let targetIdx = activePageIndex;
    const actualTotal = book.pages?.length || totalPages;
    if (totalPages > actualTotal && activePageIndex === actualTotal - 1) {
      targetIdx = totalPages - 1;
    }
    targetIdx = Math.max(0, Math.min(totalPages - 1, targetIdx));

    // On desktop 2-page spread, if activePageIndex is already visible on the open spread, don't jump
    if (!dims.isMobileLayout && currentPageIndexRef.current > 0 && currentPageIndexRef.current < totalPages - 1) {
      const spreadLeft = currentPageIndexRef.current % 2 === 1 ? currentPageIndexRef.current : currentPageIndexRef.current - 1;
      const spreadRight = spreadLeft + 1;
      if (targetIdx === spreadLeft || targetIdx === spreadRight) {
        return;
      }
    }

    if (targetIdx !== currentPageIndexRef.current) {
      try {
        pf.turnToPage(targetIdx);
        currentPageIndexRef.current = targetIdx;
        setCurrentPageIndex(targetIdx);
      } catch {
        // ignore if not ready
      }
    }
  }, [activePageIndex, book.pages?.length, totalPages, dims.isMobileLayout]);

  const isFullscreenRef = useRef<boolean>(isFullscreen);
  isFullscreenRef.current = isFullscreen;
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState<boolean>(false);
  const isExitingFullscreenRef = useRef<boolean>(false);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const preFullscreenDimsRef = useRef<{
    pageW: number;
    pageH: number;
    pageScale: number;
    isMobileLayout: boolean;
  } | null>(null);

  const applyDimsToWrapper = useCallback(
    (targetDims: { pageW: number; pageH: number; pageScale: number; isMobileLayout: boolean }) => {
      const wrapper = wrapperRef.current;
      if (wrapper) {
        wrapper.style.setProperty('--page-w', `${targetDims.pageW}px`);
        wrapper.style.setProperty('--page-h', `${targetDims.pageH}px`);
        wrapper.style.setProperty('--page-scale', targetDims.pageScale.toFixed(4));
        wrapper.style.setProperty('--a4-scale', targetDims.pageScale.toFixed(4));
      }
      setDims((prev) => {
        if (
          Math.abs(prev.pageW - targetDims.pageW) < 2 &&
          Math.abs(prev.pageH - targetDims.pageH) < 2 &&
          prev.isMobileLayout === targetDims.isMobileLayout
        ) {
          return prev;
        }
        return targetDims;
      });
    },
    []
  );

  // Dynamic A4 Standard Sizing (1 : Math.SQRT2)
  const updateBookDimensions = useCallback(
    (overrideFs?: boolean | Event | UIEvent | ResizeObserverEntry[]) => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;

      // While exiting fullscreen, keep the restored pre-fullscreen dimensions locked
      // so transitional OS fullscreen exit frames never re-inflate the book.
      if (isExitingFullscreenRef.current && overrideFs !== true) {
        if (preFullscreenDimsRef.current) {
          applyDimsToWrapper(preFullscreenDimsRef.current);
        }
        return;
      }

      const activeFullscreen =
        typeof overrideFs === 'boolean' ? overrideFs : isFullscreenRef.current;

      const hostContainer = placeholderRef.current || wrapper.parentElement;
      const vw = activeFullscreen
        ? window.screen && document.fullscreenElement
          ? Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0)
          : window.innerWidth || document.documentElement.clientWidth || wrapper.clientWidth || 1024
        : (hostContainer && hostContainer.clientWidth > 40
            ? hostContainer.clientWidth
            : wrapper.clientWidth) ||
          window.innerWidth ||
          800;
      const vh = activeFullscreen
        ? window.screen && document.fullscreenElement
          ? Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0)
          : window.innerHeight || document.documentElement.clientHeight || wrapper.clientHeight || 768
        : (hostContainer && hostContainer.clientHeight > 40
            ? hostContainer.clientHeight
            : wrapper.clientHeight) ||
          window.innerHeight ||
          600;

      const isMobile = isMobilePreviewMode || vw < 768 || (vw < 900 && vh > vw);
      const A4_RATIO = Math.SQRT2;

      let pageW: number, pageH: number;
      if (isMobile) {
        const hPad = activeFullscreen ? 18 : 44;
        const vPad = activeFullscreen ? 44 : 84;
        const maxAvailW = Math.min(vw - hPad, activeFullscreen ? 820 : 600);
        const maxAvailH = vh - vPad;

        if (maxAvailW * A4_RATIO <= maxAvailH) {
          pageW = Math.max(220, maxAvailW);
          pageH = Math.round(pageW * A4_RATIO);
        } else {
          pageH = Math.max(310, maxAvailH);
          pageW = Math.round(pageH / A4_RATIO);
        }
      } else {
        const hPad = activeFullscreen ? 24 : 104;
        const vPad = activeFullscreen ? 28 : 92;
        const maxBookTotalW = Math.min(vw - hPad, activeFullscreen ? 2400 : 1680);
        const maxAvailHDesktop = vh - vPad;

        if ((maxBookTotalW / 2) * A4_RATIO <= maxAvailHDesktop) {
          pageW = Math.max(240, Math.floor(maxBookTotalW / 2));
          pageH = Math.round(pageW * A4_RATIO);
        } else {
          pageH = Math.max(340, Math.floor(maxAvailHDesktop));
          pageW = Math.round(pageH / A4_RATIO);
        }
      }

      // Apply zoom
      pageW = Math.round(pageW * zoomLevel);
      pageH = Math.round(pageH * zoomLevel);

      const scale = pageW / BASE_A4_WIDTH;
      const computedDims = { pageW, pageH, pageScale: scale, isMobileLayout: isMobile };

      if (!activeFullscreen && !isExitingFullscreenRef.current) {
        preFullscreenDimsRef.current = computedDims;
      }

      applyDimsToWrapper(computedDims);
    },
    [isMobilePreviewMode, zoomLevel, applyDimsToWrapper]
  );

  useEffect(() => {
    updateBookDimensions(isFullscreen);
    const t1 = setTimeout(() => updateBookDimensions(isFullscreen), 60);
    const t2 = setTimeout(() => updateBookDimensions(isFullscreen), 200);
    const t3 = setTimeout(() => updateBookDimensions(isFullscreen), 400);
    const observer = new ResizeObserver(() => updateBookDimensions());
    if (placeholderRef.current) {
      observer.observe(placeholderRef.current);
    }
    if (wrapperRef.current) {
      observer.observe(wrapperRef.current);
    }
    const handleWinResize = () => updateBookDimensions();
    window.addEventListener('resize', handleWinResize);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      observer.disconnect();
      window.removeEventListener('resize', handleWinResize);
    };
  }, [updateBookDimensions, isFullscreen]);

  // Initialize StPageFlip Engine + Mobile Portrait Bilateral Corner-Curl Patch
  useEffect(() => {
    const hostEl = mountRef.current;
    const templateEl = pagesTemplateRef.current;
    if (!hostEl || !templateEl || dims.pageW <= 0 || dims.pageH <= 0 || pages.length === 0) return;

    if (pageFlipRef.current) {
      try {
        pageFlipRef.current.destroy();
      } catch {
        // ignore cleanup error
      }
      pageFlipRef.current = null;
    }

    hostEl.innerHTML = '';

    const bookEl = document.createElement('div');
    const totalW = dims.isMobileLayout ? dims.pageW : dims.pageW * 2;
    bookEl.style.width = `${totalW}px`;
    bookEl.style.height = `${dims.pageH}px`;
    bookEl.style.position = 'relative';
    hostEl.appendChild(bookEl);

    const sourceItems = templateEl.querySelectorAll('.flip-page-template-item');
    const pageElements: HTMLElement[] = [];
    sourceItems.forEach((node) => {
      const clone = node.cloneNode(true) as HTMLElement;
      clone.style.width = `${dims.pageW}px`;
      clone.style.height = `${dims.pageH}px`;
      bookEl.appendChild(clone);
      pageElements.push(clone);
    });

    if (pageElements.length === 0) return;

    const safeStartPage = Math.max(0, Math.min(pageElements.length - 1, currentPageIndexRef.current));

    const pf = new PageFlip(bookEl, {
      width: dims.pageW,
      height: dims.pageH,
      size: 'fixed' as any,
      autoSize: false,
      minWidth: dims.pageW,
      maxWidth: dims.pageW,
      minHeight: dims.pageH,
      maxHeight: dims.pageH,
      maxShadowOpacity: 0.55,
      showCover: !dims.isMobileLayout,
      mobileScrollSupport: false,
      usePortrait: dims.isMobileLayout,
      startPage: safeStartPage,
      drawShadow: true,
      flippingTime: 680,
      swipeDistance: 20,
      clickEventForward: true,
      useMouseEvents: true,
      showPageCorners: true,
      disableFlipByClick: false,
    });

    pf.loadFromHTML(pageElements);

    // Mount center spine shadow inside .stf__block at z-index 4 (above resting pages 0-3, below turning leaf 5+)
    if (!dims.isMobileLayout && mountRef.current) {
      const stfBlock = mountRef.current.querySelector('.stf__block');
      if (stfBlock && !stfBlock.querySelector('.book-spine-shadow')) {
        const spineEl = document.createElement('div');
        spineEl.className = 'book-spine-shadow';
        stfBlock.appendChild(spineEl);
      }
    }

    // =========================================================================
    // BILATERAL MOBILE PORTRAIT CORNER-CURL PATCH & SOFT CLIP-PATH FIX
    // =========================================================================
    const render = pf.getRender() as any;
    const pageCollection = pf.getPageCollection() as any;
    const fc = pf.getFlipController() as any;
    const ui = pf.getUI() as any;

    // Capture StPageFlip's internal PageFlipCalculator constructor for native reverse-next Back curls
    let CalcCtor: any = null;
    if (dims.isMobileLayout && render && pageCollection && fc && pageCollection.getPageCount() >= 2) {
      try {
        pageCollection.show(0);
        fc.start({ x: dims.pageW - 10, y: dims.pageH - 2 });
        CalcCtor = fc.calc?.constructor || null;
        fc.reset();
        render.setBottomPage(null);
        render.setFlippingPage(null);
        render.clearShadow();
        pageCollection.show(safeStartPage);
      } catch {
        // fallback handled cleanly
      }
    }

    const backCurl = {
      rafId: null as number | null,
      active: false,
      commitOnEnd: false,
      targetIdx: 0,
      corner: 'bottom' as 'top' | 'bottom',
      prog: 0,
      calc: null as any,
      prevPage: null as any,
      currPage: null as any,
      tempFlap: null as any,
    };

    const stopBackCurlCleanup = (restoreIdx?: number) => {
      if (backCurl.rafId !== null) {
        cancelAnimationFrame(backCurl.rafId);
        backCurl.rafId = null;
      }
      if (backCurl.active && render && fc) {
        render.setBottomPage(null);
        render.setFlippingPage(null);
        render.clearShadow();
        fc.reset();
        fc.setState('read');
        if (typeof restoreIdx === 'number') {
          try {
            pf.turnToPage(restoreIdx);
          } catch {
            // ignore
          }
          render.drawFrame?.();
        }
      }
      backCurl.active = false;
      backCurl.commitOnEnd = false;
      backCurl.calc = null;
      backCurl.prevPage = null;
      backCurl.currPage = null;
      backCurl.tempFlap = null;
    };

    const finishActiveBackCurlIfCommit = () => {
      if (!backCurl.active) return;
      const committedIdx = backCurl.targetIdx;
      const shouldCommit = backCurl.commitOnEnd;
      if (shouldCommit && committedIdx < currentPageIndexRef.current) {
        stopBackCurlCleanup(committedIdx);
        currentPageIndexRef.current = committedIdx;
        setCurrentPageIndex(committedIdx);
        const actualMaxIdx = Math.max(0, (book.pages?.length || pages.length) - 1);
        onPageSelectRef.current?.(Math.min(actualMaxIdx, committedIdx));
      } else {
        stopBackCurlCleanup(currentPageIndexRef.current);
      }
    };

    const startBackCurl = (
      targetIdx: number,
      corner: 'top' | 'bottom',
      isDrag: boolean
    ): boolean => {
      if (!render || !pageCollection || !fc || !CalcCtor) return false;
      finishActiveBackCurlIfCommit();
      const cur = currentPageIndexRef.current;
      if (targetIdx < 0 || cur <= 0 || targetIdx >= cur) return false;

      if (fc.getCalculation?.()) {
        render.finishAnimation?.();
        fc.reset?.();
      }

      const b = render.getRect();
      const pw = b.pageWidth;
      const ph = b.height;
      const prevPage = pageCollection.getPage(targetIdx);
      const currPage = pageCollection.getPage(cur);
      if (!prevPage || !currPage) return false;

      const tempFlap = prevPage.newTemporaryCopy();
      const flapEl = tempFlap?.getElement?.() as HTMLElement | undefined;
      if (flapEl) {
        flapEl.classList.add('portrait-curl-back', 'curl-dir-next');
        flapEl.classList.remove('curl-dir-prev');
      }

      const calc = new CalcCtor(0, corner, String(pw), String(ph));
      backCurl.active = true;
      backCurl.targetIdx = targetIdx;
      backCurl.corner = corner;
      backCurl.prog = 0;
      backCurl.calc = calc;
      backCurl.prevPage = prevPage;
      backCurl.currPage = currPage;
      backCurl.tempFlap = tempFlap;

      fc.calc = calc;
      render.setDirection(0);
      render.setRightPage(prevPage);
      render.setBottomPage(currPage);
      render.setFlippingPage(tempFlap);
      fc.setState(isDrag ? 'user_fold' : 'flipping');
      return true;
    };

    const applyBackCurlFrame = (rawProg: number) => {
      if (!backCurl.active || !backCurl.calc || !render) return;
      const prog = Math.max(0, Math.min(1, rawProg));
      backCurl.prog = prog;

      const b = render.getRect();
      const pw = b.pageWidth;
      const ph = b.height;
      const liftDepth = Math.max(24, ph * 0.12);
      const cornerY = backCurl.corner === 'top' ? liftDepth : ph - liftDepth;
      const edgeY = backCurl.corner === 'top' ? 2 : ph - 2;

      let pt: { x: number; y: number };
      if (prog <= 0.84) {
        const u = prog / 0.84;
        pt = {
          x: -pw + 14 + (pw - liftDepth - (-pw + 14)) * u,
          y: edgeY + (cornerY - edgeY) * u,
        };
      } else {
        const u = (prog - 0.84) / 0.16;
        pt = {
          x: pw - liftDepth + (pw - 2 - (pw - liftDepth)) * u,
          y: cornerY + (edgeY - cornerY) * u,
        };
      }

      if (backCurl.calc.calc(pt)) {
        const flipProg = backCurl.calc.getFlippingProgress();
        backCurl.currPage.setArea(backCurl.calc.getBottomClipArea());
        backCurl.currPage.setPosition(backCurl.calc.getBottomPagePosition());
        backCurl.currPage.setAngle(0);
        backCurl.currPage.setHardAngle(0);
        backCurl.tempFlap.setArea(backCurl.calc.getFlippingClipArea());
        backCurl.tempFlap.setPosition(backCurl.calc.getActiveCorner());
        backCurl.tempFlap.setAngle(backCurl.calc.getAngle());
        render.setPageRect(backCurl.calc.getRect());
        render.setBottomPage(backCurl.currPage);
        render.setFlippingPage(backCurl.tempFlap);
        render.setShadowData(
          backCurl.calc.getShadowStartPoint(),
          backCurl.calc.getShadowAngle(),
          flipProg,
          backCurl.calc.getDirection()
        );
        render.drawFrame?.();
      }
    };

    const animateBackCurl = (fromProg: number, toProg: number, commitOnEnd: boolean) => {
      if (backCurl.rafId !== null) {
        cancelAnimationFrame(backCurl.rafId);
        backCurl.rafId = null;
      }
      backCurl.commitOnEnd = !!commitOnEnd;
      if (commitOnEnd && fc?.setState) {
        fc.setState('flipping');
      }
      const targetIdx = backCurl.targetIdx;
      const startIdx = currentPageIndexRef.current;
      const duration = Math.max(200, Math.round(640 * Math.abs(toProg - fromProg)));
      const startTime = performance.now();
      let prevProg = fromProg;
      let prevFrameMs = startTime;

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.2) / 2;
        const prog = fromProg + (toProg - fromProg) * eased;
        const dtSec = Math.max(0.008, (now - prevFrameMs) / 1000);
        const vel = Math.abs(prog - prevProg) / dtSec;
        prevProg = prog;
        prevFrameMs = now;
        if (isCurlSoundActive() && soundEnabledRef.current) {
          updateCurlSound(prog, vel, 'backward');
        }
        applyBackCurlFrame(prog);

        if (t < 1) {
          backCurl.rafId = requestAnimationFrame(step);
        } else {
          backCurl.rafId = null;
          stopCurlSound(commitOnEnd);
          const finalIdx = commitOnEnd ? targetIdx : startIdx;
          stopBackCurlCleanup(finalIdx);
          if (commitOnEnd) {
            currentPageIndexRef.current = targetIdx;
            setCurrentPageIndex(targetIdx);
            const actualMaxIdx = Math.max(0, (book.pages?.length || pages.length) - 1);
            onPageSelectRef.current?.(Math.min(actualMaxIdx, targetIdx));
          }
        }
      };

      applyBackCurlFrame(fromProg);
      backCurl.rafId = requestAnimationFrame(step);
    };

    // =========================================================================
    // MOBILE PORTRAIT 3D PERSPECTIVE BACK COVER FLIP
    // Single physical double-sided preserve-3d leaf:
    //   front face = inside page (31), back face = Back Cover (32)
    //   t: 0 -> 1 rotates leaf 0deg -> -180deg around left spine while
    //   translating spine 0% -> +100% so both pages land dead-center.
    //   Previous spread page (30) sits flat right behind left of the spine.
    // =========================================================================
    const lastClose = {
      rafId: null as number | null,
      active: false,
      isDragging: false,
      commitOnEnd: false,
      variant: 'back' as 'back' | 'front',
      direction: 'forward' as 'forward' | 'backward',
      fromIdx: 0,
      toIdx: 0,
      t: 0,
      pw: 320,
      stageEl: null as HTMLDivElement | null,
      leafEl: null as HTMLDivElement | null,
      frontShadeEl: null as HTMLDivElement | null,
      backShadeEl: null as HTMLDivElement | null,
      peekCardEl: null as HTMLDivElement | null,
      underCardEl: null as HTMLDivElement | null,
      underShadeEl: null as HTMLDivElement | null,
    };

    const cleanupLastClose = (restorePageIdx?: number, notifySelect = false) => {
      if (lastClose.rafId !== null) {
        cancelAnimationFrame(lastClose.rafId);
        lastClose.rafId = null;
      }
      if (lastClose.stageEl && lastClose.stageEl.parentElement) {
        lastClose.stageEl.parentElement.removeChild(lastClose.stageEl);
      }
      const containerEl = hostEl.parentElement;
      if (containerEl) {
        containerEl.classList.remove('is-last-closing');
      }
      hostEl.style.visibility = '';

      if (lastClose.active) {
        const idx = typeof restorePageIdx === 'number' ? restorePageIdx : currentPageIndexRef.current;
        if (render && fc) {
          render.setRightPage(null);
          render.setBottomPage(null);
          render.setFlippingPage(null);
          render.clearShadow();
          fc.reset();
          fc.setState('read');
        }
        try {
          pf.turnToPage(idx);
        } catch {
          // ignore
        }
        const restoredEl = pageElements[idx];
        if (restoredEl) {
          restoredEl.classList.remove('portrait-curl-back', 'curl-dir-next', 'curl-dir-prev');
          restoredEl.style.clipPath = '';
          (restoredEl.style as any).webkitClipPath = '';
          restoredEl.style.opacity = '';
        }
        render?.drawFrame?.();
        if (notifySelect && idx !== currentPageIndexRef.current) {
          currentPageIndexRef.current = idx;
          setCurrentPageIndex(idx);
          const actualMaxIdx = Math.max(0, (book.pages?.length || pageElements.length) - 1);
          onPageSelectRef.current?.(Math.min(actualMaxIdx, idx));
        }
      }
      setIsFlipping(false);
      lastClose.active = false;
      lastClose.isDragging = false;
      lastClose.commitOnEnd = false;
      lastClose.variant = 'back';
      lastClose.t = 0;
      lastClose.stageEl = null;
      lastClose.leafEl = null;
      lastClose.frontShadeEl = null;
      lastClose.backShadeEl = null;
      lastClose.peekCardEl = null;
      lastClose.underCardEl = null;
      lastClose.underShadeEl = null;
    };

    const buildBack3DFace = (idx: number, className: string, spineClass: string) => {
      const face = document.createElement('div');
      face.className = className;
      const clone = pageElements[idx].cloneNode(true) as HTMLElement;
      clone.classList.remove('portrait-curl-back', 'curl-dir-next', 'curl-dir-prev');
      clone.style.cssText =
        'display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;';
      clone.querySelectorAll('img').forEach((img) => {
        img.decoding = 'sync';
        img.loading = 'eager';
      });
      if (clone.querySelector('.is-cover') || clone.classList.contains('is-cover')) {
        face.classList.add('is-cover-face');
      }
      face.appendChild(clone);
      const spine = document.createElement('div');
      spine.className = spineClass;
      face.appendChild(spine);
      const shade = document.createElement('div');
      shade.className = spineClass === 'mobile-back3d-peek-shade' ? 'mobile-back3d-peek-shade' : 'mobile-back3d-shade';
      face.appendChild(shade);
      return { face, shade };
    };

    const buildFront3DInsideFace = (coverIdx: number) => {
      const face = document.createElement('div');
      face.className = 'mobile-back3d-face mobile-back3d-face-back is-cover-face';
      const inside = document.createElement('div');
      inside.className = 'mobile-front3d-inside';
      const srcEl = pageElements[coverIdx];
      const coverSurface = srcEl?.querySelector('.is-cover') as HTMLElement | null;
      if (coverSurface) {
        const cs = window.getComputedStyle(coverSurface);
        if (coverSurface.style.background) {
          inside.style.background = coverSurface.style.background;
        } else if (cs.backgroundImage && cs.backgroundImage !== 'none') {
          inside.style.backgroundColor = cs.backgroundColor;
          inside.style.backgroundImage = cs.backgroundImage;
        } else if (coverSurface.style.backgroundColor) {
          inside.style.backgroundColor = coverSurface.style.backgroundColor;
        } else if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') {
          inside.style.backgroundColor = cs.backgroundColor;
        }
        if (coverSurface.style.border) {
          inside.style.border = coverSurface.style.border;
        } else if (cs.borderWidth && cs.borderWidth !== '0px') {
          inside.style.border = `${cs.borderWidth} ${cs.borderStyle} ${cs.borderColor}`;
        }
        if (coverSurface.style.borderRadius) {
          inside.style.borderRadius = coverSurface.style.borderRadius;
        }
      }
      face.appendChild(inside);
      const spine = document.createElement('div');
      spine.className = 'mobile-back3d-spine-right';
      face.appendChild(spine);
      const shade = document.createElement('div');
      shade.className = 'mobile-back3d-shade';
      face.appendChild(shade);
      return { face, shade };
    };

    const buildFront3DUnderPage = (pageIdx: number) => {
      const face = document.createElement('div');
      face.className = 'mobile-front3d-under';
      const clone = pageElements[pageIdx].cloneNode(true) as HTMLElement;
      clone.classList.remove('portrait-curl-back', 'curl-dir-next', 'curl-dir-prev');
      clone.style.cssText =
        'display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;';
      if (clone.querySelector('.is-cover') || clone.classList.contains('is-cover')) {
        face.classList.add('is-cover-face');
      }
      face.appendChild(clone);
      const spine = document.createElement('div');
      spine.className = 'mobile-back3d-spine-left';
      face.appendChild(spine);
      const shade = document.createElement('div');
      shade.className = 'mobile-front3d-under-shade';
      face.appendChild(shade);
      return { face, shade };
    };

    const applyBack3DFrame = (rawT: number) => {
      if (!lastClose.active || !lastClose.leafEl) return;
      const t = Math.max(0, Math.min(1, rawT));
      lastClose.t = t;

      const angle = -180 * t; // 0deg -> -180deg (free edge lifts TOWARD camera!)
      const mid = Math.sin(t * Math.PI);
      const tz = -mid * lastClose.pw * 0.26;

      if (lastClose.variant === 'front') {
        const spineTx = 50 * mid; // 0% -> +50% (open spread) -> 0% (Page 1 centered)
        const leafOp = t <= 0.86 ? 1 : Math.max(0, 1 - (t - 0.86) / 0.14);
        lastClose.leafEl.style.transform = `translate3d(${spineTx.toFixed(2)}%, 0, ${tz.toFixed(1)}px) rotateY(${angle.toFixed(2)}deg)`;
        lastClose.leafEl.style.opacity = leafOp.toFixed(3);

        if (lastClose.frontShadeEl) {
          lastClose.frontShadeEl.style.opacity = (t <= 0.5 ? 0.24 * mid : 0).toFixed(3);
        }
        if (lastClose.backShadeEl) {
          lastClose.backShadeEl.style.opacity = (t >= 0.5 ? 0.2 * mid : 0).toFixed(3);
        }
        if (lastClose.underCardEl) {
          lastClose.underCardEl.style.transform = `translate3d(${spineTx.toFixed(2)}%, 0, ${(tz - 8 * mid).toFixed(1)}px)`;
        }
        if (lastClose.underShadeEl) {
          const underShadow = Math.min(0.45, 0.38 * Math.min(1, t / 0.08) * (1 - t) * 1.4);
          lastClose.underShadeEl.style.opacity = underShadow.toFixed(3);
        }
        return;
      }

      const tx = 100 * t; // 0% -> +100%
      lastClose.leafEl.style.transform = `translate3d(${tx.toFixed(2)}%, 0, ${tz.toFixed(1)}px) rotateY(${angle.toFixed(2)}deg)`;
      lastClose.leafEl.style.opacity = '1';

      if (lastClose.frontShadeEl) {
        lastClose.frontShadeEl.style.opacity = (t <= 0.5 ? 0.24 * mid : 0).toFixed(3);
      }
      if (lastClose.backShadeEl) {
        lastClose.backShadeEl.style.opacity = (t >= 0.5 ? 0.22 * mid : 0).toFixed(3);
      }

      if (lastClose.peekCardEl) {
        const peekTx = tx - 100;
        const fadeIn = Math.min(1, t / 0.06);
        const fadeOut = t <= 0.68 ? 1 : Math.max(0, 1 - (t - 0.68) / 0.14);
        const op = fadeIn * fadeOut;
        lastClose.peekCardEl.style.transform = `translate3d(${peekTx.toFixed(2)}%, 0, ${(tz - 8).toFixed(1)}px)`;
        lastClose.peekCardEl.style.opacity = op.toFixed(3);
        lastClose.peekCardEl.style.visibility = op > 0.01 ? 'visible' : 'hidden';
      }
    };

    const startBack3DStage = (
      fromIdx: number,
      toIdx: number,
      direction: 'forward' | 'backward',
      isDrag: boolean
    ): boolean => {
      if (!dims.isMobileLayout || pageElements.length < 2) return false;
      if (!pageElements[fromIdx] || !pageElements[toIdx]) return false;
      const containerEl = hostEl.parentElement;
      if (!containerEl) return false;

      if (lastClose.active) {
        cleanupLastClose(currentPageIndexRef.current, false);
      }
      finishActiveBackCurlIfCommit();
      if (fc?.getCalculation?.()) {
        render?.finishAnimation?.();
        fc.reset?.();
      }

      const isFrontVariant =
        pageElements.length >= 3 &&
        Math.min(fromIdx, toIdx) === 0 &&
        Math.max(fromIdx, toIdx) === 1;

      const pw = render?.getRect?.()?.pageWidth || dims.pageW;
      const stageEl = document.createElement('div');
      stageEl.className = 'mobile-back3d-stage';
      stageEl.style.perspective = `${Math.round(pw * 3.4)}px`;

      let peekCardEl: HTMLDivElement | null = null;
      let underCardEl: HTMLDivElement | null = null;
      let underShadeEl: HTMLDivElement | null = null;
      let frontBuilt: { face: HTMLDivElement; shade: HTMLDivElement };
      let backBuilt: { face: HTMLDivElement; shade: HTMLDivElement };

      const leafEl = document.createElement('div');
      leafEl.className = 'mobile-back3d-leaf';

      if (isFrontVariant) {
        const underBuilt = buildFront3DUnderPage(1);
        underCardEl = underBuilt.face;
        underShadeEl = underBuilt.shade;
        stageEl.appendChild(underCardEl);

        frontBuilt = buildBack3DFace(
          0,
          'mobile-back3d-face mobile-back3d-face-front',
          'mobile-back3d-spine-left'
        );
        backBuilt = buildFront3DInsideFace(0);
      } else {
        // Physical double-sided sheet faces:
        //   Forward (31 -> 32): front=fromIdx (31), back=toIdx (32), starts at t=0
        //   Backward (32 -> 31): front=toIdx (31), back=fromIdx (32), starts at t=1
        const frontIdx = direction === 'forward' ? fromIdx : toIdx;
        const backIdx = direction === 'forward' ? toIdx : fromIdx;
        const peekIdx = Math.min(fromIdx, toIdx) - 1;

        if (peekIdx >= 0 && pageElements[peekIdx]) {
          const peekBuilt = buildBack3DFace(peekIdx, 'mobile-back3d-peek', 'mobile-back3d-peek-shade');
          peekCardEl = peekBuilt.face;
          peekCardEl.style.visibility = 'hidden';
          stageEl.appendChild(peekCardEl);
        }

        frontBuilt = buildBack3DFace(
          frontIdx,
          'mobile-back3d-face mobile-back3d-face-front',
          'mobile-back3d-spine-left'
        );
        backBuilt = buildBack3DFace(
          backIdx,
          'mobile-back3d-face mobile-back3d-face-back',
          'mobile-back3d-spine-right'
        );
      }

      leafEl.appendChild(frontBuilt.face);
      leafEl.appendChild(backBuilt.face);
      stageEl.appendChild(leafEl);

      containerEl.classList.add('is-last-closing');
      hostEl.style.visibility = 'hidden';
      containerEl.appendChild(stageEl);
      setIsFlipping(true);

      lastClose.active = true;
      lastClose.isDragging = isDrag;
      lastClose.commitOnEnd = false;
      lastClose.variant = isFrontVariant ? 'front' : 'back';
      lastClose.direction = direction;
      lastClose.fromIdx = fromIdx;
      lastClose.toIdx = toIdx;
      lastClose.pw = pw;
      lastClose.stageEl = stageEl;
      lastClose.leafEl = leafEl;
      lastClose.frontShadeEl = frontBuilt.shade;
      lastClose.backShadeEl = backBuilt.shade;
      lastClose.peekCardEl = peekCardEl;
      lastClose.underCardEl = underCardEl;
      lastClose.underShadeEl = underShadeEl;

      applyBack3DFrame(direction === 'forward' ? 0 : 1);
      return true;
    };

    const animateBack3D = (fromT: number, toT: number, commitOnEnd: boolean) => {
      if (!lastClose.active) return;
      if (lastClose.rafId !== null) {
        cancelAnimationFrame(lastClose.rafId);
        lastClose.rafId = null;
      }
      lastClose.isDragging = false;
      lastClose.commitOnEnd = commitOnEnd;
      const destIdx = commitOnEnd ? lastClose.toIdx : lastClose.fromIdx;
      const duration = Math.max(240, Math.round(680 * Math.abs(toT - fromT)));
      const startTime = performance.now();
      let prevT = fromT;
      let prevFrameMs = startTime;

      const step = (now: number) => {
        if (!lastClose.active) return;
        const u = Math.min(1, (now - startTime) / duration);
        const eased = u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
        const t = fromT + (toT - fromT) * eased;
        const dtSec = Math.max(0.008, (now - prevFrameMs) / 1000);
        const vel = Math.abs(t - prevT) / dtSec;
        prevT = t;
        prevFrameMs = now;
        if (isCurlSoundActive() && soundEnabledRef.current) {
          updateCurlSound(
            lastClose.direction === 'forward' ? t : 1 - t,
            vel,
            lastClose.direction
          );
        }
        applyBack3DFrame(t);
        if (u < 1) {
          lastClose.rafId = requestAnimationFrame(step);
        } else {
          lastClose.rafId = null;
          stopCurlSound(commitOnEnd);
          cleanupLastClose(destIdx, commitOnEnd);
        }
      };

      applyBack3DFrame(fromT);
      lastClose.rafId = requestAnimationFrame(step);
    };

    const finishActiveBack3DIfCommit = () => {
      if (!lastClose.active) return;
      const commit = lastClose.commitOnEnd;
      const destIdx = commit ? lastClose.toIdx : lastClose.fromIdx;
      cleanupLastClose(destIdx, commit);
    };

    const triggerBack3DFlip = (
      fromIdx: number,
      toIdx: number,
      direction: 'forward' | 'backward'
    ): boolean => {
      if (!dims.isMobileLayout || pageElements.length < 2) return false;
      if (lastClose.active) return true;
      const now = Date.now();
      const dt = now - lastFlipTimeRef.current;
      if (dt < 75) return true;
      if (!startBack3DStage(fromIdx, toIdx, direction, false)) return false;
      lastFlipTimeRef.current = now;
      const isCoverTurn =
        (pageElements.length >= 3 && Math.min(fromIdx, toIdx) === 0) ||
        (Math.max(fromIdx, toIdx) >= pageElements.length - 1 &&
          pages[pageElements.length - 1]?.template === 'cover-back');
      if (isCoverTurn && soundEnabledRef.current) {
        playCoverFlipSound(direction);
      } else {
        triggerAudio(dt < 220 ? 1.25 : 1, direction);
      }
      animateBack3D(direction === 'forward' ? 0 : 1, direction === 'forward' ? 1 : 0, true);
      return true;
    };

    const triggerLastPageClose = (_corner: 'top' | 'bottom' = 'bottom'): boolean => {
      if (!dims.isMobileLayout || pageElements.length === 0) return false;
      const lastIdx = pageElements.length - 1;
      if (currentPageIndexRef.current !== lastIdx) return false;
      const lastPageData = pages[lastIdx];
      if (lastPageData?.template === 'cover-back') {
        return false;
      }
      return triggerBack3DFlip(lastIdx, lastIdx, 'forward');
    };

    const triggerNativeBackCurl = (corner: 'top' | 'bottom' = 'bottom') => {
      const now = Date.now();
      const dt = now - lastFlipTimeRef.current;
      if (dt < 75) return;
      if (lastClose.active) {
        finishActiveBack3DIfCommit();
      }
      finishActiveBackCurlIfCommit();
      if (currentPageIndexRef.current <= 0) return;

      const lastIdx = pageElements.length - 1;
      if (lastIdx >= 1 && currentPageIndexRef.current === lastIdx) {
        if (triggerBack3DFlip(lastIdx, lastIdx - 1, 'backward')) {
          return;
        }
      }
      if (pageElements.length >= 3 && currentPageIndexRef.current === 1) {
        if (triggerBack3DFlip(1, 0, 'backward')) {
          return;
        }
      }

      lastFlipTimeRef.current = now;
      const targetIdx = currentPageIndexRef.current - 1;
      if (startBackCurl(targetIdx, corner, false)) {
        triggerAudio(dt < 220 ? 1.25 : 1);
        animateBackCurl(0.02, 1, true);
      } else {
        triggerAudio(dt < 220 ? 1.25 : 1);
        pf.flipPrev(corner);
      }
    };

    backCurlCtrlRef.current = {
      triggerFlipPrev: triggerNativeBackCurl,
      triggerLastClose: triggerLastPageClose,
      triggerBack3DFlip,
      cancel: () => {
        stopBackCurlCleanup(currentPageIndexRef.current);
        cleanupLastClose(currentPageIndexRef.current, false);
      },
      finishIfActive: () => {
        finishActiveBackCurlIfCommit();
        finishActiveBack3DIfCommit();
      },
    };

    // Unified Portrait Gesture Router (Left = Locked Spine + Native Reverse-Next Curl, Right = Open/Curl)
    let detachPageActions: (() => void) | null = null;
    if (
      ui &&
      ui.distElement &&
      ui.onMouseDown &&
      ui.onMouseMove &&
      ui.onMouseUp &&
      ui.onTouchStart &&
      ui.onTouchMove &&
      ui.onTouchEnd
    ) {
      const origMouseDown = ui.onMouseDown;
      const origMouseMove = ui.onMouseMove;
      const origMouseUp = ui.onMouseUp;

      ui.distElement.removeEventListener('mousedown', origMouseDown);
      window.removeEventListener('mousemove', origMouseMove);
      window.removeEventListener('mouseup', origMouseUp);
      ui.distElement.removeEventListener('touchstart', ui.onTouchStart);
      window.removeEventListener('touchmove', ui.onTouchMove);
      window.removeEventListener('touchend', ui.onTouchEnd);

      const gesture = {
        active: false,
        isTouch: false,
        startPt: { x: 0, y: 0 },
        startTime: 0,
        forwardShiftX: 0,
        mode: 'pending' as 'pending' | 'forward' | 'back-drag' | 'back3d-drag' | 'boundary',
        lastProg: 0,
        lastMoveMs: 0,
      };

      const startPortraitPress = (pt: { x: number; y: number }, isTouch: boolean) => {
        warmUpAudio();
        if (backCurl.rafId !== null || lastClose.active) return;
        gesture.active = true;
        gesture.isTouch = isTouch;
        gesture.startPt = pt;
        gesture.startTime = Date.now();
        gesture.forwardShiftX = 0;
        gesture.mode = 'pending';
        gesture.lastProg = 0;
        gesture.lastMoveMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      };

      const emitGestureCurlAudio = (prog: number, dir: FlipDirection) => {
        if (!soundEnabledRef.current) return;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const dtSec = Math.max(0.008, (nowMs - gesture.lastMoveMs) / 1000);
        const vel = Math.abs(prog - gesture.lastProg) / dtSec;
        gesture.lastProg = prog;
        gesture.lastMoveMs = nowMs;
        updateCurlSound(prog, vel, dir);
      };

      const movePortraitPress = (pt: { x: number; y: number }, isTouch: boolean) => {
        if (!gesture.active) {
          const lastIdxHover = pageCollection.getPageCount() - 1;
          const suppressFrontHover = lastIdxHover >= 2 && currentPageIndexRef.current === 0;
          if (
            !isTouch &&
            !backCurl.active &&
            !lastClose.active &&
            !suppressFrontHover &&
            currentPageIndexRef.current < lastIdxHover - 1
          ) {
            ui.app.userMove(pt, false);
          }
          return;
        }

        const pw = render?.getRect?.()?.pageWidth || dims.pageW;
        const ph = render?.getRect?.()?.height || dims.pageH;
        const dx = pt.x - gesture.startPt.x;
        const dy = pt.y - gesture.startPt.y;

        if (gesture.mode === 'pending') {
          if (Math.hypot(dx, dy) > 6) {
            if (fc && fc.getState && fc.getState() === 'flipping' && fc.getCalculation?.()) {
              render?.finishAnimation?.();
              fc.reset?.();
            } else if (fc?.getCalculation?.()) {
              render?.finishAnimation?.();
              fc.reset?.();
            }
            const lastIdx = pageCollection.getPageCount() - 1;
            if (dx > 0) {
              if (currentPageIndexRef.current > 0) {
                ui.app.isUserTouch = false;
                ui.app.isUserMove = false;
                if (lastIdx >= 1 && currentPageIndexRef.current === lastIdx) {
                  if (startBack3DStage(lastIdx, lastIdx - 1, 'backward', true)) {
                    gesture.mode = 'back3d-drag';
                    const dragFrac = Math.max(0.01, Math.min(0.99, dx / (pw * 0.85)));
                    if (soundEnabledRef.current) startCurlSound('backward');
                    emitGestureCurlAudio(dragFrac, 'backward');
                    applyBack3DFrame(1 - dragFrac);
                    return;
                  }
                }
                if (lastIdx >= 2 && currentPageIndexRef.current === 1) {
                  if (startBack3DStage(1, 0, 'backward', true)) {
                    gesture.mode = 'back3d-drag';
                    const dragFrac = Math.max(0.01, Math.min(0.99, dx / (pw * 0.85)));
                    if (soundEnabledRef.current) startCurlSound('backward');
                    emitGestureCurlAudio(dragFrac, 'backward');
                    applyBack3DFrame(1 - dragFrac);
                    return;
                  }
                }
                gesture.mode = 'back-drag';
                const corner = gesture.startPt.y < ph / 2 ? 'top' : 'bottom';
                if (startBackCurl(currentPageIndexRef.current - 1, corner, true)) {
                  const prog = Math.max(0.02, Math.min(0.99, dx / (pw * 0.72)));
                  if (soundEnabledRef.current) startCurlSound('backward');
                  emitGestureCurlAudio(prog, 'backward');
                  applyBackCurlFrame(prog);
                }
              } else {
                gesture.mode = 'boundary';
              }
            } else {
              // Commit any in-flight forward flip first so Last Page boundary check is accurate
              if (fc && fc.getState && fc.getState() === 'flipping' && fc.getCalculation?.()) {
                render?.finishAnimation?.();
                fc.reset?.();
              }
              if (lastIdx >= 2 && currentPageIndexRef.current === 0) {
                ui.app.isUserTouch = false;
                ui.app.isUserMove = false;
                if (startBack3DStage(0, 1, 'forward', true)) {
                  gesture.mode = 'back3d-drag';
                  const dragFrac = Math.max(0.01, Math.min(0.99, -dx / (pw * 0.85)));
                  if (soundEnabledRef.current) startCurlSound('forward');
                  emitGestureCurlAudio(dragFrac, 'forward');
                  applyBack3DFrame(dragFrac);
                  return;
                }
              }
              if (lastIdx >= 1 && currentPageIndexRef.current === lastIdx - 1) {
                ui.app.isUserTouch = false;
                ui.app.isUserMove = false;
                if (startBack3DStage(lastIdx - 1, lastIdx, 'forward', true)) {
                  gesture.mode = 'back3d-drag';
                  const dragFrac = Math.max(0.01, Math.min(0.99, -dx / (pw * 0.85)));
                  if (soundEnabledRef.current) startCurlSound('forward');
                  emitGestureCurlAudio(dragFrac, 'forward');
                  applyBack3DFrame(dragFrac);
                  return;
                }
              }
              if (currentPageIndexRef.current < lastIdx) {
                gesture.mode = 'forward';
                const edgeOriginX = Math.max(gesture.startPt.x, pw - 6);
                gesture.forwardShiftX = edgeOriginX - gesture.startPt.x;
                if (soundEnabledRef.current) startCurlSound('forward');
                emitGestureCurlAudio(Math.max(0.01, Math.min(0.99, -dx / Math.max(80, pw * 0.85))), 'forward');
                ui.app.startUserTouch({ x: edgeOriginX, y: gesture.startPt.y });
                ui.app.userMove(
                  { x: Math.max(-pw, pt.x + gesture.forwardShiftX), y: pt.y },
                  isTouch
                );
              } else {
                gesture.mode = 'boundary';
                const corner = gesture.startPt.y < ph / 2 ? 'top' : 'bottom';
                gesture.active = false;
                gesture.mode = 'pending';
                triggerLastPageClose(corner);
              }
            }
          }
          return;
        }

        if (gesture.mode === 'boundary') {
          return;
        }

        if (gesture.mode === 'back3d-drag' && lastClose.active) {
          const isFwd = lastClose.direction === 'forward';
          const signedDx = isFwd ? -dx : dx;
          const dragFrac = Math.max(0.01, Math.min(0.99, signedDx / (pw * 0.85)));
          emitGestureCurlAudio(dragFrac, lastClose.direction);
          applyBack3DFrame(isFwd ? dragFrac : 1 - dragFrac);
          return;
        }

        if (gesture.mode === 'back-drag' && backCurl.active) {
          const prog = Math.max(0.02, Math.min(0.99, dx / (pw * 0.72)));
          emitGestureCurlAudio(prog, 'backward');
          applyBackCurlFrame(prog);
          return;
        }

        if (gesture.mode === 'forward') {
          emitGestureCurlAudio(Math.max(0.01, Math.min(0.99, -dx / Math.max(80, pw * 0.85))), 'forward');
          ui.app.userMove(
            { x: Math.max(-pw, pt.x + gesture.forwardShiftX), y: pt.y },
            isTouch
          );
        }
      };

      const endPortraitPress = (pt: { x: number; y: number }) => {
        if (!gesture.active) return;
        const mode = gesture.mode;
        const startPt = gesture.startPt;
        const startTime = gesture.startTime;
        gesture.active = false;
        gesture.mode = 'pending';

        if (mode === 'boundary') {
          stopCurlSound(false);
          return;
        }

        const pw = render?.getRect?.()?.pageWidth || dims.pageW;
        const ph = render?.getRect?.()?.height || dims.pageH;
        const dx = pt.x - startPt.x;
        const dt = Date.now() - startTime;
        const swipeSpeed = Math.min(1.4, Math.max(0.72, Math.abs(dx) / Math.max(120, dt * 0.75)));

        if (mode === 'back3d-drag' && lastClose.active) {
          const isFwd = lastClose.direction === 'forward';
          const signedDx = isFwd ? -dx : dx;
          const dragFrac = Math.max(0, Math.min(1, signedDx / (pw * 0.85)));
          const shouldCommit = dragFrac >= 0.25 || (signedDx > 22 && dt < 340);
          if (shouldCommit) {
            lastFlipTimeRef.current = Date.now();
            const isCoverDrag =
              lastClose.variant === 'front' ||
              pages[pageElements.length - 1]?.template === 'cover-back';
            if (isCoverDrag && soundEnabledRef.current) {
              stopCurlSound(true);
              playCoverFlipSound(lastClose.direction, swipeSpeed);
            } else if (!isCurlSoundActive()) {
              triggerAudio(swipeSpeed, lastClose.direction);
            }
          } else {
            stopCurlSound(false);
          }
          const targetT = isFwd ? (shouldCommit ? 1 : 0) : shouldCommit ? 0 : 1;
          animateBack3D(lastClose.t, targetT, shouldCommit);
          return;
        }

        if (mode === 'back-drag' && backCurl.active) {
          const dragFrac = Math.max(0, Math.min(1, dx / (pw * 0.72)));
          const shouldCommit = dragFrac >= 0.32 || (dx > 22 && dt < 340);
          if (shouldCommit) {
            lastFlipTimeRef.current = Date.now();
            if (!isCurlSoundActive()) triggerAudio(swipeSpeed, 'backward');
          } else {
            stopCurlSound(false);
          }
          animateBackCurl(backCurl.prog, shouldCommit ? 1 : 0, shouldCommit);
          return;
        }

        if (mode === 'forward') {
          const isFastLeftSwipe = dx < -22 && dt < 340;
          if (
            isFastLeftSwipe &&
            fc &&
            fc.getState &&
            fc.getState() === 'user_fold' &&
            fc.getCalculation &&
            fc.getCalculation()
          ) {
            lastFlipTimeRef.current = Date.now();
            stopCurlSound(true);
            triggerAudio(swipeSpeed, 'forward');
            const pos = fc.getCalculation().getPosition();
            const bounds = fc.getBoundsRect();
            const targetY = fc.getCalculation().getCorner() === 'bottom' ? bounds.height : 0;
            fc.animateFlippingTo(pos, { x: -bounds.pageWidth, y: targetY }, true);
            ui.app.isUserTouch = false;
            ui.app.isUserMove = false;
            return;
          }
          ui.app.userStop(pt, false);
          return;
        }

        // Clean Tap / Click (no drag): Left 45% -> Back, Right 55% -> Forward
        const corner = startPt.y < ph / 2 ? 'top' : 'bottom';
        if (startPt.x <= pw * 0.45) {
          triggerNativeBackCurl(corner);
        } else {
          finishActiveBackCurlIfCommit();
          const lastIdx = pageCollection.getPageCount() - 1;
          if (currentPageIndexRef.current >= lastIdx) {
            triggerLastPageClose(corner);
            return;
          }
          if (lastIdx >= 2 && currentPageIndexRef.current === 0) {
            if (triggerBack3DFlip(0, 1, 'forward')) {
              return;
            }
          }
          if (lastIdx >= 1 && currentPageIndexRef.current === lastIdx - 1) {
            if (triggerBack3DFlip(lastIdx - 1, lastIdx, 'forward')) {
              return;
            }
          }
          if (fc && fc.getCalculation && fc.getCalculation()) {
            render?.finishAnimation?.();
            fc.reset?.();
          }
          ui.app.isUserTouch = false;
          ui.app.isUserMove = false;
          const now = Date.now();
          const dtTap = now - lastFlipTimeRef.current;
          if (dtTap < 75) return;
          lastFlipTimeRef.current = now;
          triggerAudio(dtTap < 220 ? 1.25 : 1);
          ui.app.flipNext(corner);
        }
      };

      // Allow links, Download, Add to Cart, and page-jump buttons inside pages to receive native clicks cleanly
      const origCheckTarget = ui.checkTarget?.bind(ui);
      const isInteractiveBookControl = (target: EventTarget | null) => {
        if (!target || !(target as Element).closest) return false;
        return Boolean(
          (target as Element).closest(
            '[data-book-link], [data-book-download], [data-book-cart], [data-book-page], [data-pdf-link], a[href]'
          )
        );
      };
      ui.checkTarget = function (target: EventTarget | null) {
        if (isInteractiveBookControl(target)) return false;
        return origCheckTarget ? origCheckTarget(target) : true;
      };

      const handlePageActionClick = (e: Event) => {
        const el = e.target as Element | null;
        if (!el || !el.closest) return;

        const dlBtn = el.closest('[data-book-download]') as HTMLElement | null;
        if (dlBtn) {
          e.preventDefault();
          e.stopPropagation();
          const fileName = dlBtn.getAttribute('data-download-name') || 'edition-guide.txt';
          const content = dlBtn.getAttribute('data-download-content') || `${book.title}\n${book.author}\n`;
          try {
            const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          } catch {
            // ignore download failure
          }
          showActionToast(`Downloaded · ${fileName}`);
          return;
        }

        const cartBtn = el.closest('[data-book-cart]') as HTMLElement | null;
        if (cartBtn) {
          e.preventDefault();
          e.stopPropagation();
          cartCountRef.current += 1;
          const title = cartBtn.getAttribute('data-cart-title') || book.title;
          const price = cartBtn.getAttribute('data-cart-price') || '';
          const spanEl = cartBtn.querySelector('span');
          if (spanEl) {
            spanEl.textContent = 'Added to Cart';
            setTimeout(() => {
              const origLabel = cartBtn.getAttribute('data-original-label') || 'Add to Cart';
              spanEl.textContent = origLabel;
            }, 1800);
          }
          showActionToast(
            `Added to cart · ${title}${price ? ` (${price})` : ''} · ${cartCountRef.current} item${cartCountRef.current > 1 ? 's' : ''}`
          );
          return;
        }

        const pageBtn = el.closest('[data-book-page]') as HTMLElement | null;
        if (pageBtn) {
          e.preventDefault();
          e.stopPropagation();
          const targetPage = parseInt(pageBtn.getAttribute('data-book-page') || '1', 10);
          if (!isNaN(targetPage)) {
            goToPageIndex(Math.max(0, targetPage - 1));
          }
          return;
        }

        const linkEl = el.closest('a[data-book-link], a[href]') as HTMLAnchorElement | null;
        if (linkEl) {
          e.stopPropagation();
        }
      };

      hostEl.addEventListener('click', handlePageActionClick, true);
      detachPageActions = () => hostEl.removeEventListener('click', handlePageActionClick, true);

      ui.onMouseDown = function (e: MouseEvent) {
        if (isInteractiveBookControl(e.target)) {
          return;
        }
        if (render?.getOrientation?.() !== 'portrait') {
          origMouseDown(e);
          return;
        }
        if (ui.checkTarget(e.target)) {
          const pt = ui.getMousePos(e.clientX, e.clientY);
          startPortraitPress(pt, false);
          e.preventDefault();
        }
      };

      ui.onMouseMove = function (e: MouseEvent) {
        if (render?.getOrientation?.() !== 'portrait') {
          origMouseMove(e);
          return;
        }
        const pt = ui.getMousePos(e.clientX, e.clientY);
        movePortraitPress(pt, false);
      };

      ui.onMouseUp = function (e: MouseEvent) {
        if (render?.getOrientation?.() !== 'portrait') {
          origMouseUp(e);
          return;
        }
        const pt = ui.getMousePos(e.clientX, e.clientY);
        endPortraitPress(pt);
      };

      ui.onTouchStart = function (t: TouchEvent) {
        if (isInteractiveBookControl(t.target)) {
          return;
        }
        if (ui.checkTarget(t.target) && t.changedTouches.length > 0) {
          const touch = t.changedTouches[0];
          const pt = ui.getMousePos(touch.clientX, touch.clientY);
          if (render?.getOrientation?.() === 'portrait') {
            startPortraitPress(pt, true);
            if (!ui.app.getSettings().mobileScrollSupport && t.cancelable) {
              t.preventDefault();
            }
          } else {
            ui.touchPoint = { point: pt, time: Date.now() };
            if (!ui.app.getSettings().mobileScrollSupport && t.cancelable) {
              t.preventDefault();
            }
          }
        }
      };

      ui.onTouchMove = function (t: TouchEvent) {
        if (t.changedTouches.length > 0) {
          const touch = t.changedTouches[0];
          const pt = ui.getMousePos(touch.clientX, touch.clientY);
          if (render?.getOrientation?.() === 'portrait') {
            movePortraitPress(pt, true);
            if (t.cancelable) t.preventDefault();
          } else {
            if (ui.touchPoint && !ui.app.isUserTouch) {
              const dx = pt.x - ui.touchPoint.point.x;
              const dy = pt.y - ui.touchPoint.point.y;
              if (Math.hypot(dx, dy) > 5) {
                ui.app.startUserTouch(ui.touchPoint.point);
              }
            }
            if (ui.app.isUserTouch) {
              ui.app.userMove(pt, true);
            }
            if (t.cancelable) t.preventDefault();
          }
        }
      };

      ui.onTouchEnd = function (t: TouchEvent) {
        if (t.changedTouches.length > 0) {
          const touch = t.changedTouches[0];
          const pt = ui.getMousePos(touch.clientX, touch.clientY);
          if (render?.getOrientation?.() === 'portrait') {
            endPortraitPress(pt);
          } else {
            let handledAsSwipe = false;
            if (ui.touchPoint !== null) {
              const dx = pt.x - ui.touchPoint.point.x;
              const dy = Math.abs(pt.y - ui.touchPoint.point.y);
              const dt = Date.now() - ui.touchPoint.time;
              const isFastSwipe =
                Math.abs(dx) > 22 && dy < Math.max(48, Math.abs(dx) * 1.4) && dt < 320;
              if (isFastSwipe) {
                if (ui.app.isUserTouch && fc) {
                  render?.finishAnimation?.();
                  fc.reset?.();
                  ui.app.isUserTouch = false;
                  ui.app.isUserMove = false;
                }
                const corner =
                  ui.touchPoint.point.y < ui.app.getRender().getRect().height / 2
                    ? 'top'
                    : 'bottom';
                if (dx > 0) {
                  ui.app.flipPrev(corner);
                } else {
                  ui.app.flipNext(corner);
                }
                handledAsSwipe = true;
              } else if (!ui.app.isUserTouch) {
                ui.app.startUserTouch(ui.touchPoint.point);
              }
              ui.touchPoint = null;
            }
            ui.app.userStop(pt, handledAsSwipe);
          }
        }
      };

      ui.distElement.addEventListener('mousedown', ui.onMouseDown);
      window.addEventListener('mousemove', ui.onMouseMove);
      window.addEventListener('mouseup', ui.onMouseUp);
      ui.distElement.addEventListener('touchstart', ui.onTouchStart, { passive: false });
      window.addEventListener('touchmove', ui.onTouchMove, { passive: false });
      window.addEventListener('touchend', ui.onTouchEnd);
    }

    if (render && pageCollection && fc) {
      // Force all pages (including covers) to 'soft' density so every page uses
      // smooth diagonal corner-curl clipping (drawSoft) instead of unclipped drawHard
      const patchPageGutterClip = (pageObj: any) => {
        if (!pageObj || pageObj.__gutterPatched) return;
        pageObj.__gutterPatched = true;
        pageObj.setDensity('soft');
        pageObj.setDrawingDensity('soft');
      };

      for (const p of pageCollection.getPages()) {
        patchPageGutterClip(p);
      }

      // Ensure outerShadow stays below flippingPage (zIndex + 4 instead of + 10)
      if (render.drawOuterShadow) {
        const origDrawOuterShadow = render.drawOuterShadow.bind(render);
        render.drawOuterShadow = function () {
          origDrawOuterShadow();
          if (this.outerShadow) {
            this.outerShadow.style.zIndex = `${this.getSettings().startZIndex + 4}`;
          }
        };
      }

      // Helper: Compute unpeeled polygon clip-path for the stationary page being lifted
      // so the peeled area behind First Cover (Page 2) and Last Cover is 100% clipped away
      const getUnpeeledClipPolygon = (calc: any, direction: number): string | null => {
        if (!calc) return null;
        const pw = calc.pageWidth;
        const ph = calc.pageHeight;
        const topPt = calc.topIntersectPoint;
        const sidePt = calc.sideIntersectPoint;
        const botPt = calc.bottomIntersectPoint;

        const validCount = (topPt ? 1 : 0) + (sidePt ? 1 : 0) + (botPt ? 1 : 0);
        if (validCount < 2) {
          if (calc.position && calc.position.x < pw * 0.92) {
            return 'polygon(0px 0px, 0px 0px, 0px 0px)';
          }
          return null;
        }

        const pts: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
        if (topPt) {
          pts.push(topPt);
        } else {
          pts.push({ x: pw, y: 0 });
        }
        if (sidePt) {
          pts.push(sidePt);
        }
        if (botPt) {
          pts.push(botPt);
        } else {
          pts.push({ x: pw, y: ph });
        }
        pts.push({ x: 0, y: ph });

        const poly = pts
          .map((p) => {
            const clampedX = Math.max(0, Math.min(pw, p.x));
            const clampedY = Math.max(0, Math.min(ph, p.y));
            const cx = direction === 1 ? pw - clampedX : clampedX;
            const cy = clampedY;
            return `${cx.toFixed(1)}px ${cy.toFixed(1)}px`;
          })
          .join(', ');

        return `polygon(${poly})`;
      };

      // 1. Keep boundsRect.left = 0 when flipping backward in portrait mode
      const origGetRect = render.getRect.bind(render);
      render.getRect = function () {
        if (this.boundsRect === null) this.calculateBoundsRect();
        if (this.orientation === 'portrait' && this.direction === 1) {
          return {
            ...this.boundsRect,
            left: 0,
          };
        }
        return origGetRect();
      };

      // 2a. Clip leftPage to the unpeeled polygon during backward flip (direction === 1)
      //     so Page 2 (leftPage) never shows behind the closing Front Cover!
      const origDrawLeftPage = render.drawLeftPage.bind(render);
      render.drawLeftPage = function () {
        if (this.orientation === 'portrait') return;
        if (this.leftPage === null) return;
        origDrawLeftPage();
        if (this.direction === 1 && this.flippingPage !== null && fc.getCalculation() !== null) {
          const clipPoly = getUnpeeledClipPolygon(fc.getCalculation(), 1);
          const el = this.leftPage.getElement();
          if (clipPoly && el) {
            el.style.clipPath = clipPoly;
            (el.style as any).webkitClipPath = clipPoly;
          }
        }
      };

      // 2b. Clip rightPage to the unpeeled polygon during forward flip (direction === 0)
      //     and portrait backward flip so the inside-back page never shows behind the Last Cover!
      const origDrawRightPage = render.drawRightPage.bind(render);
      render.drawRightPage = function () {
        if (this.rightPage === null) return;
        if (this.orientation === 'portrait' && this.direction === 1) {
          this.rightPage.simpleDraw(0);
          if (this.flippingPage !== null && fc.getCalculation() !== null) {
            const clipPolyPortrait = getUnpeeledClipPolygon(fc.getCalculation(), 1);
            const elPortrait = this.rightPage.getElement();
            if (clipPolyPortrait && elPortrait) {
              elPortrait.style.clipPath = clipPolyPortrait;
              (elPortrait.style as any).webkitClipPath = clipPolyPortrait;
            }
          }
          return;
        }
        origDrawRightPage();
        if (this.direction === 0 && this.flippingPage !== null && fc.getCalculation() !== null) {
          const clipPolyRight = getUnpeeledClipPolygon(fc.getCalculation(), 0);
          const elRight = this.rightPage.getElement();
          if (clipPolyRight && elRight) {
            elRight.style.clipPath = clipPolyRight;
            (elRight.style as any).webkitClipPath = clipPolyRight;
          }
        }
      };

      // 3. Draw bottomPage with 'soft' polygon clip-path so next/prev page is ONLY revealed
      //    behind the peeled fold line (never unclipped on initial click)
      render.drawBottomPage = function () {
        if (this.bottomPage === null) return;
        if (this.bottomPage === this.flippingPage) return;
        const startZIndex = this.getSettings().startZIndex;
        const el = this.bottomPage.getElement();
        el.style.zIndex = `${startZIndex + 3}`;
        this.bottomPage.draw('soft');
      };

      // 4. Portrait single-page curl: BOTH Forward (dir 0) & Back (dir 1) curl the active sheet's
      //    temporary clone with a clean paper-back surface (no duplicate text folding over itself!)
      const origGetFlippingPage = pageCollection.getFlippingPage.bind(pageCollection);
      pageCollection.getFlippingPage = function (direction: number) {
        if (this.render.getOrientation() === 'portrait') {
          const flipping =
            direction === 1
              ? this.pages[this.currentSpreadIndex].newTemporaryCopy()
              : origGetFlippingPage(direction);
          const el = flipping?.getElement?.() as HTMLElement | undefined;
          if (el) {
            el.classList.add('portrait-curl-back');
            el.classList.toggle('curl-dir-prev', direction === 1);
            el.classList.toggle('curl-dir-next', direction === 0);
          }
          return flipping;
        }
        return origGetFlippingPage(direction);
      };

      // 5. Reset direction to 0 after flip finishes in portrait mode
      const origReset = fc.reset.bind(fc);
      fc.reset = function () {
        origReset();
        if (this.render.getOrientation() === 'portrait') {
          this.render.setDirection(0);
        }
      };

      // 6. Accurate spread-based direction bounds check for both odd and even page counts
      fc.checkDirection = function (direction: number) {
        const spreads = pageCollection.getSpread();
        const cur = pageCollection.getCurrentSpreadIndex();
        return direction === 0 ? cur < spreads.length - 1 : cur > 0;
      };

      // 7. Portrait mode opens strictly from Right edge (direction 0); Left edge stays locked as spine
      const origGetDirectionByPoint = fc.getDirectionByPoint.bind(fc);
      fc.getDirectionByPoint = function (touchPos: { x: number; y: number }) {
        if (this.render.getOrientation() === 'portrait') {
          return 0;
        }
        return origGetDirectionByPoint(touchPos);
      };

      // 8. Portrait corner peel ONLY on Right corners (top-right / bottom-right); Left spine stays locked
      const origIsPointOnCorners = fc.isPointOnCorners.bind(fc);
      fc.isPointOnCorners = function (globalPos: { x: number; y: number }) {
        if (this.render.getOrientation() === 'portrait') {
          const spreads = pageCollection.getSpread();
          const cur = pageCollection.getCurrentSpreadIndex();
          // Suppress 2D corner-peel hover on Front Cover and last two pages where 3D flip takes over
          if (cur >= spreads.length - 2 || (spreads.length >= 3 && cur === 0)) return false;
          const b = this.render.boundsRect || this.getBoundsRect();
          const pw = b.pageWidth;
          const ph = b.height;
          const cornerArea = Math.min(pw, ph) * 0.22;
          const gx = globalPos.x;
          const gy = globalPos.y;
          if (gx < 0 || gx > pw || gy < 0 || gy > ph) return false;
          const nearRight = gx >= pw - cornerArea;
          const nearTop = gy <= cornerArea;
          const nearBottom = gy >= ph - cornerArea;
          return nearRight && (nearTop || nearBottom);
        }
        return origIsPointOnCorners(globalPos);
      };

      // 9. Clean up any active corner-hover peel before starting a drag fold or click flip
      const origFold = fc.fold.bind(fc);
      fc.fold = function (globalPos: { x: number; y: number }) {
        if (this.state !== 'user_fold' && this.calc !== null) {
          this.render.finishAnimation();
          this.reset();
        }
        if (this.calc === null) {
          const bookPos = this.render.convertToBook(globalPos);
          const dir = this.getDirectionByPoint(bookPos);
          if (!this.checkDirection(dir)) {
            this.setState('read');
            return;
          }
        }
        origFold(globalPos);
      };

      const origFlip = fc.flip.bind(fc);
      fc.flip = function (globalPos: { x: number; y: number }) {
        if (this.state !== 'user_fold' && this.calc !== null) {
          this.render.finishAnimation();
          this.reset();
        }
        origFlip(globalPos);
      };

      // 10. Natural release threshold (45% peel completes, <45% springs back cleanly) for Next & Prev
      const origStopMove = fc.stopMove.bind(fc);
      fc.stopMove = function () {
        if (this.calc === null) return;
        if (this.state === 'user_fold') {
          const pos = this.calc.getPosition();
          const bounds = this.getBoundsRect();
          const targetY = this.calc.getCorner() === 'bottom' ? bounds.height : 0;
          if (pos.x <= bounds.pageWidth * 0.55) {
            this.animateFlippingTo(pos, { x: -bounds.pageWidth, y: targetY }, true);
          } else {
            this.animateFlippingTo(pos, { x: bounds.pageWidth, y: targetY }, false);
          }
          return;
        }
        origStopMove();
      };

      // Single source of truth for StPageFlip audio: velocity-aware release/commit
      const origAnimateFlippingTo = fc.animateFlippingTo.bind(fc);
      fc.animateFlippingTo = function (startPt: any, targetPt: any, isTurned: boolean, ...rest: any[]) {
        const hadCurl = isCurlSoundActive();
        if (isTurned) {
          const now = Date.now();
          const dt = now - lastFlipTimeRef.current;
          if (dt > 160 && !hadCurl) {
            lastFlipTimeRef.current = now;
            if (soundEnabledRef.current) {
              playPageTurnSound(dt < 260 ? 1.15 : 1, dragDir);
            }
          }
          stopCurlSound(true);
          dragDir = 'neutral';
        } else {
          stopCurlSound(false);
        }
        return origAnimateFlippingTo(startPt, targetPt, isTurned, ...rest);
      };

      // 11. Portrait Back uses Native StPageFlip Reverse-Next Curl; Portrait Forward opens from Right corner
      const origFlipPrev = fc.flipPrev.bind(fc);
      fc.flipPrev = function (corner: 'top' | 'bottom' = 'bottom') {
        if (this.render.getOrientation() === 'portrait') {
          triggerNativeBackCurl(corner);
          return;
        }
        origFlipPrev(corner);
      };

      const origFlipNext = fc.flipNext.bind(fc);
      fc.flipNext = function (corner: 'top' | 'bottom' = 'bottom') {
        if (this.render.getOrientation() === 'portrait') {
          const spreads = pageCollection.getSpread();
          const cur = pageCollection.getCurrentSpreadIndex();
          if (cur >= spreads.length - 1) return;
          if (spreads.length >= 3 && cur === 0) {
            if (triggerBack3DFlip(0, 1, 'forward')) return;
          }
          if (spreads.length >= 2 && cur === spreads.length - 2) {
            if (triggerBack3DFlip(cur, cur + 1, 'forward')) return;
          }
          const b = this.render.boundsRect || this.getBoundsRect();
          this.flip({
            x: b.pageWidth - 16,
            y: corner === 'top' ? 16 : b.height - 16,
          });
          return;
        }
        origFlipNext(corner);
      };
    }

    pf.on('flip', (e: any) => {
      const newPageIdx = typeof e.data === 'number' ? e.data : 0;
      currentPageIndexRef.current = newPageIdx;
      setCurrentPageIndex(newPageIdx);
      const actualMaxIdx = Math.max(0, (book.pages?.length || pages.length) - 1);
      onPageSelectRef.current?.(Math.min(actualMaxIdx, newPageIdx));
    });

    let lastFoldX: number | null = null;
    let lastFoldMs = 0;
    let foldOriginX: number | null = null;
    let dragDir: FlipDirection = 'neutral';

    const trackFoldDir = (ev: MouseEvent | TouchEvent) => {
      const point =
        'touches' in ev && ev.touches && ev.touches.length > 0
          ? ev.touches[0]
          : (ev as MouseEvent);
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (foldOriginX === null) foldOriginX = point.clientX;
      if (lastFoldX !== null) {
        const dxMove = point.clientX - lastFoldX;
        if (Math.abs(dxMove) > 2) {
          dragDir = dxMove < 0 ? 'forward' : 'backward';
        }
        if (soundEnabledRef.current) {
          const dtSec = Math.max(0.008, (nowMs - lastFoldMs) / 1000);
          const spanPx = Math.max(100, dims.pageW * 0.9);
          const prog = Math.max(0, Math.min(1, Math.abs(point.clientX - foldOriginX) / spanPx));
          const vel = Math.abs(dxMove) / spanPx / dtSec;
          updateCurlSound(prog, vel, dragDir);
        }
      }
      lastFoldX = point.clientX;
      lastFoldMs = nowMs;
    };

    pf.on('changeState', (e: any) => {
      const state = e.data;
      if (state === 'user_fold') {
        setIsFlipping(true);
        lastFoldX = null;
        foldOriginX = null;
        lastFoldMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        dragDir = 'neutral';
        warmUpAudio();
        if (soundEnabledRef.current && !isCurlSoundActive()) {
          startCurlSound('neutral');
        }
        window.addEventListener('mousemove', trackFoldDir, { passive: true });
        window.addEventListener('touchmove', trackFoldDir, { passive: true });
      } else if (state === 'flipping') {
        setIsFlipping(true);
        window.removeEventListener('mousemove', trackFoldDir);
        window.removeEventListener('touchmove', trackFoldDir);
        lastFoldX = null;
        foldOriginX = null;
      } else if (state === 'read') {
        setIsFlipping(false);
        stopCurlSound(false);
        window.removeEventListener('mousemove', trackFoldDir);
        window.removeEventListener('touchmove', trackFoldDir);
        lastFoldX = null;
        foldOriginX = null;
      }
    });

    // =========================================================================
    // DESKTOP SPREAD 3D RIGID HARDCOVER FLIP (Front & Back Covers)
    // Mirrors the Mobile 3D hardcover flip physics on desktop double spreads:
    //   Front Cover: idx 0 <-> open spread (1, 2)
    //   Back Cover:  last open spread (N-3, N-2) <-> closed back cover (N-1)
    // Inner pages stay on StPageFlip's smooth soft diagonal curl.
    // =========================================================================
    const deskCover = {
      rafId: null as number | null,
      active: false,
      isDragging: false,
      commitOnEnd: false,
      variant: 'front' as 'front' | 'back',
      direction: 'forward' as 'forward' | 'backward',
      fromIdx: 0,
      toIdx: 0,
      t: 0,
      pw: dims.pageW,
      stageEl: null as HTMLDivElement | null,
      leafEl: null as HTMLDivElement | null,
      frontShadeEl: null as HTMLDivElement | null,
      backShadeEl: null as HTMLDivElement | null,
      underShadeEl: null as HTMLDivElement | null,
    };

    const cleanupDesktopCover3D = (restoreIdx?: number, notifySelect = false) => {
      if (deskCover.rafId !== null) {
        cancelAnimationFrame(deskCover.rafId);
        deskCover.rafId = null;
      }
      const containerEl = hostEl.parentElement;
      const idx = typeof restoreIdx === 'number' ? restoreIdx : currentPageIndexRef.current;

      // Prepare & paint the real underlying spread BEFORE tearing down the 3D overlay
      if (deskCover.active) {
        try {
          pf.turnToPage(idx);
        } catch {
          // ignore
        }
        render?.drawFrame?.();
        if (containerEl) {
          const lastIdx = pageElements.length - 1;
          containerEl.classList.toggle('is-cover-closed', idx === 0);
          containerEl.classList.toggle('is-back-closed', lastIdx > 0 && idx >= lastIdx);
        }
        if (notifySelect && idx !== currentPageIndexRef.current) {
          currentPageIndexRef.current = idx;
          setCurrentPageIndex(idx);
          const actualMaxIdx = Math.max(0, (book.pages?.length || pageElements.length) - 1);
          onPageSelectRef.current?.(Math.min(actualMaxIdx, idx));
        }
      }

      hostEl.style.visibility = '';
      if (containerEl) {
        containerEl.style.transform = '';
        containerEl.classList.remove('is-desktop-cover3d');
      }
      if (deskCover.stageEl && deskCover.stageEl.parentElement) {
        deskCover.stageEl.parentElement.removeChild(deskCover.stageEl);
      }

      setIsFlipping(false);
      deskCover.active = false;
      deskCover.isDragging = false;
      deskCover.commitOnEnd = false;
      deskCover.stageEl = null;
      deskCover.leafEl = null;
      deskCover.frontShadeEl = null;
      deskCover.backShadeEl = null;
      deskCover.underShadeEl = null;
    };

    const buildDesktopFace = (idx: number, className: string) => {
      const face = document.createElement('div');
      face.className = className;
      const src = pageElements[idx];
      if (src) {
        const clone = src.cloneNode(true) as HTMLElement;
        clone.classList.remove('portrait-curl-back', 'curl-dir-next', 'curl-dir-prev');
        clone.style.cssText =
          'display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;';
        clone.querySelectorAll('img').forEach((img) => {
          img.decoding = 'sync';
          img.loading = 'eager';
        });
        if (clone.querySelector('.is-cover') || clone.classList.contains('is-cover')) {
          face.classList.add('is-cover-face');
        }
        face.appendChild(clone);
      }
      const shade = document.createElement('div');
      shade.className = 'desktop-cover3d-shade';
      face.appendChild(shade);
      return { face, shade };
    };

    const applyDesktopFrame = (rawT: number) => {
      if (!deskCover.active || !deskCover.leafEl) return;
      const t = Math.max(0, Math.min(1, rawT));
      deskCover.t = t;
      const containerEl = hostEl.parentElement;
      const angle = -180 * t; // 0deg (right side) -> -180deg (left side)
      const mid = Math.sin(t * Math.PI);
      const liftZ = mid * 14;

      if (containerEl) {
        const txPct = deskCover.variant === 'front' ? -25 + 25 * t : 25 * t;
        containerEl.style.transform = `translate3d(${txPct.toFixed(2)}%, 0, 0)`;
      }

      deskCover.leafEl.style.transform = `translate3d(0, 0, ${liftZ.toFixed(1)}px) rotateY(${angle.toFixed(2)}deg)`;

      if (deskCover.frontShadeEl) {
        deskCover.frontShadeEl.style.opacity = (t <= 0.5 ? 0.28 * mid : 0).toFixed(3);
      }
      if (deskCover.backShadeEl) {
        deskCover.backShadeEl.style.opacity = (t >= 0.5 ? 0.28 * mid : 0).toFixed(3);
      }
      if (deskCover.underShadeEl) {
        const shadow =
          deskCover.variant === 'front'
            ? Math.min(0.42, 0.36 * Math.sin(Math.min(1, t * 1.15) * Math.PI))
            : Math.min(0.42, 0.36 * mid);
        deskCover.underShadeEl.style.opacity = shadow.toFixed(3);
      }
    };

    const startDesktopCoverStage = (
      variant: 'front' | 'back',
      direction: 'forward' | 'backward',
      isDrag: boolean
    ): boolean => {
      if (dims.isMobileLayout) return false;
      const lastIdx = pageElements.length - 1;
      if (variant === 'front' && pageElements.length < 3) return false;
      if (variant === 'back' && pageElements.length < 4) return false;
      const containerEl = hostEl.parentElement;
      if (!containerEl) return false;

      if (deskCover.active) {
        cleanupDesktopCover3D(currentPageIndexRef.current, false);
      }

      const pw = render?.getRect?.()?.pageWidth || dims.pageW;
      const stageEl = document.createElement('div');
      stageEl.className = 'desktop-cover3d-stage';
      stageEl.style.perspective = `${Math.round(pw * 3.8)}px`;

      let frontIdx: number;
      let backIdx: number;
      let underIdx: number;
      let underSide: 'left' | 'right';
      let fromIdx: number;
      let toIdx: number;

      if (variant === 'front') {
        frontIdx = 0;
        backIdx = 1;
        underIdx = 2;
        underSide = 'right';
        fromIdx = direction === 'forward' ? 0 : 1;
        toIdx = direction === 'forward' ? 1 : 0;
      } else {
        frontIdx = lastIdx - 1;
        backIdx = lastIdx;
        underIdx = lastIdx - 2;
        underSide = 'left';
        fromIdx = direction === 'forward' ? lastIdx - 2 : lastIdx;
        toIdx = direction === 'forward' ? lastIdx : lastIdx - 2;
      }

      const underEl = document.createElement('div');
      underEl.className =
        underSide === 'right' ? 'desktop-cover3d-under-right' : 'desktop-cover3d-under-left';
      if (pageElements[underIdx]) {
        const underClone = pageElements[underIdx].cloneNode(true) as HTMLElement;
        underClone.style.cssText =
          'display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;';
        underEl.appendChild(underClone);
      }
      const underShade = document.createElement('div');
      underShade.className = 'desktop-cover3d-under-shade';
      underEl.appendChild(underShade);
      stageEl.appendChild(underEl);

      const leafEl = document.createElement('div');
      leafEl.className = 'desktop-cover3d-leaf';
      const frontBuilt = buildDesktopFace(frontIdx, 'desktop-cover3d-face desktop-cover3d-face-front');
      const backBuilt = buildDesktopFace(backIdx, 'desktop-cover3d-face desktop-cover3d-face-back');
      const edgeEl = document.createElement('div');
      edgeEl.className = 'desktop-cover3d-edge';
      leafEl.appendChild(frontBuilt.face);
      leafEl.appendChild(backBuilt.face);
      leafEl.appendChild(edgeEl);
      stageEl.appendChild(leafEl);

      containerEl.classList.add('is-desktop-cover3d');
      hostEl.style.visibility = 'hidden';
      containerEl.appendChild(stageEl);
      setIsFlipping(true);

      deskCover.active = true;
      deskCover.isDragging = isDrag;
      deskCover.commitOnEnd = false;
      deskCover.variant = variant;
      deskCover.direction = direction;
      deskCover.fromIdx = fromIdx;
      deskCover.toIdx = toIdx;
      deskCover.pw = pw;
      deskCover.stageEl = stageEl;
      deskCover.leafEl = leafEl;
      deskCover.frontShadeEl = frontBuilt.shade;
      deskCover.backShadeEl = backBuilt.shade;
      deskCover.underShadeEl = underShade;

      applyDesktopFrame(direction === 'forward' ? 0 : 1);
      return true;
    };

    const animateDesktopCover3D = (fromT: number, toT: number, commitOnEnd: boolean) => {
      if (!deskCover.active) return;
      if (deskCover.rafId !== null) {
        cancelAnimationFrame(deskCover.rafId);
        deskCover.rafId = null;
      }
      deskCover.isDragging = false;
      deskCover.commitOnEnd = commitOnEnd;
      const destIdx = commitOnEnd ? deskCover.toIdx : deskCover.fromIdx;
      const duration = Math.max(240, Math.round(680 * Math.abs(toT - fromT)));
      const startTime = performance.now();

      const step = (now: number) => {
        if (!deskCover.active) return;
        const u = Math.min(1, (now - startTime) / duration);
        const eased = u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
        const t = fromT + (toT - fromT) * eased;
        applyDesktopFrame(t);
        if (u < 1) {
          deskCover.rafId = requestAnimationFrame(step);
        } else {
          deskCover.rafId = null;
          cleanupDesktopCover3D(destIdx, commitOnEnd);
        }
      };

      applyDesktopFrame(fromT);
      deskCover.rafId = requestAnimationFrame(step);
    };

    const triggerDesktopCover3D = (
      variant: 'front' | 'back',
      direction: 'forward' | 'backward'
    ): boolean => {
      if (dims.isMobileLayout) return false;
      if (deskCover.active) return true;
      const now = Date.now();
      const dt = now - lastFlipTimeRef.current;
      if (dt < 75) return true;
      if (!startDesktopCoverStage(variant, direction, false)) return false;
      lastFlipTimeRef.current = now;
      if (soundEnabledRef.current) {
        playCoverFlipSound(direction);
      }
      animateDesktopCover3D(direction === 'forward' ? 0 : 1, direction === 'forward' ? 1 : 0, true);
      return true;
    };

    desktopCoverCtrlRef.current = {
      triggerFront: (dir) => triggerDesktopCover3D('front', dir),
      triggerBack: (dir) => triggerDesktopCover3D('back', dir),
      cancel: () => cleanupDesktopCover3D(currentPageIndexRef.current, false),
    };

    // Capture-phase Desktop Cover click & drag handler (keeps interactive links/buttons 100% clickable)
    let deskDragState: {
      startX: number;
      moved: boolean;
      variant: 'front' | 'back';
      direction: 'forward' | 'backward';
      lastT: number;
      lastMs: number;
    } | null = null;

    const getClientX = (ev: MouseEvent | TouchEvent): number =>
      'touches' in ev && ev.touches.length > 0
        ? ev.touches[0].clientX
        : 'changedTouches' in ev && ev.changedTouches.length > 0
        ? ev.changedTouches[0].clientX
        : (ev as MouseEvent).clientX;

    const onDesktopCoverMove = (ev: MouseEvent | TouchEvent) => {
      if (!deskDragState || !deskCover.active || !deskCover.isDragging) return;
      const dx = getClientX(ev) - deskDragState.startX;
      if (Math.abs(dx) > 6 && !deskDragState.moved) {
        deskDragState.moved = true;
        if (soundEnabledRef.current) startCurlSound(deskDragState.direction);
      }
      const span = Math.max(120, deskCover.pw * 0.95);
      const rawT =
        deskDragState.direction === 'forward'
          ? Math.max(0, Math.min(1, -dx / span))
          : Math.max(0, Math.min(1, 1 - dx / span));
      if (deskDragState.moved && soundEnabledRef.current) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const dtSec = Math.max(0.008, (nowMs - deskDragState.lastMs) / 1000);
        const vel = Math.abs(rawT - deskDragState.lastT) / dtSec;
        deskDragState.lastT = rawT;
        deskDragState.lastMs = nowMs;
        updateCurlSound(
          deskDragState.direction === 'forward' ? rawT : 1 - rawT,
          vel,
          deskDragState.direction
        );
      }
      applyDesktopFrame(rawT);
    };

    const onDesktopCoverEnd = () => {
      window.removeEventListener('mousemove', onDesktopCoverMove);
      window.removeEventListener('mouseup', onDesktopCoverEnd);
      window.removeEventListener('touchmove', onDesktopCoverMove);
      window.removeEventListener('touchend', onDesktopCoverEnd);
      if (!deskDragState || !deskCover.active) {
        deskDragState = null;
        stopCurlSound(false);
        return;
      }
      const { moved, direction } = deskDragState;
      deskDragState = null;
      const t = deskCover.t;
      if (!moved) {
        stopCurlSound(false);
        if (soundEnabledRef.current) playCoverFlipSound(direction);
        animateDesktopCover3D(t, direction === 'forward' ? 1 : 0, true);
      } else if (direction === 'forward') {
        const commit = t >= 0.16;
        stopCurlSound(commit);
        if (commit && soundEnabledRef.current) playCoverFlipSound('forward');
        animateDesktopCover3D(t, commit ? 1 : 0, commit);
      } else {
        const commit = t <= 0.84;
        stopCurlSound(commit);
        if (commit && soundEnabledRef.current) playCoverFlipSound('backward');
        animateDesktopCover3D(t, commit ? 0 : 1, commit);
      }
    };

    const onDesktopCoverDown = (ev: MouseEvent | TouchEvent) => {
      if (dims.isMobileLayout || deskCover.active) return;
      if ('button' in ev && ev.button !== 0) return;
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        target.closest(
          'a, button, input, select, textarea, [data-goto-page], [data-pdf-link], .interactive-link'
        )
      ) {
        return;
      }
      const lastIdx = pageElements.length - 1;
      if (lastIdx < 2) return;
      const cur = currentPageIndexRef.current;
      const rect = hostEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const cx = getClientX(ev);
      const isRightHalf = cx >= rect.left + rect.width / 2;

      let variant: 'front' | 'back' | null = null;
      let direction: 'forward' | 'backward' = 'forward';

      if (cur === 0 && pageElements.length >= 3) {
        variant = 'front';
        direction = 'forward';
      } else if ((cur === 1 || cur === 2) && !isRightHalf && pageElements.length >= 3) {
        variant = 'front';
        direction = 'backward';
      } else if (
        cur >= lastIdx - 2 &&
        cur < lastIdx &&
        isRightHalf &&
        pageElements.length >= 4
      ) {
        variant = 'back';
        direction = 'forward';
      } else if (cur >= lastIdx && pageElements.length >= 4) {
        variant = 'back';
        direction = 'backward';
      }

      if (!variant) return;
      ev.preventDefault();
      ev.stopPropagation();
      warmUpAudio();

      if (!startDesktopCoverStage(variant, direction, true)) return;
      deskDragState = {
        startX: cx,
        moved: false,
        variant,
        direction,
        lastT: direction === 'forward' ? 0 : 1,
        lastMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      };
      window.addEventListener('mousemove', onDesktopCoverMove, { passive: true });
      window.addEventListener('mouseup', onDesktopCoverEnd);
      window.addEventListener('touchmove', onDesktopCoverMove, { passive: true });
      window.addEventListener('touchend', onDesktopCoverEnd);
    };

    if (!dims.isMobileLayout) {
      hostEl.addEventListener('mousedown', onDesktopCoverDown, true);
      hostEl.addEventListener('touchstart', onDesktopCoverDown, { capture: true, passive: false });
    }

    // Suppress soft paper corner-curl hover preview on rigid Front & Back hardcovers
    if (fc && typeof fc.showCorner === 'function') {
      const origShowCorner = fc.showCorner.bind(fc);
      fc.showCorner = function (globalPos: { x: number; y: number }) {
        const lastIdx = pageElements.length - 1;
        const cur = currentPageIndexRef.current;
        const isPortrait = this.render?.getOrientation?.() === 'portrait';
        const rect = this.render?.getRect?.();
        const midX = (rect?.left || 0) + (rect?.pageWidth || dims.pageW);

        const suppress =
          deskCover.active ||
          lastClose.active ||
          (isPortrait
            ? cur === 0 || (lastIdx >= 1 && cur >= lastIdx)
            : (cur === 0 && pageElements.length >= 3) ||
              (cur >= lastIdx && pageElements.length >= 4) ||
              ((cur === 1 || cur === 2) && pageElements.length >= 3 && globalPos.x < midX) ||
              (cur >= lastIdx - 2 &&
                cur < lastIdx &&
                pageElements.length >= 4 &&
                globalPos.x >= midX));

        if (suppress) {
          if (this.calc) {
            this.reset?.();
            this.render?.setFlippingPage?.(null);
            this.render?.setBottomPage?.(null);
            this.render?.clearShadow?.();
            this.render?.drawFrame?.();
          }
          return;
        }
        origShowCorner(globalPos);
      };
    }

    const onFirstInteract = () => {
      warmUpAudio();
    };
    window.addEventListener('pointerdown', onFirstInteract, { once: true, passive: true });
    window.addEventListener('keydown', onFirstInteract, { once: true, passive: true });

    pageFlipRef.current = pf;

    return () => {
      window.removeEventListener('pointerdown', onFirstInteract);
      window.removeEventListener('keydown', onFirstInteract);
      window.removeEventListener('mousemove', trackFoldDir);
      window.removeEventListener('touchmove', trackFoldDir);
      window.removeEventListener('mousemove', onDesktopCoverMove);
      window.removeEventListener('mouseup', onDesktopCoverEnd);
      window.removeEventListener('touchmove', onDesktopCoverMove);
      window.removeEventListener('touchend', onDesktopCoverEnd);
      if (!dims.isMobileLayout) {
        hostEl.removeEventListener('mousedown', onDesktopCoverDown, true);
        hostEl.removeEventListener('touchstart', onDesktopCoverDown, true);
      }
      detachPageActions?.();
      stopBackCurlCleanup();
      cleanupLastClose();
      cleanupDesktopCover3D();
      backCurlCtrlRef.current = null;
      desktopCoverCtrlRef.current = null;
      try {
        pf.destroy();
      } catch {
        // ignore cleanup error
      }
      pageFlipRef.current = null;
    };
  }, [dims.pageW, dims.pageH, dims.isMobileLayout, pages.length, book.id, book.themeId]);

  // Live DOM synchronization when user edits page text/blocks/images in Studio without changing page count
  const lastSyncedSignatureRef = useRef<{ bookRef: BookProject; scale: number; len: number } | null>(null);
  useEffect(() => {
    const prev = lastSyncedSignatureRef.current;
    lastSyncedSignatureRef.current = { bookRef: book, scale: dims.pageScale, len: pages.length };
    // Skip redundant megabyte base64 innerHTML diff immediately after initial mount or engine rebuild
    if (!prev || prev.len !== pages.length || (prev.bookRef === book && prev.scale === dims.pageScale)) {
      return;
    }

    const hostEl = mountRef.current;
    const templateEl = pagesTemplateRef.current;
    if (!hostEl || !templateEl) return;

    const templatePages = templateEl.querySelectorAll('.flip-page-template-item');
    templatePages.forEach((tplNode, idx) => {
      const liveNodes = hostEl.querySelectorAll(`.flip-page-template-item[data-page-idx="${idx}"]`);
      liveNodes.forEach((liveNode) => {
        if (liveNode.innerHTML !== tplNode.innerHTML) {
          liveNode.innerHTML = tplNode.innerHTML;
        }
      });
    });
  }, [book, dims.pageScale, pages]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = (e.target || document.activeElement) as HTMLElement | null;
      if (target) {
        const tagName = target.tagName;
        if (
          tagName === 'INPUT' ||
          tagName === 'TEXTAREA' ||
          tagName === 'SELECT' ||
          tagName === 'BUTTON' ||
          target.isContentEditable ||
          target.closest('input') ||
          target.closest('textarea') ||
          target.closest('select') ||
          target.closest('[contenteditable="true"]') ||
          target.closest('aside') ||
          target.closest('[role="dialog"]') ||
          target.closest('.block-editor-card') ||
          target.closest('.studio-sidebar')
        ) {
          return;
        }
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        flipNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        flipPrev();
      } else if (e.key === 'Home') {
        goToPageIndex(0);
      } else if (e.key === 'End') {
        goToPageIndex(totalPages - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flipNext, flipPrev, goToPageIndex, totalPages]);

  // Natural Wheel / Trackpad Page Flip
  const lastWheelTimeRef = useRef<number>(0);
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest('aside') ||
          target.closest('.studio-sidebar') ||
          target.closest('[role="dialog"]') ||
          target.closest('.modal-content') ||
          target.closest('.block-editor-card'))
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      if (now - lastWheelTimeRef.current < 160) {
        return;
      }

      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) > 18) {
        lastWheelTimeRef.current = now;
        if (delta > 0) {
          flipNext();
        } else {
          flipPrev();
        }
      }
    };

    wrapper.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      wrapper.removeEventListener('wheel', handleWheel);
    };
  }, [flipNext, flipPrev]);

  const wasNativeFullscreenRef = useRef<boolean>(false);
  const exitLockTimerRef = useRef<NodeJS.Timeout | null>(null);

  const restoreToWebsiteContainer = useCallback(() => {
    if (exitLockTimerRef.current) {
      clearTimeout(exitLockTimerRef.current);
    }
    isExitingFullscreenRef.current = true;
    wasNativeFullscreenRef.current = false;
    isFullscreenRef.current = false;
    setIsFullscreen(false);
    setIsPseudoFullscreen(false);

    const wrapper = wrapperRef.current;
    const placeholder = placeholderRef.current;
    if (wrapper && placeholder && wrapper.parentElement !== placeholder) {
      placeholder.appendChild(wrapper);
    }

    if (preFullscreenDimsRef.current) {
      applyDimsToWrapper(preFullscreenDimsRef.current);
    } else {
      isExitingFullscreenRef.current = false;
      updateBookDimensions(false);
    }

    exitLockTimerRef.current = setTimeout(() => {
      isExitingFullscreenRef.current = false;
      updateBookDimensions(false);
    }, 620);
  }, [applyDimsToWrapper, updateBookDimensions]);

  useEffect(() => {
    return () => {
      if (exitLockTimerRef.current) {
        clearTimeout(exitLockTimerRef.current);
      }
      const wrapper = wrapperRef.current;
      const placeholder = placeholderRef.current;
      if (wrapper && placeholder && wrapper.parentElement !== placeholder) {
        placeholder.appendChild(wrapper);
      }
    };
  }, []);

  // Sync native fullscreen changes (e.g. pressing Esc) and Escape key for pseudo-fullscreen
  useEffect(() => {
    const handleFsChange = () => {
      const nativeFsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      if (nativeFsEl) {
        if (exitLockTimerRef.current) {
          clearTimeout(exitLockTimerRef.current);
        }
        isExitingFullscreenRef.current = false;
        wasNativeFullscreenRef.current = true;
        isFullscreenRef.current = true;
        setIsPseudoFullscreen(false);
        setIsFullscreen(true);
        updateBookDimensions(true);
        setTimeout(() => updateBookDimensions(true), 80);
        setTimeout(() => updateBookDimensions(true), 220);
        setTimeout(() => updateBookDimensions(true), 420);
      } else if (wasNativeFullscreenRef.current || isFullscreenRef.current) {
        restoreToWebsiteContainer();
      }
    };

    const handleKeyEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreenRef.current) {
        restoreToWebsiteContainer();
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    document.addEventListener('mozfullscreenchange', handleFsChange);
    document.addEventListener('MSFullscreenChange', handleFsChange);
    window.addEventListener('keydown', handleKeyEsc);

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      document.removeEventListener('mozfullscreenchange', handleFsChange);
      document.removeEventListener('MSFullscreenChange', handleFsChange);
      window.removeEventListener('keydown', handleKeyEsc);
    };
  }, [updateBookDimensions, restoreToWebsiteContainer]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('flipbook-fullscreen-active', isPseudoFullscreen);
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('flipbook-fullscreen-active');
      }
    };
  }, [isPseudoFullscreen]);

  // Maximize / Minimize Fullscreen Toggle
  const toggleFullscreen = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const wrapper = wrapperRef.current;
      if (!wrapper) return;

      const nativeFsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;

      // Minimize: return back inside the website container ("pahele jaisa")
      if (isFullscreenRef.current || isFullscreen || nativeFsEl) {
        restoreToWebsiteContainer();

        if (nativeFsEl) {
          const exitFn =
            document.exitFullscreen ||
            (document as any).webkitExitFullscreen ||
            (document as any).mozCancelFullScreen ||
            (document as any).msExitFullscreen;
          try {
            const p = exitFn?.call(document);
            if (p && typeof p.catch === 'function') {
              p.catch(() => {});
            }
          } catch {
            // ignore
          }
        }
      } else {
        // Maximize: Save current normal website dimensions first
        preFullscreenDimsRef.current = { ...dims };
        if (exitLockTimerRef.current) {
          clearTimeout(exitLockTimerRef.current);
        }
        isExitingFullscreenRef.current = false;

        const activateFallbackPortal = () => {
          if (wrapper.parentElement !== document.body) {
            document.body.appendChild(wrapper);
          }
          wasNativeFullscreenRef.current = false;
          isFullscreenRef.current = true;
          setIsPseudoFullscreen(true);
          setIsFullscreen(true);
          updateBookDimensions(true);
          setTimeout(() => updateBookDimensions(true), 60);
          setTimeout(() => updateBookDimensions(true), 200);
        };

        // Call native requestFullscreen SYNCHRONOUSLY FIRST on user click so the book
        // pops completely outside the website into true OS/Monitor Fullscreen.
        const reqFn =
          wrapper.requestFullscreen ||
          (wrapper as any).webkitRequestFullscreen ||
          (wrapper as any).mozRequestFullScreen ||
          (wrapper as any).msRequestFullscreen;

        if (reqFn) {
          try {
            const p = reqFn.call(wrapper);
            if (p && typeof p.then === 'function') {
              p.then(() => {
                wasNativeFullscreenRef.current = true;
                isFullscreenRef.current = true;
                setIsPseudoFullscreen(false);
                setIsFullscreen(true);
                updateBookDimensions(true);
                setTimeout(() => updateBookDimensions(true), 80);
                setTimeout(() => updateBookDimensions(true), 220);
                setTimeout(() => updateBookDimensions(true), 420);
              }).catch(() => {
                activateFallbackPortal();
              });
            } else {
              wasNativeFullscreenRef.current = true;
              isFullscreenRef.current = true;
              setIsPseudoFullscreen(false);
              setIsFullscreen(true);
              updateBookDimensions(true);
              setTimeout(() => updateBookDimensions(true), 100);
            }
          } catch {
            activateFallbackPortal();
          }
        } else {
          activateFallbackPortal();
        }
      }
    },
    [isFullscreen, dims, updateBookDimensions, restoreToWebsiteContainer]
  );

  // Backdrop gradient styles
  const getBackdropClass = () => {
    switch (stageBackdrop) {
      case 'dark':
        return 'bg-gradient-to-b from-slate-950 via-neutral-900 to-black';
      case 'wood':
        return 'bg-gradient-to-b from-[#2d1b14] via-[#1f120c] to-[#120a06]';
      case 'marble':
        return 'bg-gradient-to-b from-[#f8f9fa] via-[#e9ecef] to-[#dee2e6]';
      case 'linen':
        return 'bg-gradient-to-b from-[#2b303a] via-[#1e2229] to-[#12151a]';
      case 'studio':
      default:
        return 'bg-gradient-to-b from-slate-100 via-slate-200 to-slate-300';
    }
  };

  const isCoverClosed = !dims.isMobileLayout && currentPageIndex === 0 && !isFlipping;
  const isBackClosed =
    !dims.isMobileLayout &&
    totalPages > 1 &&
    currentPageIndex >= totalPages - 1 &&
    !isFlipping;

  const pagesTemplateNodes = useMemo(
    () =>
      pages.map((page, idx) => {
        const isFrontCover = page?.template === 'cover-front';
        const isBackCover = page?.template === 'cover-back';
        const isCover = isFrontCover || isBackCover;
        const isLeftSpreadPage = !dims.isMobileLayout && idx > 0 && idx % 2 === 1;

        return (
          <div
            key={page?.id || `page-${idx}`}
            data-page-idx={idx}
            data-density="soft"
            className="flip-page-template-item relative overflow-hidden select-none"
            style={{
              width: `${dims.pageW}px`,
              height: `${dims.pageH}px`,
            }}
          >
            <div
              className={`flip-page-surface w-full h-full relative overflow-hidden select-none ${
                isFrontCover
                  ? 'cover-front is-cover'
                  : isBackCover
                  ? 'cover-back-outer is-cover'
                  : ''
              }`}
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: isCover ? undefined : theme.pageBg || '#ffffff',
                background: isCover ? theme.bgGradient : theme.pageBg || '#ffffff',
                color: isCover ? theme.textColor || '#ffffff' : theme.pageTextColor,
                borderTop: isCover
                  ? `2px solid ${theme.borderColor || 'rgba(201,168,78,0.4)'}`
                  : '1px solid rgba(0, 0, 0, 0.05)',
                borderBottom: isCover
                  ? `2px solid ${theme.borderColor || 'rgba(201,168,78,0.4)'}`
                  : '1px solid rgba(0, 0, 0, 0.05)',
                borderLeft: isCover
                  ? `2px solid ${theme.borderColor || 'rgba(201,168,78,0.4)'}`
                  : !dims.isMobileLayout && !isLeftSpreadPage
                  ? 'none'
                  : '1px solid rgba(0, 0, 0, 0.05)',
                borderRight: isCover
                  ? `2px solid ${theme.borderColor || 'rgba(201,168,78,0.4)'}`
                  : !dims.isMobileLayout && isLeftSpreadPage
                  ? 'none'
                  : '1px solid rgba(0, 0, 0, 0.05)',
                borderRadius: dims.isMobileLayout
                  ? '2px'
                  : isFrontCover
                  ? '0 2px 2px 0'
                  : isBackCover
                  ? '2px 0 0 2px'
                  : isLeftSpreadPage
                  ? '2px 0 0 2px'
                  : '0 2px 2px 0',
                boxShadow: isCover
                  ? 'inset 0 0 35px rgba(0, 0, 0, 0.45)'
                  : dims.isMobileLayout
                  ? 'inset 0 0 18px rgba(0, 0, 0, 0.03)'
                  : isLeftSpreadPage
                  ? 'inset -18px 0 24px -10px rgba(0, 0, 0, 0.1)'
                  : 'inset 18px 0 24px -10px rgba(0, 0, 0, 0.1)',
              }}
            >
              <div
                className="a4-page-canvas"
                style={{
                  width: `${BASE_A4_WIDTH}px`,
                  height: `${BASE_A4_HEIGHT}px`,
                  transform: `scale(${dims.pageScale})`,
                  transformOrigin: 'top left',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  overflow: 'hidden',
                }}
              >
                <PageRenderer
                  page={page}
                  theme={theme}
                  bookTitle={book.title}
                  bookAuthor={book.author}
                  pageNumber={idx + 1}
                  coverImageUrl={book.coverImageUrl}
                  onNavigateToPage={handleStableNavigateToPage}
                />
              </div>
            </div>
          </div>
        );
      }),
    [
      pages,
      theme,
      book.title,
      book.author,
      book.coverImageUrl,
      dims.pageW,
      dims.pageH,
      dims.pageScale,
      dims.isMobileLayout,
      handleStableNavigateToPage,
    ]
  );

  return (
    <div ref={placeholderRef} className="w-full h-full relative overflow-hidden">
      <div
        id="flipbook-wrapper"
        ref={wrapperRef}
        className={`${isPseudoFullscreen ? 'is-pseudo-fullscreen' : ''} ${
          dims.isMobileLayout ? 'is-mobile' : ''
        } ${getBackdropClass()}`}
        style={
          isPseudoFullscreen
            ? {
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100dvh',
                zIndex: 2147483647,
                margin: 0,
                borderRadius: 0,
              }
            : undefined
        }
      >
      {/* Hidden JSX Page Template Container (Cloned cleanly into StPageFlip without React 19 flushSync errors) */}
      <div ref={pagesTemplateRef} className="hidden" aria-hidden="true">
        {pagesTemplateNodes}
      </div>

      {/* Custom Brand Logo / Link Badge (Top-Left) */}
      {(book.customBrandLogo || book.customBrandName) && !hideInternalControls && (
        <a
          href={book.customBrandUrl || '#'}
          target={book.customBrandUrl ? '_blank' : undefined}
          rel={book.customBrandUrl ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (!book.customBrandUrl) e.preventDefault();
            e.stopPropagation();
          }}
          className="absolute top-4 left-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-md text-xs font-bold text-slate-900 hover:scale-[1.03] transition-transform"
          title={book.customBrandUrl ? `Visit ${book.customBrandName || book.customBrandUrl}` : book.customBrandName}
        >
          {book.customBrandLogo && (
            <img
              src={book.customBrandLogo}
              alt={book.customBrandName || 'Brand'}
              className="h-5 w-auto max-w-[85px] object-contain rounded"
            />
          )}
          {book.customBrandName && <span>{book.customBrandName}</span>}
        </a>
      )}

      {/* Top Floating Studio Toolbar */}
      {!hideInternalControls && (
        <div
          className="top-floating-controls"
          id="top-controls"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {/* Slideshow Presentation Mode Button */}
          <button
            type="button"
            className={`float-icon-btn ${isAutoPlaying ? 'bg-emerald-500 text-white!' : ''}`}
            title={isAutoPlaying ? 'Pause Presentation Slideshow' : 'Start Auto-Play Presentation'}
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
          >
            {isAutoPlaying ? (
              <Pause className="w-4 h-4 text-emerald-600" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </button>

          {/* Zoom Controls */}
          <div className="hidden sm:flex items-center bg-white/70 backdrop-blur-md rounded-full border border-slate-200/80 p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.7, +(z - 0.1).toFixed(1)))}
              className="p-2 text-slate-700 hover:text-emerald-700 hover:bg-white rounded-full transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono font-bold px-1.5 text-slate-700">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(1.3, +(z + 0.1).toFixed(1)))}
              className="p-2 text-slate-700 hover:text-emerald-700 hover:bg-white rounded-full transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Sound FX Toggle */}
          <button
            type="button"
            className="float-icon-btn"
            id="btn-sound"
            title={soundEnabled ? 'Mute Page Turn Sound' : 'Enable Page Turn Sound'}
            onClick={() => setSoundEnabled(!soundEnabled)}
            style={{ opacity: soundEnabled ? 1 : 0.4 }}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Spread vs Single Leaf Toggle (Desktop Studio) */}
          {onTogglePreviewMode && (
            <button
              type="button"
              className="float-icon-btn hidden lg:flex"
              title={isMobilePreviewMode ? 'Switch to Dual Spread' : 'Switch to Single Leaf'}
              onClick={onTogglePreviewMode}
            >
              {isMobilePreviewMode ? (
                <Monitor className="w-4 h-4 text-emerald-700" />
              ) : (
                <Smartphone className="w-4 h-4" />
              )}
            </button>
          )}

          {/* Clickable Book Index Button */}
          <button
            type="button"
            className={`float-icon-btn ${isIndexOpen ? 'bg-slate-900! text-white!' : ''}`}
            title="Open Book Index"
            onClick={() => setIsIndexOpen((v) => !v)}
          >
            <List className="w-4 h-4" />
          </button>

          {/* Fullscreen Reader Mode */}
          {onOpenReader && (
            <button
              type="button"
              className="float-icon-btn"
              title="Open Distraction-Free Reader"
              onClick={onOpenReader}
            >
              <Eye className="w-4 h-4 text-emerald-700" />
            </button>
          )}

          {/* Fullscreen Toggle */}
          <button
            type="button"
            className={`float-icon-btn ${
              isFullscreen ? 'bg-emerald-600! text-white! border-emerald-700! shadow-lg' : ''
            }`}
            id="btn-fullscreen"
            title={isFullscreen ? 'Minimize (Exit Fullscreen)' : 'Maximize (Fullscreen)'}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Auto-Play Active Badge */}
      {isAutoPlaying && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900/90 border border-emerald-500/50 text-white px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xl flex items-center gap-2 animate-pulse">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Presentation Mode ({autoPlayInterval}s interval)</span>
        </div>
      )}

      {/* Center 3D Book Stage */}
      <div className="book-stage" id="book-stage" ref={bookStageRef}>
        <div
          className={`flipbook-container ${dims.isMobileLayout ? 'is-mobile' : ''} ${
            isFlipping ? 'is-flipping-active' : ''
          } ${
            isCoverClosed ? 'is-cover-closed' : isBackClosed ? 'is-back-closed' : ''
          }`}
          id="book-container"
          style={{
            width: dims.isMobileLayout ? `${dims.pageW}px` : `${dims.pageW * 2}px`,
            height: `${dims.pageH}px`,
          }}
        >
          {/* Subtle physical book thickness block edges on open desktop spread */}
          {!dims.isMobileLayout && !isFlipping && currentPageIndex > 0 && currentPageIndex < totalPages - 1 && (
            <>
              <div
                className="absolute top-[2px] bottom-[2px] left-[-4px] w-[4px] rounded-l-[4px] pointer-events-none z-0"
                style={{
                  background: 'linear-gradient(to left, rgba(0,0,0,0.08), rgba(255,255,255,0.92))',
                  borderLeft: '1px solid rgba(0,0,0,0.06)',
                }}
              />
              <div
                className="absolute top-[2px] bottom-[2px] right-[-4px] w-[4px] rounded-r-[4px] pointer-events-none z-0"
                style={{
                  background: 'linear-gradient(to right, rgba(0,0,0,0.08), rgba(255,255,255,0.92))',
                  borderRight: '1px solid rgba(0,0,0,0.06)',
                }}
              />
            </>
          )}

          {/* Center Spine Shadow is mounted directly inside .stf__block at z-index 4 so it stays visible underneath turning leaves */}

          {/* StPageFlip Mount Container */}
          <div
            ref={mountRef}
            className="w-full h-full relative"
            style={{
              width: dims.isMobileLayout ? `${dims.pageW}px` : `${dims.pageW * 2}px`,
              height: `${dims.pageH}px`,
            }}
          />

          {/* Mobile Portrait Spine Crease (left on normal pages, right on closed Back Cover to match 3D hinge) */}
          {dims.isMobileLayout && (() => {
            const onBackCover =
              totalPages > 1 &&
              currentPageIndex >= totalPages - 1 &&
              pages[currentPageIndex]?.template === 'cover-back';
            return (
              <div
                className={`mobile-spine-overlay absolute inset-y-0 ${
                  onBackCover ? 'right-0' : 'left-0'
                } w-3.5 pointer-events-none z-[45]`}
                style={{
                  background: onBackCover
                    ? 'linear-gradient(to left, rgba(15, 23, 42, 0.2) 0%, rgba(255, 255, 255, 0.14) 38%, rgba(0, 0, 0, 0) 100%)'
                    : 'linear-gradient(to right, rgba(15, 23, 42, 0.14) 0%, rgba(255, 255, 255, 0.18) 38%, rgba(0, 0, 0, 0) 100%)',
                }}
              />
            );
          })()}
        </div>
      </div>

      {/* Bottom Navigation Curved Arrows & Center Page No. Input Box */}
      {!hideInternalControls && (
        <>
          <button
            className="corner-nav-btn btn-prev-corner"
            id="btn-prev-corner"
            title="Previous Page (Left Arrow)"
            onClick={flipPrev}
            disabled={currentPageIndex <= 0}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <polyline points="9 14 4 9 9 4" />
              <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
            </svg>
          </button>

          {/* Center Jump-to-Page Number Input Box */}
          <div
            className="absolute bottom-[16px] sm:bottom-[22px] left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/90 shadow-md text-xs font-semibold text-slate-700"
            title="Type page number and press Enter to jump"
          >
            <span className="text-[11px] text-slate-500 leading-none">Page</span>
            <input
              type="text"
              inputMode="numeric"
              value={pageJumpInput}
              onChange={(e) => setPageJumpInput(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter') {
                  const parsed = parseInt(pageJumpInput, 10);
                  if (!isNaN(parsed)) {
                    const targetIdx = Math.max(0, Math.min(totalPages - 1, parsed - 1));
                    setPageJumpInput(String(targetIdx + 1));
                    goToPageIndex(targetIdx);
                  } else {
                    setPageJumpInput(String(currentPageIndex + 1));
                  }
                  (e.target as HTMLInputElement).blur();
                }
              }}
              onBlur={() => {
                const parsed = parseInt(pageJumpInput, 10);
                if (!isNaN(parsed)) {
                  const targetIdx = Math.max(0, Math.min(totalPages - 1, parsed - 1));
                  setPageJumpInput(String(targetIdx + 1));
                  goToPageIndex(targetIdx);
                } else {
                  setPageJumpInput(String(currentPageIndex + 1));
                }
              }}
              className="w-10 h-6 px-1 py-0 text-center font-mono-code font-bold text-xs leading-6 text-slate-950 bg-slate-100 hover:bg-white focus:bg-white border border-slate-300 focus:border-emerald-600 rounded-md focus:outline-none transition-colors"
            />
            <span className="text-[11px] text-slate-500 font-mono-code leading-none">/ {totalPages}</span>
          </div>

          <button
            className="corner-nav-btn btn-next-corner"
            id="btn-next-corner"
            title="Next Page (Right Arrow)"
            onClick={flipNext}
            disabled={
              currentPageIndex >= totalPages - 1 &&
              (!dims.isMobileLayout || pages[totalPages - 1]?.template === 'cover-back')
            }
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <polyline points="15 14 20 9 15 4" />
              <path d="M4 20v-7a4 4 0 0 1 4-4h12" />
            </svg>
          </button>
        </>
      )}
      {/* Clean Flutter-Style Clickable Index Sheet */}
      {isIndexOpen && (
        <div
          className="absolute inset-0 z-[110] flex justify-end bg-black/20 backdrop-blur-[1px]"
          onClick={() => setIsIndexOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-white/95 backdrop-blur-md shadow-2xl border-l border-slate-200/80 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Index
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">
                  {book.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsIndexOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                title="Close Index"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
              {(() => {
                const items: { id: string; label: string; meta: string; page: number }[] = [];
                // Pull explicit clickable index entries from table-of-contents or editorialLinks
                for (const p of book.pages || []) {
                  if (p.template === 'table-of-contents' && p.bulletItems?.length) {
                    p.bulletItems.forEach((bi, idx) => {
                      const m = String(bi.description || '').match(/\d+/);
                      const tp = bi.targetPage && bi.targetPage > 0 ? bi.targetPage : m ? parseInt(m[0], 10) : idx + 2;
                      items.push({
                        id: bi.id || `toc-${idx}`,
                        label: bi.title || `Chapter ${idx + 1}`,
                        meta: String(tp).padStart(2, '0'),
                        page: Math.max(1, Math.min(totalPages, tp)),
                      });
                    });
                    break;
                  }
                }
                if (items.length === 0) {
                  for (const p of book.pages || []) {
                    const pageLinks = (p.editorialLinks || []).filter((lk) => !lk.href && lk.targetPage);
                    if (pageLinks.length >= 2) {
                      pageLinks.forEach((lk, idx) => {
                        const tp = lk.targetPage || idx + 2;
                        items.push({
                          id: lk.id || `el-${idx}`,
                          label: lk.label,
                          meta: lk.meta || String(tp).padStart(2, '0'),
                          page: Math.max(1, Math.min(totalPages, tp)),
                        });
                      });
                      break;
                    }
                  }
                }
                if (items.length === 0) {
                  (book.pages || []).forEach((p, idx) => {
                    const label =
                      idx === 0
                        ? 'Front Cover'
                        : idx === totalPages - 1 && p.template === 'cover-back'
                        ? 'Back Cover'
                        : p.title || p.chapterNumber || p.headerTag || `Page ${idx + 1}`;
                    items.push({
                      id: p.id || `pg-${idx}`,
                      label,
                      meta: String(idx + 1).padStart(2, '0'),
                      page: idx + 1,
                    });
                  });
                }
                return items.map((entry) => {
                  const isCurrent = currentPageIndex === entry.page - 1;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        goToPageIndex(entry.page - 1);
                        setIsIndexOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-medium truncate">{entry.label}</span>
                      <span
                        className={`text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                          isCurrent ? 'text-white/75' : 'text-slate-400'
                        }`}
                      >
                        {entry.meta}
                      </span>
                    </button>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}
      {actionToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 text-xs font-medium tracking-wide bg-neutral-900/95 text-[#f3efe6] border border-[#c9ae72]/40 shadow-lg pointer-events-none whitespace-nowrap"
          style={{ borderRadius: '2px' }}
        >
          {actionToast}
        </div>
      )}
      </div>
    </div>
  );
};
