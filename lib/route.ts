'use client';

import { useSyncExternalStore } from 'react';

/**
 * The menu's sections. The whole site is one screen, like a game's main menu: picking an entry swaps what the
 * window shows instead of scrolling a long page. The section lives in the address as a hash (`#/quests`), so the
 * back button, reloads and shared links land on the same entry. A static export needs no server routes for this.
 *
 * `game` is the menu label: what the section is (STATUS keeps the game's word); `plain` is the small line under it, the
 * Latin for it; `strip` is the shorter label of the phone strip, where all of them must fit
 * across a 360 px screen, and `latin` the tiny line under it there; `title` is the top bar's title.
 */
export const SECTIONS = [
  { id: 'status', game: 'STATUS', plain: 'Conspectus', strip: 'HOME', latin: 'Conspectus', title: 'MAIN MENU' },
  { id: 'about', game: 'ABOUT ME', plain: 'Quis Sum', strip: 'ABOUT', latin: 'Quis Sum', title: 'CHARACTER' },
  { id: 'campaign', game: 'EXPERIENCE', plain: 'Experientia', strip: 'EXPERIENCE', latin: 'Experientia', title: 'CAMPAIGN LOG' },
  { id: 'quests', game: 'PROJECTS', plain: 'Facta Non Verba', strip: 'PROJECTS', latin: 'Facta Non Verba', title: 'QUEST LOG' },
  { id: 'ascension', game: 'SKILLS', plain: 'Artes', strip: 'SKILLS', latin: 'Artes', title: 'ASCENSION' },
  { id: 'beacon', game: 'CONTACT', plain: 'Nuntius', strip: 'CONTACT', latin: 'Nuntius', title: 'BEACON' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

const IDS = SECTIONS.map((s) => s.id) as readonly string[];
export const DEFAULT_SECTION: SectionId = 'status';

// Old in-page anchors (#about, #experience…) from links shared before the menu existed still land somewhere sensible.
const LEGACY: Record<string, SectionId> = {
  about: 'status',
  experience: 'campaign',
  projects: 'quests',
  skills: 'ascension',
  contact: 'beacon',
};

function parse(hash: string): SectionId {
  const h = hash.replace(/^#\/?/, '').split('/')[0].toLowerCase();
  if (IDS.includes(h)) return h as SectionId;
  return LEGACY[h] ?? DEFAULT_SECTION;
}

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  window.addEventListener('popstate', cb);
  return () => {
    window.removeEventListener('hashchange', cb);
    window.removeEventListener('popstate', cb);
  };
};

/** The section in the address bar. The server render (and the loader) always sees the overview. */
export function useSection(): SectionId {
  return useSyncExternalStore(subscribe, () => parse(location.hash), () => DEFAULT_SECTION);
}

/** Show a section. Adds a history entry (unless it is already showing) and starts the new section at its top. */
export function goToSection(id: SectionId) {
  if (parse(location.hash) !== id || !location.hash) {
    history.pushState(null, '', `#/${id}`);
    // pushState does not fire hashchange; tell useSection ourselves
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/** Which section holds an element id used by the contact scene's weapon links (see lib/armTargets.ts). */
export function sectionOf(elementId: string): SectionId | null {
  if (IDS.includes(elementId)) return elementId as SectionId;
  if (elementId.startsWith('project-')) return 'quests';
  if (elementId.startsWith('experience-')) return 'campaign';
  return LEGACY[elementId] ?? null;
}
