import { prefersReducedMotion } from './armiger';
import { play } from './sfx';

/** Fired by `warpTo`; the WarpOverlay (mounted once in the layout) plays the effect and scrolls. */
export const WARP_EVENT = 'soteras:warp';
export type WarpDetail = { id: string };

/**
 * Jump to a section the way Noctis warps: a flash of blue light-streaks and crystal shards,
 * and the page lands on the section at the peak of it. With reduced motion, just scrolls.
 */
export function warpTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  if (prefersReducedMotion()) {
    target.scrollIntoView({ behavior: 'auto' });
    return;
  }
  play('warp');
  window.dispatchEvent(new CustomEvent<WarpDetail>(WARP_EVENT, { detail: { id } }));
}
