import type { BladeShape } from './armiger';

/**
 * ORBIT LAYOUTS: how the fifteen arms (the thirteen Royal Arms, the plain sword and a MacBook Pro) are arranged on their rings.
 *
 * TO CHANGE THE LAYOUT, edit the single line `export const ORBIT_LAYOUT = '...'` below and nothing else. The loader,
 * the hero portrait, the project-card burst and the Konami-code unleash all follow it. The presets:
 *
 *   'one-ring'            All 15 arms on ONE ring, every arm turning the same way. The hero portrait spaces them evenly
 *                         along the ellipse (`heroEven`) because the photo hides the far middle of the ring. This is the
 *                         layout the user had on 2026-12-22 just before asking for two rings again: use it to go back.
 *   'two-rings-same-way'  The original two-ring structure (eight arms on the big outer ring, seven lighter ones, the plain sword
 *                         and the MacBook among them, on a smaller ring set inside and above it) but with BOTH rings turning the SAME way at
 *                         the SAME speed. Both rings are evenly spaced (every 45 and every 360/7 degrees). Because the speeds
 *                         match, the offset between the rings never changes, so the order and the inner ring's start angle
 *                         were searched for the least overlap (see SAME_OUTER / SAME_INNER below).
 *   'two-rings-counter'   The very first layout, exactly as it was: the inner ring turns the OTHER way and a little faster,
 *                         so inner and outer arms drift through each other.
 *
 * Which ring is drawn over which (outer over inner on the near side) is not set here but by DRAW_ORDER in lib/armiger.ts.
 *
 * To add a preset: add its name to `OrbitLayoutName`, add an entry to `LAYOUTS`, and set `ORBIT_LAYOUT` to it. A preset is:
 *   blades    every arm: its shape, which ring (0 outer, 1 inner) and its starting angle on that ring (`phase`, radians)
 *   arrival   the order the arms are called in, as indices into `blades` (loader and portrait); a permutation of 0..14
 *   size      per-arm size multipliers (the star is as wide as it is tall, so it is shrunk when it shares a ring)
 *   heroEven  0 to 1: how far the hero portrait spaces arms evenly along the ellipse instead of by angle
 *   rings     builds the two rings of an orbit from its `main` ring and its `inner` ring (each orbit defines both)
 *
 * After changing it run `npx tsc --noEmit && npm run lint`, and look at the loader, the hero portrait, a project-card click
 * and the Konami code (up up down down left right left right B A). The notes and pictures of every preset are kept in
 * soteras-portfolio-archive/royal-arms/orbit-layouts.md (outside the repo, next to HANDOFF_soteras-portfolio.md).
 */
export const ORBIT_LAYOUT: OrbitLayoutName = 'two-rings-same-way';

export type OrbitLayoutName = 'one-ring' | 'two-rings-same-way' | 'two-rings-counter';

/** rx/ry: ellipse radii; dir: spin direction; speed: rad/s; scale: blade size (1 = 100 units long); dy: how far the ring sits below the orbit's centre. */
export type Ring = { rx: number; ry: number; dir: 1 | -1; speed: number; scale: number; dy?: number };

/** Which orbit a ring belongs to: the boot screen, the hero portrait, a project card, or the full-screen unleash. */
export type OrbitKind = 'loader' | 'portrait' | 'card' | 'unleashed';

type Slot = { shape: BladeShape; ring: 0 | 1; phase: number };

type OrbitLayout = {
  blades: Slot[];
  arrival: number[];
  size: Partial<Record<BladeShape, number>>;
  heroEven: number;
  rings: (kind: OrbitKind, main: Ring, inner: Ring) => [Ring, Ring];
};

const TAU = Math.PI * 2;
/** `shapes` spread evenly round ring `ring`, starting `offset` radians in. */
const around = (shapes: BladeShape[], ring: 0 | 1, offset = 0): Slot[] =>
  shapes.map((shape, i) => ({ shape, ring, phase: offset + (i * TAU) / shapes.length }));

// ── one-ring ──
// the widest arms (axe, star, shield, bow, greatsword) are spread out so none sits beside another
const ONE_RING: BladeShape[] = ['axe', 'katana', 'mystic', 'star', 'wise', 'trident', 'shield', 'mace', 'bow', 'scepter', 'tall', 'wanderer', 'father', 'laptop', 'sword'];

// ── two-rings-counter: the first layout, exactly as it was ──
const COUNTER_OUTER: BladeShape[] = ['father', 'axe', 'trident', 'shield', 'mystic', 'mace', 'scepter', 'tall', 'wise'];
const COUNTER_INNER: BladeShape[] = ['katana', 'star', 'wanderer', 'bow', 'sword', 'laptop'];

// ── two-rings-same-way: eight arms on the outer ring, seven on the inner (the plain sword and the MacBook ride the inner ring) ──
// Both rings are evenly spaced: the outer arms every 45 degrees from angle 0, the inner ones every 360/7 degrees from
// SAME_INNER_START. The slot order and that start angle were found by searching (soteras-portfolio-archive/tools/optimize_layout.js,
// run with N1=7), scoring the overlap of each arm's real shape (blade, guard, head...) in the hero, the loader and the card burst.
// The heavy arms (father, axe, tall, shield, mace) stay outside and the sword stays inside; the rest were free to pick a ring.
// Seven inner arms rather than six: half the inner ring is hidden behind the portrait photo, so with fewer the few that show
// leave wide gaps. Even spacing leaves less room to dodge than an uneven one: two arms clash (over 15% of the smaller one)
// a little under half the time, but the nearer ring is drawn on top (DRAW_ORDER), so it reads as outer arms passing in front.
const SAME_OUTER: BladeShape[] = ['father', 'wise', 'shield', 'katana', 'mace', 'mystic', 'tall', 'axe'];
const SAME_INNER: BladeShape[] = ['scepter', 'laptop', 'sword', 'bow', 'star', 'wanderer', 'trident'];
const SAME_INNER_START = 2.6527; // radians (152 degrees)

const LAYOUTS: Record<OrbitLayoutName, OrbitLayout> = {
  'one-ring': {
    blades: around(ONE_RING, 0),
    arrival: [0, 7, 14, 6, 13, 5, 12, 4, 11, 3, 10, 2, 9, 1, 8], // every seventh slot, so arrivals alternate round the ring
    size: { star: 0.72, laptop: 1.2 }, // the MacBook is small beside the swords, so it is drawn a little larger
    heroEven: 0.7,
    rings: (_kind, main, inner) => [main, inner], // ring 1 is empty, so it is never drawn
  },
  'two-rings-same-way': {
    blades: [...around(SAME_OUTER, 0), ...around(SAME_INNER, 1, SAME_INNER_START)],
    arrival: [0, 4, 8, 2, 6, 11, 14, 1, 5, 9, 3, 7, 12, 10, 13], // outer and inner arms alternate
    size: { laptop: 1.3 },
    heroEven: 1, // fully even along each ring: measured to leave the smallest gaps once the photo hides the far half
    // the inner ring keeps its own size and height, but turns the way the outer one does, at the same speed
    rings: (_kind, main, inner) => [main, { ...inner, dir: main.dir, speed: main.speed }],
  },
  'two-rings-counter': {
    blades: [...around(COUNTER_OUTER, 0), ...around(COUNTER_INNER, 1, 0.5)],
    arrival: [0, 5, 9, 2, 7, 11, 4, 13, 1, 6, 10, 3, 8, 12, 14],
    size: { laptop: 1.3 },
    heroEven: 0,
    rings: (_kind, main, inner) => [main, inner],
  },
};

export const LAYOUT = LAYOUTS[ORBIT_LAYOUT];

/** The two rings of an orbit, laid out by the chosen preset. `inner` is the orbit's own smaller, higher ring, as the first layout drew it. */
export const ringsFor = (kind: OrbitKind, main: Ring, inner: Ring): [Ring, Ring] => LAYOUT.rings(kind, main, inner);
