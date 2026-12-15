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

/** The portrait: a wide tilted ring in the sigil's 400×400 space. */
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

// ─── The boot screen ──────────────────────────────────────────────────────────

/**
 * Two halos circling the boot screen's title, the blades hanging tip-down like the project
 * cards' (see cardGeometry), but with no fixed sequence: `useArmigerLoader` keeps them turning
 * until the load is done, then drops them.
 */
export function loaderGeometry(w: number, h: number): Geometry {
  const rx = Math.max(60, Math.min(w / 2 - 20, 210));
  const ry = Math.max(28, rx * 0.2);
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.05,
    rings: [
      { rx, ry, dir: 1, speed: 2.4, scale: 0.72, dy: 14 },
      { rx: rx - 36, ry: ry * 0.85, dir: -1, speed: 3.0, scale: 0.5, dy: -30 },
    ],
    summon: 0,
    orbit: Infinity,
    dismiss: 0.7,
    upright: true,
    drop: 240,
  };
}

/** The order the blades arrive in (indices into BLADES): opposite ones together, so the ring fills out evenly. */
const ARRIVAL = [0, 8, 4, 2, 9, 6, 1, 10, 5, 3, 7];
const ENTER_S = 0.55; // how long one blade takes to streak in

/**
 * Drives the boot screen's ring. Blades arrive one by one as `progress` (0–1) climbs, the ring
 * turns faster the closer the load gets, and once `launchedAt` is set (a performance.now() time)
 * every blade plunges tip-first and fades. Skipped for reduced motion (the blades stay hidden).
 */
export function useArmigerLoader(
  enabled: boolean,
  progress: { current: number },
  launchedAt: { current: number | null },
  back: Layers,
  front: Layers,
  geometry: Geometry,
) {
  const geomRef = useRef(geometry);
  useEffect(() => {
    geomRef.current = geometry;
  }, [geometry]);

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return;

    let raf = 0;
    let last = performance.now();
    let spin = 0; // seconds of "ring time": runs faster as the load nears its end
    const arrivedAt: (number | null)[] = BLADES.map(() => null);

    const tick = (now: number) => {
      const g = geomRef.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      spin += dt * (1 + 0.9 * progress.current);

      const due = Math.ceil(progress.current * BLADES.length - 1e-6);
      for (let k = 0; k < Math.min(due, ARRIVAL.length); k++) {
        if (arrivedAt[ARRIVAL[k]] === null) arrivedAt[ARRIVAL[k]] = now;
      }

      const launch = launchedAt.current;
      placeBlades(spin, g, back, front, (i): BladeState => {
        const at = arrivedAt[i];
        if (at === null) return { radiusK: 1, alpha: 0, sizeK: 1, spinBoost: 0, drop: 0 };
        const s = Math.min(1, (now - at) / 1000 / ENTER_S);
        const e = 1 - Math.pow(1 - s, 3);
        const st: BladeState = {
          radiusK: 2.3 - 1.3 * e + (s >= 1 ? 0.025 * Math.sin(spin * 2.2 + i) : 0),
          alpha: Math.min(1, s * 2.2),
          sizeK: 0.45 + 0.55 * e,
          spinBoost: 2.6 * (1 - e),
          drop: 0,
        };
        if (launch !== null) {
          const d = Math.min(1, Math.max(0, (now - launch) / 1000 / g.dismiss));
          st.radiusK = 1 + 0.2 * d;
          st.drop = (g.drop ?? 0) * d * d;
          st.alpha *= 1 - d;
          st.sizeK *= 1 - 0.35 * d;
        }
        return st;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      hideAll(back, front);
    };
  }, [enabled, progress, launchedAt, back, front]);
}
