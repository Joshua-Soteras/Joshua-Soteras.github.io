'use client';

import { useCallback } from 'react';

/**
 * Keeping the site smooth on laptops that aren't as quick as the one it was built on.
 *
 * Two things live here:
 *
 *  1. LITE MODE. `perf.lite` / `<html data-perf="lite">`. The page watches its own frame rate (see
 *     PerfGovernor); if it is struggling, it quietly drops the costly decoration (drifting clouds,
 *     twinkling, the weapons' glow) and keeps everything you can read and click. The weapons stay whole and keep
 *     their crystal, with a thinner trail. CSS keys off
 *     the attribute, and the weapon engine reads `perf.lite` each frame. Every visit decides afresh: a verdict is
 *     never remembered, so one slow moment (a busy laptop, a phone warming up) can't stick for days.
 *       ?perf=lite   force it on for this page view    ?perf=full   force it off for this page view
 *
 *  2. OFFSCREEN PAUSE. `useOffscreenPause` marks a section `data-offscreen` while it is well out of
 *     view, and CSS pauses every animation inside it, so a glow you can't see costs nothing.
 *
 */

export const perf = { lite: false };

/** The key earlier versions kept a verdict under (a 7-day "lite" memory). Nothing reads it now; it is only cleared. */
export const OLD_STORAGE_KEY = 'soteras-perf';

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
