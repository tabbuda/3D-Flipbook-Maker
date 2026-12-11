/**
 * Web Audio procedural sound synthesizer for crisp, natural book page flips.
 * Pre-builds reusable pink-noise & paper-edge buffers once (zero per-flip GC/allocation)
 * and limits concurrent voices through a master dynamics compressor so rapid flipping
 * plays briskly without lag, clipping, or crashes.
 */

interface VoiceHandle {
  stopAt: number;
  fadeOut: (now: number) => void;
}

let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let masterGain: GainNode | null = null;
let pinkNoiseBuffer: AudioBuffer | null = null;
let crispEdgeBuffer: AudioBuffer | null = null;

const activeVoices: VoiceHandle[] = [];
const MAX_ACTIVE_VOICES = 4;
const MIN_RETRIGGER_MS = 42;
let lastTriggerMs = 0;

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

  if (!masterGain || !masterCompressor) {
    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
    masterCompressor.knee.setValueAtTime(18, audioCtx.currentTime);
    masterCompressor.ratio.setValueAtTime(4, audioCtx.currentTime);
    masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
    masterCompressor.release.setValueAtTime(0.12, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.9, audioCtx.currentTime);

    masterCompressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
  }

  // Pre-generate pink noise buffer once (0.24s) with subtle paper-fiber micro-texture
  if (!pinkNoiseBuffer) {
    const sr = audioCtx.sampleRate;
    const len = Math.floor(sr * 0.24);
    const buf = audioCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;

      const t = i / len;
      // Natural paper arch swell + gentle micro-flutter
      const arch = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const texture = 0.88 + 0.12 * Math.sin(t * 58);
      ch[i] = pink * arch * texture;
    }
    pinkNoiseBuffer = buf;
  }

  // Pre-generate crisp corner-release edge buffer once (0.055s)
  if (!crispEdgeBuffer) {
    const sr = audioCtx.sampleRate;
    const len = Math.floor(sr * 0.055);
    const buf = audioCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      const hp = white - prev * 0.72;
      prev = white;
      const env = Math.exp(-i / (len * 0.28));
      ch[i] = hp * env * 0.65;
    }
    crispEdgeBuffer = buf;
  }

  return audioCtx;
}

/** Pre-warm Web Audio graph on user interaction so first flip has zero latency. */
export function warmUpAudio(): void {
  try {
    ensureAudioGraph();
  } catch {
    // ignore
  }
}

export function playPageTurnSound(speedScale: number = 1): void {
  try {
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - lastTriggerMs < MIN_RETRIGGER_MS) return;

    const isRapid = perfNow - lastTriggerMs < 240;
    lastTriggerMs = perfNow;

    const ctx = ensureAudioGraph();
    if (!ctx || !masterCompressor || !pinkNoiseBuffer || !crispEdgeBuffer) return;

    const now = ctx.currentTime;

    // Retire expired voices and softly duck oldest if rapid flipping hits cap
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      if (activeVoices[i].stopAt <= now) {
        activeVoices.splice(i, 1);
      }
    }
    while (activeVoices.length >= MAX_ACTIVE_VOICES) {
      const oldest = activeVoices.shift();
      oldest?.fadeOut(now);
    }

    const effectiveSpeed = Math.max(0.85, Math.min(1.45, isRapid ? Math.max(speedScale, 1.22) : speedScale));
    const jitter = 0.93 + Math.random() * 0.14;
    const durScale = 1 / effectiveSpeed;

    // 1. Crisp finger-edge lift ("tsst" paper corner catch, 0..38ms)
    const edgeSrc = ctx.createBufferSource();
    edgeSrc.buffer = crispEdgeBuffer;
    edgeSrc.playbackRate.setValueAtTime(jitter * effectiveSpeed, now);

    const edgeFilter = ctx.createBiquadFilter();
    edgeFilter.type = 'bandpass';
    edgeFilter.frequency.setValueAtTime(2900 * jitter, now);
    edgeFilter.frequency.exponentialRampToValueAtTime(1750 * jitter, now + 0.04 * durScale);
    edgeFilter.Q.setValueAtTime(1.35, now);

    const edgeGain = ctx.createGain();
    edgeGain.gain.setValueAtTime(0.0001, now);
    edgeGain.gain.linearRampToValueAtTime(0.11, now + 0.006);
    edgeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045 * durScale);

    edgeSrc.connect(edgeFilter);
    edgeFilter.connect(edgeGain);
    edgeGain.connect(masterCompressor);

    // 2. Main paper arch breeze & dry fiber sweep (10..175ms)
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = pinkNoiseBuffer;
    bodySrc.playbackRate.setValueAtTime((0.96 + Math.random() * 0.12) * effectiveSpeed, now);

    const bodyBand = ctx.createBiquadFilter();
    bodyBand.type = 'bandpass';
    bodyBand.frequency.setValueAtTime(880 * jitter, now);
    bodyBand.frequency.exponentialRampToValueAtTime(2100 * jitter, now + 0.055 * durScale);
    bodyBand.frequency.exponentialRampToValueAtTime(740 * jitter, now + 0.165 * durScale);
    bodyBand.Q.setValueAtTime(0.82, now);

    const bodyWarmth = ctx.createBiquadFilter();
    bodyWarmth.type = 'highpass';
    bodyWarmth.frequency.setValueAtTime(240, now);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.34, now + 0.032 * durScale);
    bodyGain.gain.exponentialRampToValueAtTime(0.14, now + 0.10 * durScale);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.185 * durScale);

    bodySrc.connect(bodyBand);
    bodyBand.connect(bodyWarmth);
    bodyWarmth.connect(bodyGain);
    bodyGain.connect(masterCompressor);

    // 3. Soft page-settle air cushion (95..185ms, warm low-mid air rest)
    const settleSrc = ctx.createBufferSource();
    settleSrc.buffer = pinkNoiseBuffer;
    settleSrc.playbackRate.setValueAtTime(0.85 * effectiveSpeed, now);

    const settleFilter = ctx.createBiquadFilter();
    settleFilter.type = 'lowpass';
    settleFilter.frequency.setValueAtTime(520 * jitter, now + 0.08 * durScale);
    settleFilter.frequency.exponentialRampToValueAtTime(220, now + 0.18 * durScale);

    const settleGain = ctx.createGain();
    const settleStart = now + 0.075 * durScale;
    const settleEnd = now + 0.195 * durScale;
    settleGain.gain.setValueAtTime(0.0001, now);
    settleGain.gain.setValueAtTime(0.0001, settleStart);
    settleGain.gain.linearRampToValueAtTime(0.13, settleStart + 0.025 * durScale);
    settleGain.gain.exponentialRampToValueAtTime(0.0001, settleEnd);

    settleSrc.connect(settleFilter);
    settleFilter.connect(settleGain);
    settleGain.connect(masterCompressor);

    const stopAt = now + 0.21 * durScale;

    const voiceHandle: VoiceHandle = {
      stopAt,
      fadeOut: (tNow: number) => {
        try {
          edgeGain.gain.cancelScheduledValues(tNow);
          edgeGain.gain.setTargetAtTime(0.0001, tNow, 0.008);
          bodyGain.gain.cancelScheduledValues(tNow);
          bodyGain.gain.setTargetAtTime(0.0001, tNow, 0.012);
          settleGain.gain.cancelScheduledValues(tNow);
          settleGain.gain.setTargetAtTime(0.0001, tNow, 0.012);
          edgeSrc.stop(tNow + 0.035);
          bodySrc.stop(tNow + 0.045);
          settleSrc.stop(tNow + 0.045);
        } catch {
          // already stopped
        }
      },
    };
    activeVoices.push(voiceHandle);

    edgeSrc.start(now);
    edgeSrc.stop(now + 0.055 * durScale);
    bodySrc.start(now);
    bodySrc.stop(stopAt);
    settleSrc.start(settleStart);
    settleSrc.stop(stopAt);

    bodySrc.onended = () => {
      const idx = activeVoices.indexOf(voiceHandle);
      if (idx !== -1) activeVoices.splice(idx, 1);
      try {
        edgeSrc.disconnect();
        edgeFilter.disconnect();
        edgeGain.disconnect();
        bodySrc.disconnect();
        bodyBand.disconnect();
        bodyWarmth.disconnect();
        bodyGain.disconnect();
        settleSrc.disconnect();
        settleFilter.disconnect();
        settleGain.disconnect();
      } catch {
        // ignore
      }
    };
  } catch {
    // Gracefully handle browser autoplay policies
  }
}

export const playFlipSound = (_type?: string) => playPageTurnSound();
