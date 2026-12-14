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
type Ring = { rx: number; ry: number; dir: 1 | -1; speed: number; scale: number };

export type Geometry = {
  cx: number;
  cy: number;
  tilt: number; // radians
  rings: [Ring, Ring];
  summon: number; // seconds: blades streak in
  orbit: number; // seconds: blades circle
  dismiss: number; // seconds: blades launch outward and fade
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

/** A project card: the arms wrap the card's edges, faster and shorter than the portrait's. */
export function cardGeometry(w: number, h: number): Geometry {
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.05,
    rings: [
      { rx: w / 2 + 30, ry: h / 2 + 22, dir: 1, speed: 2.0, scale: 0.62 },
      { rx: w / 2 + 6, ry: h / 2 + 4, dir: -1, speed: 2.8, scale: 0.42 },
    ],
    summon: 0.5,
    orbit: 1.0,
    dismiss: 0.6,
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

function place(t: number, g: Geometry, back: Layers, front: Layers) {
  const cosT = Math.cos(g.tilt);
  const sinT = Math.sin(g.tilt);

  let radiusK = 1;
  let alpha = 1;
  let sizeK = 1;
  let spinBoost = 0;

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
    radiusK = 1 + 1.6 * d * d * d; // accelerates away
    alpha = 1 - d;
    sizeK = 1 - 0.35 * d;
  }

  BLADES.forEach((blade, i) => {
    const ring = g.rings[blade.ring];
    const th = blade.phase + ring.dir * (ring.speed * t + spinBoost);

    // position on the ellipse, then tilt the whole ring
    const ex = ring.rx * radiusK * Math.cos(th);
    const ey = ring.ry * radiusK * Math.sin(th);
    const x = g.cx + ex * cosT - ey * sinT;
    const y = g.cy + ex * sinT + ey * cosT;

    // heading = direction of travel, so blades fly tip-first
    const tx = -ring.rx * Math.sin(th) * ring.dir;
    const ty = ring.ry * Math.cos(th) * ring.dir;
    const hx = tx * cosT - ty * sinT;
    const hy = tx * sinT + ty * cosT;
    const angle = (Math.atan2(hy, hx) * 180) / Math.PI + 90; // shapes are drawn tip-up

    const depth = Math.sin(th); // > 0: lower half of the ring → nearer the viewer
    const isFront = depth > 0;
    const scale = ring.scale * sizeK * (1 + 0.22 * depth);
    const transform = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)}) scale(${scale.toFixed(3)}) translate(-10 -50)`;
    const opacity = (alpha * (isFront ? 1 : 0.72)).toFixed(3);

    const here = (isFront ? front : back).current[i];
    const other = (isFront ? back : front).current[i];
    here?.setAttribute('transform', transform);
    here?.setAttribute('opacity', opacity);
    other?.setAttribute('opacity', '0');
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
