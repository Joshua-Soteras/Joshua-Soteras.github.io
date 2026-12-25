import { prefersReducedMotion } from './armiger';
import { play } from './sfx';
import { goToSection, sectionOf, type SectionId } from './route';

/** Fired by `warpTo`; the WarpOverlay (mounted once in the layout) plays the effect and makes the jump. */
export const WARP_EVENT = 'soteras:warp';
export type WarpDetail = { id: string };

/**
 * Bring an element on screen once it exists. The section being switched to may still be fetching its code
 * (Skills, Contact), so this waits up to ~2 s for the element, then scrolls it to the top of the view.
 */
export function revealWhenReady(id: string, onFound?: (el: HTMLElement) => void) {
  const started = performance.now();
  const tick = () => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
      onFound?.(el);
      return;
    }
    if (performance.now() - started < 2000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Switch to the section that holds `id`, and, when `id` is an element inside it (a card, a role), scroll to it. */
export function jumpTo(id: string, onFound?: (el: HTMLElement) => void) {
  const section = sectionOf(id);
  if (!section) return;
  goToSection(section as SectionId);
  if (section !== id) revealWhenReady(id, onFound);
}

/**
 * Jump to a section (or to a card inside one) the way Noctis warps: a flash of blue light-streaks and crystal
 * shards, and the window changes at the peak of it. With reduced motion, it just changes.
 */
export function warpTo(id: string) {
  if (!sectionOf(id)) return;
  if (prefersReducedMotion()) {
    jumpTo(id);
    return;
  }
  play('warp');
  window.dispatchEvent(new CustomEvent<WarpDetail>(WARP_EVENT, { detail: { id } }));
}
