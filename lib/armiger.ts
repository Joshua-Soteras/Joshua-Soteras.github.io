import { useEffect, useRef } from 'react';
import { LAYOUT, ringsFor, type Ring } from './orbitLayouts';

/**
 * The "Armiger": spectral Royal Arms that materialise around a target, orbit it in a ring
 * (some passing behind, some in front), then launch outward and fade.
 *
 * Positions are driven frame by frame straight onto the elements (no React re-renders). Each weapon is its own small
 * <svg> on its own compositor layer (components/Armiger.tsx), moved with a CSS transform: the browser draws a weapon
 * once and then only slides, turns and fades that picture, instead of redrawing every weapon on every frame (which is
 * what moving them by SVG attributes inside one shared drawing made it do). Only the crystal pieces and flakes, small
 * plain triangles in a drawing of their own, still move by SVG attributes.
 * Coordinates live in whatever viewBox the layers use: the portrait uses the 400×400 sigil
 * viewBox, project cards use a 1:1 pixel viewBox sized to the card.
 */

/** The thirteen Royal Arms of the Kings of Lucis plus the plain sword, a plain spear and a MacBook Pro (drawn in components/RoyalArms.tsx). */
export type BladeShape =
  | 'spear' // the plain spear, the third of the orbit's original shapes
  | 'laptop' // the MacBook Pro, closed, with its logo: a joke arm, wider than tall
  | 'sword' // the plain Royal Arms sword, the one the cursor uses (components/SwordGlyph.tsx)
  | 'father' // Sword of the Father
  | 'tall' // Greatsword of the Tall
  | 'axe' // Axe of the Conqueror
  | 'shield' // Shield of the Just
  | 'mace' // Mace of the Fierce
  | 'wise' // Sword of the Wise
  | 'mystic' // Blade of the Mystic
  | 'katana' // Katana of the Warrior
  | 'scepter' // Scepter of the Pious
  | 'star' // Star of the Rogue
  | 'wanderer' // Swords of the Wanderer
  | 'bow' // Bow of the Clever
  | 'trident'; // Trident of the Oracle
type BladeSpec = { shape: BladeShape; ring: 0 | 1; phase: number };

/** Every arm with its ring and starting angle: set by the chosen layout, see lib/orbitLayouts.ts (ORBIT_LAYOUT). */
export const BLADES: BladeSpec[] = LAYOUT.blades;

/** Whether anything rides ring `i` (an empty ring is not drawn). */
export const ringInUse = (i: number) => BLADES.some((b) => b.ring === i);

/**
 * The order each layer draws the arms in (later = on top), as indices into BLADES. The orbit is seen from a little above, so
 * the inner ring is nearer the viewer than the outer one on the far side and further than it on the near side:
 * back layer (far side): outer ring first, inner ring over it; front layer (near side): inner ring first, outer ring over it.
 * To make the outer ring always win, swap the back list for the front one.
 */
const ofRing = (ring: 0 | 1) => BLADES.flatMap((b, i) => (b.ring === ring ? [i] : []));
export const DRAW_ORDER = { back: [...ofRing(0), ...ofRing(1)], front: [...ofRing(1), ...ofRing(0)] };

/** Per-arm size multipliers from the layout (the star is as wide as it is tall, so it is shrunk when it shares a ring). */
const SIZE_K = BLADES.map((b) => LAYOUT.size[b.shape] ?? 1);

export type Geometry = {
  cx: number;
  cy: number;
  tilt: number; // radians
  rings: [Ring, Ring];
  summon: number; // seconds: blades streak in
  orbit: number; // seconds: blades circle
  dismiss: number; // seconds: blades launch away and fade
  /** How far (px) the blades climb, tip first, on the way out. They always stand upright, tip to the north. */
  rise: number;
  /** Instead of climbing away at the end, spiral in to the centre and vanish there (melding into what stands there). */
  dismissInto?: boolean;
};

/** A wide tilted ring in a 400×400 box: useArmiger's default. */
export const CIRCLE_GEOMETRY: Geometry = {
  cx: 200,
  cy: 214, // sits a little low so the front pass crosses the chest, not the face
  tilt: -0.28,
  rings: ringsFor('portrait', { rx: 196, ry: 72, dir: 1, speed: 1.1, scale: 1.05 }, { rx: 140, ry: 50, dir: -1, speed: 1.55, scale: 0.7 }),
  summon: 0.9,
  orbit: 3.6,
  dismiss: 0.7,
  rise: 220,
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
    rings: ringsFor('card', { rx, ry, dir: 1, speed: 3.6, scale: 0.72, dy: 16 }, { rx: rx - 28, ry: ry * 0.85, dir: -1, speed: 4.4, scale: 0.5, dy: -36 }),
    summon: 0.3,
    orbit: 1.5,
    dismiss: 0.6,
    rise: 300,
  };
}

/** Fired to unleash every Royal Arm across the whole screen (Konami code, terminal command). */
export const UNLEASH_EVENT = 'soteras:unleashed';

/** The whole viewport: two huge tilted rings of upright blades, which lift away at the end. */
export function unleashedGeometry(w: number, h: number): Geometry {
  const k = Math.min(2.4, Math.max(1.2, Math.min(w, h) / 420)); // blade size, relative to the screen
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.14,
    rings: ringsFor('unleashed', { rx: w * 0.44, ry: h * 0.26, dir: 1, speed: 2.1, scale: k, dy: 20 }, { rx: w * 0.3, ry: h * 0.17, dir: -1, speed: 2.8, scale: k * 0.7, dy: -30 }),
    summon: 0.5,
    orbit: 2.6,
    dismiss: 0.9,
    rise: h * 0.9,
  };
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type Layers = { current: (Element | null)[] };

/**
 * Sets an opacity or transform only if it is different from the last one set through here. The orbit
 * runs every frame over hundreds of tiny shapes, most of them hidden; rewriting a hidden shape's opacity
 * to "0" sixty times a second still makes the browser re-check its style each time.
 * A weapon (its own <svg> in a <div>, see components/Armiger.tsx) takes it as CSS on the <div>, which the compositor applies without redrawing
 * it; anything else (crystal pieces, flakes, afterimages) as an SVG attribute.
 */
function put(el: Element | null | undefined, name: 'opacity' | 'transform', value: string) {
  if (!el) return;
  const memo = el as unknown as Record<string, string | undefined>;
  const key = name === 'opacity' ? '__o' : '__t';
  if (memo[key] === value) return;
  memo[key] = value;
  if (isBlade(el)) (el as HTMLElement).style[name] = value;
  else el.setAttribute(name, value);
}

const isBlade = (el: Element) => el.tagName === 'DIV';
/** Whether a weapon is showing (put last gave it an opacity other than 0). */
const showing = (el: Element) => (el as unknown as { __o?: string }).__o !== '0';
/** The group inside a weapon's <svg> that holds its drawing: what the forming window clips, and the parent of its afterimages. */
const drawingOf = (el: Element | null | undefined) => el?.firstElementChild?.firstElementChild ?? null;

/**
 * A weapon's CSS transform: its pivot (the point (10, 50) of its drawing, which the layer has put at the element's
 * origin) goes to (x, y), turned `angle` degrees and scaled. The element is drawn `res` times larger than its natural
 * size, so the browser rasterises it sharp at the largest size it will reach; the scale here makes up for that.
 */
function bladeTransform(el: Element, x: number, y: number, angle: number, scale: number) {
  const res = Number((el as HTMLElement).dataset.res) || 1;
  return `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${angle.toFixed(1)}deg) scale(${(scale / res).toFixed(4)})`;
}

/** The largest a weapon gets in this orbit, relative to its drawing: how large its layer should rasterise it (see bladeTransform). */
export function bladeRes(rings: readonly Ring[]) {
  const ring = Math.max(...rings.map((r) => r.scale));
  return Math.max(1, ring * 1.3 * Math.max(...SIZE_K)); // 1.3: the near side of the ring is drawn bigger
}

function hideAll(back: Layers, front: Layers) {
  for (const layer of [back, front]) {
    layer.current.forEach((g) => put(g, 'opacity', '0'));
  }
}

// Crystal trail: each blade drops a small flake every SHED_MS, gone again `ms` later.
const SHED_MS = 45;
/** ms: how long a flake lasts. width/length: half-sizes. farK: dimming behind the target. sink: how far it falls. */
export type TrailLook = { ms: number; opacity: number; farK: number; width: number; length: number; sink: number };
export const LOADER_TRAIL: TrailLook = { ms: 280, opacity: 0.6, farK: 0.7, width: 2.2, length: 5, sink: 6 };
export const PORTRAIT_TRAIL: TrailLook = { ms: 613, opacity: 0.8, farK: 0.75, width: 2.7, length: 6, sink: 9 };
export const trailSlots = (look: TrailLook) => Math.ceil(look.ms / SHED_MS); // flakes per blade

type Canvas = { current: HTMLCanvasElement | null };

/**
 * The crystal trail, painted on a <canvas> per layer (see ArmigerLayer's `trail`): each frame it is cleared and the live
 * flakes painted again, which is what a canvas is made for. It used to be a pool of a couple of hundred SVG groups
 * moved by attribute, every one of them restyled and redrawn each frame.
 * The layer writes how its canvas maps the orbit's units onto pixels into `data-k`, `data-x` and `data-y`.
 */
function crystalTrail(back: Canvas, front: Canvas, look: TrailLook) {
  const slots = trailSlots(look);
  type Flake = { born: number; x: number; y: number; k: number; turn: number; front: boolean };
  const flakes: (Flake | null)[] = Array(BLADES.length * slots).fill(null);
  const shedAt = BLADES.map(() => 0);
  const nextSlot = BLADES.map(() => 0);
  const painted = [false, false]; // whether each canvas has anything on it, so an idle one is not cleared every frame
  let arcane = '';
  let arcaneAt = -Infinity;

  const wipe = (c: HTMLCanvasElement | null, side: number) => {
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return null;
    if (painted[side]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      painted[side] = false;
    }
    return ctx;
  };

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
      [back, front].forEach((ref, side) => {
        const c = ref.current;
        const ctx = wipe(c, side);
        if (!c || !ctx) return;
        const k = Number(c.dataset.k);
        const ox = Number(c.dataset.x);
        const oy = Number(c.dataset.y);
        if (!(k > 0)) return;
        if (now - arcaneAt > 1000) {
          arcane = getComputedStyle(c).getPropertyValue('--arcane').trim() || '#6f9cff';
          arcaneAt = now;
        }
        const { width: w, length: l } = look;
        flakes.forEach((f, j) => {
          if (!f || f.front !== (side === 1)) return;
          const age = (now - f.born) / look.ms;
          if (age >= 1) {
            flakes[j] = null;
            return;
          }
          const s = f.k * (1 - 0.5 * age) * k;
          const turn = (f.turn * Math.PI) / 180;
          const cos = Math.cos(turn) * s;
          const sin = Math.sin(turn) * s;
          ctx.setTransform(cos, sin, -sin, cos, ox + f.x * k, oy + (f.y + look.sink * age) * k);
          ctx.globalAlpha = look.opacity * (1 - age) * (f.front ? 1 : look.farK);
          ctx.fillStyle = '#dcebff';
          ctx.beginPath();
          ctx.moveTo(0, -l);
          ctx.lineTo(w, 0);
          ctx.lineTo(0, l);
          ctx.fill();
          ctx.fillStyle = arcane;
          ctx.beginPath();
          ctx.moveTo(0, -l);
          ctx.lineTo(-w, 0);
          ctx.lineTo(0, l);
          ctx.fill();
          painted[side] = true;
        });
      });
    },
    clear: () => {
      flakes.fill(null);
      wipe(back.current, 0);
      wipe(front.current, 1);
    },
  };
}

/** Where one blade is in its entrance or exit. */
export type BladeState = {
  radiusK: number; // 1 = on its ring; larger = further out
  alpha: number;
  sizeK: number;
  spinBoost: number; // extra radians of spin, so a blade arrives spinning fast and settles
  lift: number; // how far the blade has climbed since being dismissed
};

/** The state shared by every blade of a fixed sequence at time `t`. */
function phaseState(t: number, g: Geometry): BladeState {
  let radiusK = 1;
  let alpha = 1;
  let sizeK = 1;
  let spinBoost = 0;
  let lift = 0;

  if (t < g.summon) {
    const s = t / g.summon;
    const e = 1 - Math.pow(1 - s, 3); // ease-out
    radiusK = 2.3 - 1.3 * e;
    alpha = Math.min(1, s * 2.2);
    sizeK = 0.45 + 0.55 * e;
    spinBoost = 2.6 * (1 - e); // arrives spinning fast, settles into the orbit
  } else if (t < g.summon + g.orbit) {
    radiusK = 1 + 0.025 * Math.sin((t - g.summon) * 2.2);
  } else if (g.dismissInto) {
    const d = (t - g.summon - g.orbit) / g.dismiss;
    const e = d * d; // ease in: drawn in slowly, then pulled the last of the way
    radiusK = 1 - e;
    alpha = 1 - e * e;
    sizeK = 1 - 0.65 * e;
    spinBoost = 3 * e; // spinning faster as they close in
  } else {
    const d = (t - g.summon - g.orbit) / g.dismiss;
    radiusK = 1 + 0.2 * d;
    lift = g.rise * d * d; // accelerates upward, tip-first
    alpha = 1 - d;
    sizeK = 1 - 0.35 * d;
  }
  return { radiusK, alpha, sizeK, spinBoost, lift };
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
    const { radiusK, alpha, sizeK, spinBoost, lift } = stateOf(i);
    const ring = g.rings[blade.ring];
    const th = blade.phase + ring.dir * (ring.speed * t + spinBoost);

    // position on the ellipse, then tilt the whole ring
    const ex = ring.rx * radiusK * Math.cos(th);
    const ey = ring.ry * radiusK * Math.sin(th);
    const bob = 3 * Math.sin(t * 4 + blade.phase * 3); // weapons hover, they don't glide
    const x = g.cx + ex * cosT - ey * sinT;
    const y = g.cy + (ring.dy ?? 0) + ex * sinT + ey * cosT + bob - lift;

    // direction of travel
    const tx = -ring.rx * Math.sin(th) * ring.dir;
    const ty = ring.ry * Math.cos(th) * ring.dir;
    const hx = tx * cosT - ty * sinT;
    const hy = tx * sinT + ty * cosT;

    // always upright, tip to the north (the shapes are drawn tip-up), leaning a little into the motion
    // (a clockwise turn swings the tip to the right, so a blade moving right leans right)
    const angle = (hx / (Math.hypot(hx, hy) || 1)) * 10;

    const depth = Math.sin(th); // > 0: lower half of the ring → nearer the viewer
    const isFront = depth > 0;
    const scale = ring.scale * sizeK * SIZE_K[i] * (1 + 0.3 * depth);
    const opacity = (alpha * (isFront ? 1 : 0.72)).toFixed(3);

    const here = (isFront ? front : back).current[i];
    const other = (isFront ? back : front).current[i];
    put(other, 'opacity', '0');

    if (here) {
      put(here, 'transform', bladeTransform(here, x, y, angle, scale));
      put(here, 'opacity', opacity);
      // afterimages trail sideways, opposite to the direction of travel (children 0/1 are the echoes). They change
      // only when a blade turns round, so its picture is redrawn only then.
      const side = hx >= 0 ? 1 : -1;
      const drawing = drawingOf(here);
      put(drawing?.children[0], 'transform', `translate(${-side * 16} 0)`);
      put(drawing?.children[1], 'transform', `translate(${-side * 8} 0)`);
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

/**
 * An orbit with no timed sequence, so only the shape of its rings. `even` (0 to 1, default 0) spaces the weapons
 * evenly along the ellipse's length instead of evenly by angle: by angle they bunch up at the two ends, where the
 * ellipse is steepest, and spread thin across the middle, which shows when a portrait hides the far side.
 */
export type OrbitShape = Pick<Geometry, 'cx' | 'cy' | 'tilt' | 'rings'> & {
  even?: number;
  /** seconds one blade takes to form (default FORM_S) */
  form?: number;
  /**
   * Seconds for a blade to streak in, as the project cards' arms do (useArmiger's summon: from far out, small, spinning
   * fast, settling onto the ring), instead of crystallising in. Set, the blades arrive whole: no forming clip, no
   * gathering crystal and no trail, which is much less to draw. The crystal pieces are still used when they break.
   */
  streak?: number;
};

const ARC_STEPS = 360;
const arcTables = new Map<string, number[]>();
/** For one ellipse: the angle reached after each 1/360th of its length, built once per shape. */
function arcAngles(rx: number, ry: number) {
  const key = `${rx}|${ry}`;
  const known = arcTables.get(key);
  if (known) return known;
  const fine = ARC_STEPS * 4;
  const cum = [0];
  for (let i = 1; i <= fine; i++) {
    const th = ((i - 0.5) / fine) * Math.PI * 2;
    cum.push(cum[i - 1] + Math.hypot(rx * Math.sin(th), ry * Math.cos(th)));
  }
  const table: number[] = [];
  let i = 1;
  for (let j = 0; j <= ARC_STEPS; j++) {
    const target = (cum[fine] * j) / ARC_STEPS;
    while (i < fine && cum[i] < target) i++;
    const within = (target - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    table.push(((i - 1 + within) / fine) * Math.PI * 2);
  }
  arcTables.set(key, table);
  return table;
}

/** The angle on an ellipse of a weapon that has gone `u` radians' worth round: plain, or eased toward even spacing along its length. */
export function ringAngle(ring: { rx: number; ry: number }, u: number, even = 0) {
  if (even <= 0) return u;
  const turn = Math.PI * 2;
  const f = (((u / turn) % 1) + 1) % 1;
  const table = arcAngles(ring.rx, ring.ry);
  const pos = f * ARC_STEPS;
  const j = Math.min(ARC_STEPS - 1, Math.floor(pos));
  const along = table[j] + (table[j + 1] - table[j]) * (pos - j);
  const plain = f * turn;
  return plain + even * (along - plain);
}

/** How much faster the loading screen builds up than it first did: weapons are called, and form, this many times quicker. */
export const LOADER_SPEED = 1.5;

/** Two halos circling the boot screen's title. */
export function loaderGeometry(w: number, h: number): OrbitShape {
  const rx = Math.max(60, Math.min(w / 2 - 20, 260));
  const ry = Math.max(28, rx * 0.22);
  // smaller blades where the screen is narrow: they shrink faster than the ring does, or fifteen of them crowd a phone
  // (tools/ring_air.js: the air between neighbours at 320 to 430 px wide was 0.03 to 0.13 of an arm, now 0.17 to 0.21)
  const k = Math.max(0.55, Math.min(1, Math.pow(rx / 210, 1.5)));
  return {
    cx: w / 2,
    cy: h / 2,
    tilt: -0.05,
    form: FORM_S / LOADER_SPEED, // the loading screen's weapons form faster than the hero's
    rings: ringsFor('loader', { rx, ry, dir: 1, speed: 1.2, scale: 0.72 * k, dy: 14 }, { rx: rx - 36, ry: ry * 0.85, dir: -1, speed: 1.6, scale: 0.5 * k, dy: -30 }),
  };
}

/** Round the portrait, in its 400×400 box: set low, so the near blades cross the chest and not the face. */
export const PORTRAIT_GEOMETRY: OrbitShape = {
  cx: 200,
  cy: 232,
  tilt: -0.12,
  even: LAYOUT.heroEven, // the photo hides the middle of the far side, so (for one ring) keep the rest from bunching at the two ends
  // Arms 0.66 / 0.47 (were 0.8 / 0.56): measured (tools/ring_air.js) to leave the same air between neighbours as the loading screen has.
  // The arms still overhang the 400 box by about 22 units a side (see Portfolio.tsx).
  // The inner ring is 180 wide, not the 150 it was: with the arms staggered half a step, an inner arm 22.5 degrees from the end of
  // its ring lines up in screen x with an outer arm 45 degrees from the end when the inner ring is about 153 wide (200 cos 45 = 153 cos 22.5),
  // which doubled the overlap (62% of a turn against 15% at 180). Wider also shows more of the inner ring's far side past the photo.
  rings: ringsFor('portrait', { rx: 200, ry: 65, dir: 1, speed: 1, scale: 0.66 }, { rx: 180, ry: 47, dir: -1, speed: 1.35, scale: 0.47, dy: -24 }),
};

/** The order the blades arrive in (indices into BLADES): opposite ones together, so the ring fills out evenly. */
const ARRIVAL = LAYOUT.arrival;
export const ARMS_COUNT = ARRIVAL.length;
const FORM_S = 0.7; // how long one blade takes to crystallise into place (the loading screen sets its own: loaderGeometry)
const FORM_LEAD = 0.22; // share of that in which crystal gathers before any steel shows
const FORM_SLIDE = 34; // how far it slides down as it forms, in the blade's own units
const CRYSTAL_S = 0.16; // broken: each blade turns to crystal...
const BURST_S = 1; // ...then bursts apart

/** Where each weapon breaks, in its drawing (100 tall, centred on x = 10): centre x, y, half-length and half-width of each piece. */
const BREAKS: Record<BladeShape, [number, number, number, number][]> = {
  spear: [[10, 8, 9, 4], [10, 19, 5, 6], [10, 25, 2, 4.5], [10, 40, 13, 1.4], [10, 62, 11, 1.4], [10, 82, 10, 1.4], [10, 96, 4, 2]],
  laptop: [[10, 33, 4, 24], [-4, 45, 9, 10], [10, 45, 9, 5], [24, 45, 9, 10], [10, 57, 4, 24], [-3, 63, 3, 12], [10, 63, 3, 8], [23, 63, 3, 12]],
  sword: [[10, 9, 9, 3.4], [8, 25, 10, 3], [12, 33, 10, 3], [10, 49, 11, 4], [4, 62, 6, 3], [16, 63, 6, 3], [10, 75, 10, 2.2], [10, 89, 5, 4]],
  father: [[10, 14, 14, 4], [10, 38, 12, 5], [10, 58, 12, 6], [2, 65, 8, 6], [19, 68, 8, 4], [10, 76, 7, 5], [10, 88, 8, 3.2], [10, 96, 5, 5]],
  tall: [[11, 10, 10, 9], [11, 28, 10, 9], [11, 46, 10, 9], [11, 62, 8, 10], [-8, 63, 6, 5], [10, 76, 8, 8], [10, 88, 6, 3], [10, 96, 5, 4]],
  axe: [[10, 6, 7, 3], [-14, 10, 14, 4], [30, 16, 10, 12], [30, 36, 10, 8], [10, 24, 8, 6], [0, 44, 8, 4], [10, 52, 10, 2], [10, 72, 10, 2], [10, 92, 7, 2.4]],
  shield: [[-1, 8, 8, 5], [21, 8, 8, 5], [10, 22, 9, 12], [2, 42, 12, 6], [18, 42, 12, 6], [10, 60, 12, 7], [10, 80, 10, 5], [10, 94, 8, 3]],
  mace: [[10, 5, 5, 10], [10, 12, 5, 10], [10, 19, 5, 10], [10, 26, 5, 10], [10, 35, 6, 6], [10, 45, 7, 10], [10, 66, 12, 2], [10, 88, 10, 2.4], [10, 96, 6, 3]],
  wise: [[10, 8, 9, 3], [10, 26, 10, 3.6], [10, 44, 10, 4], [10, 58, 6, 10], [10, 68, 5, 4], [10, 80, 10, 2.6], [10, 96, 6, 3.4]],
  mystic: [[10, 8, 8, 3], [10, 24, 10, 5], [10, 42, 10, 6.4], [10, 56, 8, 5], [10, 66, 6, 13], [10, 84, 10, 2.4], [10, 96, 5, 4]],
  katana: [[14, 8, 9, 3], [11, 26, 10, 3.4], [11, 46, 10, 3.4], [10, 62, 7, 4], [10, 70, 3, 7.4], [10, 84, 12, 3], [10, 97, 4, 3.4]],
  scepter: [[10, 5, 6, 2], [10, 17, 9, 6], [10, 28, 7, 5], [10, 36, 8, 12], [10, 50, 10, 4], [10, 68, 10, 4.6], [10, 84, 10, 4], [10, 96, 6, 2.4]],
  star: [[10, 12, 10, 4], [10, 28, 8, 5], [34, 50, 10, 4], [20, 46, 6, 5], [10, 50, 6, 6], [0, 54, 6, 5], [-14, 50, 10, 4], [10, 72, 8, 5], [10, 88, 10, 4]],
  wanderer: [[10, 8, 9, 5], [10, 24, 9, 7], [10, 38, 5, 8], [10, 50, 12, 3], [10, 62, 5, 8], [10, 76, 9, 7], [10, 92, 9, 5]],
  bow: [[10, 4, 5, 2], [-8, 20, 10, 4], [28, 20, 10, 4], [10, 30, 8, 5], [10, 50, 12, 4], [10, 72, 12, 4], [14, 66, 5, 3], [10, 95, 6, 3.4]],
  trident: [[10, 8, 10, 3.6], [0, 14, 9, 2.4], [20, 14, 9, 2.4], [10, 30, 5, 6], [10, 46, 8, 3], [10, 62, 10, 2], [10, 80, 12, 1.6], [10, 96, 6, 2]],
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
  trailBack: Canvas; // the trail's canvases (ArmigerLayer's `trail`)
  trailFront: Canvas;
  reveals: { current: (SVGRectElement | null)[] }; // FormWindows
  paused?: { current: boolean }; // nothing is redrawn while true (the orbit is off screen)
  /** A performance.now() time once they are told to surge: the orbit spins up to SURGE_K times its speed, as round a clicked project card. */
  surgeAt?: { current: number | null };
};

const SURGE_K = 4; // how much faster they whirl when surging
const SURGE_RAMP_S = 0.25; // how long they take to get there

/**
 * Drives weapons that stand upright, tip to the north, and circle until broken. Each one called crystallises
 * into the turning ring, its pieces gathering while the steel rises into being, pommel first; after
 * that it sheds crystal. Once `brokenAt` is set every blade turns to crystal and bursts. Raise `round`
 * (after clearing `brokenAt` and `summoned`) to call them all again. With reduced motion they stand
 * still in a row under the middle, and nothing bursts.
 */
export function useArmigerOrbit(enabled: boolean, refs: OrbitRefs, geometry: OrbitShape, trailLook: TrailLook, round = 0) {
  const { summoned, brokenAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals, paused, surgeAt } = refs;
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
    let wake: ReturnType<typeof setTimeout> | undefined;
    // a crystal piece goes in the layer its blade is on; its twin in the other layer is put away
    const piece = (j: number, isFront: boolean) => {
      put((isFront ? shardsBack : shardsFront).current[j], 'opacity', '0');
      return (isFront ? shardsFront : shardsBack).current[j];
    };

    const hang = (i: number, now: number) => {
      const g = geomRef.current;
      const blade = BLADES[i];
      const at = arrivedAt[i];
      if (at === null) {
        put(back.current[i], 'opacity', '0');
        put(front.current[i], 'opacity', '0');
        return;
      }

      let x: number;
      let y: number;
      let scale: number;
      let alpha = 1;
      let isFront = true;
      let steel = 1; // how much of the blade has formed, from the pommel up
      if (still) {
        const spacing = Math.min(38, (g.cx * 2 - 16) / BLADES.length);
        x = g.cx + (ARRIVAL.indexOf(i) - (BLADES.length - 1) / 2) * spacing;
        y = g.cy + 90;
        scale = 0.56;
      } else if (g.streak) {
        // the card burst's summon, slowed down, and then they stay
        const ring = g.rings[blade.ring];
        formed[i] = Infinity; // nothing to assemble
        const s = Math.min(1, (now - at) / 1000 / g.streak);
        const e = 1 - Math.pow(1 - s, 3); // ease-out
        const radiusK = 2.3 - 1.3 * e;
        // arrives spinning fast, settles into the orbit. It starts behind its place and catches up, so it travels the
        // way the ring turns all along (a boost counted down from ahead would run it backwards as it came in).
        const spinBoost = -2.6 * (1 - e);
        const th = ringAngle(ring, blade.phase + ring.dir * (ring.speed * spin + spinBoost), g.even);
        const cosT = Math.cos(g.tilt);
        const sinT = Math.sin(g.tilt);
        const ex = ring.rx * radiusK * Math.cos(th);
        const ey = ring.ry * radiusK * Math.sin(th);
        const depth = Math.sin(th);
        isFront = depth > 0;
        scale = ring.scale * SIZE_K[i] * (1 + 0.3 * depth) * (0.45 + 0.55 * e);
        alpha = Math.min(1, s * 2.2) * (isFront ? 1 : 0.72);
        x = g.cx + ex * cosT - ey * sinT;
        y = g.cy + (ring.dy ?? 0) + ex * sinT + ey * cosT + 3 * Math.sin(spin * 4 + blade.phase * 3);
      } else {
        const ring = g.rings[blade.ring];
        formed[i] = (now - at) / 1000 / (g.form ?? FORM_S);
        const p = Math.min(1, formed[i]);
        const th = ringAngle(ring, blade.phase + ring.dir * ring.speed * spin, g.even);
        const cosT = Math.cos(g.tilt);
        const sinT = Math.sin(g.tilt);
        const ex = ring.rx * Math.cos(th);
        const ey = ring.ry * Math.sin(th);
        const depth = Math.sin(th); // > 0: lower half of the ring → nearer the viewer
        isFront = depth > 0;
        scale = ring.scale * SIZE_K[i] * (1 + 0.3 * depth);
        alpha = isFront ? 1 : 0.72;
        steel = Math.max(0, (p - FORM_LEAD) / (1 - FORM_LEAD));
        x = g.cx + ex * cosT - ey * sinT;
        // it rises into its place on the ring as it forms
        y = g.cy + (ring.dy ?? 0) + ex * sinT + ey * cosT + 3 * Math.sin(spin * 4 + blade.phase * 3) + FORM_SLIDE * scale * Math.pow(1 - p, 3);
        if (p >= 1) trail.shed(i, now, x, y + (25 - Math.random() * 65) * scale, scale, isFront);
      }
      held[i] = { x, y, scale, front: isFront };

      const here = (isFront ? front : back).current[i];
      const other = (isFront ? back : front).current[i];
      put(other, 'opacity', '0');
      drawingOf(other)?.removeAttribute('clip-path');
      if (!here) return;
      // always exactly upright, tip to the north, with no lean (the shapes are drawn tip-up)
      put(here, 'transform', bladeTransform(here, x, y, 0, scale));
      put(here, 'opacity', alpha.toFixed(3));
      // the clip is read in the blade's own drawing (tip 0, pommel 100), so it opens pommel first. While it opens, this one
      // weapon's picture is redrawn each frame; once whole, it is only moved.
      const reveal = reveals.current[i];
      const drawing = drawingOf(here);
      if (steel < 1 && reveal?.parentElement) {
        reveal.setAttribute('y', (102 - 104 * steel).toFixed(2));
        reveal.setAttribute('height', (104 * steel).toFixed(2));
        drawing?.setAttribute('clip-path', `url(#${reveal.parentElement.id})`);
      } else if (drawing?.hasAttribute('clip-path')) {
        drawing.removeAttribute('clip-path');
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
          put(el, 'opacity', '0');
          return;
        }
        const h = held[s.blade];
        const away = Math.pow(1 - Math.min(1, p / due), 2); // 1 = scattered, 0 = home
        const x = h.x + (s.x - 10) * h.scale + Math.sign(s.veer) * (14 + s.speed * 0.03) * away;
        const y = h.y + (s.y - 50) * h.scale + (8 + Math.abs(s.veer) * 24) * away; // scattered below, rising home
        put(el, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(s.turn * 0.25 * away).toFixed(1)}) scale(${(h.scale * 1.15).toFixed(3)})`);
        put(el, 'opacity', (alpha * 0.95).toFixed(3));
      });
    };

    const shatter = (t: number) => {
      const g = geomRef.current;
      // the whole weapon gives way to its crystal pieces...
      const whole = Math.max(0, 1 - t / CRYSTAL_S).toFixed(3);
      BLADES.forEach((_, i) => {
        for (const layer of [back, front]) {
          const el = layer.current[i];
          if (el && showing(el)) put(el, 'opacity', whole);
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
        const x0 = h.x + (s.x - 10) * h.scale;
        const y0 = h.y + (s.y - 50) * h.scale;
        const out = Math.atan2(y0 - g.cy, x0 - g.cx) + s.veer;
        const far = s.speed * travel + Math.min(1, t / CRYSTAL_S) * 2.5; // the first crack, then the burst
        const x = x0 + Math.cos(out) * far;
        const y = y0 + Math.sin(out) * far + 90 * tau * tau;
        const k = h.scale * (1.7 - 0.9 * Math.min(1, tau / BURST_S));
        put(el, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(s.turn * tau).toFixed(1)}) scale(${k.toFixed(3)})`);
        put(el, 'opacity', (formed * fade * (0.82 + 0.18 * Math.sin(tau * 28 + j))).toFixed(3));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (paused?.current) {
        // off screen: nothing to draw, so look again in a moment instead of waking the browser every frame
        wake = setTimeout(() => {
          raf = requestAnimationFrame(tick);
        }, 250);
        return;
      }
      const t = brokenAt.current === null ? null : (now - brokenAt.current) / 1000;

      if (t === null) {
        const surge = surgeAt?.current == null ? 0 : Math.min(1, (now - surgeAt.current) / 1000 / SURGE_RAMP_S);
        if (!still) spin += dt * (1 + (SURGE_K - 1) * surge * surge);
        for (let k = 0; k < Math.min(summoned.current, ARRIVAL.length); k++) {
          if (arrivedAt[ARRIVAL[k]] === null) arrivedAt[ARRIVAL[k]] = now;
        }
        BLADES.forEach((_, i) => hang(i, now));
        const g = geomRef.current;
        if (!still && !g.streak) assemble();
        if (!g.streak) trail.draw(now);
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
      clearTimeout(wake);
      hideAll(back, front);
      for (const layer of [back, front]) layer.current.forEach((g) => drawingOf(g)?.removeAttribute('clip-path'));
      hideAll(shardsBack, shardsFront);
      trail.clear();
    };
  }, [enabled, round, trailLook, summoned, brokenAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals, paused, surgeAt]);
}
