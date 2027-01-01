import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  FlipHorizontal2,
  Image as ImageIcon,
  Layers,
  Minimize2,
  Move,
  Palette,
  PenLine,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BrochureFoldType,
  BrochurePanelContent,
  BrochurePanelStyle,
  BrochurePreset,
} from '../types/brochure';
import { BROCHURE_FOLD_MAP, BROCHURE_FOLD_SPECS } from '../constants/brochureFolds';
import { ALL_BROCHURE_PRESETS, BROCHURE_STOCK_IMAGES } from '../constants/brochurePresets';
import { FoldDiagramIcon } from './FoldDiagramIcon';
import { Brochure3DStage, BrochureFlapStates, BrochureMotionMode } from './Brochure3DStage';
import { exportBrochureToStandaloneHtml } from '../utils/exportBrochureHtml';
import { playPageTurnSound } from '../utils/audio';

function getFlapKeysForFold(foldType: BrochureFoldType): (keyof BrochureFlapStates)[] {
  switch (foldType) {
    case 'no-fold':
      return [];
    case 'bi-fold':
      return ['f0'];
    case 'tri-fold':
    case 'z-fold':
    case 'open-gate-fold':
    case 'half-and-half-fold':
      return ['f0', 'f1'];
    default:
      return ['f0', 'f1', 'f2'];
  }
}

function makeUniformFlaps(v: number): BrochureFlapStates {
  return { f0: v, f1: v, f2: v };
}

/**
 * Returns the physical closing sequence (index 0 tucks FIRST, last index wraps LAST).
 * Opening runs in the exact reverse order so outer covers always clear inner flaps.
 */
function getClosingOrder(foldType: BrochureFoldType): (keyof BrochureFlapStates)[] {
  switch (foldType) {
    case 'no-fold':
      return [];
    case 'bi-fold':
      return ['f0'];
    case 'tri-fold':
      return ['f1', 'f0']; // inner right flap first, outer left cover last
    case 'z-fold':
      return ['f1', 'f0'];
    case 'open-gate-fold':
      return ['f1', 'f0'];
    case 'closed-gate-fold':
      return ['f1', 'f2', 'f0']; // inner gates first, center spine wraps last
    case 'barrel-fold':
      return ['f2', 'f1', 'f0']; // innermost tip rolls first, outer shell wraps last
    case 'double-parallel-fold':
      return ['f1', 'f2', 'f0']; // inner wings tuck first, center spine folds last
    case 'accordion-fold':
      return ['f0', 'f1', 'f2'];
    case 'half-and-half-fold':
      return ['f0', 'f1']; // vertical half first, horizontal fold second
    case 'half-and-trifold':
      return ['f2', 'f1', 'f0']; // bottom pocket first, right wing second, left cover last
    default:
      return ['f1', 'f0'];
  }
}

/**
 * Maps a single 0..1 slider value sequentially along the closing order so
 * scrubbing folds panels cleanly one behind another with zero interpenetration.
 */
function mapSliderToFlaps(foldType: BrochureFoldType, scalar: number): BrochureFlapStates {
  const s = Math.max(0, Math.min(1, scalar));
  const order = getClosingOrder(foldType);
  if (order.length === 0) return makeUniformFlaps(0);
  if (order.length === 1) return makeUniformFlaps(s);

  const next: BrochureFlapStates = { f0: 0, f1: 0, f2: 0 };
  const seg = 1 / order.length;
  order.forEach((key, idx) => {
    const start = idx * seg;
    next[key] = Math.max(0, Math.min(1, (s - start) / seg));
  });
  return next;
}

// Only the real page curl flip sound (never the heavy hardcover sound)
function triggerBrochureFlipSound(
  muted: boolean,
  direction: 'forward' | 'backward' | 'neutral' = 'neutral',
  cascade = false
) {
  if (muted || typeof window === 'undefined') return;
  playPageTurnSound(1, direction);
  if (cascade) {
    window.setTimeout(() => {
      playPageTurnSound(1.06, direction);
    }, 220);
  }
}

const PANEL_STYLE_OPTIONS: { id: BrochurePanelStyle; label: string }[] = [
  { id: 'cover-diagonal', label: 'Diagonal Cover' },
  { id: 'cover-bold', label: 'Bold Cover' },
  { id: 'geometric-split', label: 'Geometric Split' },
  { id: 'service-grid', label: 'Service List' },
  { id: 'editorial-clean', label: 'Editorial' },
  { id: 'dark-accent', label: 'Dark Panel' },
  { id: 'minimal-card', label: 'Minimal Card' },
];

export const BrochureSection: React.FC = () => {
  const [mode, setMode] = useState<'gallery' | 'studio'>('gallery');
  const [foldFilter, setFoldFilter] = useState<BrochureFoldType | 'all'>('all');
  const [activeBrochure, setActiveBrochure] = useState<BrochurePreset>(() =>
    JSON.parse(JSON.stringify(ALL_BROCHURE_PRESETS[0]))
  );
  const [activeFoldType, setActiveFoldType] = useState<BrochureFoldType>(
    ALL_BROCHURE_PRESETS[0].foldType
  );
  const [flaps, setFlaps] = useState<BrochureFlapStates>(() => makeUniformFlaps(0.38));
  const [motionMode, setMotionMode] = useState<BrochureMotionMode>('single');
  const [animateHinges, setAnimateHinges] = useState<boolean>(true);
  const [showInside, setShowInside] = useState<boolean>(false);
  const [standingMode, setStandingMode] = useState<boolean>(true);
  const [yaw, setYaw] = useState<number>(-18);
  const [pitch, setPitch] = useState<number>(4);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [inspectorTab, setInspectorTab] = useState<'fold' | 'edit'>('fold');
  const [selectedPanel, setSelectedPanel] = useState<{
    side: 'outside' | 'inside';
    index: number;
  }>({ side: 'outside', index: 0 });
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeFlapKeys = useMemo(() => getFlapKeysForFold(activeFoldType), [activeFoldType]);
  const avgFoldAmount = useMemo(() => {
    if (!activeFlapKeys.length) return 0;
    const sum = activeFlapKeys.reduce((acc, k) => acc + flaps[k], 0);
    return sum / activeFlapKeys.length;
  }, [activeFlapKeys, flaps]);
  const hasClosedFlap = activeFlapKeys.some((k) => flaps[k] > 0.5);

  const filteredPresets = useMemo(() => {
    if (foldFilter === 'all') return ALL_BROCHURE_PRESETS;
    return ALL_BROCHURE_PRESETS.filter((p) => p.foldType === foldFilter);
  }, [foldFilter]);

  const openPresetInStudio = (preset: BrochurePreset, overrideFold?: BrochureFoldType) => {
    const cloned: BrochurePreset = JSON.parse(JSON.stringify(preset));
    const chosenFold = overrideFold || cloned.foldType;
    setActiveBrochure(cloned);
    setActiveFoldType(chosenFold);
    setAnimateHinges(true);
    setMotionMode('single');
    setFlaps(makeUniformFlaps(chosenFold === 'no-fold' ? 0 : 1));
    setShowInside(false);
    setStandingMode(true);
    setYaw(-18);
    setPitch(4);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
    setSelectedPanel({ side: 'outside', index: 0 });
    setInspectorTab('fold');
    setMode('studio');
  };

  const handleSetFoldPreset = (nextFold: number) => {
    setAnimateHinges(true);
    setMotionMode(nextFold < 0.5 ? 'open' : 'close');
    setFlaps(makeUniformFlaps(nextFold));
    triggerBrochureFlipSound(
      muted,
      nextFold < 0.5 ? 'forward' : 'backward',
      activeFlapKeys.length > 1
    );
  };

  const handleToggleFlap = (flapKey: keyof BrochureFlapStates) => {
    setAnimateHinges(true);
    const isCurrentlyClosed = flaps[flapKey] > 0.5;
    const nextValue = isCurrentlyClosed ? 0 : 1;

    setFlaps((prev) => {
      const updated = { ...prev, [flapKey]: nextValue };
      // Only enforce dependency where one flap physically covers another:
      // [outerCoveringFlap, innerCoveredFlap]
      const coverPairs: [keyof BrochureFlapStates, keyof BrochureFlapStates][] =
        activeFoldType === 'tri-fold'
          ? [['f0', 'f1']]
          : activeFoldType === 'closed-gate-fold'
          ? [
              ['f0', 'f1'],
              ['f0', 'f2'],
            ]
          : activeFoldType === 'barrel-fold'
          ? [
              ['f0', 'f1'],
              ['f0', 'f2'],
              ['f1', 'f2'],
            ]
          : activeFoldType === 'double-parallel-fold'
          ? [['f0', 'f2']]
          : activeFoldType === 'half-and-half-fold'
          ? [['f1', 'f0']]
          : activeFoldType === 'half-and-trifold'
          ? [
              ['f0', 'f1'],
              ['f0', 'f2'],
              ['f1', 'f2'],
            ]
          : [];

      if (nextValue === 0) {
        // Opening an inner flap: also open any outer flap that covers it (outer swings first).
        for (const [outer, inner] of coverPairs) {
          if (inner === flapKey) updated[outer] = 0;
        }
      } else {
        // Closing an outer flap: also tuck any inner flap beneath it (inner tucks first).
        for (const [outer, inner] of coverPairs) {
          if (outer === flapKey) updated[inner] = 1;
        }
      }
      return updated;
    });
    setMotionMode(nextValue === 0 ? 'open' : 'close');
    triggerBrochureFlipSound(muted, nextValue === 0 ? 'forward' : 'backward');
  };

  const handleStepFlip = () => {
    if (activeFoldType === 'no-fold') {
      handleFlip();
      return;
    }
    setAnimateHinges(true);
    // Open strictly from outermost flap inward; once all are open, close strictly from innermost outward
    const openOrder = [...getClosingOrder(activeFoldType)].reverse();
    const nextToOpen = openOrder.find((k) => flaps[k] > 0.5);
    if (nextToOpen) {
      setMotionMode('open');
      setFlaps((prev) => ({ ...prev, [nextToOpen]: 0 }));
      triggerBrochureFlipSound(muted, 'forward');
    } else {
      setMotionMode('close');
      setFlaps(makeUniformFlaps(1));
      triggerBrochureFlipSound(muted, 'backward', activeFlapKeys.length > 1);
    }
  };

  const handleFoldTypeChange = (nextType: BrochureFoldType) => {
    setActiveFoldType(nextType);
    setAnimateHinges(true);
    setMotionMode('close');
    if (nextType === 'no-fold') setFlaps(makeUniformFlaps(0));
    else if (avgFoldAmount < 0.05) setFlaps(makeUniformFlaps(1));
  };

  const handleFlip = () => {
    const next = !showInside;
    setShowInside(next);
    setSelectedPanel((sel) => ({
      side: next ? 'inside' : 'outside',
      index: sel.index,
    }));
    triggerBrochureFlipSound(muted, next ? 'forward' : 'backward');
  };

  const activePanelsList =
    selectedPanel.side === 'outside'
      ? activeBrochure.outsidePanels
      : activeBrochure.insidePanels;
  const clampedSelectedIndex = Math.min(
    selectedPanel.index,
    Math.max(0, activePanelsList.length - 1)
  );
  const activePanelData: BrochurePanelContent =
    activePanelsList[clampedSelectedIndex] || activePanelsList[0];

  const updateSelectedPanel = (patch: Partial<BrochurePanelContent>) => {
    setActiveBrochure((prev) => {
      const key = selectedPanel.side === 'outside' ? 'outsidePanels' : 'insidePanels';
      const safeIdx = Math.min(selectedPanel.index, Math.max(0, prev[key].length - 1));
      const nextPanels = prev[key].map((p, idx) =>
        idx === safeIdx ? { ...p, ...patch } : p
      );
      return { ...prev, [key]: nextPanels };
    });
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSelectedPanel({ imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const html = await exportBrochureToStandaloneHtml(activeBrochure, activeFoldType);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeBrochure.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brochure.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const activeFoldSpec = BROCHURE_FOLD_MAP[activeFoldType];

  // =======================
  // VIEW 1: BROCHURE GALLERY
  // =======================
  if (mode === 'gallery') {
    return (
      <div
        className="w-full h-full overflow-y-auto px-5 py-8 sm:px-8 sm:py-10 lg:px-12 pb-28 md:pb-16"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, #f1f4f7 0%, #e4e9ee 58%, #d7dfe6 100%)',
        }}
      >
        <div className="max-w-7xl mx-auto space-y-10">
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-1.5">
              <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
                Foldable Brochures
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                Explore interactive 3D print brochures across all 11 classic folding formats. Pick any style to open, refold, edit panels, or export offline HTML.
              </p>
            </div>
            <button
              onClick={() => openPresetInStudio(ALL_BROCHURE_PRESETS[0])}
              className="self-start md:self-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Open 3D Brochure Studio
            </button>
          </div>

          {/* 11-Fold Selector Chart Strip */}
          <div className="space-y-3 border-t border-b border-slate-300/70 py-5">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-600">
                Browse by fold type
                <span className="text-slate-400"> · 11 print formats</span>
              </span>
              {foldFilter !== 'all' && (
                <button
                  onClick={() => setFoldFilter('all')}
                  className="text-xs font-semibold text-slate-900 underline underline-offset-4 cursor-pointer"
                >
                  Show all
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
              {BROCHURE_FOLD_SPECS.map((spec) => {
                const isSelected = foldFilter === spec.id;
                return (
                  <button
                    key={spec.id}
                    onClick={() => {
                      const next = isSelected ? 'all' : spec.id;
                      setFoldFilter(next);
                    }}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 rounded-md border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white/75 text-slate-700 border-slate-300/70 hover:bg-white hover:border-slate-400'
                    }`}
                    title={spec.summary}
                  >
                    <FoldDiagramIcon foldType={spec.id} className="w-11 h-8" />
                    <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">
                      {spec.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Empty Filter State — allows opening the chosen fold directly with a preset */}
          {filteredPresets.length === 0 && foldFilter !== 'all' ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-slate-700">
                Try the <strong className="font-semibold">{BROCHURE_FOLD_MAP[foldFilter].name}</strong> format inside the 3D Studio.
              </p>
              <button
                onClick={() => openPresetInStudio(ALL_BROCHURE_PRESETS[0], foldFilter)}
                className="px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                Launch {BROCHURE_FOLD_MAP[foldFilter].shortName} Studio
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 pt-2">
              {filteredPresets.map((preset) => {
                const foldSpec = BROCHURE_FOLD_MAP[preset.foldType];
                const previewFold =
                  preset.foldType === 'no-fold'
                    ? 0
                    : preset.foldType === 'open-gate-fold'
                    ? 0.44
                    : preset.foldType === 'accordion-fold'
                    ? 0.36
                    : 0.42;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => openPresetInStudio(preset)}
                    className="group text-left flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-md"
                  >
                    {/* Live Tilted 3D Brochure Stage Preview */}
                    <div
                      className="relative w-full h-64 rounded-md overflow-hidden transition-transform duration-300 ease-out group-hover:-translate-y-1"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 42%, #f9fafb 0%, #e7ecef 72%, #d8e0e6 100%)',
                      }}
                    >
                      <div className="w-full h-full pointer-events-none">
                        <Brochure3DStage
                          brochure={preset}
                          foldType={preset.foldType}
                          flaps={makeUniformFlaps(previewFold)}
                          showInside={false}
                          standingMode={true}
                          yaw={preset.foldType === 'tri-fold' ? -22 : -14}
                          pitch={preset.foldType === 'accordion-fold' ? 12 : 4}
                          onOrbitChange={() => {}}
                          compact={true}
                          interactive={false}
                        />
                      </div>
                    </div>

                    {/* Minimal Unboxed Editorial Caption */}
                    <div className="pt-3.5 space-y-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-[15px] font-bold text-slate-900 group-hover:underline underline-offset-4 truncate">
                          {preset.name}
                        </h3>
                        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                          {foldSpec.shortName} · {foldSpec.panelCount}p
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {preset.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =======================
  // VIEW 2: 3D BROCHURE STUDIO
  // =======================
  const inspectorContent = (
    <div className="flex flex-col h-full bg-white/92 backdrop-blur-2xl text-slate-900 border-r border-slate-900/[0.08] shadow-[6px_0_30px_-14px_rgba(15,23,42,0.12)]">
      {/* Studio Sidebar Top Row */}
      <div className="px-4 py-3 border-b border-slate-900/[0.06] flex items-center justify-between gap-2 shrink-0">
        <button
          onClick={() => setMode('gallery')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-2 text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-slate-900/[0.05] rounded-lg transition-all cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Brochures</span>
        </button>

        <button
          onClick={() => setMobileInspectorOpen(false)}
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-900/[0.06] transition-colors cursor-pointer"
          aria-label="Close Inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Title & Segmented Tabs */}
      <div className="px-4 pt-4 pb-3.5 border-b border-slate-900/[0.06] space-y-3.5 shrink-0">
        <div className="space-y-0.5">
          <input
            type="text"
            value={activeBrochure.name}
            onChange={(e) =>
              setActiveBrochure((prev) => ({ ...prev, name: e.target.value }))
            }
            className="w-full text-[15px] font-bold tracking-tight text-slate-900 bg-transparent hover:bg-slate-900/[0.035] focus:bg-slate-900/[0.045] focus:outline-none focus:ring-2 focus:ring-slate-900/10 rounded-lg px-2 py-1 -mx-2 transition-colors"
            aria-label="Brochure name"
          />
          <p className="text-[11px] font-medium text-slate-500 px-0.5 flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>
              {activeFoldSpec.name} · {activeFoldSpec.panelCount}{' '}
              {activeFoldSpec.panelCount === 1 ? 'panel' : 'panels'}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900/[0.05] border border-slate-900/[0.05] rounded-xl">
          <button
            onClick={() => setInspectorTab('fold')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              inspectorTab === 'fold'
                ? 'bg-white text-slate-900 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/[0.04]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Fold Style</span>
          </button>
          <button
            onClick={() => {
              setInspectorTab('edit');
              // Unfold brochure flat so the edited panel is immediately visible front-facing
              setAnimateHinges(true);
              setMotionMode('open');
              setFlaps(makeUniformFlaps(0));
              setYaw(0);
              setPitch(0);
              setShowInside(selectedPanel.side === 'inside');
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              inspectorTab === 'edit'
                ? 'bg-white text-slate-900 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/[0.04]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Edit Panels</span>
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {inspectorTab === 'fold' ? (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Fold Geometry
                </span>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {BROCHURE_FOLD_SPECS.length} styles
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {BROCHURE_FOLD_SPECS.map((spec) => {
                  const selected = activeFoldType === spec.id;
                  return (
                    <button
                      key={spec.id}
                      onClick={() => handleFoldTypeChange(spec.id)}
                      className={`group flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-center transition-all cursor-pointer active:scale-[0.97] ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900 shadow-[0_10px_20px_-8px_rgba(15,23,42,0.45)]'
                          : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                      }`}
                    >
                      <FoldDiagramIcon
                        foldType={spec.id}
                        className="w-12 h-8 transition-transform duration-200 group-hover:scale-105"
                      />
                      <span className="text-[11px] font-semibold leading-tight">
                        {spec.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/[0.03] border border-slate-900/[0.06] space-y-1.5">
              <div className="text-xs font-bold text-slate-900">
                {activeFoldSpec.name}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeFoldSpec.summary}
              </p>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-900/[0.06]">
                <span className="font-semibold text-slate-700">Best for:</span>{' '}
                {activeFoldSpec.recommendedUse}
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Side Selector */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900/[0.05] border border-slate-900/[0.05] rounded-xl">
                <button
                  onClick={() => {
                    setSelectedPanel({ side: 'outside', index: 0 });
                    setShowInside(false);
                    setAnimateHinges(true);
                    setMotionMode('open');
                    setFlaps(makeUniformFlaps(0));
                    setYaw(0);
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    selectedPanel.side === 'outside'
                      ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/[0.04]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Outside Faces
                </button>
                <button
                  onClick={() => {
                    setSelectedPanel({ side: 'inside', index: 0 });
                    setShowInside(true);
                    setAnimateHinges(true);
                    setMotionMode('open');
                    setFlaps(makeUniformFlaps(0));
                    setYaw(0);
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    selectedPanel.side === 'inside'
                      ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/[0.04]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Inside Faces
                </button>
              </div>

              {/* Numbered Panel Selector Cards */}
              <div className="grid grid-cols-2 gap-1.5">
                {activePanelsList.map((panel, idx) => {
                  const isSel = clampedSelectedIndex === idx;
                  return (
                    <button
                      key={panel.id}
                      onClick={() => {
                        setSelectedPanel((prev) => ({ ...prev, index: idx }));
                        setAnimateHinges(true);
                        setMotionMode('open');
                        setFlaps(makeUniformFlaps(0));
                      }}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] ${
                        isSel
                          ? 'bg-slate-900 text-white border-slate-900 shadow-[0_6px_14px_-6px_rgba(15,23,42,0.45)]'
                          : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-bold tabular-nums shrink-0 ${
                          isSel
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-slate-200/80 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold truncate">
                        {panel.roleLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Panel Fields */}
            {activePanelData && (
              <div className="space-y-3">
                {/* Typography & Copy Card */}
                <div className="p-3.5 rounded-2xl bg-slate-900/[0.025] border border-slate-900/[0.06] space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    <Type className="w-3.5 h-3.5 text-slate-400" />
                    <span>Content</span>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600">Kicker</span>
                    <input
                      type="text"
                      value={activePanelData.kicker || ''}
                      onChange={(e) => updateSelectedPanel({ kicker: e.target.value })}
                      placeholder="Short top label"
                      className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200/90 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600">Heading</span>
                    <input
                      type="text"
                      value={activePanelData.heading}
                      onChange={(e) => updateSelectedPanel({ heading: e.target.value })}
                      placeholder="Main panel headline"
                      className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-200/90 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600">Body Copy</span>
                    <textarea
                      rows={3}
                      value={activePanelData.body}
                      onChange={(e) => updateSelectedPanel({ body: e.target.value })}
                      placeholder="Write concise brochure copy..."
                      className="w-full px-3 py-2 text-xs leading-relaxed text-slate-800 bg-white border border-slate-200/90 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 resize-none transition-all"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600">Footer Line</span>
                    <input
                      type="text"
                      value={activePanelData.footerText || ''}
                      onChange={(e) => updateSelectedPanel({ footerText: e.target.value })}
                      placeholder="Website, phone, or edition"
                      className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200/90 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    />
                  </label>
                </div>

                {/* Layout & Palette Card */}
                <div className="p-3.5 rounded-2xl bg-slate-900/[0.025] border border-slate-900/[0.06] space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    <Palette className="w-3.5 h-3.5 text-slate-400" />
                    <span>Style & Colors</span>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600">Panel Layout</span>
                    <div className="relative">
                      <select
                        value={activePanelData.style}
                        onChange={(e) =>
                          updateSelectedPanel({
                            style: e.target.value as BrochurePanelStyle,
                          })
                        }
                        className="w-full appearance-none pl-3 pr-9 py-2 text-xs font-semibold text-slate-900 border border-slate-200/90 rounded-xl bg-white focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all cursor-pointer"
                      >
                        {PANEL_STYLE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </label>

                  {/* Tactile Color Swatch Pickers */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Surface', key: 'bgColor' as const, value: activePanelData.bgColor },
                      { label: 'Text', key: 'textColor' as const, value: activePanelData.textColor },
                      { label: 'Accent', key: 'accentColor' as const, value: activePanelData.accentColor },
                    ].map((swatch) => (
                      <label
                        key={swatch.key}
                        className="relative flex flex-col items-center gap-1.5 p-2 rounded-xl bg-white border border-slate-200/90 hover:border-slate-400 transition-all cursor-pointer shadow-2xs"
                      >
                        <span
                          className="w-full h-7 rounded-lg border border-black/10 shadow-inner"
                          style={{ backgroundColor: swatch.value }}
                        />
                        <span className="text-[10px] font-bold text-slate-700 leading-none">
                          {swatch.label}
                        </span>
                        <span className="text-[9px] font-medium text-slate-400 uppercase tabular-nums leading-none">
                          {swatch.value}
                        </span>
                        <input
                          type="color"
                          value={swatch.value}
                          onChange={(e) =>
                            updateSelectedPanel({ [swatch.key]: e.target.value })
                          }
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          aria-label={`${swatch.label} color`}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Photo Media Card */}
                <div className="p-3.5 rounded-2xl bg-slate-900/[0.025] border border-slate-900/[0.06] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                      <span>Photo</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {activePanelData.imageUrl && (
                        <button
                          onClick={() => updateSelectedPanel({ imageUrl: undefined })}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Remove photo"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Clear</span>
                        </button>
                      )}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-900 bg-white hover:bg-slate-100 border border-slate-200/90 rounded-lg shadow-2xs transition-all cursor-pointer active:scale-[0.97]"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadImage}
                        className="hidden"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BROCHURE_STOCK_IMAGES.slice(0, 9).map((img) => {
                      const isSelected = activePanelData.imageUrl === img.url;
                      return (
                        <button
                          key={img.label}
                          onClick={() => updateSelectedPanel({ imageUrl: img.url })}
                          className={`group relative h-14 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-slate-900 ring-2 ring-slate-900/20 shadow-xs'
                              : 'border-slate-200/90 hover:border-slate-400'
                          }`}
                          title={img.label}
                        >
                          <img
                            src={img.url}
                            alt={img.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {isSelected && (
                            <span className="absolute top-1 right-1 inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-900 text-emerald-400 shadow">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Export Button */}
      <div className="p-4 border-t border-slate-900/[0.06] bg-white/80 backdrop-blur-md shrink-0">
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] disabled:opacity-60 text-white text-xs font-semibold rounded-xl shadow-[0_10px_22px_-8px_rgba(15,23,42,0.5)] transition-all cursor-pointer"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>{isExporting ? 'Packaging HTML...' : 'Download Offline HTML'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full h-full flex relative overflow-hidden pb-16 md:pb-0">
      {/* Desktop Left Inspector Rail */}
      <aside className="hidden lg:block w-[320px] xl:w-[340px] shrink-0 h-full z-20">
        {inspectorContent}
      </aside>

      {/* Mobile Drawer Inspector */}
      {mobileInspectorOpen && (
        <div className="lg:hidden fixed inset-0 z-[2050] flex">
          <div className="w-[300px] max-w-[85vw] h-full shadow-2xl">
            {inspectorContent}
          </div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileInspectorOpen(false)}
          />
        </div>
      )}

      {/* Main Architectural 3D Stage */}
      <main
        className="flex-1 relative overflow-hidden flex flex-col"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, #f7f9fb 0%, #e4e9ee 62%, #d4dce3 100%)',
        }}
      >
        {/* Minimal Stage Overlay Top Controls */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3 z-20 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => setMobileInspectorOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 bg-white/90 text-slate-900 text-xs font-semibold rounded-md border border-slate-300/70 shadow-sm cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
            <div className="hidden sm:block text-xs text-slate-600 font-medium">
              {inspectorTab === 'edit'
                ? `${activeFoldSpec.name} · Click any panel to edit · Scroll to zoom`
                : `${activeFoldSpec.name} · Click flap to flip · Drag to rotate · Scroll to zoom`}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {/* Frosted Zoom & Move Control Pill */}
            <div
              className="flex items-center gap-0.5 p-1 rounded-xl border border-white/90 ring-1 ring-slate-900/10 backdrop-blur-xl shadow-[0_8px_20px_-8px_rgba(15,23,42,0.2)]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(244,247,250,0.82) 100%)',
              }}
            >
              <button
                onClick={() => setPanMode((p) => !p)}
                className={`inline-flex items-center gap-1 h-7 px-1.5 sm:px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  panMode
                    ? 'bg-slate-900 text-emerald-400 shadow-xs'
                    : 'text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950'
                }`}
                title={panMode ? 'Move mode active (2-finger pinch to zoom · click to Rotate)' : 'Move mode (or Shift / Right-click drag)'}
                aria-label="Toggle move mode"
                aria-pressed={panMode}
              >
                <Move className="w-3.5 h-3.5" />
                <span>Move</span>
              </button>

              <span className="w-px h-4 bg-slate-900/10 mx-0.5" aria-hidden="true" />

              <button
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950 transition-colors cursor-pointer"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="h-7 px-1 sm:px-1.5 min-w-[38px] sm:min-w-[42px] text-[10px] font-bold text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950 rounded-lg tabular-nums transition-colors cursor-pointer"
                title="Reset zoom and move"
                aria-label="Reset zoom and move"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950 transition-colors cursor-pointer"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/88 hover:bg-white text-slate-700 border border-white/90 ring-1 ring-slate-900/10 backdrop-blur-xl shadow-[0_8px_20px_-8px_rgba(15,23,42,0.2)] cursor-pointer transition-colors"
              title={muted ? 'Unmute curl-flip sound' : 'Mute curl-flip sound'}
              aria-label={muted ? 'Unmute curl-flip sound' : 'Mute curl-flip sound'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 3D Brochure Canvas */}
        <div className="flex-1 w-full h-full">
          <Brochure3DStage
            brochure={activeBrochure}
            foldType={activeFoldType}
            flaps={flaps}
            motionMode={motionMode}
            showInside={showInside}
            standingMode={standingMode}
            yaw={yaw}
            pitch={pitch}
            zoom={zoom}
            panX={pan.x}
            panY={pan.y}
            panMode={panMode}
            onZoomChange={setZoom}
            onPanChange={(x, y) => setPan({ x, y })}
            animateTransitions={animateHinges}
            onToggleFlap={handleToggleFlap}
            onFlipSheet={handleFlip}
            editMode={inspectorTab === 'edit'}
            onOrbitChange={(nextYaw, nextPitch) => {
              setYaw(nextYaw);
              setPitch(nextPitch);
            }}
            selectedPanel={
              inspectorTab === 'edit'
                ? { side: selectedPanel.side, index: clampedSelectedIndex }
                : null
            }
            onSelectPanel={(side, index) => {
              setSelectedPanel({ side, index });
              setInspectorTab('edit');
              if (window.innerWidth < 1024) setMobileInspectorOpen(true);
            }}
          />
        </div>

        {/* Bottom Floating Control Dock */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[95vw]">
          <div
            className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:px-2 sm:py-1.5 rounded-2xl border border-white/90 ring-1 ring-slate-900/10 backdrop-blur-2xl overflow-x-auto no-scrollbar"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(244,247,250,0.82) 100%)',
              boxShadow:
                '0 22px 48px -14px rgba(15,23,42,0.24), 0 6px 18px -6px rgba(15,23,42,0.12), inset 0 1px 0 rgba(255,255,255,0.95)',
            }}
          >
            {/* Primary Step Action */}
            <button
              onClick={handleStepFlip}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 text-xs font-semibold tracking-tight rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.97] text-white whitespace-nowrap cursor-pointer transition-all shadow-[0_6px_16px_-4px_rgba(15,23,42,0.45)] shrink-0"
            >
              {activeFoldType === 'no-fold' ? (
                <FlipHorizontal2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : hasClosedFlap ? (
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Minimize2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>
                {activeFoldType === 'no-fold'
                  ? 'Flip Card'
                  : hasClosedFlap
                  ? 'Flip Next Open'
                  : 'Close Brochure'}
              </span>
            </button>

            {/* Recessed Precision Fold Scrubber Tray */}
            <div className="flex items-center gap-1 h-9 px-1 rounded-xl bg-slate-900/[0.045] border border-slate-900/[0.06] shrink-0">
              <button
                onClick={() => handleSetFoldPreset(0)}
                className={`h-7 px-2.5 text-[11px] font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-all ${
                  avgFoldAmount < 0.03
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                Open All
              </button>

              {/* Custom Track + Thumb Fold Slider */}
              <div className="relative flex items-center w-24 sm:w-32 h-7 px-2">
                <div className="relative w-full h-1.5 rounded-full bg-slate-900/12">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-slate-800 to-emerald-500"
                    style={{ width: `${Math.round(avgFoldAmount * 100)}%` }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-900 shadow-[0_2px_6px_rgba(15,23,42,0.28)] transition-transform duration-150"
                    style={{ left: `${Math.round(avgFoldAmount * 100)}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(avgFoldAmount * 100)}
                  onChange={(e) => {
                    setAnimateHinges(false);
                    setMotionMode('scrub');
                    setFlaps(mapSliderToFlaps(activeFoldType, Number(e.target.value) / 100));
                  }}
                  aria-label="Fold progress"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              <span className="hidden sm:inline-block w-8 text-center text-[10px] font-bold text-slate-600 tabular-nums select-none">
                {Math.round(avgFoldAmount * 100)}%
              </span>

              <button
                onClick={() => handleSetFoldPreset(1)}
                className={`h-7 px-2.5 text-[11px] font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-all ${
                  avgFoldAmount > 0.97
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                Fold All
              </button>
            </div>

            <span className="w-px h-5 bg-slate-900/10 shrink-0 mx-0.5" aria-hidden="true" />

            {/* View Toggle Controls */}
            <button
              onClick={handleFlip}
              className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer transition-all active:scale-[0.97] shrink-0 ${
                showInside
                  ? 'bg-slate-900/10 text-slate-950 ring-1 ring-slate-900/15'
                  : 'text-slate-700 hover:text-slate-950 hover:bg-slate-900/[0.06]'
              }`}
              title="Flip between outside and inside"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>{showInside ? 'Outside' : 'Inside'}</span>
            </button>

            <button
              onClick={() => setStandingMode((s) => !s)}
              className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer transition-all active:scale-[0.97] shrink-0 ${
                !standingMode
                  ? 'bg-slate-900/10 text-slate-950 ring-1 ring-slate-900/15'
                  : 'text-slate-700 hover:text-slate-950 hover:bg-slate-900/[0.06]'
              }`}
              title="Toggle standing display vs flat table view"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{standingMode ? 'Lay Flat' : 'Stand Up'}</span>
            </button>

            <button
              onClick={() => {
                setYaw(-18);
                setPitch(4);
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setPanMode(false);
                setAnimateHinges(true);
                setMotionMode('close');
                setFlaps(makeUniformFlaps(activeFoldType === 'no-fold' ? 0 : 1));
              }}
              className="group inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 hover:text-slate-950 hover:bg-slate-900/[0.07] active:scale-[0.94] cursor-pointer transition-all shrink-0"
              title="Reset angle"
              aria-label="Reset camera angle"
            >
              <RotateCcw className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-rotate-45" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
