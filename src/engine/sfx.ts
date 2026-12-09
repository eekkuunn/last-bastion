/**
 * Procedural Web Audio API sound effects engine for Last Bastion.
 * Zero external audio assets, zero React imports.
 *
 * Lazily initializes a singleton AudioContext on first user interaction,
 * routes all voices through a masterGain node (~0.35), and persists mute
 * state in localStorage under `lb_sfx_muted`.
 */

export const SFX_MUTED_STORAGE_KEY = 'lb_sfx_muted';

const DEFAULT_MASTER_VOLUME = 0.35;

type AudioContextCtor = typeof AudioContext;
type MuteListener = (muted: boolean) => void;

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let mutedState: boolean = readInitialMuted();
const muteListeners = new Set<MuteListener>();

function readInitialMuted(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(SFX_MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistMuted(muted: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SFX_MUTED_STORAGE_KEY, muted ? 'true' : 'false');
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

function getAudioContext(): { ctx: AudioContext; out: GainNode } | null {
  if (mutedState) return null;
  if (typeof window === 'undefined') return null;

  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext;
  if (!Ctor) return null;

  try {
    if (!audioCtx) {
      audioCtx = new Ctor();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = mutedState ? 0 : DEFAULT_MASTER_VOLUME;
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {
        // Browser may still block until next gesture; fail silently
      });
    }

    if (!masterGain) return null;
    return { ctx: audioCtx, out: masterGain };
  } catch {
    return null;
  }
}

function getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function startTime(ctx: AudioContext, delayMs = 0): number {
  return ctx.currentTime + Math.max(0, delayMs) / 1000;
}

function createNoiseVoice(
  ctx: AudioContext,
  out: AudioNode,
  t0: number,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  q: number,
  peakGain: number,
  attackSec = 0.004,
): void {
  const src = ctx.createBufferSource();
  src.buffer = getWhiteNoiseBuffer(ctx);
  // Offset slightly into buffer so rapid bursts don't share identical phase
  const maxOffset = Math.max(0, src.buffer.duration - duration - 0.05);
  const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, t0);
  filter.frequency.setValueAtTime(Math.max(20, freqStart), t0);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(20, freqEnd),
    t0 + duration,
  );

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peakGain, t0 + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);

  src.start(t0, offset, duration + 0.02);
  src.stop(t0 + duration + 0.02);
}

function createToneVoice(
  ctx: AudioContext,
  out: AudioNode,
  t0: number,
  duration: number,
  type: OscillatorType,
  freqStart: number,
  freqEnd: number,
  peakGain: number,
  attackSec = 0.005,
  lowpassFreq?: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      t0 + duration,
    );
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(peakGain, t0 + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  if (lowpassFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpassFreq, t0);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(out);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

// ============================================================================
// Public Mute Controls
// ============================================================================

export function isSfxMuted(): boolean {
  return mutedState;
}

export function setSfxMuted(muted: boolean): void {
  mutedState = muted;
  persistMuted(muted);
  if (audioCtx && masterGain) {
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(muted ? 0 : DEFAULT_MASTER_VOLUME, now);
  }
  for (const listener of muteListeners) {
    listener(mutedState);
  }
}

export function toggleSfxMuted(): boolean {
  const next = !mutedState;
  setSfxMuted(next);
  if (!next) {
    // Subtle tactile confirmation when re-enabling SFX
    playCard();
  }
  return next;
}

export function subscribeSfxMuted(listener: MuteListener): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

// ============================================================================
// Synthesized Tactical Sound Effects
// ============================================================================

/** Crisp, snappy paper/tactical card flick (~60ms bandpass noise burst). */
export function playCard(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  createNoiseVoice(ctx, out, t0, 0.06, 'bandpass', 1750, 2650, 2.2, 0.45, 0.004);
  createToneVoice(ctx, out, t0, 0.045, 'triangle', 420, 240, 0.14, 0.002);
}

/** Metallic scrap clink + two quick high triangle confirmation pings. */
export function playBuy(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Brief metallic scrap clink
  createNoiseVoice(ctx, out, t0, 0.035, 'highpass', 3200, 5000, 1.8, 0.22, 0.002);
  // Two crisp confirmation pings (B5 -> E6)
  createToneVoice(ctx, out, t0, 0.11, 'triangle', 987.77, 987.77, 0.28, 0.004);
  createToneVoice(
    ctx,
    out,
    t0 + 0.065,
    0.16,
    'triangle',
    1318.51,
    1318.51,
    0.32,
    0.004,
  );
}

/** Heavy industrial ratchet/clank for Barricades, Traps, Turrets, and Upgrades. */
export function playBuild(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Industrial low square thud
  createToneVoice(ctx, out, t0, 0.13, 'square', 155, 52, 0.32, 0.004, 420);
  // Ratchet click + short metallic ring
  createNoiseVoice(
    ctx,
    out,
    t0 + 0.015,
    0.075,
    'bandpass',
    1600,
    900,
    4.0,
    0.34,
    0.003,
  );
  createToneVoice(
    ctx,
    out,
    t0 + 0.04,
    0.18,
    'triangle',
    1180,
    1090,
    0.18,
    0.003,
  );
}

/** Sharp metallic swing + dull impact thud (Crowbar, Machete). */
export function playMelee(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Metallic whoosh swing
  createNoiseVoice(ctx, out, t0, 0.085, 'bandpass', 1800, 520, 2.4, 0.36, 0.006);
  // Heavy impact thud right after swing
  createToneVoice(
    ctx,
    out,
    t0 + 0.045,
    0.14,
    'triangle',
    185,
    46,
    0.55,
    0.003,
    460,
  );
  createNoiseVoice(
    ctx,
    out,
    t0 + 0.045,
    0.07,
    'lowpass',
    950,
    240,
    0.9,
    0.35,
    0.002,
  );
}

/** Punchy firearm crack + sub-bass kick; deeper/wider boom when heavy=true. */
export function playGunshot(heavy = false, delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  const crackDur = heavy ? 0.24 : 0.13;
  const kickDur = heavy ? 0.22 : 0.11;

  // Filtered white-noise muzzle crack
  createNoiseVoice(
    ctx,
    out,
    t0,
    crackDur,
    'lowpass',
    heavy ? 3600 : 4400,
    heavy ? 180 : 380,
    heavy ? 1.1 : 0.8,
    heavy ? 0.72 : 0.56,
    0.002,
  );

  // Sub-bass body kick
  createToneVoice(
    ctx,
    out,
    t0,
    kickDur,
    'sine',
    heavy ? 135 : 165,
    heavy ? 28 : 42,
    heavy ? 0.7 : 0.48,
    0.002,
  );

  if (heavy) {
    // Secondary metallic bolt/echo tail
    createNoiseVoice(
      ctx,
      out,
      t0 + 0.03,
      0.26,
      'bandpass',
      820,
      260,
      1.2,
      0.28,
      0.01,
    );
  }
}

/** Deep low-end rumble + filtered noise roar (Claymore, Molotov, Flamethrower, Flare, Volatile). */
export function playExplosion(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Deep shockwave punch
  createToneVoice(ctx, out, t0, 0.48, 'sine', 96, 24, 0.75, 0.004);
  createToneVoice(ctx, out, t0, 0.34, 'triangle', 140, 32, 0.4, 0.004, 240);
  // Wide filtered roar
  createNoiseVoice(ctx, out, t0, 0.56, 'lowpass', 1200, 120, 0.9, 0.7, 0.008);
  // Crisp ignition transient
  createNoiseVoice(ctx, out, t0, 0.09, 'bandpass', 2400, 600, 1.4, 0.35, 0.002);
}

/** Crisp low squelch/crunch confirmation when a zombie drops to 0 HP. */
export function playZombieKill(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  createNoiseVoice(ctx, out, t0, 0.11, 'bandpass', 920, 240, 2.8, 0.44, 0.003);
  createToneVoice(ctx, out, t0, 0.1, 'sawtooth', 220, 68, 0.26, 0.003, 520);
}

/** Heavy concrete impact + warning thud when Barricade or Tower takes damage. */
export function playTowerHit(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Heavy concrete thud
  createToneVoice(ctx, out, t0, 0.24, 'triangle', 112, 30, 0.68, 0.003, 300);
  createNoiseVoice(ctx, out, t0, 0.18, 'lowpass', 720, 150, 1.2, 0.5, 0.004);
  // Subtle structural warning pulse
  createToneVoice(
    ctx,
    out,
    t0 + 0.03,
    0.16,
    'square',
    82,
    58,
    0.22,
    0.006,
    220,
  );
}

/** Warm, restrained atmospheric synth chord (minor-to-major swell) at Dawn. */
export function playDawnChime(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Subtle D minor triad -> lifts to D major (F4 -> F#4)
  createToneVoice(ctx, out, t0, 0.65, 'triangle', 293.66, 293.66, 0.2, 0.05, 1100); // D4
  createToneVoice(ctx, out, t0, 0.3, 'sine', 349.23, 349.23, 0.16, 0.04); // F4
  createToneVoice(ctx, out, t0 + 0.04, 0.65, 'triangle', 440.0, 440.0, 0.18, 0.05, 1200); // A4
  createToneVoice(
    ctx,
    out,
    t0 + 0.24,
    0.6,
    'sine',
    369.99,
    369.99,
    0.2,
    0.06,
  ); // F#4
  createToneVoice(
    ctx,
    out,
    t0 + 0.3,
    0.6,
    'triangle',
    587.33,
    587.33,
    0.12,
    0.06,
    1400,
  ); // D5
}

/** Dark, solemn low-brass/sawtooth sting when a Survivor is permanently LOST. */
export function playSurvivorLost(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Solemn descending minor second (Eb3 -> D3) + dark fifth pedal (A2)
  createToneVoice(ctx, out, t0, 0.32, 'sawtooth', 155.56, 152.0, 0.22, 0.03, 540);
  createToneVoice(
    ctx,
    out,
    t0 + 0.26,
    0.52,
    'sawtooth',
    146.83,
    142.0,
    0.24,
    0.04,
    420,
  );
  createToneVoice(ctx, out, t0 + 0.05, 0.72, 'triangle', 110.0, 98.0, 0.22, 0.06, 360);
}

/** Ominous cinematic Dusk war-horn drone + sub-bass brass & distant thunder rumble (~1.85s). */
export function playHordeSiren(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // 1. Deep sub-bass sine pedal (55Hz A1 -> 51.9Hz G#1 sag)
  const subOsc = ctx.createOscillator();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(55, t0);
  subOsc.frequency.exponentialRampToValueAtTime(51.9, t0 + 1.8);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.0001, t0);
  subGain.gain.linearRampToValueAtTime(0.32, t0 + 0.32);
  subGain.gain.setValueAtTime(0.28, t0 + 1.15);
  subGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.85);

  subOsc.connect(subGain);
  subGain.connect(out);
  subOsc.start(t0);
  subOsc.stop(t0 + 1.88);

  // 2. Dark detuned brass war-horn (two sawtooth voices around 82Hz -> 73.4Hz through sweeping lowpass ~350Hz)
  const hornFilter = ctx.createBiquadFilter();
  hornFilter.type = 'lowpass';
  hornFilter.frequency.setValueAtTime(150, t0);
  hornFilter.frequency.exponentialRampToValueAtTime(360, t0 + 0.55);
  hornFilter.frequency.exponentialRampToValueAtTime(145, t0 + 1.8);
  hornFilter.Q.setValueAtTime(1.8, t0);

  const hornGain = ctx.createGain();
  hornGain.gain.setValueAtTime(0.0001, t0);
  hornGain.gain.linearRampToValueAtTime(0.22, t0 + 0.35);
  hornGain.gain.setValueAtTime(0.2, t0 + 1.05);
  hornGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.82);

  hornFilter.connect(hornGain);
  hornGain.connect(out);

  for (const [startFreq, endFreq] of [
    [82.41, 73.42],
    [81.75, 72.85],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + 1.8);
    osc.connect(hornFilter);
    osc.start(t0);
    osc.stop(t0 + 1.86);
  }

  // 3. Distant thunder / low metallic perimeter rumble
  createNoiseVoice(
    ctx,
    out,
    t0 + 0.04,
    1.72,
    'lowpass',
    240,
    62,
    1.4,
    0.2,
    0.26,
  );
  createToneVoice(ctx, out, t0 + 0.12, 1.45, 'triangle', 110, 98, 0.09, 0.22, 260);
}

/** Extraction chopper pulse + triumphant ascending synth triad on Victory. */
export function playVictory(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  // Subtle rhythmic extraction chopper rotor pulses
  for (let i = 0; i < 6; i += 1) {
    createNoiseVoice(
      ctx,
      out,
      t0 + i * 0.14,
      0.075,
      'lowpass',
      380,
      140,
      1.0,
      0.16,
      0.01,
    );
  }

  // Triumphant ascending C major triad -> C5 swell
  const notes = [
    { freq: 261.63, offset: 0.0, dur: 0.9 }, // C4
    { freq: 329.63, offset: 0.12, dur: 0.85 }, // E4
    { freq: 392.0, offset: 0.24, dur: 0.85 }, // G4
    { freq: 523.25, offset: 0.36, dur: 0.95 }, // C5
  ];
  for (const n of notes) {
    createToneVoice(
      ctx,
      out,
      t0 + n.offset,
      n.dur,
      'triangle',
      n.freq,
      n.freq,
      0.24,
      0.03,
      1800,
    );
  }
}

/** Power-down low drone on Defeat as the Bastion falls dark. */
export function playDefeat(delayMs = 0): void {
  const audio = getAudioContext();
  if (!audio) return;
  const { ctx, out } = audio;
  const t0 = startTime(ctx, delayMs);

  createToneVoice(ctx, out, t0, 1.15, 'sawtooth', 160, 40, 0.3, 0.04, 480);
  createToneVoice(ctx, out, t0 + 0.06, 1.15, 'sine', 110, 32, 0.42, 0.05);
  createNoiseVoice(ctx, out, t0, 0.55, 'lowpass', 420, 90, 1.0, 0.22, 0.04);
}
