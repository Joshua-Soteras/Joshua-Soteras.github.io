'use client';

import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { BLADES, DRAW_ORDER, SHARDS, cardGeometry, ringInUse, useArmiger, type BladeShape, type Geometry } from '@/lib/armiger';
import { ARM_GLYPHS } from './RoyalArms';

type Layers = { current: (Element | null)[] };

/** The Royal Arms, drawn tip-up in a box 100 tall, centred on x = 10 (see RoyalArms.tsx). Shared by every blade via <use>. */
export const ArmigerDefs = memo(function ArmigerDefs({ uid }: { uid: string }) {
  const paint = {
    fill: `url(#${uid}-grad)`,
    stroke: 'var(--glow)',
    strokeWidth: 0.6,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${uid}-grad`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
          <stop offset="0" style={{ stopColor: 'var(--blade-tip)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--glow)' }} />
          <stop offset="1" style={{ stopColor: 'var(--arcane)' }} />
        </linearGradient>

        {/* the thirteen Royal Arms, each reused by every blade of that name */}
        {(Object.keys(ARM_GLYPHS) as BladeShape[]).map((shape) => {
          const Glyph = ARM_GLYPHS[shape];
          return (
            <g key={shape} id={`${uid}-${shape}`} {...paint}>
              <Glyph />
            </g>
          );
        })}
      </defs>
    </svg>
  );
});

// Everything EXCEPT the layer's own box (an even-odd "frame"): hides whatever sits behind the target.
const OUTSIDE_BOX =
  'polygon(evenodd, -3000px -3000px, calc(100% + 3000px) -3000px, calc(100% + 3000px) calc(100% + 3000px), -3000px calc(100% + 3000px), -3000px -3000px, 0 0, 0 100%, 100% 100%, 100% 0, 0 0)';

/**
 * The box each weapon's own <svg> covers, in the units of its drawing (tip-up, 100 tall, centred on x = 10): the
 * drawings reach from about -40 to 60 across and -12 to 104 down. With afterimages, room for them too (they trail
 * up to 30 below and 16 to either side).
 */
const BOX = { x: -44, y: -14, w: 108, h: 120 };
const BOX_ECHOES = { x: -62, y: -14, w: 144, h: 150 };

/**
 * The weapons of one layer, each its own small <svg> in a <div> with `will-change`, so each gets its own compositor layer: drawn
 * once, then moved, turned and faded by the orbit hook through CSS on the <div> (lib/armiger.ts) without being drawn again.
 * (A plain <div> moves on the browser's fast path; set on the <svg> itself, the same CSS re-checked every shape inside.) Each is
 * placed so the pivot of its drawing, (10, 50), sits at its origin, and drawn `res` times its natural size so it stays
 * sharp at the largest size the orbit gives it. Memoised: the loading screen re-renders on every weapon it calls, and
 * none of that should reach these.
 */
const Blades = memo(function Blades({ uid, layer, side, omitted, echoes, res }: {
  uid: string;
  layer: Layers;
  side: 'back' | 'front';
  omitted: string; // the shapes left out, joined with commas (a string, so the memo holds)
  echoes: boolean;
  res: number;
}) {
  const box = echoes ? BOX_ECHOES : BOX;
  const px = (10 - box.x) * res;
  const py = (50 - box.y) * res;
  const left = omitted ? omitted.split(',') : [];
  return (
    <>
      {DRAW_ORDER[side].filter((i) => !left.includes(BLADES[i].shape)).map((i) => {
        const href = `#${uid}-${BLADES[i].shape satisfies BladeShape}`;
        return (
          <div
            key={i}
            ref={(el) => {
              layer.current[i] = el;
            }}
            data-res={res}
            className="armiger-blade absolute"
            style={{ left: -px, top: -py, width: box.w * res, height: box.h * res, transformOrigin: `${px}px ${py}px`, opacity: 0 }}
          >
            <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="armiger-glow block w-full h-full overflow-visible" aria-hidden="true" focusable="false">
              <g>
                {/* echoes trailing behind the blade (local +y is "behind" the tip) */}
                {echoes && (
                  <>
                    <use href={href} transform="translate(0 30)" opacity="0.1" />
                    <use href={href} transform="translate(0 15)" opacity="0.25" />
                  </>
                )}
                <use href={href} />
              </g>
            </svg>
          </div>
        );
      })}
    </>
  );
});

/** How a viewBox sits in its box (w × h px), as an <svg> would place it (centred, scaled to fit): px = offset + unit * k. */
type Fit = { k: number; x: number; y: number; w: number; h: number; dpr: number };

/** How far the trail's canvas reaches past the layer's box on each side, as a share of it: the arms overhang the box a little. */
const TRAIL_MARGIN = 0.14;

/**
 * One layer of blades. The same blades are mounted in a back layer and a front layer.
 * `hideInsideBox` clips the layer to the area outside its own box: for the back layer of a
 * card, so blades on the far side of the orbit disappear behind the card.
 * `children` (orbit halos, crystal pieces and trails) are drawn underneath the blades in an <svg> of their own, which
 * gets its own compositor layer too: the crystal moves every frame, and redrawing it leaves the weapons alone.
 */
export function ArmigerLayer({
  uid,
  layer,
  side,
  viewBox = '0 0 400 400',
  hideInsideBox = false,
  omit,
  echoes = true,
  res = 1,
  trail,
  children,
}: {
  uid: string;
  layer: Layers;
  side: 'back' | 'front'; // which half of the orbit this layer draws: sets which ring's arms are on top
  viewBox?: string;
  hideInsideBox?: boolean;
  /** arms left out of this orbit */
  omit?: BladeShape[];
  echoes?: boolean; // faint copies of each blade behind it; off where the blades shed crystal instead
  /** how much larger than its drawing a weapon gets here (lib/armiger.ts: bladeRes); above 1 it is rasterised larger */
  res?: number;
  /** a canvas for the crystal trail, painted by the orbit hook (lib/armiger.ts: crystalTrail) */
  trail?: Ref<HTMLCanvasElement>;
  children?: ReactNode; // drawn underneath the blades (orbit halos, crystal pieces)
}) {
  const root = useRef<HTMLDivElement>(null);
  const [vx, vy, vw, vh] = viewBox.split(/[\s,]+/).map(Number);
  const [fit, setFit] = useState<Fit | null>(null);

  // the blades are placed in viewBox units on a stage scaled to the box, as the <svg> they used to share was
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = (w: number, h: number) => {
      const k = Math.min(w / vw, h / vh);
      if (!(k > 0)) return;
      const next = { k, x: (w - vw * k) / 2 - vx * k, y: (h - vh * k) / 2 - vy * k, w, h, dpr: Math.min(2, window.devicePixelRatio || 1) };
      setFit((f) => (f && Math.abs(f.k - next.k) < 1e-4 && Math.abs(f.x - next.x) < 0.05 && Math.abs(f.y - next.y) < 0.05 && Math.abs(f.w - w) < 0.5 && Math.abs(f.h - h) < 0.5 ? f : next));
    };
    const box = el.getBoundingClientRect();
    measure(box.width, box.height);
    const ro = new ResizeObserver(([entry]) => measure(entry.contentRect.width, entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, [vx, vy, vw, vh]);

  // A layer with will-change keeps the resolution it was first drawn at, so when the stage's scale changes a lot
  // (a resize), the weapons are mounted afresh to be drawn sharp at the new size.
  const sharpAt = fit ? Math.round(Math.log2(fit.k) * 8) : 0;

  return (
    <div ref={root} aria-hidden="true" className="absolute inset-0 pointer-events-none" style={hideInsideBox ? { clipPath: OUTSIDE_BOX } : undefined}>
      {children && (
        <svg viewBox={viewBox} className="armiger-glow armiger-under absolute inset-0 w-full h-full overflow-visible" aria-hidden="true" focusable="false">
          {children}
        </svg>
      )}
      {trail && fit && (
        // the trail's canvas: the layer's box plus a margin, at the screen's resolution (at most 2x). data-* tell the hook
        // how a unit of the orbit lands on its pixels.
        <canvas
          ref={trail}
          width={Math.round(fit.w * (1 + 2 * TRAIL_MARGIN) * fit.dpr)}
          height={Math.round(fit.h * (1 + 2 * TRAIL_MARGIN) * fit.dpr)}
          data-k={fit.k * fit.dpr}
          data-x={(fit.x + TRAIL_MARGIN * fit.w) * fit.dpr}
          data-y={(fit.y + TRAIL_MARGIN * fit.h) * fit.dpr}
          className="armiger-glow armiger-under absolute pointer-events-none"
          style={{ left: -TRAIL_MARGIN * fit.w, top: -TRAIL_MARGIN * fit.h, width: fit.w * (1 + 2 * TRAIL_MARGIN), height: fit.h * (1 + 2 * TRAIL_MARGIN) }}
        />
      )}
      <div
        className="absolute left-0 top-0"
        style={{ transformOrigin: '0 0', transform: fit ? `translate(${fit.x}px,${fit.y}px) scale(${fit.k})` : undefined, visibility: fit ? undefined : 'hidden' }}
      >
        <Blades key={`${sharpAt}-${res}`} uid={uid} layer={layer} side={side} omitted={omit?.join(',') ?? ''} echoes={echoes} res={res} />
      </div>
    </div>
  );
}

/** The crystal each weapon forms from and breaks into: one pool per layer, moved by the orbit hook. */
export const CrystalPieces = memo(function CrystalPieces({ pool }: { pool: Layers }) {
  return (
    <>
      {SHARDS.map((s, i) => (
        <g
          key={i}
          opacity="0"
          ref={(el) => {
            pool.current[i] = el;
          }}
        >
          <path d={`M0 ${-s.h}L${s.w} ${-s.h * 0.2}L0 ${s.h}Z`} fill="#dcebff" />
          <path d={`M0 ${-s.h}L${-s.w} ${s.h * 0.15}L0 ${s.h}Z`} fill="var(--arcane)" />
          <path d={`M0 ${-s.h}L${s.w} ${-s.h * 0.2}L0 ${s.h}L${-s.w} ${s.h * 0.15}Z`} fill="none" stroke="#fff" strokeWidth="0.8" />
        </g>
      ))}
    </>
  );
});

/** One window per weapon, opened from pommel to tip as it forms. `uid` matches the layers' own. */
export const FormWindows = memo(function FormWindows({ uid, reveals }: { uid: string; reveals: { current: (SVGRectElement | null)[] } }) {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        {BLADES.map((_, i) => (
          <clipPath key={i} id={`${uid}-form-${i}`}>
            <rect
              ref={(el) => {
                reveals.current[i] = el;
              }}
              x="-40"
              y="102"
              width="100"
              height="0"
            />
          </clipPath>
        ))}
      </defs>
    </svg>
  );
});

/**
 * The glowing orbit paths the blades ride around a card: one dotted ellipse per ring, split in
 * two halves. The far half goes in the back layer (hidden behind the card) and the near half in
 * the front layer (drawn across the card), so the ring itself reads as passing around it.
 * Restarts on every cast via `key`, and fades in and out over the length of the sequence.
 */
export function OrbitHalos({ g, side, castId }: { g: Geometry; side: 'back' | 'front'; castId: number }) {
  const dur = g.summon + g.orbit + g.dismiss;
  // half-ellipse from the left tip to the right tip: over the top (far side) or under (near side)
  const sweep = side === 'back' ? 1 : 0;
  return (
    <>
      {g.rings.map((ring, i) => ringInUse(i) && (
        <g
          key={`${castId}-${i}`}
          className="armiger-halo"
          style={{ ['--halo-dur' as string]: `${dur}s` }}
          transform={`translate(${g.cx} ${g.cy + (ring.dy ?? 0)}) rotate(${((g.tilt * 180) / Math.PI).toFixed(2)})`}
          fill="none"
          stroke="var(--glow)"
          strokeWidth={i === 0 ? 1.5 : 1.1}
          strokeDasharray="2 7"
          strokeLinecap="round"
        >
          <path d={`M ${-ring.rx} 0 A ${ring.rx} ${ring.ry} 0 0 ${sweep} ${ring.rx} 0`} />
        </g>
      ))}
    </>
  );
}

/**
 * The Armiger around a rectangular target (a project card). Drop it inside a `relative`
 * wrapper that is NOT clipped (no overflow-hidden), as a sibling of the target, and bump
 * `castId` to play it. Mount it only once it's first needed: it costs nothing until then.
 */
export function ArmigerBurst({ castId, timing, omit, between }: {
  castId: number;
  /** override the card's timing (and dismissInto: end by spiralling into the centre) */
  timing?: Partial<Pick<Geometry, 'summon' | 'orbit' | 'dismiss' | 'dismissInto'>>;
  omit?: BladeShape[];
  /**
   * Drawn between the far and near sides of the orbit, for a target with no solid box to hide the far side behind (an
   * icon): far arms pass behind it, near ones in front, and nothing is clipped. Without it, the far side is hidden
   * inside the box (a project card covers it).
   */
  between?: ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<(Element | null)[]>([]);
  const front = useRef<(Element | null)[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // track the target's size so the ring always hugs it (and the viewBox stays 1:1 with pixels)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setSize({ w: Math.round(entry.contentRect.width), h: Math.round(entry.contentRect.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geometry = useMemo(() => ({ ...cardGeometry(size.w, size.h), ...timing }), [size, timing]);
  useArmiger(size.w > 0, castId, back, front, geometry);

  const viewBox = `0 0 ${size.w || 1} ${size.h || 1}`;
  return (
    <div ref={box} aria-hidden="true" className="absolute inset-0 z-20 pointer-events-none">
      <ArmigerDefs uid={uid} />
      {/* far side of the orbit: hidden wherever the card is, so blades pass BEHIND it */}
      <ArmigerLayer uid={uid} layer={back} side="back" viewBox={viewBox} hideInsideBox={!between} omit={omit}>
        {size.w > 0 && <OrbitHalos g={geometry} side="back" castId={castId} />}
      </ArmigerLayer>
      {/* near side: drawn over the card */}
      {between}
      <ArmigerLayer uid={uid} layer={front} side="front" viewBox={viewBox} omit={omit}>
        {size.w > 0 && <OrbitHalos g={geometry} side="front" castId={castId} />}
      </ArmigerLayer>
    </div>
  );
}
