'use client';

import { useCallback } from 'react';

/**
 * Keeping the site smooth on laptops that aren't as quick as the one it was built on.
 *
 * Two things live here:
 *
 *  1. LITE MODE. `perf.lite` / `<html data-perf="lite">`. The page watches its own frame rate (see
 *     PerfGovernor); if it is struggling, it quietly drops the costly decoration (drifting clouds,
 *     twinkling, glows, the crystal trail) and keeps everything you can read and click. CSS keys off
 *     the attribute, and the weapon engine reads `perf.lite` each frame.
 *       ?perf=lite   force it on (and remember)        ?perf=full   force it off (and remember)
 *       ?perf=auto   forget both and go back to detecting
 *
 *  2. OFFSCREEN PAUSE. `useOffscreenPause` marks a section `data-offscreen` while it is well out of
 *     view, and CSS pauses every animation inside it, so a glow you can't see costs nothing.
 *
 */

export const perf = { lite: false };

const KEY = 'soteras-perf';
const LITE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // a verdict of "slow" is re-checked after a week

type Stored = { mode: 'lite'; at: number } | { mode: 'full' } | null;

export function readStored(): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    if (raw === 'full') return { mode: 'full' };
    const at = Number(raw.replace('lite:', ''));
    if (raw.startsWith('lite:') && Date.now() - at < LITE_TTL_MS) return { mode: 'lite', at };
  } catch {
    /* storage blocked: just detect afresh every visit */
  }
  return null;
}

export function writeStored(v: Stored) {
  try {
    if (!v) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v.mode === 'full' ? 'full' : `lite:${v.at}`);
  } catch {
    /* ignore */
  }
}

/** Switches lite mode on or off for this page view. */
export function setLite(on: boolean) {
  perf.lite = on;
  document.documentElement.dataset.perf = on ? 'lite' : 'full';
}

/**
 * Marks the element `data-offscreen` while it is more than `margin` px outside the viewport. CSS
 * (`[data-offscreen] *`) pauses every animation inside it meanwhile. Returns a callback ref, so it
 * also works for elements that only mount later (the sections appear once the intro is over).
 */
export function useOffscreenPause<T extends HTMLElement>(margin = 160) {
  return useCallback(
    (el: T | null) => {
      if (!el || typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) el.removeAttribute('data-offscreen');
          else el.setAttribute('data-offscreen', '');
        },
        { rootMargin: `${margin}px 0px` },
      );
      io.observe(el);
      return () => io.disconnect();
    },
    [margin],
  );
}
