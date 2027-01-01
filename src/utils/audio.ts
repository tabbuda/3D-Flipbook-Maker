/**
 * Clean real paper flip audio engine (Web Audio API).
 * Plays the user's trimmed, normalized paper-slide WAV (bundled as base64, zero network lag)
 * cleanly once per completed flip — no synthetic hiss and no artificial drag looping.
 *
 * Includes a retrigger guard (140ms) so click + animation state events never double-fire,
 * subtle pitch variation, and gentle stereo panning (forward: right -> left, backward: left -> right).
 */

import { PAPER_FLIP_WAV_BASE64, COVER_FLIP_WAV_BASE64 } from './paperFlipData';

export type FlipDirection = 'forward' | 'backward' | 'neutral';

interface VoiceHandle {
  stopAt: number;
  fadeOut: (now: number) => void;
}

interface CurlVoice {
  src: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  panner: StereoPannerNode | null;
  active: boolean;
  lastMoveMs: number;
  lastProgress: number;
  smoothedVel: number;
  direction: FlipDirection;
  idleTimer: number | null;
}

const MAX_ACTIVE_VOICES = 4;
const MIN_RETRIGGER_MS = 140;
const CURL_IDLE_MS = 95;

let audioCtx: AudioContext | null = null;
let toneInput: BiquadFilterNode | null = null;
let coverToneInput: BiquadFilterNode | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let masterGain: GainNode | null = null;
let paperBuffer: AudioBuffer | null = null;
let decodePromise: Promise<AudioBuffer | null> | null = null;
let coverBuffer: AudioBuffer | null = null;
let coverDecodePromise: Promise<AudioBuffer | null> | null = null;

const activeVoices: VoiceHandle[] = [];
let activeCurl: CurlVoice | null = null;
let pendingCurlStart: { direction: FlipDirection; progress: number; velocity: number } | null = null;
let lastTriggerMs = 0;

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function ensureAudioGraph(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  if (!masterGain || !masterCompressor || !toneInput) {
    const t = audioCtx.currentTime;

    // Gentle transparent safety high-pass (keeps Mixkit paper-slide natural tone)
    const hpFilter = audioCtx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(320, t);
    hpFilter.Q.setValueAtTime(0.6, t);

    // Soft natural paper tone (no harsh treble hiss)
    const crispFilter = audioCtx.createBiquadFilter();
    crispFilter.type = 'peaking';
    crispFilter.frequency.setValueAtTime(3000, t);
    crispFilter.Q.setValueAtTime(0.9, t);
    crispFilter.gain.setValueAtTime(0, t);

    // Gentle high-frequency noise trim
    const airShelf = audioCtx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.setValueAtTime(5200, t);
    airShelf.gain.setValueAtTime(-3.0, t);

    // Warm smooth top cap
    const softCap = audioCtx.createBiquadFilter();
    softCap.type = 'lowpass';
    softCap.frequency.setValueAtTime(6400, t);
    softCap.Q.setValueAtTime(0.65, t);

    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-18, t);
    masterCompressor.knee.setValueAtTime(18, t);
    masterCompressor.ratio.setValueAtTime(2.5, t);
    masterCompressor.attack.setValueAtTime(0.002, t);
    masterCompressor.release.setValueAtTime(0.09, t);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.13, t);

    hpFilter.connect(crispFilter);
    crispFilter.connect(airShelf);
    airShelf.connect(softCap);
    softCap.connect(masterCompressor);
    masterCompressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    toneInput = hpFilter;

    // Dedicated warm, soft filter chain for Front & Back hardcovers
    const coverHp = audioCtx.createBiquadFilter();
    coverHp.type = 'highpass';
    coverHp.frequency.setValueAtTime(160, t);
    coverHp.Q.setValueAtTime(0.6, t);

    const coverPresence = audioCtx.createBiquadFilter();
    coverPresence.type = 'peaking';
    coverPresence.frequency.setValueAtTime(2500, t);
    coverPresence.Q.setValueAtTime(0.9, t);
    coverPresence.gain.setValueAtTime(0, t);

    const coverLp = audioCtx.createBiquadFilter();
    coverLp.type = 'lowpass';
    coverLp.frequency.setValueAtTime(6200, t);
    coverLp.Q.setValueAtTime(0.65, t);

    coverHp.connect(coverPresence);
    coverPresence.connect(coverLp);
    coverLp.connect(masterCompressor);
    coverToneInput = coverHp;
  }

  if (!paperBuffer && !decodePromise) {
    const ctx = audioCtx;
    decodePromise = new Promise((resolve) => {
      try {
        const ab = base64ToArrayBuffer(PAPER_FLIP_WAV_BASE64);
        const onReady = (decoded: AudioBuffer) => {
          paperBuffer = decoded;
          if (pendingCurlStart && !activeCurl) {
            const pending = pendingCurlStart;
            pendingCurlStart = null;
            mountCurlVoice(pending.direction);
            if (pending.velocity > 0.02) {
              updateCurlSound(pending.progress, pending.velocity, pending.direction);
            }
          }
          resolve(decoded);
        };
        const result = ctx.decodeAudioData(
          ab,
          onReady,
          () => {
            decodePromise = null;
            pendingCurlStart = null;
            resolve(null);
          }
        );
        if (result && typeof (result as Promise<AudioBuffer>).then === 'function') {
          (result as Promise<AudioBuffer>)
            .then(onReady)
            .catch(() => {
              decodePromise = null;
              pendingCurlStart = null;
              resolve(null);
            });
        }
      } catch {
        decodePromise = null;
        pendingCurlStart = null;
        resolve(null);
      }
    });
  }

  if (!coverBuffer && !coverDecodePromise) {
    const ctx = audioCtx;
    coverDecodePromise = new Promise((resolve) => {
      try {
        const ab = base64ToArrayBuffer(COVER_FLIP_WAV_BASE64);
        const result = ctx.decodeAudioData(
          ab,
          (decoded) => {
            coverBuffer = decoded;
            resolve(decoded);
          },
          () => {
            coverDecodePromise = null;
            resolve(null);
          }
        );
        if (result && typeof (result as Promise<AudioBuffer>).then === 'function') {
          (result as Promise<AudioBuffer>)
            .then((decoded) => {
              coverBuffer = decoded;
              resolve(decoded);
            })
            .catch(() => {
              coverDecodePromise = null;
              resolve(null);
            });
        }
      } catch {
        coverDecodePromise = null;
        resolve(null);
      }
    });
  }

  return audioCtx;
}

/** Pre-warm Web Audio graph & decode paper WAV on first user interaction. */
export function warmUpAudio(): void {
  try {
    ensureAudioGraph();
  } catch {
    // ignore
  }
}

function panForDirection(direction: FlipDirection = 'neutral'): { start: number; end: number } {
  if (direction === 'forward') return { start: 0.25, end: -0.2 };
  if (direction === 'backward') return { start: -0.25, end: 0.2 };
  return { start: 0.06, end: -0.06 };
}

function clearCurlIdleTimer(voice: CurlVoice | null): void {
  if (voice && voice.idleTimer !== null) {
    window.clearTimeout(voice.idleTimer);
    voice.idleTimer = null;
  }
}

function disposeCurlVoice(voice: CurlVoice, fadeSec: number): void {
  voice.active = false;
  clearCurlIdleTimer(voice);
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  try {
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0.0001, now, fadeSec);
    voice.src.stop(now + Math.max(0.08, fadeSec * 4));
  } catch {
    // already stopped
  }
  voice.src.onended = () => {
    try {
      voice.src.disconnect();
      voice.filter.disconnect();
      voice.gain.disconnect();
      voice.panner?.disconnect();
    } catch {
      // ignore
    }
  };
}

function mountCurlVoice(direction: FlipDirection): CurlVoice | null {
  const ctx = ensureAudioGraph();
  const dest = toneInput || masterCompressor;
  if (!ctx || !dest || !paperBuffer) return null;

  if (activeCurl) {
    disposeCurlVoice(activeCurl, 0.03);
    activeCurl = null;
  }

  const dur = paperBuffer.duration;
  // Loop strictly across the smooth mid-body friction window so there are zero start/end clicks
  const loopStart = Math.min(0.06, dur * 0.14);
  const loopEnd = Math.max(loopStart + 0.14, dur * 0.86);

  const src = ctx.createBufferSource();
  src.buffer = paperBuffer;
  src.loop = true;
  src.loopStart = loopStart;
  src.loopEnd = Math.min(dur, loopEnd);
  src.playbackRate.setValueAtTime(0.56, ctx.currentTime);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, ctx.currentTime);
  filter.Q.setValueAtTime(0.65, ctx.currentTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);

  const panner =
    typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
  const panRange = panForDirection(direction);
  if (panner) {
    panner.pan.setValueAtTime(panRange.start, ctx.currentTime);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(dest);
  } else {
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
  }

  try {
    src.start(ctx.currentTime, loopStart);
  } catch {
    return null;
  }

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const voice: CurlVoice = {
    src,
    filter,
    gain,
    panner,
    active: true,
    lastMoveMs: nowMs,
    lastProgress: 0,
    smoothedVel: 0,
    direction,
    idleTimer: null,
  };
  activeCurl = voice;
  return voice;
}

/**
 * Starts a single ultra-lightweight continuous paper-curl voice that stays silent until
 * the page actually moves, reusing the already-decoded paper WAV (zero extra assets).
 */
export function startCurlSound(direction: FlipDirection = 'neutral'): void {
  try {
    const ctx = ensureAudioGraph();
    if (!ctx) return;
    if (paperBuffer) {
      mountCurlVoice(direction);
      pendingCurlStart = null;
    } else {
      pendingCurlStart = { direction, progress: 0, velocity: 0 };
    }
  } catch {
    // ignore autoplay errors
  }
}

/**
 * Dynamically modulates playbackRate, lowpass brightness, gain, and stereo pan
 * from real-time curl progress (0..1) and movement speed (|deltaProgress| / sec).
 * Smoothly silences if the user holds the curled page still.
 */
export function updateCurlSound(
  progress: number,
  velocity: number,
  direction?: FlipDirection
): void {
  try {
    const clampedProg = Math.max(0, Math.min(1, progress));
    const safeVel = Math.max(0, Number.isFinite(velocity) ? velocity : 0);

    if (!activeCurl) {
      if (pendingCurlStart) {
        pendingCurlStart.progress = clampedProg;
        pendingCurlStart.velocity = safeVel;
        if (direction) pendingCurlStart.direction = direction;
      }
      return;
    }
    if (!activeCurl.active || !audioCtx) return;

    const voice = activeCurl;
    if (direction && direction !== 'neutral') {
      voice.direction = direction;
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // Smooth speed (0 = still, ~0.35 = slow curl, ~1.0+ = fast curl/flick)
    const normVel = Math.min(1.4, safeVel * 0.55);
    voice.smoothedVel = voice.smoothedVel * 0.58 + normVel * 0.42;
    voice.lastMoveMs = nowMs;
    voice.lastProgress = clampedProg;

    const now = audioCtx.currentTime;
    const isMoving = voice.smoothedVel > 0.025;

    if (isMoving) {
      // Slow gentle curl -> 0.52..0.68x | Medium -> 0.72..0.88x | Fast flick -> up to 1.16x
      const speed01 = Math.min(1, voice.smoothedVel / 1.15);
      const targetRate = 0.52 + speed01 * 0.64;
      const targetCutoff = 1150 + speed01 * 3400;
      // Subtle paper arc envelope: quiet at edges, fullest mid-curl, scales with speed
      const arcBoost = 0.8 + 0.35 * Math.sin(clampedProg * Math.PI);
      const targetGain = Math.min(0.52, (0.08 + speed01 * 0.38) * arcBoost);

      voice.src.playbackRate.setTargetAtTime(targetRate, now, 0.045);
      voice.filter.frequency.setTargetAtTime(targetCutoff, now, 0.05);
      voice.gain.gain.setTargetAtTime(targetGain, now, 0.032);
    } else {
      voice.gain.gain.setTargetAtTime(0.0001, now, 0.055);
    }

    if (voice.panner) {
      const panRange = panForDirection(voice.direction);
      const panVal = panRange.start + (panRange.end - panRange.start) * clampedProg;
      voice.panner.pan.setTargetAtTime(panVal, now, 0.04);
    }

    clearCurlIdleTimer(voice);
    voice.idleTimer = window.setTimeout(() => {
      if (activeCurl === voice && voice.active && audioCtx) {
        voice.smoothedVel = 0;
        try {
          voice.gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.055);
        } catch {
          // ignore
        }
      }
      voice.idleTimer = null;
    }, CURL_IDLE_MS);
  } catch {
    // ignore
  }
}

/**
 * Cleanly fades out the active continuous curl sound when the user releases,
 * finishes flipping, or snaps the page back to its original resting position.
 */
export function stopCurlSound(completed: boolean = false): void {
  pendingCurlStart = null;
  if (!activeCurl) return;
  const voice = activeCurl;
  activeCurl = null;
  disposeCurlVoice(voice, completed ? 0.075 : 0.045);
}

/** Returns whether a continuous curl voice is currently active & audible. */
export function isCurlSoundActive(): boolean {
  return !!(activeCurl && activeCurl.active);
}

function playClipBuffer(
  buffer: AudioBuffer,
  destNode: AudioNode,
  volume: number,
  rate: number,
  direction: FlipDirection
): void {
  const ctx = ensureAudioGraph();
  if (!ctx || !buffer) return;

  const now = ctx.currentTime;

  for (let i = activeVoices.length - 1; i >= 0; i--) {
    if (activeVoices[i].stopAt <= now) {
      activeVoices.splice(i, 1);
    }
  }
  while (activeVoices.length >= MAX_ACTIVE_VOICES) {
    const oldest = activeVoices.shift();
    oldest?.fadeOut(now);
  }

  const playDur = buffer.duration / Math.max(0.5, rate);

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.setValueAtTime(rate, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.018, Math.max(0.01, playDur * 0.1)));
  gain.gain.setValueAtTime(volume, now + Math.max(0.03, playDur - 0.05));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + playDur + 0.012);

  const panRange = panForDirection(direction);
  const panner =
    typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
  if (panner) {
    panner.pan.setValueAtTime(panRange.start, now);
    panner.pan.linearRampToValueAtTime(panRange.end, now + playDur);
    src.connect(gain);
    gain.connect(panner);
    panner.connect(destNode);
  } else {
    src.connect(gain);
    gain.connect(destNode);
  }

  const stopAt = now + playDur + 0.025;
  const handle: VoiceHandle = {
    stopAt,
    fadeOut: (tNow: number) => {
      try {
        gain.gain.cancelScheduledValues(tNow);
        gain.gain.setTargetAtTime(0.0001, tNow, 0.012);
        src.stop(tNow + 0.045);
      } catch {
        // already stopped
      }
    },
  };
  activeVoices.push(handle);

  src.start(now, 0);
  src.stop(stopAt);
  src.onended = () => {
    const idx = activeVoices.indexOf(handle);
    if (idx !== -1) activeVoices.splice(idx, 1);
    try {
      src.disconnect();
      gain.disconnect();
      panner?.disconnect();
    } catch {
      // ignore
    }
  };
}

/**
 * Plays a realistic, unhurried paper flip WAV scaled to flip speed.
 * Normal clicks/flips play gently at ~0.72x; fast swipes scale smoothly up to ~1.02x.
 */
export function playPageTurnSound(
  speedScale: number = 1,
  direction: FlipDirection = 'neutral'
): void {
  try {
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - lastTriggerMs < MIN_RETRIGGER_MS) return;

    const isRapid = perfNow - lastTriggerMs < 260;
    lastTriggerMs = perfNow;

    const ctx = ensureAudioGraph();
    if (!ctx) return;

    const safeScale = Number.isFinite(speedScale) && speedScale > 0 ? speedScale : 1;
    const baseRate = isRapid
      ? Math.min(1.02, Math.max(0.76, 0.78 * safeScale))
      : Math.min(0.98, Math.max(0.58, 0.72 * safeScale));
    const jitter = 0.97 + Math.random() * 0.06;
    const rate = baseRate * jitter;
    const vol = isRapid ? 0.56 : 0.72;

    if (paperBuffer && (toneInput || masterCompressor)) {
      playClipBuffer(paperBuffer, (toneInput || masterCompressor)!, vol, rate, direction);
    } else if (decodePromise) {
      decodePromise.then((buf) => {
        if (buf && (toneInput || masterCompressor)) {
          playClipBuffer(buf, (toneInput || masterCompressor)!, vol, rate, direction);
        }
      });
    }
  } catch {
    // Gracefully ignore browser autoplay errors
  }
}

/**
 * Plays the heavier hardcover book-paging sound exclusively for Front & Back covers.
 */
export function playCoverFlipSound(
  direction: FlipDirection = 'neutral',
  speedScale: number = 1
): void {
  try {
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - lastTriggerMs < MIN_RETRIGGER_MS) return;
    lastTriggerMs = perfNow;

    const ctx = ensureAudioGraph();
    if (!ctx) return;

    const safeScale = Number.isFinite(speedScale) && speedScale > 0 ? speedScale : 1;
    const baseRate = Math.min(0.96, Math.max(0.66, 0.78 * safeScale));
    const rate = baseRate * (0.97 + Math.random() * 0.06);
    const vol = 0.84;
    const dest = coverToneInput || masterCompressor;

    if (coverBuffer && dest) {
      playClipBuffer(coverBuffer, dest, vol, rate, direction);
    } else if (coverDecodePromise) {
      coverDecodePromise.then((buf) => {
        const d = coverToneInput || masterCompressor;
        if (buf && d) playClipBuffer(buf, d, vol, rate, direction);
      });
    }
  } catch {
    // Gracefully ignore browser autoplay errors
  }
}

export const playFlipSound = (_type?: string, direction: FlipDirection = 'neutral') =>
  playPageTurnSound(1, direction);

