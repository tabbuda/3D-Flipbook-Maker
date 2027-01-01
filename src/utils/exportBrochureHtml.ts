import { BrochureFoldType, BrochurePanelContent, BrochurePreset } from '../types/brochure';
import { BROCHURE_FOLD_MAP } from '../constants/brochureFolds';
import { PAPER_FLIP_WAV_BASE64 } from './paperFlipData';

function esc(value?: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function toDataUrlIfPossible(url?: string): Promise<string | undefined> {
  if (!url) return undefined;
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export async function exportBrochureToStandaloneHtml(
  brochure: BrochurePreset,
  foldType: BrochureFoldType
): Promise<string> {
  const inlinePanels = async (panels: BrochurePanelContent[]) =>
    Promise.all(
      panels.map(async (p) => ({
        ...p,
        imageUrl: await toDataUrlIfPossible(p.imageUrl),
      }))
    );

  const packaged: BrochurePreset = {
    ...brochure,
    foldType,
    outsidePanels: await inlinePanels(brochure.outsidePanels),
    insidePanels: await inlinePanels(brochure.insidePanels),
  };

  const foldSpec = BROCHURE_FOLD_MAP[foldType];
  const jsonPayload = JSON.stringify(packaged).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(brochure.name)} — Interactive 3D Brochure</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: radial-gradient(circle at 50% 38%, #f7f9fb 0%, #e4e9ee 62%, #d4dce3 100%);
      color: #0f172a;
      height: 100dvh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      user-select: none;
    }
    .font-serif-editorial { font-family: "Playfair Display", Georgia, serif; }
    header {
      height: 52px;
      padding: 0 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(15,23,42,0.08);
      background: rgba(255,255,255,0.82);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      z-index: 20;
      flex-shrink: 0;
    }
    header h1 { font-size: 14px; font-weight: 700; letter-spacing: -0.01em; color: #0f172a; }
    header span { font-size: 12px; font-weight: 500; color: #475569; }
    .stage {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 2200px;
      cursor: grab;
      touch-action: none;
      position: relative;
      overflow: hidden;
    }
    .stage.dragging { cursor: grabbing; }
    .shadow {
      position: absolute;
      bottom: 10%;
      left: 50%;
      width: 440px;
      height: 44px;
      transform: translateX(-50%);
      border-radius: 50%;
      background: radial-gradient(ellipse at center, rgba(15,23,32,0.28) 0%, rgba(15,23,32,0.08) 48%, transparent 74%);
      filter: blur(16px);
      pointer-events: none;
      transition: width 300ms ease, height 300ms ease, opacity 300ms ease;
    }
    .gimbal {
      transform-style: preserve-3d;
      transition: transform 460ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .stage.dragging .gimbal { transition: none; }
    .hinge {
      transform-style: preserve-3d;
      transition: transform 780ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .no-anim .hinge { transition: none !important; }
    .leaf { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; cursor: pointer; }
    .face {
      position: absolute; inset: 0; overflow: hidden;
      border: 1px solid rgba(15,23,42,0.15);
      border-radius: 1px;
      backface-visibility: hidden; -webkit-backface-visibility: hidden;
    }
    .face-inner {
      position: relative;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .face.front { transform: translateZ(0.55px); }
    .face.back { transform: rotateY(180deg) translateZ(0.55px); }
    .paper-noise {
      position: absolute; inset: 0; z-index: 1; opacity: 0.04; pointer-events: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
      background-size: 140px 140px; mix-blend-mode: multiply;
    }
    .face-shade {
      position: absolute; inset: 0; z-index: 20; background: #000; opacity: 0;
      pointer-events: none; transition: opacity 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .face-crease {
      position: absolute; inset: 0; z-index: 18; pointer-events: none; opacity: 0;
      transition: opacity 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }

    /* Modern Frosted-Glass Studio Control Dock */
    .dock-wrap {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 30;
      max-width: 95vw;
    }
    .dock {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 16px;
      border: 1px solid rgba(255,255,255,0.9);
      background: linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(244,247,250,0.82) 100%);
      box-shadow: 0 22px 48px -14px rgba(15,23,42,0.24), 0 6px 18px -6px rgba(15,23,42,0.12), inset 0 1px 0 rgba(255,255,255,0.95), 0 0 0 1px rgba(15,23,42,0.08);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      overflow-x: auto;
      scrollbar-width: none;
    }
    .dock::-webkit-scrollbar { display: none; }
    .btn {
      display: inline-flex; align-items: center; gap: 6px;
      height: 36px; padding: 0 12px; border: none; border-radius: 12px;
      background: transparent; color: #334155;
      font-family: inherit; font-size: 12px; font-weight: 600;
      cursor: pointer; white-space: nowrap; transition: all 150ms ease; flex-shrink: 0;
    }
    .btn:hover { background: rgba(15,23,42,0.06); color: #020617; }
    .btn:active { transform: scale(0.97); }
    .btn.active { background: rgba(15,23,42,0.1); color: #020617; box-shadow: inset 0 0 0 1px rgba(15,23,42,0.12); }
    .btn.primary {
      background: #0f172a; color: #fff; padding: 0 16px;
      box-shadow: 0 6px 16px -4px rgba(15,23,42,0.45);
    }
    .btn.primary:hover { background: #1e293b; color: #fff; }
    .btn.icon-only { width: 36px; padding: 0; justify-content: center; }
    .tray {
      display: flex; align-items: center; gap: 4px; height: 36px; padding: 0 4px;
      border-radius: 12px; background: rgba(15,23,42,0.045);
      border: 1px solid rgba(15,23,42,0.06); flex-shrink: 0;
    }
    .tray-btn {
      height: 28px; padding: 0 10px; border: none; border-radius: 8px;
      background: transparent; color: #475569;
      font-family: inherit; font-size: 11px; font-weight: 600;
      cursor: pointer; white-space: nowrap; transition: all 150ms ease;
    }
    .tray-btn:hover { color: #0f172a; background: rgba(255,255,255,0.65); }
    .tray-btn.active { background: #fff; color: #0f172a; box-shadow: 0 1px 3px rgba(15,23,42,0.12); }
    .slider-wrap { position: relative; display: flex; align-items: center; width: 124px; height: 28px; padding: 0 8px; }
    .slider-track { position: relative; width: 100%; height: 6px; border-radius: 999px; background: rgba(15,23,42,0.12); }
    .slider-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #1e293b 0%, #10b981 100%); width: 100%; }
    .slider-thumb {
      position: absolute; top: 50%; transform: translate(-50%, -50%);
      width: 14px; height: 14px; border-radius: 50%;
      background: #fff; border: 2px solid #0f172a;
      box-shadow: 0 2px 6px rgba(15,23,42,0.28); pointer-events: none; left: 100%;
    }
    .slider-input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
    .pct { width: 32px; text-align: center; font-size: 10px; font-weight: 700; color: #475569; font-variant-numeric: tabular-nums; }
    .sep { width: 1px; height: 20px; background: rgba(15,23,42,0.1); margin: 0 2px; flex-shrink: 0; }
    @media (max-width: 640px) { .slider-wrap { width: 88px; } .pct { display: none; } header span { display: none; } }
  </style>
</head>
<body>
  <header>
    <h1>${esc(brochure.name)}</h1>
    <div style="display:flex;align-items:center;gap:10px;">
      <span>${esc(foldSpec.name)} · Scroll or pinch to zoom · Shift/Right-drag to move</span>
      <div style="display:flex;align-items:center;gap:2px;padding:3px;border-radius:10px;background:rgba(15,23,42,0.05);border:1px solid rgba(15,23,42,0.08);">
        <button id="btnPan" class="tray-btn" style="height:26px;padding:0 8px;">Move</button>
        <button id="btnZoomOut" class="tray-btn" style="height:26px;padding:0 7px;">−</button>
        <button id="btnZoomReset" class="tray-btn" style="height:26px;padding:0 7px;font-variant-numeric:tabular-nums;">100%</button>
        <button id="btnZoomIn" class="tray-btn" style="height:26px;padding:0 7px;">+</button>
        <button id="btnSound" class="tray-btn" style="height:26px;width:28px;padding:0;display:inline-flex;align-items:center;justify-content:center;" title="Mute curl-flip sound" aria-label="Toggle curl-flip sound">
          <svg id="iconSoundOn" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
          <svg id="iconSoundOff" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
        </button>
      </div>
    </div>
  </header>
  <div class="stage" id="stage">
    <div class="shadow" id="floorShadow"></div>
    <div class="gimbal" id="gimbal"></div>
  </div>
  <div class="dock-wrap">
    <div class="dock">
      <button class="btn primary" id="btnNext">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        <span id="btnNextLabel">Flip Next Open</span>
      </button>
      <div class="tray">
        <button class="tray-btn" id="btnFlat">Open All</button>
        <div class="slider-wrap">
          <div class="slider-track">
            <div class="slider-fill" id="sliderFill"></div>
            <div class="slider-thumb" id="sliderThumb"></div>
          </div>
          <input class="slider-input" id="foldRange" type="range" min="0" max="100" value="100" aria-label="Fold progress" />
        </div>
        <span class="pct" id="pctLabel">100%</span>
        <button class="tray-btn active" id="btnFold">Fold All</button>
      </div>
      <span class="sep" aria-hidden="true"></span>
      <button class="btn" id="btnFlip" title="Flip between outside and inside">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 7 5 5-5 5V7"/><path d="m21 7-5 5 5 5V7"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/></svg>
        <span id="btnFlipLabel">Inside</span>
      </button>
      <button class="btn" id="btnStand" title="Toggle standing vs flat view">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>
        <span id="btnStandLabel">Lay Flat</span>
      </button>
      <button class="btn icon-only" id="btnReset" title="Reset angle" aria-label="Reset camera angle">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
      </button>
    </div>
  </div>
  <script>
    const DATA = ${jsonPayload};
    const ft = DATA.foldType;
    const STACK = 6.0;

    function getDims() {
      switch (ft) {
        case 'no-fold': return { pw: 280, ph: 396 };
        case 'bi-fold': return { pw: 256, ph: 362 };
        case 'tri-fold':
        case 'z-fold': return { pw: 218, ph: 344 };
        case 'open-gate-fold': return { pw: 160, ph: 344 };
        case 'closed-gate-fold':
        case 'barrel-fold':
        case 'double-parallel-fold':
        case 'accordion-fold': return { pw: 182, ph: 332 };
        case 'half-and-half-fold': return { pw: 220, ph: 180 };
        case 'half-and-trifold': return { pw: 210, ph: 340 };
        default: return { pw: 218, ph: 344 };
      }
    }

    const { pw, ph } = getDims();
    const flapKeys = ft === 'no-fold' ? [] : ft === 'bi-fold' ? ['f0'] : (ft === 'tri-fold' || ft === 'z-fold' || ft === 'open-gate-fold' || ft === 'half-and-half-fold') ? ['f0', 'f1'] : ['f0', 'f1', 'f2'];
    const closingOrder =
      ft === 'no-fold' ? [] :
      ft === 'bi-fold' ? ['f0'] :
      ft === 'tri-fold' ? ['f1', 'f0'] :
      ft === 'z-fold' ? ['f1', 'f0'] :
      ft === 'open-gate-fold' ? ['f1', 'f0'] :
      ft === 'closed-gate-fold' ? ['f1', 'f2', 'f0'] :
      ft === 'barrel-fold' ? ['f2', 'f1', 'f0'] :
      ft === 'double-parallel-fold' ? ['f1', 'f2', 'f0'] :
      ft === 'half-and-half-fold' ? ['f0', 'f1'] :
      ft === 'half-and-trifold' ? ['f2', 'f1', 'f0'] :
      ['f0', 'f1', 'f2'];

    const coverPairs =
      ft === 'tri-fold' ? [['f0','f1']] :
      ft === 'closed-gate-fold' ? [['f0','f1'],['f0','f2']] :
      ft === 'barrel-fold' ? [['f0','f1'],['f0','f2'],['f1','f2']] :
      ft === 'double-parallel-fold' ? [['f0','f2']] :
      ft === 'half-and-half-fold' ? [['f1','f0']] :
      ft === 'half-and-trifold' ? [['f0','f1'],['f0','f2'],['f1','f2']] : [];

    let flaps = { f0: ft === 'no-fold' ? 0 : 1, f1: ft === 'no-fold' ? 0 : 1, f2: ft === 'no-fold' ? 0 : 1 };
    let motionMode = 'close';
    let showInside = false;
    let standingMode = true;
    let yaw = -18;
    let pitch = 4;
    let userZoom = 1;
    let renderedZoom = 1;
    let zoomRaf = null;
    let panX = 0;
    let panY = 0;
    let panMode = false;
    let soundEnabled = true;
    let moved = false;

    // Only the real page curl flip paper audio (never the heavy hardcover sound)
    const PAPER_WAV_B64 = "${PAPER_FLIP_WAV_BASE64}";
    let audioCtx = null, paperBuf = null, paperDec = null, lastSndAt = 0, paperChain = null;

    function b64ToBuf(b64) {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out.buffer;
    }
    function ensureAudio() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) {
        audioCtx = new AC();
        const t = audioCtx.currentTime;
        const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(350, t); hp.Q.setValueAtTime(0.6, t);
        const pk = audioCtx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.setValueAtTime(3000, t); pk.Q.setValueAtTime(0.9, t); pk.gain.setValueAtTime(0, t);
        const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(6400, t);
        const comp = audioCtx.createDynamicsCompressor(); comp.threshold.setValueAtTime(-18, t); comp.ratio.setValueAtTime(2.5, t);
        const mg = audioCtx.createGain(); mg.gain.setValueAtTime(0.13, t);
        hp.connect(pk); pk.connect(lp); lp.connect(comp); comp.connect(mg); mg.connect(audioCtx.destination);
        paperChain = hp;
        paperDec = audioCtx.decodeAudioData(b64ToBuf(PAPER_WAV_B64)).then((b) => (paperBuf = b)).catch(() => null);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }
    function playBuf(buf, dest, vol, rate, dir) {
      if (!audioCtx || !buf || !dest) return;
      const now = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(rate, now);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(vol, now);
      src.connect(g);
      if (audioCtx.createStereoPanner && dir && dir !== 'neutral') {
        const pan = audioCtx.createStereoPanner();
        const start = dir === 'forward' ? 0.28 : -0.28;
        pan.pan.setValueAtTime(start, now);
        pan.pan.linearRampToValueAtTime(-start * 0.8, now + Math.min(0.45, buf.duration / rate));
        g.connect(pan); pan.connect(dest);
      } else {
        g.connect(dest);
      }
      src.start(now, 0);
    }
    function triggerFlipSound(dir, cascade) {
      if (!soundEnabled) return;
      const now = performance.now();
      if (now - lastSndAt < 140) return;
      lastSndAt = now;
      try {
        if (!ensureAudio()) return;
        const playOne = (rateMul, volMul) => {
          const jitter = 0.97 + Math.random() * 0.06;
          if (paperBuf) playBuf(paperBuf, paperChain, 0.74 * volMul, 0.98 * rateMul * jitter, dir);
          else if (paperDec) paperDec.then((b) => b && playBuf(b, paperChain, 0.74 * volMul, 0.98 * rateMul * jitter, dir));
        };
        playOne(1, 1);
        if (cascade) setTimeout(() => playOne(1.06, 0.82), 220);
      } catch {}
    }

    function setZoomSmooth(nextTarget) {
      userZoom = Math.max(0.45, Math.min(2.5, Number(nextTarget.toFixed(3))));
      const zBtn = document.getElementById('btnZoomReset');
      if (zBtn) zBtn.textContent = Math.round(userZoom * 100) + '%';
      if (zoomRaf) return;
      let lastT = performance.now();
      function step(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;
        const alpha = 1 - Math.exp(-13 * dt);
        renderedZoom = renderedZoom + (userZoom - renderedZoom) * alpha;
        if (Math.abs(userZoom - renderedZoom) < 0.0015) {
          renderedZoom = userZoom;
          zoomRaf = null;
          updateTransforms();
          return;
        }
        updateTransforms();
        zoomRaf = requestAnimationFrame(step);
      }
      zoomRaf = requestAnimationFrame(step);
    }

    const stage = document.getElementById('stage');
    const gimbal = document.getElementById('gimbal');
    const floorShadow = document.getElementById('floorShadow');
    const range = document.getElementById('foldRange');
    const sliderFill = document.getElementById('sliderFill');
    const sliderThumb = document.getElementById('sliderThumb');
    const pctLabel = document.getElementById('pctLabel');
    const btnNextLabel = document.getElementById('btnNextLabel');
    const btnFlat = document.getElementById('btnFlat');
    const btnFold = document.getElementById('btnFold');
    const btnFlip = document.getElementById('btnFlip');
    const btnFlipLabel = document.getElementById('btnFlipLabel');
    const btnStand = document.getElementById('btnStand');
    const btnStandLabel = document.getElementById('btnStandLabel');

    function safe(arr, idx) { return arr[idx % arr.length]; }
    function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function shade(deg) { return Math.min(0.42, Math.abs(Math.sin(deg * Math.PI / 180)) * 0.34); }
    function creaseBg(edge, strength) {
      if (!edge || strength <= 0.01) return 'none';
      const a = (strength * 0.24).toFixed(3);
      if (edge === 'left') return 'linear-gradient(90deg, rgba(15,23,42,' + a + ') 0%, rgba(15,23,42,0) 18%)';
      if (edge === 'right') return 'linear-gradient(270deg, rgba(15,23,42,' + a + ') 0%, rgba(15,23,42,0) 18%)';
      return 'linear-gradient(180deg, rgba(15,23,42,' + a + ') 0%, rgba(15,23,42,0) 22%)';
    }

    // Exact 1:1 mirror of BrochurePanelFace.tsx for all 7 layouts
    function faceInnerHtml(p) {
      const img = p.imageUrl;
      const pos = esc(p.imagePosition || 'center');
      const bg = esc(p.bgColor || '#ffffff');
      const tc = esc(p.textColor || '#111827');
      const ac = esc(p.accentColor || '#059669');
      const bullets = Array.isArray(p.bullets) ? p.bullets : [];

      if (p.style === 'cover-diagonal') {
        return (img ? '<img src="' + esc(img) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + pos + ';z-index:0;pointer-events:none;" />' : '') +
          '<div style="position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,' + bg + '99 0%,' + bg + '75 50%,' + bg + 'e6 100%);"></div>' +
          '<div style="position:absolute;left:0;right:0;bottom:18%;height:54%;z-index:2;pointer-events:none;background:' + ac + ';opacity:0.9;clip-path:polygon(0 26%,100% 0,100% 72%,0 100%);"></div>' +
          '<div style="position:relative;z-index:10;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:20px;color:' + tc + ';">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;">' +
              '<span style="font-size:8px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;opacity:0.9;">' + esc(p.kicker || 'CORPORATE') + '</span>' +
              '<span style="width:16px;height:4px;background:' + ac + ';"></span>' +
            '</div>' +
            '<div style="margin:auto 0;padding-top:16px;">' +
              '<h3 style="font-size:24px;line-height:1.02;font-weight:800;text-transform:uppercase;letter-spacing:-0.025em;">' + esc(p.heading) + '</h3>' +
              (p.subheading ? '<p style="font-size:10px;margin-top:8px;font-weight:600;color:#020617;">' + esc(p.subheading) + '</p>' : '') +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:6px;">' +
              '<p class="clamp-3" style="font-size:9.5px;line-height:1.35;opacity:0.9;">' + esc(p.body) + '</p>' +
              '<div style="padding-top:8px;border-top:1px solid rgba(128,128,128,0.28);font-size:7.5px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;opacity:0.85;">' + esc(p.footerText || 'PUBLICATION') + '</div>' +
            '</div>' +
          '</div>';
      }

      if (p.style === 'cover-bold') {
        return (img ? '<img src="' + esc(img) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + pos + ';z-index:0;pointer-events:none;" />' : '') +
          '<div style="position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,' + bg + 'b8 0%,' + bg + '66 48%,' + bg + 'eb 100%);"></div>' +
          '<div style="position:absolute;right:-24px;top:16%;width:96px;height:96px;z-index:2;pointer-events:none;background:' + ac + ';clip-path:polygon(100% 0,0 50%,100% 100%);opacity:0.92;"></div>' +
          '<div style="position:relative;z-index:10;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:20px;color:' + tc + ';">' +
            '<div>' +
              '<span style="font-size:8px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:' + ac + ';">' + esc(p.kicker || 'EDITION') + '</span>' +
              '<div style="width:28px;height:2px;margin-top:6px;background:' + ac + ';"></div>' +
            '</div>' +
            '<div style="margin:auto 0;">' +
              '<h3 class="font-serif-editorial" style="font-size:23px;line-height:1.06;font-weight:700;">' + esc(p.heading) + '</h3>' +
              (p.subheading ? '<p style="font-size:10px;margin-top:8px;font-weight:500;opacity:0.85;">' + esc(p.subheading) + '</p>' : '') +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:6px;">' +
              '<p class="clamp-3" style="font-size:9.5px;line-height:1.35;opacity:0.85;">' + esc(p.body) + '</p>' +
              '<div style="padding-top:8px;border-top:1px solid rgba(128,128,128,0.28);font-size:7.5px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;opacity:0.8;">' + esc(p.footerText || 'COLLECTION') + '</div>' +
            '</div>' +
          '</div>';
      }

      if (p.style === 'geometric-split') {
        return '<div style="position:relative;z-index:10;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:16px;color:' + tc + ';">' +
          '<div>' +
            '<span style="font-size:7.5px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:' + ac + ';">' + esc(p.kicker || 'OVERVIEW') + '</span>' +
            '<h4 style="font-size:16px;line-height:1.15;font-weight:800;letter-spacing:-0.02em;margin-top:4px;">' + esc(p.heading) + '</h4>' +
            '<p class="clamp-3" style="font-size:9.5px;line-height:1.5;opacity:0.75;padding-top:4px;">' + esc(p.body) + '</p>' +
          '</div>' +
          (img ? '<div style="position:relative;margin:8px 0;flex:1;min-height:70px;overflow:hidden;">' +
            '<img src="' + esc(img) + '" alt="" style="width:100%;height:100%;object-fit:cover;object-position:' + pos + ';clip-path:polygon(0 12%,100% 0,100% 88%,0 100%);pointer-events:none;" />' +
            '<div style="position:absolute;right:0;top:0;width:40px;height:40px;background:' + ac + ';clip-path:polygon(0 0,100% 0,100% 100%);opacity:0.9;pointer-events:none;"></div>' +
          '</div>' : '') +
          (bullets.length ? '<div style="display:flex;flex-direction:column;gap:6px;padding-bottom:4px;">' +
            bullets.slice(0,2).map((b) => '<div style="font-size:8.5px;line-height:1.35;"><strong>' + esc(b.title) + ': </strong><span style="opacity:0.75;">' + esc(b.body) + '</span></div>').join('') +
          '</div>' : '') +
          '<div style="padding-top:6px;border-top:1px solid currentColor;font-size:7px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;opacity:0.6;">' + esc(p.footerText || 'EDITION') + '</div>' +
        '</div>';
      }

      if (p.style === 'service-grid') {
        return '<div style="position:relative;z-index:10;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:16px;color:' + tc + ';">' +
          '<div>' +
            '<div style="width:100%;height:3px;margin-bottom:8px;background:' + ac + ';"></div>' +
            '<span style="font-size:7.5px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;opacity:0.7;">' + esc(p.kicker || 'SERVICES') + '</span>' +
            '<h4 style="font-size:15.5px;line-height:1.15;font-weight:800;letter-spacing:-0.02em;margin-top:4px;">' + esc(p.heading) + '</h4>' +
            '<p class="clamp-3" style="font-size:9px;line-height:1.5;opacity:0.75;padding-top:4px;">' + esc(p.body) + '</p>' +
          '</div>' +
          (img ? '<div style="height:88px;width:100%;overflow:hidden;margin:8px 0;background:rgba(148,163,184,0.25);"><img src="' + esc(img) + '" alt="" style="width:100%;height:100%;object-fit:cover;object-position:' + pos + ';pointer-events:none;" /></div>' : '') +
          (bullets.length ? '<div style="margin:auto 0;display:flex;flex-direction:column;gap:8px;">' +
            bullets.slice(0,3).map((b) => '<div style="padding-top:6px;border-top:1px solid rgba(0,0,0,0.1);"><div style="font-size:9px;font-weight:700;">' + esc(b.title) + '</div><div style="font-size:8.5px;line-height:1.35;opacity:0.75;">' + esc(b.body) + '</div></div>').join('') +
          '</div>' : '') +
          '<div style="padding-top:6px;border-top:1px solid rgba(0,0,0,0.1);font-size:7px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;opacity:0.6;">' + esc(p.footerText || 'DETAILS') + '</div>' +
        '</div>';
      }

      if (p.style === 'dark-accent') {
        return (img ? '<img src="' + esc(img) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + pos + ';z-index:0;opacity:0.3;pointer-events:none;" />' : '') +
          '<div style="position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,' + bg + 'd1 0%,' + bg + 'ad 50%,' + bg + 'eb 100%);"></div>' +
          '<div style="position:relative;z-index:10;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:16px;color:' + tc + ';">' +
            '<div>' +
              '<span style="font-size:7.5px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:' + ac + ';">' + esc(p.kicker || 'HIGHLIGHT') + '</span>' +
              '<h4 class="font-serif-editorial" style="font-size:17px;line-height:1.15;font-weight:600;margin-top:6px;">' + esc(p.heading) + '</h4>' +
            '</div>' +
            '<div style="margin:auto 0;display:flex;flex-direction:column;gap:10px;">' +
              '<p style="font-size:9.5px;line-height:1.5;opacity:0.85;">' + esc(p.body) + '</p>' +
              (bullets.length ? '<div style="display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px solid currentColor;">' +
                bullets.slice(0,3).map((b) => '<div style="font-size:8.5px;"><strong style="color:' + ac + ';">' + esc(b.title) + '</strong><span style="opacity:0.8;"> — ' + esc(b.body) + '</span></div>').join('') +
              '</div>' : '') +
            '</div>' +
            '<div style="padding-top:8px;border-top:1px solid currentColor;font-size:7px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;opacity:0.7;">' + esc(p.footerText || 'SUMMARY') + '</div>' +
          '</div>';
      }

      // editorial-clean & minimal-card
      return '<div style="position:relative;z-index:10;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:16px;color:' + tc + ';">' +
        '<div>' +
          '<span style="font-size:7.5px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:' + ac + ';">' + esc(p.kicker || 'NOTE') + '</span>' +
          '<h4 class="font-serif-editorial" style="font-size:16px;line-height:1.15;font-weight:700;margin-top:4px;">' + esc(p.heading) + '</h4>' +
        '</div>' +
        (img ? '<div style="width:100%;height:112px;overflow:hidden;margin:8px 0;background:rgba(0,0,0,0.05);"><img src="' + esc(img) + '" alt="" style="width:100%;height:100%;object-fit:cover;object-position:' + pos + ';pointer-events:none;" /></div>' : '') +
        '<div style="margin:auto 0;display:flex;flex-direction:column;gap:8px;">' +
          '<p class="clamp-4" style="font-size:9.5px;line-height:1.5;opacity:0.8;">' + esc(p.body) + '</p>' +
          (bullets.length ? '<div style="display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px solid rgba(0,0,0,0.1);">' +
            bullets.slice(0,3).map((b) => '<div style="font-size:8.5px;display:flex;flex-direction:column;"><strong>' + esc(b.title) + '</strong><span style="opacity:0.7;">' + esc(b.body) + '</span></div>').join('') +
          '</div>' : '') +
        '</div>' +
        '<div style="padding-top:6px;border-top:1px solid rgba(0,0,0,0.1);font-size:7px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;opacity:0.6;">' + esc(p.footerText || p.roleLabel) + '</div>' +
      '</div>';
    }

    function faceHtml(p, cls, shadeId, creaseId, bw, bh) {
      const w = bw || pw;
      const h = bh || ph;
      return '<div class="face ' + cls + '" style="background:' + esc(p.bgColor || '#ffffff') + ';color:' + esc(p.textColor || '#111827') + ';">' +
        '<div class="face-inner" data-iw="' + w + '" data-ih="' + h + '" style="width:' + w + 'px;height:' + h + 'px;">' +
          '<div class="paper-noise"></div>' +
          faceInnerHtml(p) +
        '</div>' +
        '<div class="face-crease" id="' + creaseId + '"></div>' +
        '<div class="face-shade" id="' + shadeId + '"></div>' +
      '</div>';
    }

    function leafHtml(o, i, flapKey, idPrefix, bw, bh) {
      return '<div class="leaf" data-flap="' + flapKey + '">' +
        faceHtml(o, 'front', idPrefix + '-so', idPrefix + '-co', bw, bh) +
        faceHtml(i, 'back', idPrefix + '-si', idPrefix + '-ci', bw, bh) +
      '</div>';
    }

    let lastScale = -1;
    function applyGeometryScale(s) {
      if (Math.abs(s - lastScale) < 0.001) return;
      lastScale = s;
      stage.style.perspective = Math.round(2200 * Math.max(1, s)) + 'px';
      gimbal.querySelectorAll('[data-bx]').forEach((n) => {
        n.style.left = (Number(n.getAttribute('data-bx')) * s).toFixed(2) + 'px';
      });
      gimbal.querySelectorAll('[data-by]').forEach((n) => {
        n.style.top = (Number(n.getAttribute('data-by')) * s).toFixed(2) + 'px';
      });
      gimbal.querySelectorAll('[data-bw]').forEach((n) => {
        n.style.width = (Number(n.getAttribute('data-bw')) * s).toFixed(2) + 'px';
      });
      gimbal.querySelectorAll('[data-bh]').forEach((n) => {
        n.style.height = (Number(n.getAttribute('data-bh')) * s).toFixed(2) + 'px';
      });
      gimbal.querySelectorAll('.face-inner').forEach((n) => {
        n.style.width = n.getAttribute('data-iw') + 'px';
        n.style.height = n.getAttribute('data-ih') + 'px';
        n.style.zoom = String(s);
      });
      const fz = (0.55 * s).toFixed(2);
      gimbal.querySelectorAll('.face.front').forEach((n) => {
        n.style.transform = 'translateZ(' + fz + 'px)';
      });
      gimbal.querySelectorAll('.face.back').forEach((n) => {
        n.style.transform = 'rotateY(180deg) translateZ(' + fz + 'px)';
      });
      const pkt = document.getElementById('h-pkt');
      if (pkt) pkt.style.fontSize = (9 * s).toFixed(1) + 'px';
    }

    function setDelay(node, ms) {
      if (!node) return;
      node.style.transitionDelay = motionMode === 'scrub' ? '0ms' : (ms + 'ms');
    }
    function setShade(id, val) {
      const n = document.getElementById(id);
      if (n) n.style.opacity = Math.max(0, Math.min(0.45, val)).toFixed(3);
    }
    function setCrease(id, edge, strength) {
      const n = document.getElementById(id);
      if (!n) return;
      n.style.background = creaseBg(edge, strength);
      n.style.opacity = strength > 0.01 ? '1' : '0';
    }
    function mapSlider(s) {
      const out = { f0: 0, f1: 0, f2: 0 };
      if (!closingOrder.length) return out;
      const seg = 1 / closingOrder.length;
      closingOrder.forEach((k, idx) => {
        out[k] = Math.max(0, Math.min(1, (s - idx * seg) / seg));
      });
      return out;
    }

    function updateTransforms() {
      const avg = flapKeys.length ? flapKeys.reduce((a,k)=>a+flaps[k],0) / flapKeys.length : 0;
      const totalSpreadW =
        ft === 'no-fold' ? pw :
        ft === 'bi-fold' || ft === 'half-and-half-fold' ? pw * 2 :
        ft === 'open-gate-fold' ? Math.round(pw * 1.9) * 2 :
        ft === 'tri-fold' || ft === 'z-fold' || ft === 'half-and-trifold' ? pw * 3 : pw * 4;
      const totalSpreadH = ft === 'half-and-half-fold' ? ph * 2 : ph;
      const fitW = (stage.clientWidth - 48) / totalSpreadW;
      const fitH = (stage.clientHeight - 140) / totalSpreadH;
      const fitScale = Math.max(0.45, Math.min(1, fitW * (1 - avg * 0.45) + avg * 0.45, fitH));
      const totalScale = fitScale * renderedZoom;
      applyGeometryScale(totalScale);
      const spw = pw * totalScale;
      const sStack = STACK * totalScale;

      const el = (id) => document.getElementById(id);
      const seq = motionMode === 'close' ? closingOrder : closingOrder.slice().reverse();
      const delayOf = (k, step) => {
        const idx = seq.indexOf(k);
        return idx < 0 ? 0 : idx * (step || 220);
      };
      const f0 = flaps.f0, f1 = flaps.f1, f2 = flaps.f2;
      const avgAll = (f0 + f1 + f2) / 3;

      if (ft === 'bi-fold' && el('h-r')) {
        const a = -f0 * 178.5;
        el('h-root').style.transform = 'translateX(' + (f0 * spw * 0.5) + 'px)';
        el('h-r').style.transform = 'translateZ(' + (f0 * sStack) + 'px) rotateY(' + a + 'deg)';
        setShade('p0-so', f0 * 0.08); setShade('p0-si', f0 * 0.14);
        setShade('p1-so', shade(a)); setShade('p1-si', shade(a) * 0.9);
        setCrease('p0-co', 'right', f0); setCrease('p0-ci', 'right', f0);
        setCrease('p1-co', 'left', f0); setCrease('p1-ci', 'left', f0);
      } else if (ft === 'tri-fold' && el('h-l')) {
        const lA = f0 * 177.5, rA = -f1 * 179;
        setDelay(el('h-l'), delayOf('f0', 260));
        setDelay(el('h-r'), delayOf('f1', 260));
        el('h-l').style.transform = 'translateZ(' + (f0 * sStack * 2.5) + 'px) rotateY(' + lA + 'deg)';
        el('h-r').style.transform = 'translateZ(' + (f1 * sStack) + 'px) rotateY(' + rA + 'deg)';
        setShade('p1-so', avgAll * 0.1); setShade('p1-si', f1 * 0.12 + f0 * 0.08);
        setShade('p0-so', shade(lA) * 0.85); setShade('p0-si', shade(lA));
        setShade('p2-so', shade(rA)); setShade('p2-si', shade(rA) * 0.85 + f0 * 0.08);
        setCrease('p0-co', 'right', f0); setCrease('p0-ci', 'right', f0);
        setCrease('p2-co', 'left', f1); setCrease('p2-ci', 'left', f1);
      } else if (ft === 'z-fold' && el('h-l')) {
        const lA = f0 * 177.5, rA = f1 * 177.5;
        setDelay(el('h-l'), delayOf('f0', 120));
        setDelay(el('h-r'), delayOf('f1', 120));
        el('h-l').style.transform = 'translateZ(' + (f0 * sStack) + 'px) rotateY(' + lA + 'deg)';
        el('h-r').style.transform = 'translateZ(' + (-f1 * sStack) + 'px) rotateY(' + rA + 'deg)';
        setShade('p0-so', shade(lA) * 0.75); setShade('p0-si', shade(lA));
        setShade('p2-so', shade(rA)); setShade('p2-si', shade(rA) * 0.75);
      } else if (ft === 'open-gate-fold' && el('h-l')) {
        const lA = f0 * 178, rA = -f1 * 178;
        setDelay(el('h-l'), delayOf('f0', 90));
        setDelay(el('h-r'), delayOf('f1', 90));
        el('h-l').style.transform = 'translateZ(' + (f0 * sStack) + 'px) rotateY(' + lA + 'deg)';
        el('h-r').style.transform = 'translateZ(' + (f1 * sStack) + 'px) rotateY(' + rA + 'deg)';
        setShade('p0-so', shade(lA)); setShade('p2-so', shade(rA));
        setShade('p1-so', avgAll * 0.14);
      } else if (ft === 'closed-gate-fold' && el('h-spine')) {
        const sA = -f0 * 179, gL = f1 * 179, gR = -f2 * 179;
        setDelay(el('h-root'), delayOf('f0', 200));
        setDelay(el('h-spine'), delayOf('f0', 200));
        setDelay(el('h-gl'), delayOf('f1', 200));
        setDelay(el('h-gr'), delayOf('f2', 200));
        el('h-root').style.transform = 'translateX(' + (f0 * spw * 0.5) + 'px)';
        el('h-gl').style.transform = 'translateZ(' + (f1 * sStack) + 'px) rotateY(' + gL + 'deg)';
        el('h-spine').style.transform = 'translateZ(' + (f0 * sStack * 4.4) + 'px) rotateY(' + sA + 'deg)';
        el('h-gr').style.transform = 'translateZ(' + (f2 * sStack * 1.2) + 'px) rotateY(' + gR + 'deg)';
        setShade('p0-so', shade(gL)); setShade('p2-so', shade(sA)); setShade('p3-so', shade(gR));
      } else if (ft === 'accordion-fold' && el('h-1')) {
        const a1 = -f0 * 178.5, a2 = f1 * 178.5, a3 = -f2 * 178.5;
        setDelay(el('h-1'), delayOf('f0', 160));
        setDelay(el('h-2'), delayOf('f1', 160));
        setDelay(el('h-3'), delayOf('f2', 160));
        el('h-root').style.transform = 'translateX(' + (avgAll * spw * 1.45) + 'px)';
        el('h-1').style.transform = 'translateZ(' + (f0 * sStack) + 'px) rotateY(' + a1 + 'deg)';
        el('h-2').style.transform = 'translateZ(' + (-f1 * sStack * 1.1) + 'px) rotateY(' + a2 + 'deg)';
        el('h-3').style.transform = 'translateZ(' + (f2 * sStack) + 'px) rotateY(' + a3 + 'deg)';
        setShade('p1-so', shade(a1) * 0.9); setShade('p2-so', shade(a2) * 0.7); setShade('p3-so', shade(a3) * 0.9);
      } else if (ft === 'barrel-fold' && el('h-1')) {
        const b1 = -f0 * 179, b2 = -f1 * 179, b3 = -f2 * 179;
        setDelay(el('h-1'), delayOf('f0', 220));
        setDelay(el('h-2'), delayOf('f1', 220));
        setDelay(el('h-3'), delayOf('f2', 220));
        el('h-root').style.transform = 'translateX(' + (avgAll * spw * 1.4) + 'px)';
        el('h-1').style.transform = 'translateZ(' + (f0 * sStack * 5.2) + 'px) rotateY(' + b1 + 'deg)';
        el('h-2').style.transform = 'translateZ(' + (f1 * sStack * 3.7) + 'px) rotateY(' + b2 + 'deg)';
        el('h-3').style.transform = 'translateZ(' + (f2 * sStack * 2.0) + 'px) rotateY(' + b3 + 'deg)';
        setShade('p1-so', shade(b1)); setShade('p2-so', shade(b2) * 0.9); setShade('p3-so', shade(b3));
      } else if (ft === 'double-parallel-fold' && el('h-spine')) {
        const oF = -f0 * 179, iA = -f1 * 179, iB = -f2 * 179;
        setDelay(el('h-root'), delayOf('f0', 180));
        setDelay(el('h-spine'), delayOf('f0', 180));
        setDelay(el('h-gl'), delayOf('f1', 180));
        setDelay(el('h-gr'), delayOf('f2', 180));
        el('h-root').style.transform = 'translateX(' + (f0 * spw * 0.55) + 'px)';
        el('h-gl').style.transform = 'translateZ(' + (-f1 * sStack) + 'px) rotateY(' + iA + 'deg)';
        el('h-spine').style.transform = 'translateZ(' + (f0 * sStack * 2.5) + 'px) rotateY(' + oF + 'deg)';
        el('h-gr').style.transform = 'translateZ(' + (f2 * sStack) + 'px) rotateY(' + iB + 'deg)';
        setShade('p0-so', shade(iA)); setShade('p2-so', shade(oF)); setShade('p3-so', shade(iB) * 0.9);
      } else if (ft === 'half-and-half-fold' && el('h-bot')) {
        const vA = -f0 * 179, hA = -f1 * 179;
        setDelay(el('h-v1'), delayOf('f0', 260));
        setDelay(el('h-v2'), delayOf('f0', 260));
        setDelay(el('h-bot'), delayOf('f1', 260));
        el('h-v1').style.transform = 'translateZ(' + (f0 * sStack) + 'px) rotateY(' + vA + 'deg)';
        el('h-v2').style.transform = 'translateZ(' + (f0 * sStack) + 'px) rotateY(' + vA + 'deg)';
        el('h-bot').style.transform = 'translateZ(' + (-f1 * sStack * 2.2) + 'px) rotateX(' + hA + 'deg)';
        setShade('p1-so', shade(vA)); setShade('p2-so', shade(hA)); setShade('p3-so', shade(vA) * 0.9);
      } else if (ft === 'half-and-trifold' && el('h-l')) {
        const tL = f0 * 178, tR = -f1 * 179, pA = f2 * 179;
        setDelay(el('h-l'), delayOf('f0', 220));
        setDelay(el('h-r'), delayOf('f1', 220));
        setDelay(el('h-pkt'), delayOf('f2', 220));
        el('h-l').style.transform = 'translateZ(' + (f0 * sStack * 3.8) + 'px) rotateY(' + tL + 'deg)';
        el('h-r').style.transform = 'translateZ(' + (f1 * sStack * 2.2) + 'px) rotateY(' + tR + 'deg)';
        el('h-pkt').style.transform = 'translateZ(' + (f2 * sStack) + 'px) rotateX(' + pA + 'deg)';
        setShade('p0-so', shade(tL)); setShade('p2-so', shade(tR));
      }

      gimbal.style.transform = 'translate(' + Math.round(panX) + 'px,' + Math.round(panY) + 'px) rotateX(' + ((standingMode ? -6 : 44) + pitch) + 'deg) rotateY(' + ((showInside ? 180 : 0) + yaw) + 'deg)';
      window.__fitScale = fitScale;
      const zBtn = document.getElementById('btnZoomReset');
      if (zBtn) zBtn.textContent = Math.round(userZoom * 100) + '%';
      const pBtn = document.getElementById('btnPan');
      if (pBtn) pBtn.classList.toggle('active', panMode);
      stage.style.cursor = panMode ? 'move' : 'grab';
      const pct = Math.round(avg * 100);
      range.value = pct;
      sliderFill.style.width = pct + '%';
      sliderThumb.style.left = pct + '%';
      pctLabel.textContent = pct + '%';
      btnFlat.classList.toggle('active', avg < 0.03);
      btnFold.classList.toggle('active', avg > 0.97);
      floorShadow.style.width = Math.max(260, Math.min(720, (1 - avg * 0.5) * 680)) + 'px';
      floorShadow.style.height = standingMode ? '44px' : '64px';
      floorShadow.style.opacity = standingMode ? '0.92' : '0.65';
      const hasClosed = flapKeys.some((k) => flaps[k] > 0.5);
      btnNextLabel.textContent = ft === 'no-fold' ? 'Flip Card' : (hasClosed ? 'Flip Next Open' : 'Close Brochure');
      btnFlipLabel.textContent = showInside ? 'Outside' : 'Inside';
      btnFlip.classList.toggle('active', showInside);
      btnStandLabel.textContent = standingMode ? 'Lay Flat' : 'Stand Up';
      btnStand.classList.toggle('active', !standingMode);
    }

    function applyToggleWithGuard(key) {
      const next = flaps[key] > 0.5 ? 0 : 1;
      flaps[key] = next;
      if (next === 0) coverPairs.forEach(([o,i]) => { if (i === key) flaps[o] = 0; });
      else coverPairs.forEach(([o,i]) => { if (o === key) flaps[i] = 1; });
      motionMode = next === 0 ? 'open' : 'close';
    }

    function buildDom() {
      const out = DATA.outsidePanels;
      const ins = DATA.insidePanels;
      lastScale = -1;
      const dimsAttr = (w, h, x, y) =>
        'data-bw="' + w + '" data-bh="' + h + '"' +
        (x !== undefined ? ' data-bx="' + x + '"' : '') +
        (y !== undefined ? ' data-by="' + y + '"' : '');

      if (ft === 'no-fold') {
        gimbal.innerHTML = '<div ' + dimsAttr(pw, ph) + ' style="position:relative;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,0), safe(ins,0), 'flip', 'p0', pw, ph) + '</div>';
      } else if (ft === 'bi-fold') {
        gimbal.innerHTML = '<div id="h-root" class="hinge" ' + dimsAttr(pw*2, ph) + ' style="position:relative;width:' + (pw*2) + 'px;height:' + ph + 'px;">' +
          '<div ' + dimsAttr(pw, ph, 0, 0) + ' style="position:absolute;left:0;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,0), safe(ins,0), 'f0', 'p0', pw, ph) + '</div>' +
          '<div id="h-r" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,1), safe(ins,1), 'f0', 'p1', pw, ph) + '</div></div>';
      } else if (ft === 'tri-fold' || ft === 'z-fold') {
        gimbal.innerHTML = '<div ' + dimsAttr(pw*3, ph) + ' style="position:relative;width:' + (pw*3) + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' +
          '<div ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,1), safe(ins,1), 'next', 'p1', pw, ph) + '</div>' +
          '<div id="h-l" class="hinge" ' + dimsAttr(pw, ph, 0, 0) + ' style="position:absolute;left:0;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:right center;">' + leafHtml(safe(out,0), safe(ins,0), 'f0', 'p0', pw, ph) + '</div>' +
          '<div id="h-r" class="hinge" ' + dimsAttr(pw, ph, pw*2, 0) + ' style="position:absolute;left:' + (pw*2) + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,2), safe(ins,2), 'f1', 'p2', pw, ph) + '</div></div>';
      } else if (ft === 'open-gate-fold') {
        const centerW = Math.round(pw * 1.9);
        const wingW = Math.round(centerW / 2);
        const seam = 2;
        const doorW = Math.max(20, wingW - seam);
        gimbal.innerHTML = '<div ' + dimsAttr(centerW + wingW*2, ph) + ' style="position:relative;width:' + (centerW + wingW*2) + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' +
          '<div ' + dimsAttr(centerW, ph, wingW, 0) + ' style="position:absolute;left:' + wingW + 'px;top:0;width:' + centerW + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,1), safe(ins,1), 'next', 'p1', centerW, ph) + '</div>' +
          '<div id="h-l" class="hinge" ' + dimsAttr(doorW, ph, seam, 0) + ' style="position:absolute;left:' + seam + 'px;top:0;width:' + doorW + 'px;height:' + ph + 'px;transform-origin:right center;">' + leafHtml(safe(out,0), safe(ins,0), 'f0', 'p0', doorW, ph) + '</div>' +
          '<div id="h-r" class="hinge" ' + dimsAttr(doorW, ph, wingW + centerW, 0) + ' style="position:absolute;left:' + (wingW + centerW) + 'px;top:0;width:' + doorW + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,2), safe(ins,2), 'f1', 'p2', doorW, ph) + '</div></div>';
      } else if (ft === 'closed-gate-fold' || ft === 'double-parallel-fold') {
        gimbal.innerHTML = '<div id="h-root" class="hinge" ' + dimsAttr(pw*4, ph) + ' style="position:relative;width:' + (pw*4) + 'px;height:' + ph + 'px;">' +
          '<div ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,1), safe(ins,1), 'f0', 'p1', pw, ph) +
            '<div id="h-gl" class="hinge" ' + dimsAttr(pw, ph, -pw, 0) + ' style="position:absolute;left:' + (-pw) + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:right center;">' + leafHtml(safe(out,0), safe(ins,0), 'f1', 'p0', pw, ph) + '</div>' +
          '</div>' +
          '<div id="h-spine" class="hinge" ' + dimsAttr(pw, ph, pw*2, 0) + ' style="position:absolute;left:' + (pw*2) + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,2), safe(ins,2), 'f0', 'p2', pw, ph) +
            '<div id="h-gr" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,3), safe(ins,3), 'f2', 'p3', pw, ph) + '</div>' +
          '</div></div>';
      } else if (ft === 'half-and-half-fold') {
        gimbal.innerHTML = '<div ' + dimsAttr(pw*2, ph*2) + ' style="position:relative;width:' + (pw*2) + 'px;height:' + (ph*2) + 'px;transform-style:preserve-3d;">' +
          '<div ' + dimsAttr(pw*2, ph, 0, 0) + ' style="position:absolute;top:0;left:0;width:' + (pw*2) + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' +
            '<div ' + dimsAttr(pw, ph, 0, 0) + ' style="position:absolute;left:0;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,0), safe(ins,0), 'f0', 'p0', pw, ph) + '</div>' +
            '<div id="h-v1" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,1), safe(ins,1), 'f0', 'p1', pw, ph) + '</div>' +
          '</div>' +
          '<div id="h-bot" class="hinge" ' + dimsAttr(pw*2, ph, 0, ph) + ' style="position:absolute;left:0;top:' + ph + 'px;width:' + (pw*2) + 'px;height:' + ph + 'px;transform-origin:top center;">' +
            '<div ' + dimsAttr(pw, ph, 0, 0) + ' style="position:absolute;left:0;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,2), safe(ins,2), 'f1', 'p2', pw, ph) + '</div>' +
            '<div id="h-v2" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,3), safe(ins,3), 'f1', 'p3', pw, ph) + '</div>' +
          '</div></div>';
      } else if (ft === 'half-and-trifold') {
        const topH = Math.round(ph * 0.66);
        const botH = ph - topH;
        gimbal.innerHTML = '<div ' + dimsAttr(pw*3, ph) + ' style="position:relative;width:' + (pw*3) + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' +
          '<div ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' +
            '<div ' + dimsAttr(pw, topH) + ' style="width:' + pw + 'px;height:' + topH + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,1), safe(ins,1), 'next', 'p1', pw, topH) + '</div>' +
            '<div id="h-pkt" class="hinge" data-flap="f2" ' + dimsAttr(pw, botH) + ' style="width:' + pw + 'px;height:' + botH + 'px;transform-origin:top center;background:' + esc(DATA.primaryAccent || '#10b981') + ';color:#0f172a;border:1px solid rgba(15,23,42,0.15);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;cursor:pointer;">Fold-Up Pocket</div>' +
          '</div>' +
          '<div id="h-l" class="hinge" ' + dimsAttr(pw, topH, 0, 0) + ' style="position:absolute;left:0;top:0;width:' + pw + 'px;height:' + topH + 'px;transform-origin:right center;">' + leafHtml(safe(out,0), safe(ins,0), 'f0', 'p0', pw, topH) + '</div>' +
          '<div id="h-r" class="hinge" ' + dimsAttr(pw, topH, pw*2, 0) + ' style="position:absolute;left:' + (pw*2) + 'px;top:0;width:' + pw + 'px;height:' + topH + 'px;transform-origin:left center;">' + leafHtml(safe(out,2), safe(ins,2), 'f1', 'p2', pw, topH) + '</div></div>';
      } else {
        // accordion-fold & barrel-fold 4-panel chain
        gimbal.innerHTML = '<div id="h-root" class="hinge" ' + dimsAttr(pw*4, ph) + ' style="position:relative;width:' + (pw*4) + 'px;height:' + ph + 'px;">' +
          '<div ' + dimsAttr(pw, ph, 0, 0) + ' style="position:absolute;left:0;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-style:preserve-3d;">' + leafHtml(safe(out,0), safe(ins,0), 'f0', 'p0', pw, ph) +
          '<div id="h-1" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,1), safe(ins,1), 'f0', 'p1', pw, ph) +
          '<div id="h-2" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,2), safe(ins,2), 'f1', 'p2', pw, ph) +
          '<div id="h-3" class="hinge" ' + dimsAttr(pw, ph, pw, 0) + ' style="position:absolute;left:' + pw + 'px;top:0;width:' + pw + 'px;height:' + ph + 'px;transform-origin:left center;">' + leafHtml(safe(out,3), safe(ins,3), 'f2', 'p3', pw, ph) +
          '</div></div></div></div></div>';
      }

      gimbal.querySelectorAll('[data-flap]').forEach((node) => {
        node.addEventListener('click', (ev) => {
          if (moved) return;
          ev.stopPropagation();
          const key = node.getAttribute('data-flap');
          stage.classList.remove('no-anim');
          if (key === 'flip') {
            showInside = !showInside;
            triggerFlipSound(showInside ? 'forward' : 'backward', false);
          } else if (key === 'next') {
            const openOrder = closingOrder.slice().reverse();
            const k = openOrder.find((x) => flaps[x] > 0.5);
            if (k) {
              motionMode = 'open';
              flaps[k] = 0;
              triggerFlipSound('forward', false);
            } else {
              motionMode = 'close';
              flapKeys.forEach((x) => flaps[x] = 1);
              triggerFlipSound('backward', flapKeys.length > 1);
            }
          } else if (key) {
            const opening = flaps[key] <= 0.5 ? false : true;
            applyToggleWithGuard(key);
            triggerFlipSound(opening ? 'forward' : 'backward', false);
          }
          updateTransforms();
        });
      });
      updateTransforms();
    }

    range.addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      stage.classList.add('no-anim');
      motionMode = 'scrub';
      flaps = mapSlider(v);
      updateTransforms();
    });
    document.getElementById('btnNext').onclick = () => {
      stage.classList.remove('no-anim');
      if (ft === 'no-fold') {
        showInside = !showInside;
        triggerFlipSound(showInside ? 'forward' : 'backward', false);
      } else {
        const openOrder = closingOrder.slice().reverse();
        const k = openOrder.find((x) => flaps[x] > 0.5);
        if (k) {
          motionMode = 'open';
          flaps[k] = 0;
          triggerFlipSound('forward', false);
        } else {
          motionMode = 'close';
          flapKeys.forEach((x) => flaps[x] = 1);
          triggerFlipSound('backward', flapKeys.length > 1);
        }
      }
      updateTransforms();
    };
    btnFlat.onclick = () => { stage.classList.remove('no-anim'); motionMode = 'open'; flaps = { f0: 0, f1: 0, f2: 0 }; triggerFlipSound('forward', flapKeys.length > 1); updateTransforms(); };
    btnFold.onclick = () => { stage.classList.remove('no-anim'); motionMode = 'close'; flaps = { f0: 1, f1: 1, f2: 1 }; triggerFlipSound('backward', flapKeys.length > 1); updateTransforms(); };
    btnFlip.onclick = () => { showInside = !showInside; triggerFlipSound(showInside ? 'forward' : 'backward', false); updateTransforms(); };
    btnStand.onclick = () => { standingMode = !standingMode; updateTransforms(); };
    document.getElementById('btnReset').onclick = () => { stage.classList.remove('no-anim'); motionMode = 'close'; yaw = -18; pitch = 4; panX = 0; panY = 0; panMode = false; standingMode = true; const v = ft === 'no-fold' ? 0 : 1; flaps = { f0: v, f1: v, f2: v }; setZoomSmooth(1); updateTransforms(); };
    document.getElementById('btnPan').onclick = () => { panMode = !panMode; updateTransforms(); };
    document.getElementById('btnZoomOut').onclick = () => { setZoomSmooth(userZoom - 0.15); };
    document.getElementById('btnZoomIn').onclick = () => { setZoomSmooth(userZoom + 0.15); };
    document.getElementById('btnZoomReset').onclick = () => { panX = 0; panY = 0; setZoomSmooth(1); updateTransforms(); };
    const btnSound = document.getElementById('btnSound');
    if (btnSound) {
      btnSound.onclick = () => {
        soundEnabled = !soundEnabled;
        const onI = document.getElementById('iconSoundOn');
        const offI = document.getElementById('iconSoundOff');
        if (onI) onI.style.display = soundEnabled ? 'block' : 'none';
        if (offI) offI.style.display = soundEnabled ? 'none' : 'block';
        btnSound.title = soundEnabled ? 'Mute curl-flip sound' : 'Unmute curl-flip sound';
      };
    }

    stage.addEventListener('contextmenu', (e) => e.preventDefault());
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.ctrlKey ? 0.012 : 0.0018;
      setZoomSmooth(userZoom * Math.exp(-e.deltaY * factor));
    }, { passive: false });

    let drag = null;
    let pinch = null;
    let lastPinchAt = 0;

    function getTouchMetrics(touches) {
      const a = touches[0], b = touches[1];
      return {
        dist: Math.max(10, Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)),
        midX: (a.clientX + b.clientX) / 2,
        midY: (a.clientY + b.clientY) / 2,
      };
    }

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        const m = getTouchMetrics(e.touches);
        pinch = { dist: m.dist, midX: m.midX, midY: m.midY, startZoom: userZoom, startPanX: panX, startPanY: panY };
        drag = null;
        moved = true;
        lastPinchAt = Date.now();
        stage.classList.add('dragging');
      }
    }, { passive: false });

    stage.addEventListener('touchmove', (e) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        const m = getTouchMetrics(e.touches);
        if (!pinch) {
          pinch = { dist: m.dist, midX: m.midX, midY: m.midY, startZoom: userZoom, startPanX: panX, startPanY: panY };
          drag = null;
          stage.classList.add('dragging');
        }
        moved = true;
        lastPinchAt = Date.now();
        if (zoomRaf) { cancelAnimationFrame(zoomRaf); zoomRaf = null; }
        userZoom = Math.max(0.45, Math.min(2.5, Number((pinch.startZoom * (m.dist / pinch.dist)).toFixed(3))));
        renderedZoom = userZoom;
        panX = Math.max(-700, Math.min(700, pinch.startPanX + (m.midX - pinch.midX)));
        panY = Math.max(-700, Math.min(700, pinch.startPanY + (m.midY - pinch.midY)));
        updateTransforms();
      }
    }, { passive: false });

    function endTouch(e) {
      if (e.touches.length < 2 && pinch) {
        pinch = null;
        drag = null;
        lastPinchAt = Date.now();
        stage.classList.remove('dragging');
        setTimeout(() => { if (Date.now() - lastPinchAt >= 240) moved = false; }, 260);
      }
    }
    stage.addEventListener('touchend', endTouch, { passive: true });
    stage.addEventListener('touchcancel', endTouch, { passive: true });

    stage.addEventListener('pointerdown', (e) => {
      if (pinch) return;
      const shouldPan = panMode || e.button === 1 || e.button === 2 || e.shiftKey;
      drag = { mode: shouldPan ? 'pan' : 'orbit', x: e.clientX, y: e.clientY, yaw, pitch, panX, panY };
      if (Date.now() - lastPinchAt > 260) moved = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (pinch || !drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) { moved = true; stage.classList.add('dragging'); }
      if (!moved) return;
      if (drag.mode === 'pan') {
        panX = Math.max(-700, Math.min(700, drag.panX + dx));
        panY = Math.max(-700, Math.min(700, drag.panY + dy));
      } else {
        yaw = Math.max(-165, Math.min(165, drag.yaw + dx * 0.45));
        pitch = Math.max(-45, Math.min(55, drag.pitch - dy * 0.35));
      }
      gimbal.style.transform = 'translate(' + Math.round(panX) + 'px,' + Math.round(panY) + 'px) rotateX(' + ((standingMode ? -6 : 44) + pitch) + 'deg) rotateY(' + ((showInside ? 180 : 0) + yaw) + 'deg)';
    });
    window.addEventListener('resize', updateTransforms);
    window.addEventListener('pointerup', () => {
      if (pinch) return;
      drag = null;
      stage.classList.remove('dragging');
      if (moved) setTimeout(() => { if (Date.now() - lastPinchAt >= 240) moved = false; }, 20);
    });
    buildDom();
  </script>
</body>
</html>`;
}
