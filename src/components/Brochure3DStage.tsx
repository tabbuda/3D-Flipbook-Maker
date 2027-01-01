import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BrochureFoldType, BrochurePanelContent, BrochurePreset } from '../types/brochure';
import { BrochurePanelFace } from './BrochurePanelFace';

export interface BrochureFlapStates {
  /** Primary / outer fold (0 = open flat, 1 = folded closed) */
  f0: number;
  /** Secondary / inner fold */
  f1: number;
  /** Tertiary fold (for 4-panel / half-trifold formats) */
  f2: number;
}

export type BrochureMotionMode = 'open' | 'close' | 'single' | 'scrub';

interface Brochure3DStageProps {
  brochure: BrochurePreset;
  foldType: BrochureFoldType;
  /** Independent flap openness states (0 = flat open, 1 = folded closed) */
  flaps: BrochureFlapStates;
  /** Motion direction used to stagger hinge delays so flaps never clip mid-swing */
  motionMode?: BrochureMotionMode;
  /** Flip view to show outside (false) or inside (true) as the primary front side */
  showInside: boolean;
  /** Standing upright on display (true) vs laid gently flat on desk (false) */
  standingMode: boolean;
  /** Active camera orbit offset (degrees) */
  yaw: number;
  pitch: number;
  onOrbitChange: (yaw: number, pitch: number) => void;
  /** Camera zoom factor (default 1, range 0.45..2.5) */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** Camera pan offset in screen pixels */
  panX?: number;
  panY?: number;
  onPanChange?: (panX: number, panY: number) => void;
  /** When true, regular left-drag pans instead of orbiting */
  panMode?: boolean;
  /** Smoothly animate hinges when clicking a flap or pressing step buttons */
  animateTransitions?: boolean;
  /** Called when the user cleanly clicks (not drags) a panel flap */
  onToggleFlap?: (flapKey: keyof BrochureFlapStates) => void;
  /** Called when clicking a single-sheet no-fold card to flip Front ↔ Back */
  onFlipSheet?: () => void;
  selectedPanel?: { side: 'outside' | 'inside'; index: number } | null;
  onSelectPanel?: (side: 'outside' | 'inside', index: number) => void;
  /** When true, clicking a panel selects it for editing instead of flipping it */
  editMode?: boolean;
  compact?: boolean;
  interactive?: boolean;
}

function safePanel(panels: BrochurePanelContent[], idx: number): BrochurePanelContent {
  if (!panels.length) {
    return {
      id: `fallback-${idx}`,
      roleLabel: `Panel ${idx + 1}`,
      heading: 'Untitled Panel',
      body: 'Add content inside the panel editor.',
      bgColor: '#ffffff',
      textColor: '#111827',
      accentColor: '#059669',
      style: 'editorial-clean',
    };
  }
  return panels[idx % panels.length];
}

const LeafZoomContext = React.createContext<{
  zoom: number;
  baseW: number;
  baseH: number;
}>({ zoom: 1, baseW: 0, baseH: 0 });

interface DoubleSidedLeafProps {
  outside: BrochurePanelContent;
  inside: BrochurePanelContent;
  outsideIdx: number;
  insideIdx: number;
  shadeOut: number;
  shadeIn: number;
  selectedPanel?: { side: 'outside' | 'inside'; index: number } | null;
  onActivate?: (side: 'outside' | 'inside', idx: number) => void;
  hintLabel?: string;
  compact?: boolean;
  borderRadius?: string;
  /** Paper half-thickness offset so front/back faces never Z-fight */
  faceOffset?: number;
  /** Subtle crease shadow along left/right hinge edge */
  creaseEdge?: 'left' | 'right' | 'top' | 'none';
  creaseStrength?: number;
  /** Optional unscaled panel dimensions for special-width/height folds */
  baseWidth?: number;
  baseHeight?: number;
}

const DoubleSidedLeaf: React.FC<DoubleSidedLeafProps> = ({
  outside,
  inside,
  outsideIdx,
  insideIdx,
  shadeOut,
  shadeIn,
  selectedPanel,
  onActivate,
  hintLabel,
  compact,
  borderRadius = '1px',
  faceOffset = 0.55,
  creaseEdge = 'none',
  creaseStrength = 0,
  baseWidth,
  baseHeight,
}) => {
  const leafZoom = React.useContext(LeafZoomContext);
  const contentZoom = compact ? 1 : leafZoom.zoom;
  const unscaledW = baseWidth ?? leafZoom.baseW;
  const unscaledH = baseHeight ?? leafZoom.baseH;
  const useNativeZoom = contentZoom !== 1 && unscaledW > 0 && unscaledH > 0;
  const zoomedInnerStyle: React.CSSProperties | undefined = useNativeZoom
    ? { width: unscaledW, height: unscaledH, zoom: contentZoom }
    : undefined;

  const creaseGradient =
    creaseEdge === 'none' || creaseStrength <= 0.01
      ? null
      : creaseEdge === 'left'
      ? `linear-gradient(90deg, rgba(15,23,42,${(creaseStrength * 0.24).toFixed(3)}) 0%, rgba(15,23,42,0) 18%)`
      : creaseEdge === 'right'
      ? `linear-gradient(270deg, rgba(15,23,42,${(creaseStrength * 0.24).toFixed(3)}) 0%, rgba(15,23,42,0) 18%)`
      : `linear-gradient(180deg, rgba(15,23,42,${(creaseStrength * 0.24).toFixed(3)}) 0%, rgba(15,23,42,0) 22%)`;

  return (
    <div
      className="relative w-full h-full group"
      style={{ transformStyle: 'preserve-3d' }}
    >
      {/* Front / Outside Face */}
      <div
        className="absolute inset-0 overflow-hidden border border-slate-900/15"
        style={{
          backgroundColor: outside.bgColor,
          transform: `translateZ(${faceOffset}px)`,
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          borderRadius,
        }}
        title={!compact && hintLabel ? hintLabel : undefined}
      >
        <div
          className={useNativeZoom ? undefined : 'w-full h-full'}
          style={zoomedInnerStyle}
        >
          <BrochurePanelFace
            panel={outside}
            shadeOpacity={shadeOut}
            compact={compact}
            selected={selectedPanel?.side === 'outside' && selectedPanel?.index === outsideIdx}
            onClick={onActivate ? () => onActivate('outside', outsideIdx) : undefined}
          />
        </div>
        {creaseGradient && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: creaseGradient }}
          />
        )}
      </div>

      {/* Back / Inside Face (rotated 180° around Y) */}
      <div
        className="absolute inset-0 overflow-hidden border border-slate-900/15"
        style={{
          backgroundColor: inside.bgColor,
          transform: `rotateY(180deg) translateZ(${faceOffset}px)`,
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          borderRadius,
        }}
        title={!compact && hintLabel ? hintLabel : undefined}
      >
        <div
          className={useNativeZoom ? undefined : 'w-full h-full'}
          style={zoomedInnerStyle}
        >
          <BrochurePanelFace
            panel={inside}
            shadeOpacity={shadeIn}
            compact={compact}
            selected={selectedPanel?.side === 'inside' && selectedPanel?.index === insideIdx}
            onClick={onActivate ? () => onActivate('inside', insideIdx) : undefined}
          />
        </div>
        {creaseGradient && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: creaseGradient }}
          />
        )}
      </div>
    </div>
  );
};

export const Brochure3DStage: React.FC<Brochure3DStageProps> = ({
  brochure,
  foldType,
  flaps,
  motionMode = 'single',
  showInside,
  standingMode,
  yaw,
  pitch,
  onOrbitChange,
  zoom = 1,
  onZoomChange,
  panX = 0,
  panY = 0,
  onPanChange,
  panMode = false,
  animateTransitions = true,
  onToggleFlap,
  onFlipSheet,
  selectedPanel,
  onSelectPanel,
  editMode = false,
  compact = false,
  interactive = true,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef({ x: panX, y: panY });
  panRef.current = { x: panX, y: panY };
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;
  const onPanChangeRef = useRef(onPanChange);
  onPanChangeRef.current = onPanChange;

  const pinchRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const lastPinchAtRef = useRef<number>(0);

  const dragRef = useRef<{
    mode: 'orbit' | 'pan';
    startX: number;
    startY: number;
    startYaw: number;
    startPitch: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const clampZoom = (v: number) => Math.max(0.45, Math.min(2.5, Number(v.toFixed(3))));
  const clampPan = (v: number) => Math.max(-700, Math.min(700, v));

  // Non-passive wheel & two-finger touch listeners for smooth desktop + mobile zoom/move
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !interactive) return;

    const handleWheel = (e: WheelEvent) => {
      if (!onZoomChangeRef.current) return;
      e.preventDefault();
      // Support both trackpad pinch (ctrlKey) and normal mouse wheel zoom
      const factor = e.ctrlKey ? 0.012 : 0.0018;
      const nextZoom = clampZoom(zoomRef.current * Math.exp(-e.deltaY * factor));
      onZoomChangeRef.current(nextZoom);
    };

    const getTouchMetrics = (touches: TouchList) => {
      const a = touches[0];
      const b = touches[1];
      return {
        dist: Math.max(10, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)),
        midX: (a.clientX + b.clientX) / 2,
        midY: (a.clientY + b.clientY) / 2,
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        const m = getTouchMetrics(e.touches);
        pinchRef.current = {
          dist: m.dist,
          midX: m.midX,
          midY: m.midY,
          startZoom: zoomRef.current,
          startPanX: panRef.current.x,
          startPanY: panRef.current.y,
        };
        dragRef.current = null;
        lastPinchAtRef.current = Date.now();
        setIsDragging(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        const m = getTouchMetrics(e.touches);
        if (!pinchRef.current) {
          pinchRef.current = {
            dist: m.dist,
            midX: m.midX,
            midY: m.midY,
            startZoom: zoomRef.current,
            startPanX: panRef.current.x,
            startPanY: panRef.current.y,
          };
          dragRef.current = null;
          setIsDragging(true);
        }
        lastPinchAtRef.current = Date.now();
        if (onZoomChangeRef.current) {
          onZoomChangeRef.current(
            clampZoom(pinchRef.current.startZoom * (m.dist / pinchRef.current.dist))
          );
        }
        if (onPanChangeRef.current) {
          onPanChangeRef.current(
            clampPan(pinchRef.current.startPanX + (m.midX - pinchRef.current.midX)),
            clampPan(pinchRef.current.startPanY + (m.midY - pinchRef.current.midY))
          );
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && pinchRef.current) {
        pinchRef.current = null;
        dragRef.current = null;
        lastPinchAtRef.current = Date.now();
        setIsDragging(false);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [interactive]);

  const baseDims = useMemo(() => {
    const scale = compact ? 0.42 : 1;
    switch (foldType) {
      case 'no-fold':
        return { pw: Math.round(280 * scale), ph: Math.round(396 * scale) };
      case 'bi-fold':
        return { pw: Math.round(256 * scale), ph: Math.round(362 * scale) };
      case 'tri-fold':
      case 'z-fold':
        return { pw: Math.round(218 * scale), ph: Math.round(344 * scale) };
      case 'open-gate-fold':
        return { pw: Math.round(160 * scale), ph: Math.round(344 * scale) };
      case 'closed-gate-fold':
      case 'barrel-fold':
      case 'double-parallel-fold':
      case 'accordion-fold':
        return { pw: Math.round(182 * scale), ph: Math.round(332 * scale) };
      case 'half-and-half-fold':
        return { pw: Math.round(220 * scale), ph: Math.round(180 * scale) };
      case 'half-and-trifold':
        return { pw: Math.round(210 * scale), ph: Math.round(340 * scale) };
      default:
        return { pw: Math.round(218 * scale), ph: Math.round(344 * scale) };
    }
  }, [foldType, compact]);

  // Inertial rAF zoom interpolation (buttery 60–120fps on wheel/buttons/reset;
  // stays locked 1:1 during active two-finger mobile pinch).
  const [smoothZoom, setSmoothZoom] = useState<number>(zoom);
  const smoothZoomRef = useRef<number>(zoom);
  const zoomRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (compact) return;
    if (pinchRef.current) {
      if (zoomRafRef.current !== null) {
        cancelAnimationFrame(zoomRafRef.current);
        zoomRafRef.current = null;
      }
      smoothZoomRef.current = zoom;
      setSmoothZoom(zoom);
      return;
    }
    if (Math.abs(zoom - smoothZoomRef.current) < 0.002) {
      smoothZoomRef.current = zoom;
      setSmoothZoom(zoom);
      return;
    }
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const alpha = 1 - Math.exp(-13 * dt);
      const next = smoothZoomRef.current + (zoom - smoothZoomRef.current) * alpha;
      if (Math.abs(zoom - next) < 0.0015) {
        smoothZoomRef.current = zoom;
        setSmoothZoom(zoom);
        zoomRafRef.current = null;
        return;
      }
      smoothZoomRef.current = next;
      setSmoothZoom(next);
      zoomRafRef.current = requestAnimationFrame(tick);
    };
    if (zoomRafRef.current !== null) cancelAnimationFrame(zoomRafRef.current);
    zoomRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (zoomRafRef.current !== null) {
        cancelAnimationFrame(zoomRafRef.current);
        zoomRafRef.current = null;
      }
    };
  }, [zoom, compact]);

  // Scale actual 3D geometry & face layouts instead of GPU-scaling the gimbal
  // so Chromium/Safari/Firefox rasterize text & WebP photos sharply at every zoom.
  const renderZoom = compact ? 1 : smoothZoom;
  const dims = useMemo(
    () => ({
      pw: baseDims.pw * renderZoom,
      ph: baseDims.ph * renderZoom,
    }),
    [baseDims.pw, baseDims.ph, renderZoom]
  );
  const leafZoomValue = useMemo(
    () => ({ zoom: renderZoom, baseW: baseDims.pw, baseH: baseDims.ph }),
    [renderZoom, baseDims.pw, baseDims.ph]
  );

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const f0 = clamp01(flaps.f0);
  const f1 = clamp01(flaps.f1);
  const f2 = clamp01(flaps.f2);
  const avgFold = (f0 + f1 + f2) / 3;

  // Real physical sheet stacking clearance (faces occupy ±FACE_Z; scaled with zoom
  // so stacked separation matches rendered panel dimensions cleanly).
  const FACE_Z = (compact ? 0.45 : 0.55) * renderZoom;
  const STACK = (compact ? 3.4 : 6.0) * renderZoom;

  const shade = (angleDeg: number) =>
    Math.min(0.42, Math.abs(Math.sin((angleDeg * Math.PI) / 180)) * 0.34);

  // Per-hinge silky weighted deceleration curve so outer sheets glide cleanly past inner sheets
  const hingeStyle = (delayMs = 0, durationMs = 660): string => {
    if (!animateTransitions || isDragging || motionMode === 'scrub') return 'none';
    const smoothDur = Math.round(durationMs * 1.18);
    return `transform ${smoothDur}ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`;
  };

  /**
   * Computes staggered delays (ms) for each flap depending on open vs close direction.
   * Passing order arrays like ['f0', 'f1', 'f2'] where index 0 is outermost flap:
   * - Opening: index 0 opens FIRST (0ms), inner flaps follow.
   * - Closing: inner flaps tuck FIRST (0ms), index 0 closes LAST.
   */
  const getDelays = (outerToInner: ('f0' | 'f1' | 'f2')[], stepMs = 240) => {
    const delays: Record<'f0' | 'f1' | 'f2', number> = { f0: 0, f1: 0, f2: 0 };
    if (motionMode === 'scrub' || !animateTransitions) return delays;
    const sequence =
      motionMode === 'close' ? [...outerToInner].reverse() : outerToInner;
    sequence.forEach((key, idx) => {
      delays[key] = idx * stepMs;
    });
    return delays;
  };

  // Suppress click activation when the user just finished dragging or pinching
  const handlePanelActivate =
    (action: () => void) =>
    (side: 'outside' | 'inside', idx: number) => {
      if (dragRef.current?.moved || Date.now() - lastPinchAtRef.current < 260) return;
      if (editMode && onSelectPanel) {
        onSelectPanel(side, idx);
        return;
      }
      action();
    };

  const out = brochure.outsidePanels;
  const ins = brochure.insidePanels;

  const baseFlipY = showInside ? 180 : 0;
  const baseTiltX = standingMode ? -6 : 44;
  const totalRotX = baseTiltX + pitch;
  const totalRotY = baseFlipY + yaw;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (pinchRef.current) return;

    const shouldPan = panMode || e.button === 1 || e.button === 2 || e.shiftKey;
    dragRef.current = {
      mode: shouldPan ? 'pan' : 'orbit',
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yaw,
      startPitch: pitch,
      startPanX: panX,
      startPanY: panY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pinchRef.current || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      dragRef.current.moved = true;
      setIsDragging(true);
    }
    if (!dragRef.current.moved) return;

    if (dragRef.current.mode === 'pan') {
      onPanChange?.(
        clampPan(dragRef.current.startPanX + dx),
        clampPan(dragRef.current.startPanY + dy)
      );
      return;
    }

    const nextYaw = Math.max(-165, Math.min(165, dragRef.current.startYaw + dx * 0.45));
    const nextPitch = Math.max(-45, Math.min(55, dragRef.current.startPitch - dy * 0.35));
    onOrbitChange(nextYaw, nextPitch);
  };

  const handlePointerUp = () => {
    if (pinchRef.current) return;
    setIsDragging(false);
    const wasMoved = dragRef.current?.moved;
    if (wasMoved) {
      window.setTimeout(() => {
        dragRef.current = null;
      }, 20);
    } else {
      dragRef.current = null;
    }
  };

  const { pw, ph } = dims;

  const renderAssembly = () => {
    // 1. NO FOLD (single sheet; click flips Front ↔ Back)
    if (foldType === 'no-fold') {
      return (
        <div
          className="relative"
          style={{ width: pw, height: ph, transformStyle: 'preserve-3d' }}
        >
          <DoubleSidedLeaf
            outside={safePanel(out, 0)}
            inside={safePanel(ins, 0)}
            outsideIdx={0}
            insideIdx={0}
            shadeOut={0}
            shadeIn={0}
            faceOffset={FACE_Z}
            selectedPanel={selectedPanel}
            hintLabel={editMode ? 'Click to edit' : 'Click to flip card'}
            onActivate={
              interactive ? handlePanelActivate(() => onFlipSheet?.()) : undefined
            }
            compact={compact}
          />
        </div>
      );
    }

    // 2. BI FOLD (P0 base at z=0, P1 folds cleanly over P0 at z=+STACK)
    if (foldType === 'bi-fold') {
      const rightAngle = -f0 * 178.5;
      const shiftX = f0 * (pw * 0.5);
      const trans = hingeStyle(0, 680);
      return (
        <div
          className="relative"
          style={{
            width: pw * 2,
            height: ph,
            transformStyle: 'preserve-3d',
            transform: `translateX(${shiftX}px)`,
            transition: trans,
          }}
        >
          <div
            className="absolute left-0 top-0"
            style={{ width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 0)}
              inside={safePanel(ins, 0)}
              outsideIdx={0}
              insideIdx={0}
              shadeOut={f0 * 0.08}
              shadeIn={f0 * 0.14}
              faceOffset={FACE_Z}
              creaseEdge="right"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to open / close booklet'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
          </div>
          <div
            className="absolute top-0"
            style={{
              left: pw,
              width: pw,
              height: ph,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f0 * STACK}px) rotateY(${rightAngle}deg)`,
              transition: trans,
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={shade(rightAngle)}
              shadeIn={shade(rightAngle) * 0.9}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip cover open / closed'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
          </div>
        </div>
      );
    }

    // 3. TRI FOLD (P1 center z=0 → P2 inner right [+6..+9.8] → P0 outer left [+15..+24.5])
    if (foldType === 'tri-fold') {
      const delays = getDelays(['f0', 'f1'], 260);
      const leftAngle = f0 * 177.5;
      const rightAngle = -f1 * 179;
      return (
        <div
          className="relative"
          style={{ width: pw * 3, height: ph, transformStyle: 'preserve-3d' }}
        >
          <div
            className="absolute top-0"
            style={{ left: pw, width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={avgFold * 0.1}
              shadeIn={f1 * 0.12 + f0 * 0.08}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to open next flap'}
              onActivate={
                interactive
                  ? handlePanelActivate(() => {
                      if (f0 > 0.5) onToggleFlap?.('f0');
                      else onToggleFlap?.('f1');
                    })
                  : undefined
              }
              compact={compact}
            />
          </div>
          {/* Outer left cover — wraps cleanly ABOVE inner right flap */}
          <div
            className="absolute top-0"
            style={{
              left: 0,
              width: pw,
              height: ph,
              transformOrigin: 'right center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f0 * STACK * 2.5}px) rotateY(${leftAngle}deg)`,
              transition: hingeStyle(delays.f0, 660),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 0)}
              inside={safePanel(ins, 0)}
              outsideIdx={0}
              insideIdx={0}
              shadeOut={shade(leftAngle) * 0.85}
              shadeIn={shade(leftAngle)}
              faceOffset={FACE_Z}
              creaseEdge="right"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip left cover'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
          </div>
          {/* Inner right tucked flap — sits cleanly between center & outer cover */}
          <div
            className="absolute top-0"
            style={{
              left: pw * 2,
              width: pw,
              height: ph,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f1 * STACK}px) rotateY(${rightAngle}deg)`,
              transition: hingeStyle(delays.f1, 640),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 2)}
              inside={safePanel(ins, 2)}
              outsideIdx={2}
              insideIdx={2}
              shadeOut={shade(rightAngle)}
              shadeIn={shade(rightAngle) * 0.85 + f0 * 0.08}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f1}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip inner flap'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
              compact={compact}
            />
          </div>
        </div>
      );
    }

    // 4. Z FOLD (P2 back [-15.5..-6] → P1 center [0] → P0 front [+6..+15.5])
    if (foldType === 'z-fold') {
      const delays = getDelays(['f0', 'f1'], 120);
      const leftAngle = f0 * 177.5;
      const rightAngle = f1 * 177.5;
      return (
        <div
          className="relative"
          style={{ width: pw * 3, height: ph, transformStyle: 'preserve-3d' }}
        >
          <div
            className="absolute top-0"
            style={{ left: pw, width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={f1 * 0.08}
              shadeIn={f0 * 0.1}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip wing'}
              onActivate={
                interactive
                  ? handlePanelActivate(() => {
                      if (f0 > 0.5) onToggleFlap?.('f0');
                      else onToggleFlap?.('f1');
                    })
                  : undefined
              }
              compact={compact}
            />
          </div>
          {/* Left wing folds forward (+Z) in front of center */}
          <div
            className="absolute top-0"
            style={{
              left: 0,
              width: pw,
              height: ph,
              transformOrigin: 'right center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f0 * STACK}px) rotateY(${leftAngle}deg)`,
              transition: hingeStyle(delays.f0, 640),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 0)}
              inside={safePanel(ins, 0)}
              outsideIdx={0}
              insideIdx={0}
              shadeOut={shade(leftAngle) * 0.75}
              shadeIn={shade(leftAngle)}
              faceOffset={FACE_Z}
              creaseEdge="right"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip left wing'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
          </div>
          {/* Right wing folds backward (-Z) cleanly behind center */}
          <div
            className="absolute top-0"
            style={{
              left: pw * 2,
              width: pw,
              height: ph,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${-f1 * STACK}px) rotateY(${rightAngle}deg)`,
              transition: hingeStyle(delays.f1, 640),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 2)}
              inside={safePanel(ins, 2)}
              outsideIdx={2}
              insideIdx={2}
              shadeOut={shade(rightAngle)}
              shadeIn={shade(rightAngle) * 0.75}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f1}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip right wing'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
              compact={compact}
            />
          </div>
        </div>
      );
    }

    // 5. OPEN GATE FOLD (two co-planar doors with 2px center seam clearance above P1)
    if (foldType === 'open-gate-fold') {
      const delays = getDelays(['f0', 'f1'], 90);
      const baseCenterW = Math.round(baseDims.pw * 1.9);
      const baseWingW = Math.round(baseCenterW / 2);
      const baseSeam = compact ? 1 : 2;
      const baseDoorW = Math.max(20, baseWingW - baseSeam);
      const centerW = baseCenterW * renderZoom;
      const wingW = baseWingW * renderZoom;
      const seam = baseSeam * renderZoom;
      const doorW = baseDoorW * renderZoom;
      const leftDoor = f0 * 178;
      const rightDoor = -f1 * 178;
      return (
        <div
          className="relative"
          style={{ width: centerW + wingW * 2, height: ph, transformStyle: 'preserve-3d' }}
        >
          <div
            className="absolute top-0"
            style={{ left: wingW, width: centerW, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={avgFold * 0.14}
              shadeIn={avgFold * 0.12}
              faceOffset={FACE_Z}
              baseWidth={baseCenterW}
              baseHeight={baseDims.ph}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to close gate doors'}
              onActivate={
                interactive
                  ? handlePanelActivate(() => {
                      if (f0 > 0.5) onToggleFlap?.('f0');
                      else onToggleFlap?.('f1');
                    })
                  : undefined
              }
              compact={compact}
            />
          </div>
          {/* Left door */}
          <div
            className="absolute top-0"
            style={{
              left: seam,
              width: doorW,
              height: ph,
              transformOrigin: 'right center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f0 * STACK}px) rotateY(${leftDoor}deg)`,
              transition: hingeStyle(delays.f0, 650),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 0)}
              inside={safePanel(ins, 0)}
              outsideIdx={0}
              insideIdx={0}
              shadeOut={shade(leftDoor)}
              shadeIn={shade(leftDoor) * 0.85}
              faceOffset={FACE_Z}
              baseWidth={baseDoorW}
              baseHeight={baseDims.ph}
              creaseEdge="right"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to swing left gate door'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
          </div>
          {/* Right door */}
          <div
            className="absolute top-0"
            style={{
              left: wingW + centerW,
              width: doorW,
              height: ph,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f1 * STACK}px) rotateY(${rightDoor}deg)`,
              transition: hingeStyle(delays.f1, 650),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 2)}
              inside={safePanel(ins, 2)}
              outsideIdx={2}
              insideIdx={2}
              shadeOut={shade(rightDoor)}
              shadeIn={shade(rightDoor) * 0.85}
              faceOffset={FACE_Z}
              baseWidth={baseDoorW}
              baseHeight={baseDims.ph}
              creaseEdge="left"
              creaseStrength={f1}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to swing right gate door'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
              compact={compact}
            />
          </div>
        </div>
      );
    }

    // 6. CLOSED GATE FOLD (monotonic world-Z: P1 [0] → P0 [+6..+9.2] → P3 [+16.1..+22.4] → P2 [+26.4..+29.6])
    if (foldType === 'closed-gate-fold') {
      const delays = getDelays(['f0', 'f1', 'f2'], 200);
      const spineAngle = -f0 * 179;
      const gateLeft = f1 * 179;
      const gateRight = -f2 * 179;
      return (
        <div
          className="relative"
          style={{
            width: pw * 4,
            height: ph,
            transformStyle: 'preserve-3d',
            transform: `translateX(${f0 * pw * 0.5}px)`,
            transition: hingeStyle(delays.f0, 680),
          }}
        >
          {/* Left-center base panel (P1 at world z = 0) */}
          <div
            className="absolute top-0"
            style={{ left: pw, width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={f1 * 0.08}
              shadeIn={f0 * 0.08 + f1 * 0.08}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f1}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to fold center spine'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
            {/* Left inner gate (P0) folded cleanly onto P1 at +STACK */}
            <div
              className="absolute top-0"
              style={{
                left: -pw,
                width: pw,
                height: ph,
                transformOrigin: 'right center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f1 * STACK}px) rotateY(${gateLeft}deg)`,
                transition: hingeStyle(delays.f1, 620),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 0)}
                inside={safePanel(ins, 0)}
                outsideIdx={0}
                insideIdx={0}
                shadeOut={shade(gateLeft)}
                shadeIn={shade(gateLeft) * 0.85}
                faceOffset={FACE_Z}
                creaseEdge="right"
                creaseStrength={f1}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to swing left gate'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
                compact={compact}
              />
            </div>
          </div>

          {/* Right-center spine cover (P2) closes book-style above P0 & P3 */}
          <div
            className="absolute top-0"
            style={{
              left: pw * 2,
              width: pw,
              height: ph,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f0 * STACK * 4.4}px) rotateY(${spineAngle}deg)`,
              transition: hingeStyle(delays.f0, 680),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 2)}
              inside={safePanel(ins, 2)}
              outsideIdx={2}
              insideIdx={2}
              shadeOut={shade(spineAngle)}
              shadeIn={shade(spineAngle) * 0.9}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip spine open / closed'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
            {/* Right inner gate (P3) tucked onto P2's inside face */}
            <div
              className="absolute top-0"
              style={{
                left: pw,
                width: pw,
                height: ph,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f2 * STACK * 1.2}px) rotateY(${gateRight}deg)`,
                transition: hingeStyle(delays.f2, 620),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 3)}
                inside={safePanel(ins, 3)}
                outsideIdx={3}
                insideIdx={3}
                shadeOut={shade(gateRight)}
                shadeIn={shade(gateRight) * 0.85}
                faceOffset={FACE_Z}
                creaseEdge="left"
                creaseStrength={f2}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to swing right gate'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f2')) : undefined}
                compact={compact}
              />
            </div>
          </div>
        </div>
      );
    }

    // 7. ACCORDION FOLD (exact monotonic zig-zag stack: P0 [0] → P1 [+6..+10.8] → P2 [+17.4] → P3 [+23.4..+28.1])
    if (foldType === 'accordion-fold') {
      const delays = getDelays(['f2', 'f1', 'f0'], 160);
      // In CSS right-handed axes, negative Ry on a right-edge child swings FORWARD (+Z)
      const a1 = -f0 * 178.5;
      const a2 = f1 * 178.5;
      const a3 = -f2 * 178.5;
      return (
        <div
          className="relative"
          style={{
            width: pw * 4,
            height: ph,
            transformStyle: 'preserve-3d',
            transform: `translateX(${avgFold * pw * 1.45}px)`,
            transition: hingeStyle(0, 680),
          }}
        >
          <div
            className="absolute left-0 top-0"
            style={{ width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 0)}
              inside={safePanel(ins, 0)}
              outsideIdx={0}
              insideIdx={0}
              shadeOut={f0 * 0.04}
              shadeIn={f0 * 0.12}
              faceOffset={FACE_Z}
              creaseEdge="right"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to fold / unfold crease 1'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
            <div
              className="absolute top-0"
              style={{
                left: pw,
                width: pw,
                height: ph,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f0 * STACK}px) rotateY(${a1}deg)`,
                transition: hingeStyle(delays.f0, 640),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 1)}
                inside={safePanel(ins, 1)}
                outsideIdx={1}
                insideIdx={1}
                shadeOut={shade(a1) * 0.9}
                shadeIn={shade(a1) * 0.7}
                faceOffset={FACE_Z}
                creaseEdge="left"
                creaseStrength={f0}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to flip panel 2'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
                compact={compact}
              />
              {/* After P1 rotates -178.5°, local +Z flips to world -Z → translateZ(-STACK*1.1) steps forward in world +Z! */}
              <div
                className="absolute top-0"
                style={{
                  left: pw,
                  width: pw,
                  height: ph,
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  transform: `translateZ(${-f1 * STACK * 1.1}px) rotateY(${a2}deg)`,
                  transition: hingeStyle(delays.f1, 640),
                }}
              >
                <DoubleSidedLeaf
                  outside={safePanel(out, 2)}
                  inside={safePanel(ins, 2)}
                  outsideIdx={2}
                  insideIdx={2}
                  shadeOut={shade(a2) * 0.7}
                  shadeIn={shade(a2) * 0.95}
                  faceOffset={FACE_Z}
                  creaseEdge="left"
                  creaseStrength={f1}
                  selectedPanel={selectedPanel}
                  hintLabel={editMode ? 'Click to edit' : 'Click to flip panel 3'}
                  onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
                  compact={compact}
                />
                {/* After P2 rotates +178.5°, local +Z points back to world +Z */}
                <div
                  className="absolute top-0"
                  style={{
                    left: pw,
                    width: pw,
                    height: ph,
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                    transform: `translateZ(${f2 * STACK}px) rotateY(${a3}deg)`,
                    transition: hingeStyle(delays.f2, 640),
                  }}
                >
                  <DoubleSidedLeaf
                    outside={safePanel(out, 3)}
                    inside={safePanel(ins, 3)}
                    outsideIdx={3}
                    insideIdx={3}
                    shadeOut={shade(a3) * 0.9}
                    shadeIn={shade(a3) * 0.75}
                    faceOffset={FACE_Z}
                    creaseEdge="left"
                    creaseStrength={f2}
                    selectedPanel={selectedPanel}
                    hintLabel={editMode ? 'Click to edit' : 'Click to flip panel 4'}
                    onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f2')) : undefined}
                    compact={compact}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 8. BARREL FOLD (exact rolling spiral stack: P0 [0] → P2 [+5.8..+12.2] → P3 [+17.8..+27.3] → P1 [+31.2..+34.4])
    if (foldType === 'barrel-fold') {
      const delays = getDelays(['f0', 'f1', 'f2'], 220);
      const b1 = -f0 * 179;
      const b2 = -f1 * 179;
      const b3 = -f2 * 179;
      return (
        <div
          className="relative"
          style={{
            width: pw * 4,
            height: ph,
            transformStyle: 'preserve-3d',
            transform: `translateX(${avgFold * pw * 1.4}px)`,
            transition: hingeStyle(0, 680),
          }}
        >
          {/* Base panel (P0) */}
          <div
            className="absolute left-0 top-0"
            style={{ width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 0)}
              inside={safePanel(ins, 0)}
              outsideIdx={0}
              insideIdx={0}
              shadeOut={avgFold * 0.06}
              shadeIn={avgFold * 0.12}
              faceOffset={FACE_Z}
              creaseEdge="right"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to unroll crease 1'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
            {/* P1 wraps outermost cleanly over the rolled core */}
            <div
              className="absolute top-0"
              style={{
                left: pw,
                width: pw,
                height: ph,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f0 * STACK * 5.2}px) rotateY(${b1}deg)`,
                transition: hingeStyle(delays.f0, 660),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 1)}
                inside={safePanel(ins, 1)}
                outsideIdx={1}
                insideIdx={1}
                shadeOut={shade(b1)}
                shadeIn={shade(b1) * 0.8}
                faceOffset={FACE_Z}
                creaseEdge="left"
                creaseStrength={f0}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to roll panel 2'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
                compact={compact}
              />
              {/* P2 rolls cleanly inward beneath P1 (works both when f0=0 and f0=1!) */}
              <div
                className="absolute top-0"
                style={{
                  left: pw,
                  width: pw,
                  height: ph,
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  transform: `translateZ(${f1 * STACK * 3.7}px) rotateY(${b2}deg)`,
                  transition: hingeStyle(delays.f1, 640),
                }}
              >
                <DoubleSidedLeaf
                  outside={safePanel(out, 2)}
                  inside={safePanel(ins, 2)}
                  outsideIdx={2}
                  insideIdx={2}
                  shadeOut={shade(b2) * 0.9}
                  shadeIn={shade(b2)}
                  faceOffset={FACE_Z}
                  creaseEdge="left"
                  creaseStrength={f1}
                  selectedPanel={selectedPanel}
                  hintLabel={editMode ? 'Click to edit' : 'Click to roll panel 3'}
                  onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
                  compact={compact}
                />
                {/* P3 tucks into the core strictly between P2 and P1 */}
                <div
                  className="absolute top-0"
                  style={{
                    left: pw,
                    width: pw,
                    height: ph,
                    transformOrigin: 'left center',
                    transformStyle: 'preserve-3d',
                    transform: `translateZ(${f2 * STACK * 2.0}px) rotateY(${b3}deg)`,
                    transition: hingeStyle(delays.f2, 620),
                  }}
                >
                  <DoubleSidedLeaf
                    outside={safePanel(out, 3)}
                    inside={safePanel(ins, 3)}
                    outsideIdx={3}
                    insideIdx={3}
                    shadeOut={shade(b3)}
                    shadeIn={shade(b3) * 0.75}
                    faceOffset={FACE_Z}
                    creaseEdge="left"
                    creaseStrength={f2}
                    selectedPanel={selectedPanel}
                    hintLabel={editMode ? 'Click to edit' : 'Click to roll panel 4'}
                    onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f2')) : undefined}
                    compact={compact}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 9. DOUBLE PARALLEL FOLD (monotonic parallel stack: P0 [-9.2..-6] → P1 [0] → P3 [+5.8..+12.2] → P2 [+15..+18.2])
    if (foldType === 'double-parallel-fold') {
      const delays = getDelays(['f0', 'f2', 'f1'], 180);
      const outerFold = -f0 * 179;
      const innerA = -f1 * 179;
      const innerB = -f2 * 179;
      return (
        <div
          className="relative"
          style={{
            width: pw * 4,
            height: ph,
            transformStyle: 'preserve-3d',
            transform: `translateX(${f0 * pw * 0.55}px)`,
            transition: hingeStyle(delays.f0, 680),
          }}
        >
          {/* Base panel (P1 at z = 0) */}
          <div
            className="absolute top-0"
            style={{ left: pw, width: pw, height: ph, transformStyle: 'preserve-3d' }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={f1 * 0.08}
              shadeIn={f0 * 0.08}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f1}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to fold center spine'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
            {/* P0 folds cleanly BEHIND P1 */}
            <div
              className="absolute top-0"
              style={{
                left: -pw,
                width: pw,
                height: ph,
                transformOrigin: 'right center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${-f1 * STACK}px) rotateY(${innerA}deg)`,
                transition: hingeStyle(delays.f1, 630),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 0)}
                inside={safePanel(ins, 0)}
                outsideIdx={0}
                insideIdx={0}
                shadeOut={shade(innerA)}
                shadeIn={shade(innerA) * 0.9}
                faceOffset={FACE_Z}
                creaseEdge="right"
                creaseStrength={f1}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to flip left flap'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
                compact={compact}
              />
            </div>
          </div>
          {/* P2 folds IN FRONT of P1, carrying tucked P3 safely between them */}
          <div
            className="absolute top-0"
            style={{
              left: pw * 2,
              width: pw,
              height: ph,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f0 * STACK * 2.5}px) rotateY(${outerFold}deg)`,
              transition: hingeStyle(delays.f0, 680),
            }}
          >
            <DoubleSidedLeaf
              outside={safePanel(out, 2)}
              inside={safePanel(ins, 2)}
              outsideIdx={2}
              insideIdx={2}
              shadeOut={shade(outerFold)}
              shadeIn={shade(outerFold) * 0.85}
              faceOffset={FACE_Z}
              creaseEdge="left"
              creaseStrength={f0}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip center fold'}
              onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
              compact={compact}
            />
            <div
              className="absolute top-0"
              style={{
                left: pw,
                width: pw,
                height: ph,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f2 * STACK}px) rotateY(${innerB}deg)`,
                transition: hingeStyle(delays.f2, 630),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 3)}
                inside={safePanel(ins, 3)}
                outsideIdx={3}
                insideIdx={3}
                shadeOut={shade(innerB) * 0.9}
                shadeIn={shade(innerB)}
                faceOffset={FACE_Z}
                creaseEdge="left"
                creaseStrength={f2}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to flip right flap'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f2')) : undefined}
                compact={compact}
              />
            </div>
          </div>
        </div>
      );
    }

    // 10. HALF AND HALF / RIGHT ANGLE FOLD (P3 [-26..-22] → P2 [-16..-13] → P0 [0] → P1 [+6..+10])
    if (foldType === 'half-and-half-fold') {
      const delays = getDelays(['f1', 'f0'], 260);
      const vertAngle = -f0 * 179;
      const horizAngle = -f1 * 179;
      return (
        <div
          className="relative"
          style={{
            width: pw * 2,
            height: ph * 2,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Top half */}
          <div
            className="absolute top-0 left-0"
            style={{ width: pw * 2, height: ph, transformStyle: 'preserve-3d' }}
          >
            <div
              className="absolute left-0 top-0"
              style={{ width: pw, height: ph, transformStyle: 'preserve-3d' }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 0)}
                inside={safePanel(ins, 0)}
                outsideIdx={0}
                insideIdx={0}
                shadeOut={f0 * 0.06}
                shadeIn={f1 * 0.12}
                faceOffset={FACE_Z}
                creaseEdge="right"
                creaseStrength={f0}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to fold vertically'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
                compact={compact}
              />
            </div>
            <div
              className="absolute top-0"
              style={{
                left: pw,
                width: pw,
                height: ph,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f0 * STACK}px) rotateY(${vertAngle}deg)`,
                transition: hingeStyle(delays.f0, 640),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 1)}
                inside={safePanel(ins, 1)}
                outsideIdx={1}
                insideIdx={1}
                shadeOut={shade(vertAngle)}
                shadeIn={shade(vertAngle) * 0.9}
                faceOffset={FACE_Z}
                creaseEdge="left"
                creaseStrength={f0}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to flip right half'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
                compact={compact}
              />
            </div>
          </div>

          {/* Bottom half folds cleanly BEHIND top half (translateZ negative BEFORE rotateX negative!) */}
          <div
            className="absolute left-0"
            style={{
              top: ph,
              width: pw * 2,
              height: ph,
              transformOrigin: 'top center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${-f1 * STACK * 2.2}px) rotateX(${horizAngle}deg)`,
              transition: hingeStyle(delays.f1, 680),
            }}
          >
            <div
              className="absolute left-0 top-0"
              style={{ width: pw, height: ph, transformStyle: 'preserve-3d' }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 2)}
                inside={safePanel(ins, 2)}
                outsideIdx={2}
                insideIdx={2}
                shadeOut={shade(horizAngle)}
                shadeIn={shade(horizAngle) * 0.9}
                faceOffset={FACE_Z}
                creaseEdge="top"
                creaseStrength={f1}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to flip bottom half'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
                compact={compact}
              />
            </div>
            <div
              className="absolute top-0"
              style={{
                left: pw,
                width: pw,
                height: ph,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${f0 * STACK}px) rotateY(${vertAngle}deg)`,
                transition: hingeStyle(delays.f0, 640),
              }}
            >
              <DoubleSidedLeaf
                outside={safePanel(out, 3)}
                inside={safePanel(ins, 3)}
                outsideIdx={3}
                insideIdx={3}
                shadeOut={shade(vertAngle) * 0.9}
                shadeIn={shade(horizAngle) * 0.8}
                faceOffset={FACE_Z}
                creaseEdge="left"
                creaseStrength={f0}
                selectedPanel={selectedPanel}
                hintLabel={editMode ? 'Click to edit' : 'Click to flip bottom corner'}
                onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
                compact={compact}
              />
            </div>
          </div>
        </div>
      );
    }

    // 11. HALF AND TRIFOLD (P1 [0] → bottom pocket [+6..+8] → right wing [+13.2..+16.9] → left cover [+22.8..+30.1])
    const delays = getDelays(['f0', 'f1', 'f2'], 220);
    const triLeft = f0 * 178;
    const triRight = -f1 * 179;
    const flapAngle = f2 * 179;
    const baseTopH = Math.round(baseDims.ph * 0.66);
    const baseBotH = baseDims.ph - baseTopH;
    const topH = baseTopH * renderZoom;
    const botH = baseBotH * renderZoom;

    return (
      <div
        className="relative"
        style={{ width: pw * 3, height: ph, transformStyle: 'preserve-3d' }}
      >
        <div
          className="absolute top-0"
          style={{ left: pw, width: pw, height: ph, transformStyle: 'preserve-3d' }}
        >
          <div style={{ width: pw, height: topH, transformStyle: 'preserve-3d' }}>
            <DoubleSidedLeaf
              outside={safePanel(out, 1)}
              inside={safePanel(ins, 1)}
              outsideIdx={1}
              insideIdx={1}
              shadeOut={avgFold * 0.08}
              shadeIn={f2 * 0.1 + f1 * 0.08}
              faceOffset={FACE_Z}
              baseWidth={baseDims.pw}
              baseHeight={baseTopH}
              selectedPanel={selectedPanel}
              hintLabel={editMode ? 'Click to edit' : 'Click to flip next wing'}
              onActivate={
                interactive
                  ? handlePanelActivate(() => {
                      if (f0 > 0.5) onToggleFlap?.('f0');
                      else if (f1 > 0.5) onToggleFlap?.('f1');
                      else onToggleFlap?.('f2');
                    })
                  : undefined
              }
              compact={compact}
            />
          </div>
          {/* Bottom pocket folds UP cleanly in front of P1 (translateZ BEFORE rotateX!) */}
          <div
            onClick={
              interactive && !editMode
                ? (e) => {
                    e.stopPropagation();
                    if (!dragRef.current?.moved) onToggleFlap?.('f2');
                  }
                : undefined
            }
            style={{
              width: pw,
              height: botH,
              transformOrigin: 'top center',
              transformStyle: 'preserve-3d',
              transform: `translateZ(${f2 * STACK}px) rotateX(${flapAngle}deg)`,
              transition: hingeStyle(delays.f2, 600),
              backgroundColor: brochure.primaryAccent,
              color: '#0f172a',
              fontSize: `${Math.round(9 * renderZoom * 10) / 10}px`,
            }}
            className={`w-full h-full border border-slate-900/15 flex items-center justify-center font-bold tracking-[0.2em] uppercase ${
              interactive && !editMode ? 'cursor-pointer' : ''
            }`}
            title={!compact ? 'Click to flip bottom pocket' : undefined}
          >
            Fold-Up Pocket
          </div>
        </div>

        {/* Left outer cover — wraps cleanly above pocket & right wing */}
        <div
          className="absolute top-0"
          style={{
            left: 0,
            width: pw,
            height: topH,
            transformOrigin: 'right center',
            transformStyle: 'preserve-3d',
            transform: `translateZ(${f0 * STACK * 3.8}px) rotateY(${triLeft}deg)`,
            transition: hingeStyle(delays.f0, 660),
          }}
        >
          <DoubleSidedLeaf
            outside={safePanel(out, 0)}
            inside={safePanel(ins, 0)}
            outsideIdx={0}
            insideIdx={0}
            shadeOut={shade(triLeft)}
            shadeIn={shade(triLeft) * 0.85}
            faceOffset={FACE_Z}
            baseWidth={baseDims.pw}
            baseHeight={baseTopH}
            creaseEdge="right"
            creaseStrength={f0}
            selectedPanel={selectedPanel}
            hintLabel={editMode ? 'Click to edit' : 'Click to flip left wing'}
            onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f0')) : undefined}
            compact={compact}
          />
        </div>

        {/* Right inner wing — clears folded bottom pocket */}
        <div
          className="absolute top-0"
          style={{
            left: pw * 2,
            width: pw,
            height: topH,
            transformOrigin: 'left center',
            transformStyle: 'preserve-3d',
            transform: `translateZ(${f1 * STACK * 2.2}px) rotateY(${triRight}deg)`,
            transition: hingeStyle(delays.f1, 630),
          }}
        >
          <DoubleSidedLeaf
            outside={safePanel(out, 2)}
            inside={safePanel(ins, 2)}
            outsideIdx={2}
            insideIdx={2}
            shadeOut={shade(triRight)}
            shadeIn={shade(triRight) * 0.85}
            faceOffset={FACE_Z}
            baseWidth={baseDims.pw}
            baseHeight={baseTopH}
            creaseEdge="left"
            creaseStrength={f1}
            selectedPanel={selectedPanel}
            hintLabel={editMode ? 'Click to edit' : 'Click to flip right wing'}
            onActivate={interactive ? handlePanelActivate(() => onToggleFlap?.('f1')) : undefined}
            compact={compact}
          />
        </div>
      </div>
    );
  };

  const roundedPanX = Math.round(panX);
  const roundedPanY = Math.round(panY);
  const effectivePerspective = compact ? 1200 : Math.round(2200 * Math.max(1, renderZoom));

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onContextMenu={interactive ? (e) => e.preventDefault() : undefined}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
        interactive
          ? isDragging
            ? 'cursor-grabbing'
            : panMode
            ? 'cursor-move'
            : 'cursor-grab'
          : ''
      }`}
      style={{
        perspective: `${effectivePerspective}px`,
        touchAction: 'none',
      }}
    >
      {/* Realistic Soft Studio Floor Shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 bottom-[10%] rounded-[50%] ${
          isDragging ? '' : 'transition-all duration-300'
        }`}
        style={{
          width: compact ? '68%' : `${Math.max(260, Math.min(720, (1 - avgFold * 0.5) * 680 * renderZoom))}px`,
          height: compact ? '18px' : standingMode ? `${Math.round(44 * Math.min(1.5, renderZoom))}px` : `${Math.round(64 * Math.min(1.5, renderZoom))}px`,
          transform: `translateX(calc(-50% + ${roundedPanX}px)) translateY(${Math.round(roundedPanY * 0.35)}px)`,
          background:
            'radial-gradient(ellipse at center, rgba(15,23,32,0.28) 0%, rgba(15,23,32,0.08) 48%, transparent 74%)',
          filter: compact ? 'blur(8px)' : 'blur(16px)',
          opacity: standingMode ? 0.92 : 0.65,
        }}
      />

      {/* 3D Camera Gimbal — NO scale() or will-change lock so text & images stay razor-sharp */}
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: `translate(${roundedPanX}px, ${roundedPanY}px) rotateX(${totalRotX}deg) rotateY(${totalRotY}deg)`,
          transition: isDragging ? 'none' : 'transform 460ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <LeafZoomContext.Provider value={leafZoomValue}>
          {renderAssembly()}
        </LeafZoomContext.Provider>
      </div>
    </div>
  );
};
