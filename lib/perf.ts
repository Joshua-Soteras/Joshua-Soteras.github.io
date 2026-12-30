'use client';

import { useCallback } from 'react';

/**
 * Keeping the site smooth. There is no lite mode: every visit gets the same look (it used to time its own frames and
 * drop decoration when it judged the machine slow, which made the look change from one refresh to the next).
 *
 * OFFSCREEN PAUSE. `useOffscreenPause` marks a section `data-offscreen` while it is well out of view, and CSS pauses
 * every animation inside it, so a glow you can't see costs nothing.
 */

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
