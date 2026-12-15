import { useSyncExternalStore } from 'react';

/**
 * Tiny synthesized sound effects (Web Audio; there are no audio files to load). Sound is OFF by
 * default and nothing is created or played until a visitor switches it on, from the nav or the
 * haven in the footer. The choice is remembered in localStorage.
 */

export type Sfx = 'hover' | 'select' | 'type' | 'warp' | 'cast' | 'summon' | 'chime' | 'unleashed';

const KEY = 'soteras-sound';

let enabled = false;
let loaded = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const listeners = new Set<() => void>();
const lastPlayed: Partial<Record<Sfx, number>> = {};

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    enabled = window.localStorage.getItem(KEY) === '1';
  } catch {
    /* storage blocked: stay off */
  }
}

export function getSoundOn() {
  load();
  return enabled;
}

export function subscribeSound(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Switch sound on or off. Turning it on is a user gesture, so the audio context can start. */
export function setSound(on: boolean) {
  load();
  enabled = on;
  try {
    window.localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
  if (on) play('select');
}

/** React hook: is sound on? (false during SSR, then the saved choice). */
export function useSoundOn() {
  return useSyncExternalStore(subscribeSound, getSoundOn, () => false);
}

function audio(): { c: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return master ? { c: ctx, out: master } : null;
}

// ── building blocks ──────────────────────────────────────────────────────────
function tone(c: AudioContext, out: GainNode, t0: number, f: number, dur: number, gain: number, type: OscillatorType = 'sine', f2?: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.015, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(out);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** A swept band of noise: whooshes and metallic ticks. */
function noise(c: AudioContext, out: GainNode, t0: number, dur: number, gain: number, f1: number, f2: number) {
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(f1, t0);
  bp.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp);
  bp.connect(g);
  g.connect(out);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

type Recipe = (c: AudioContext, out: GainNode, t: number) => void;

// All deliberately quiet: this should sit under the page, not on top of it.
const RECIPES: Record<Sfx, Recipe> = {
  hover: (c, o, t) => tone(c, o, t, 1320, 0.05, 0.03),
  select: (c, o, t) => {
    tone(c, o, t, 880, 0.08, 0.04);
    tone(c, o, t + 0.06, 1320, 0.12, 0.04);
  },
  type: (c, o, t) => tone(c, o, t, 760 + Math.random() * 120, 0.03, 0.012, 'triangle'),
  warp: (c, o, t) => {
    noise(c, o, t, 0.4, 0.07, 400, 4200);
    tone(c, o, t, 220, 0.34, 0.03, 'sine', 1300);
  },
  cast: (c, o, t) => {
    tone(c, o, t, 500, 0.5, 0.03, 'sine', 1800);
    tone(c, o, t + 0.12, 2093, 0.5, 0.018);
    tone(c, o, t + 0.2, 2637, 0.5, 0.014);
  },
  summon: (c, o, t) => {
    // a ringing blade: three metallic partials and a bright tick
    tone(c, o, t, 1760, 0.6, 0.03, 'triangle');
    tone(c, o, t, 2637, 0.45, 0.02, 'triangle');
    tone(c, o, t, 3520, 0.3, 0.012, 'triangle');
    noise(c, o, t, 0.08, 0.05, 3000, 6000);
  },
  chime: (c, o, t) => {
    tone(c, o, t, 784, 0.7, 0.03);
    tone(c, o, t + 0.1, 1175, 0.7, 0.026);
    tone(c, o, t + 0.2, 1568, 0.9, 0.022);
  },
  unleashed: (c, o, t) => {
    noise(c, o, t, 0.6, 0.08, 300, 5000);
    [196, 293.7, 392, 587.3].forEach((f, i) => tone(c, o, t + i * 0.1, f, 1.8 - i * 0.1, 0.035, 'triangle'));
    tone(c, o, t + 0.5, 2093, 1.4, 0.02);
  },
};

const MIN_GAP_MS: Record<Sfx, number> = {
  hover: 90, select: 120, type: 45, warp: 300, cast: 300, summon: 200, chime: 200, unleashed: 500,
};

/** Play a sound effect, if the visitor has turned sound on. Safe to call anywhere, any time. */
export function play(name: Sfx) {
  load();
  if (!enabled) return;
  const now = performance.now();
  if (now - (lastPlayed[name] ?? -Infinity) < MIN_GAP_MS[name]) return;
  lastPlayed[name] = now;
  const a = audio();
  if (!a) return;
  RECIPES[name](a.c, a.out, a.c.currentTime);
}
