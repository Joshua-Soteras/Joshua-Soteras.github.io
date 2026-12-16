import { useEffect, useRef } from 'react';

/**
 * The "Armiger": spectral Royal Arms that materialise around a target, orbit it in a ring
 * (some passing behind, some in front), then launch outward and fade.
 *
 * Positions are driven frame-by-frame straight onto SVG <g> elements (no React re-renders).
 * Coordinates live in whatever viewBox the layers use: the portrait uses the 400×400 sigil
 * viewBox, project cards use a 1:1 pixel viewBox sized to the card.
 */

export type BladeShape = 'sword' | 'greatsword' | 'spear';
type BladeSpec = { shape: BladeShape; ring: 0 | 1; phase: number };

const OUTER: BladeShape[] = ['sword', 'greatsword', 'spear', 'sword', 'greatsword', 'spear', 'sword', 'greatsword'];

export const BLADES: BladeSpec[] = [
  // outer ring: eight royal arms
  ...OUTER.map((shape, i): BladeSpec => ({ shape, ring: 0, phase: (i * Math.PI * 2) / OUTER.length })),
  // inner ring: three daggers, circling the other way
  ...[0, 1, 2].map((i): BladeSpec => ({ shape: 'sword', ring: 1, phase: 0.5 + (i * Math.PI * 2) / 3 })),
];

// rx/ry: ellipse radii; dir: spin direction; speed: rad/s; scale: blade size (1 = 100 units long)
type Ring = { rx: number; ry: number; dir: 1 | -1; speed: number; scale: number; dy?: number };

export type Geometry = {
  cx: number;
  cy: number;
  tilt: number; // radians
  rings: [Ring, Ring];
  summon: number; // seconds: blades streak in
  orbit: number; // seconds: blades circle
  dismiss: number; // seconds: blades launch away and fade
  /**
   * Upright mode (project cards): blades hang vertically with the tip pointing DOWN, leaning
   * slightly into their direction of travel, and plunge straight down (`drop` px) tip-first on
   * the way out. Without it the blades point along their path and fly outward (the portrait).
   */
  upright?: boolean;
  drop?: number;
};

/** A wide tilted ring in a 400×400 box: useArmiger's default. */
export const CIRCLE_GEOMETRY: Geometry = {
  cx: 200,
  cy: 214, // sits a little low so the front pass crosses the chest, not the face
  tilt: -0.28,
  rings: [
    { rx: 196, ry: 72, dir: 1, speed: 1.1, scale: 1.05 },
    { rx: 140, ry: 50, dir: -1, speed: 1.55, scale: 0.7 },
  ],
  summon: 0.9,
  orbit: 3.6,
  dismiss: 0.7,
};

/**
 * A project card: two flat halos circling the card's middle, viewed from slightly above. The far
 * side of each ring passes BEHIND the card (see ArmigerBurst) and the near side passes in front,
 * which is what makes it read as an orbit. The inner halo sits higher and turns the other way.
 */
export function cardGeometry(w: number, h: number): Geometry {
  const rx = w / 2 + 38; // wider than the card, so blades swing clear of its edges
  const ry = Math.max(34, rx * 0.26);
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.06,
    rings: [
      { rx, ry, dir: 1, speed: 3.6, scale: 0.72, dy: 16 },
      { rx: rx - 28, ry: ry * 0.85, dir: -1, speed: 4.4, scale: 0.5, dy: -36 },
    ],
    summon: 0.3,
    orbit: 1.5,
    dismiss: 0.6,
    upright: true,
    drop: 300,
  };
}

/** Fired to unleash every Royal Arm across the whole screen (Konami code, terminal command). */
export const UNLEASH_EVENT = 'soteras:unleashed';

/** The whole viewport: two huge tilted rings, blades flying tip-first along them. */
export function unleashedGeometry(w: number, h: number): Geometry {
  const k = Math.min(2.4, Math.max(1.2, Math.min(w, h) / 420)); // blade size, relative to the screen
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.14,
    rings: [
      { rx: w * 0.44, ry: h * 0.26, dir: 1, speed: 2.1, scale: k, dy: 20 },
      { rx: w * 0.3, ry: h * 0.17, dir: -1, speed: 2.8, scale: k * 0.7, dy: -30 },
    ],
    summon: 0.5,
    orbit: 2.6,
    dismiss: 0.9,
  };
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type Layers = { current: (SVGGElement | null)[] };

function hideAll(back: Layers, front: Layers) {
  for (const layer of [back, front]) {
    layer.current.forEach((g) => g?.setAttribute('opacity', '0'));
  }
}

// Crystal trail: each blade drops a small flake every SHED_MS, gone again `ms` later.
const SHED_MS = 45;
/** ms: how long a flake lasts. width/length: half-sizes. farK: dimming behind the target. sink: how far it falls. */
export type TrailLook = { ms: number; opacity: number; farK: number; width: number; length: number; sink: number };
export const LOADER_TRAIL: TrailLook = { ms: 280, opacity: 0.6, farK: 0.7, width: 2.2, length: 5, sink: 6 };
export const PORTRAIT_TRAIL: TrailLook = { ms: 613, opacity: 0.8, farK: 0.75, width: 2.7, length: 6, sink: 9 };
export const trailSlots = (look: TrailLook) => Math.ceil(look.ms / SHED_MS); // flakes per blade

/** Moves a fixed pool of flakes about (see CrystalTrail): trailSlots per blade, in a far and a near layer. */
function crystalTrail(back: Layers, front: Layers, look: TrailLook) {
  const slots = trailSlots(look);
  type Flake = { born: number; x: number; y: number; k: number; turn: number; front: boolean };
  const flakes: (Flake | null)[] = Array(BLADES.length * slots).fill(null);
  const shedAt = BLADES.map(() => 0);
  const nextSlot = BLADES.map(() => 0);

  return {
    /** If one is due, leaves a flake by blade `i` at (x, y), a point somewhere along its length. */
    shed(i: number, now: number, x: number, y: number, scale: number, isFront: boolean) {
      if (now - shedAt[i] < SHED_MS) return;
      shedAt[i] = now;
      flakes[i * slots + nextSlot[i]] = {
        born: now,
        x: x + (Math.random() - 0.5) * 12 * scale,
        y: y + (Math.random() - 0.5) * 12 * scale,
        k: scale * (0.8 + Math.random() * 0.6),
        turn: (Math.random() - 0.5) * 70,
        front: isFront,
      };
      nextSlot[i] = (nextSlot[i] + 1) % slots;
    },
    /** Once a frame: what has been shed stays where it fell, shrinking, fading and sinking a little. */
    draw(now: number) {
      flakes.forEach((f, j) => {
        if (!f) return;
        const age = (now - f.born) / look.ms;
        const here = (f.front ? front : back).current[j];
        (f.front ? back : front).current[j]?.setAttribute('opacity', '0');
        if (!here) return;
        if (age >= 1) {
          here.setAttribute('opacity', '0');
          flakes[j] = null;
          return;
        }
        const k = f.k * (1 - 0.5 * age);
        here.setAttribute('transform', `translate(${f.x.toFixed(2)} ${(f.y + look.sink * age).toFixed(2)}) rotate(${f.turn.toFixed(1)}) scale(${k.toFixed(3)})`);
        here.setAttribute('opacity', (look.opacity * (1 - age) * (f.front ? 1 : look.farK)).toFixed(3));
      });
    },
    clear: () => hideAll(back, front),
  };
}

/** Where one blade is in its entrance or exit. */
export type BladeState = {
  radiusK: number; // 1 = on its ring; larger = further out
  alpha: number;
  sizeK: number;
  spinBoost: number; // extra radians of spin, so a blade arrives spinning fast and settles
  drop: number; // upright mode: how far the blade has plunged since being dismissed
};

/** The state shared by every blade of a fixed sequence at time `t`. */
function phaseState(t: number, g: Geometry): BladeState {
  let radiusK = 1;
  let alpha = 1;
  let sizeK = 1;
  let spinBoost = 0;
  let drop = 0;

  if (t < g.summon) {
    const s = t / g.summon;
    const e = 1 - Math.pow(1 - s, 3); // ease-out
    radiusK = 2.3 - 1.3 * e;
    alpha = Math.min(1, s * 2.2);
    sizeK = 0.45 + 0.55 * e;
    spinBoost = 2.6 * (1 - e); // arrives spinning fast, settles into the orbit
  } else if (t < g.summon + g.orbit) {
    radiusK = 1 + 0.025 * Math.sin((t - g.summon) * 2.2);
  } else {
    const d = (t - g.summon - g.orbit) / g.dismiss;
    if (g.upright) {
      radiusK = 1 + 0.2 * d;
      drop = (g.drop ?? 0) * d * d; // accelerates downward, tip-first
    } else {
      radiusK = 1 + 1.6 * d * d * d; // accelerates away
    }
    alpha = 1 - d;
    sizeK = 1 - 0.35 * d;
  }
  return { radiusK, alpha, sizeK, spinBoost, drop };
}

function place(t: number, g: Geometry, back: Layers, front: Layers) {
  const s = phaseState(t, g);
  placeBlades(t, g, back, front, () => s);
}

/** Puts every blade on its ring at time `t`, each in the state `stateOf` gives it. */
function placeBlades(t: number, g: Geometry, back: Layers, front: Layers, stateOf: (i: number) => BladeState) {
  const cosT = Math.cos(g.tilt);
  const sinT = Math.sin(g.tilt);

  BLADES.forEach((blade, i) => {
    const { radiusK, alpha, sizeK, spinBoost, drop } = stateOf(i);
    const ring = g.rings[blade.ring];
    const th = blade.phase + ring.dir * (ring.speed * t + spinBoost);

    // position on the ellipse, then tilt the whole ring
    const ex = ring.rx * radiusK * Math.cos(th);
    const ey = ring.ry * radiusK * Math.sin(th);
    const bob = g.upright ? 3 * Math.sin(t * 4 + blade.phase * 3) : 0; // weapons hover, they don't glide
    const x = g.cx + ex * cosT - ey * sinT;
    const y = g.cy + (ring.dy ?? 0) + ex * sinT + ey * cosT + bob + drop;

    // direction of travel
    const tx = -ring.rx * Math.sin(th) * ring.dir;
    const ty = ring.ry * Math.cos(th) * ring.dir;
    const hx = tx * cosT - ty * sinT;
    const hy = tx * sinT + ty * cosT;

    // portrait: blades fly tip-first along the path. cards: hang tip-down, tip leaning into the
    // motion (shapes are drawn tip-up, so 180° flips them; a clockwise turn then swings the
    // tip LEFT, hence the subtraction)
    const angle = g.upright
      ? 180 - (hx / (Math.hypot(hx, hy) || 1)) * 10
      : (Math.atan2(hy, hx) * 180) / Math.PI + 90; // shapes are drawn tip-up

    const depth = Math.sin(th); // > 0: lower half of the ring → nearer the viewer
    const isFront = depth > 0;
    const scale = ring.scale * sizeK * (1 + (g.upright ? 0.3 : 0.22) * depth);
    const transform = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)}) scale(${scale.toFixed(3)}) translate(-10 -50)`;
    const opacity = (alpha * (isFront ? 1 : 0.72)).toFixed(3);

    const here = (isFront ? front : back).current[i];
    const other = (isFront ? back : front).current[i];
    here?.setAttribute('transform', transform);
    here?.setAttribute('opacity', opacity);
    other?.setAttribute('opacity', '0');

    if (g.upright && here) {
      // afterimages trail sideways, opposite to the direction of travel (children 0/1 are the
      // echoes). The blade is flipped 180°, so its local x axis runs against the screen's.
      const side = hx >= 0 ? 1 : -1;
      here.children[0]?.setAttribute('transform', `translate(${side * 16} 0)`);
      here.children[1]?.setAttribute('transform', `translate(${side * 8} 0)`);
    }
  });
}

/**
 * Plays the Armiger sequence each time `castId` changes (and `enabled`). Skipped for reduced
 * motion. `geometry` is read live, so resizing the target never restarts a running summon.
 */
export function useArmiger(
  enabled: boolean,
  castId: number,
  back: Layers,
  front: Layers,
  geometry: Geometry = CIRCLE_GEOMETRY,
) {
  const geomRef = useRef(geometry);
  useEffect(() => {
    geomRef.current = geometry;
  }, [geometry]);

  useEffect(() => {
    if (!enabled || castId === 0 || prefersReducedMotion()) return;

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const g = geomRef.current;
      const t = (now - start) / 1000;
      if (t >= g.summon + g.orbit + g.dismiss) {
        hideAll(back, front);
        return;
      }
      place(t, g, back, front);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      hideAll(back, front);
    };
  }, [enabled, castId, back, front]);
}

// ─── The orbit that stays: the boot screen and the portrait ──────────────────

/** An orbit with no timed sequence, so only the shape of its rings. */
export type OrbitShape = Pick<Geometry, 'cx' | 'cy' | 'tilt' | 'rings'>;

/** Two halos circling the boot screen's title. */
export function loaderGeometry(w: number, h: number): OrbitShape {
  const rx = Math.max(60, Math.min(w / 2 - 20, 260));
  const ry = Math.max(28, rx * 0.22);
  const k = Math.max(0.72, Math.min(1, rx / 210)); // smaller blades where the screen is narrow
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.05,
    rings: [
      { rx, ry, dir: 1, speed: 1.2, scale: 0.72 * k, dy: 14 },
      { rx: rx - 36, ry: ry * 0.85, dir: -1, speed: 1.6, scale: 0.5 * k, dy: -30 },
    ],
  };
}

/** Round the portrait, in its 400×400 box: set low, so the near blades cross the chest and not the face. */
export const PORTRAIT_GEOMETRY: OrbitShape = {
  cx: 200,
  cy: 232,
  tilt: -0.12,
  rings: [
    { rx: 196, ry: 64, dir: 1, speed: 1, scale: 0.8 },
    { rx: 146, ry: 46, dir: -1, speed: 1.35, scale: 0.56, dy: -24 },
  ],
};

/** The order the blades arrive in (indices into BLADES): opposite ones together, so the ring fills out evenly. */
const ARRIVAL = [0, 8, 4, 2, 9, 6, 1, 10, 5, 3, 7];
export const ARMS_COUNT = ARRIVAL.length;
const FORM_S = 0.7; // how long one blade takes to crystallise into place
const FORM_LEAD = 0.22; // share of that in which crystal gathers before any steel shows
const FORM_SLIDE = 34; // how far it slides down as it forms, in the blade's own units
const CRYSTAL_S = 0.16; // broken: each blade turns to crystal...
const BURST_S = 1; // ...then bursts apart

/** Where each weapon breaks, in its 20×100 drawing: centre x, y, half-length and half-width of each piece. */
const BREAKS: Record<BladeShape, [number, number, number, number][]> = {
  sword: [[10, 9, 9, 3.4], [8, 25, 10, 3], [12, 33, 10, 3], [10, 49, 11, 4], [4, 62, 6, 3], [16, 63, 6, 3], [10, 75, 10, 2.2], [10, 89, 5, 4]],
  greatsword: [[10, 10, 11, 5], [7, 27, 12, 4], [13, 31, 12, 4], [7, 47, 11, 4], [13, 50, 10, 4], [3, 61, 6, 3], [17, 61, 6, 3], [10, 77, 11, 2.4], [10, 92, 5, 4.4]],
  spear: [[10, 9, 10, 5], [10, 22, 7, 3.4], [10, 36, 9, 2], [10, 52, 9, 2], [10, 68, 9, 2], [10, 83, 9, 2], [10, 96, 5, 2]],
};

/** One crystal piece of a weapon, and how it flies (deterministic, so every render agrees). */
export const SHARDS = BLADES.flatMap((blade, i) =>
  BREAKS[blade.shape].map(([x, y, h, w], j) => {
    const rnd = (k: number) => {
      const v = Math.sin((i * 31 + j * 7 + k) * 12.9898) * 43758.5453;
      return v - Math.floor(v);
    };
    return { blade: i, x, y, h, w, veer: (rnd(1) - 0.5) * 1.8, speed: 340 + rnd(2) * 620, turn: (rnd(3) - 0.5) * 900 };
  }),
);

/** What the orbit moves, and what moves it. Every member must be a ref, stable for the component's life. */
export type OrbitRefs = {
  summoned: { current: number }; // how many blades have been called
  brokenAt: { current: number | null }; // a performance.now() time once they are told to break
  back: Layers;
  front: Layers;
  shardsBack: Layers; // CrystalPieces, one pool per layer
  shardsFront: Layers;
  trailBack: Layers; // CrystalTrail, likewise
  trailFront: Layers;
  reveals: { current: (SVGRectElement | null)[] }; // FormWindows
  paused?: { current: boolean }; // nothing is redrawn while true (the orbit is off screen)
};

/**
 * Drives weapons that hang upright, tip down, and circle until broken. Each one called crystallises
 * into the turning ring, its pieces gathering while the steel slides into being, pommel first; after
 * that it sheds crystal. Once `brokenAt` is set every blade turns to crystal and bursts. Raise `round`
 * (after clearing `brokenAt` and `summoned`) to call them all again. With reduced motion they stand
 * still in a row under the middle, and nothing bursts.
 */
export function useArmigerOrbit(enabled: boolean, refs: OrbitRefs, geometry: OrbitShape, trailLook: TrailLook, round = 0) {
  const { summoned, brokenAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals, paused } = refs;
  const geomRef = useRef(geometry);
  useEffect(() => {
    geomRef.current = geometry;
  }, [geometry]);

  useEffect(() => {
    if (!enabled) return;

    const still = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    let spin = 0; // seconds of orbit
    const arrivedAt: (number | null)[] = BLADES.map(() => null);
    const held = BLADES.map(() => ({ x: 0, y: 0, scale: 0, front: true })); // where each blade was last drawn
    const formed = BLADES.map(() => 0); // progress of each blade's forming; 1 = whole (keeps counting)

    const trail = crystalTrail(trailBack, trailFront, trailLook);
    // a crystal piece goes in the layer its blade is on; its twin in the other layer is put away
    const piece = (j: number, isFront: boolean) => {
      (isFront ? shardsBack : shardsFront).current[j]?.setAttribute('opacity', '0');
      return (isFront ? shardsFront : shardsBack).current[j];
    };

    const hang = (i: number, now: number) => {
      const g = geomRef.current;
      const blade = BLADES[i];
      const at = arrivedAt[i];
      if (at === null) {
        back.current[i]?.setAttribute('opacity', '0');
        front.current[i]?.setAttribute('opacity', '0');
        return;
      }

      let x: number;
      let y: number;
      let scale: number;
      let alpha = 1;
      let isFront = true;
      let steel = 1; // how much of the blade has formed, from the pommel down
      if (still) {
        const spacing = Math.min(38, (g.cx * 2 - 16) / BLADES.length);
        x = g.cx + (ARRIVAL.indexOf(i) - (BLADES.length - 1) / 2) * spacing;
        y = g.cy + 90;
        scale = 0.56;
      } else {
        const ring = g.rings[blade.ring];
        formed[i] = (now - at) / 1000 / FORM_S;
        const p = Math.min(1, formed[i]);
        const th = blade.phase + ring.dir * ring.speed * spin;
        const cosT = Math.cos(g.tilt);
        const sinT = Math.sin(g.tilt);
        const ex = ring.rx * Math.cos(th);
        const ey = ring.ry * Math.sin(th);
        const depth = Math.sin(th); // > 0: lower half of the ring → nearer the viewer
        isFront = depth > 0;
        scale = ring.scale * (1 + 0.3 * depth);
        alpha = isFront ? 1 : 0.72;
        steel = Math.max(0, (p - FORM_LEAD) / (1 - FORM_LEAD));
        x = g.cx + ex * cosT - ey * sinT;
        // it slides down into its place on the ring as it forms
        y = g.cy + (ring.dy ?? 0) + ex * sinT + ey * cosT + 3 * Math.sin(spin * 4 + blade.phase * 3) - FORM_SLIDE * scale * Math.pow(1 - p, 3);
        if (p >= 1) trail.shed(i, now, x, y + (Math.random() * 65 - 25) * scale, scale, isFront);
      }
      held[i] = { x, y, scale, front: isFront };

      const here = (isFront ? front : back).current[i];
      const other = (isFront ? back : front).current[i];
      other?.setAttribute('opacity', '0');
      other?.removeAttribute('clip-path');
      if (!here) return;
      // always exactly upright, tip down: 180° turns the tip-up drawing over, with no lean
      here.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(180) scale(${scale.toFixed(3)}) translate(-10 -50)`);
      here.setAttribute('opacity', alpha.toFixed(3));
      // the clip is read in the blade's own drawing (tip 0, pommel 100), so it opens pommel first
      const reveal = reveals.current[i];
      if (steel < 1 && reveal?.parentElement) {
        reveal.setAttribute('y', (102 - 104 * steel).toFixed(2));
        reveal.setAttribute('height', (104 * steel).toFixed(2));
        here.setAttribute('clip-path', `url(#${reveal.parentElement.id})`);
      } else {
        here.removeAttribute('clip-path');
      }
    };

    // crystal pieces fly to their places just as the forming edge reaches them, then give way to steel
    const assemble = () => {
      SHARDS.forEach((s, j) => {
        const el = piece(j, held[s.blade].front);
        if (!el) return;
        const p = formed[s.blade];
        const due = FORM_LEAD + (1 - FORM_LEAD) * (1 - s.y / 100);
        const alpha = p <= 0 ? 0 : p < due ? Math.min(1, (p / due) * 1.6) : Math.max(0, 1 - (p - due) / 0.18);
        if (alpha === 0) {
          el.setAttribute('opacity', '0');
          return;
        }
        const h = held[s.blade];
        const away = Math.pow(1 - Math.min(1, p / due), 2); // 1 = scattered, 0 = home
        const x = h.x - (s.x - 10) * h.scale + Math.sign(s.veer) * (14 + s.speed * 0.03) * away;
        const y = h.y - (s.y - 50) * h.scale - (8 + Math.abs(s.veer) * 24) * away;
        el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(180 + s.turn * 0.25 * away).toFixed(1)}) scale(${(h.scale * 1.15).toFixed(3)})`);
        el.setAttribute('opacity', (alpha * 0.95).toFixed(3));
      });
    };

    const shatter = (t: number) => {
      const g = geomRef.current;
      // the whole weapon gives way to its crystal pieces...
      const whole = Math.max(0, 1 - t / CRYSTAL_S).toFixed(3);
      BLADES.forEach((_, i) => {
        for (const layer of [back, front]) {
          const el = layer.current[i];
          if (el && el.getAttribute('opacity') !== '0') el.setAttribute('opacity', whole);
        }
      });
      // ...which then fly apart, away from the middle, tumbling and fading
      const tau = Math.max(0, t - CRYSTAL_S);
      const formed = Math.min(1, t / (CRYSTAL_S * 0.6));
      const fade = tau < 0.25 ? 1 : Math.max(0, 1 - (tau - 0.25) / (BURST_S - 0.25));
      const travel = (1 - Math.exp(-2.6 * tau)) / 2.6;
      SHARDS.forEach((s, j) => {
        if (arrivedAt[s.blade] === null) return;
        const el = piece(j, held[s.blade].front);
        if (!el) return;
        const h = held[s.blade];
        const x0 = h.x - (s.x - 10) * h.scale;
        const y0 = h.y - (s.y - 50) * h.scale;
        const out = Math.atan2(y0 - g.cy, x0 - g.cx) + s.veer;
        const far = s.speed * travel + Math.min(1, t / CRYSTAL_S) * 2.5; // the first crack, then the burst
        const x = x0 + Math.cos(out) * far;
        const y = y0 + Math.sin(out) * far + 90 * tau * tau;
        const k = h.scale * (1.7 - 0.9 * Math.min(1, tau / BURST_S));
        el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(180 + s.turn * tau).toFixed(1)}) scale(${k.toFixed(3)})`);
        el.setAttribute('opacity', (formed * fade * (0.82 + 0.18 * Math.sin(tau * 28 + j))).toFixed(3));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (paused?.current) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const t = brokenAt.current === null ? null : (now - brokenAt.current) / 1000;

      if (t === null) {
        if (!still) spin += dt;
        for (let k = 0; k < Math.min(summoned.current, ARRIVAL.length); k++) {
          if (arrivedAt[ARRIVAL[k]] === null) arrivedAt[ARRIVAL[k]] = now;
        }
        BLADES.forEach((_, i) => hang(i, now));
        if (!still) assemble();
        trail.draw(now);
      } else if (!still) {
        shatter(t);
        trail.draw(now); // what was already shed finishes fading
        if (t > CRYSTAL_S + BURST_S) return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      hideAll(back, front);
      for (const layer of [back, front]) layer.current.forEach((g) => g?.removeAttribute('clip-path'));
      hideAll(shardsBack, shardsFront);
      trail.clear();
    };
  }, [enabled, round, trailLook, summoned, brokenAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals, paused]);
}
