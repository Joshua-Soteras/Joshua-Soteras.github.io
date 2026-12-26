'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { BLADES, DRAW_ORDER, SHARDS, cardGeometry, ringInUse, trailSlots, useArmiger, type BladeShape, type Geometry, type TrailLook } from '@/lib/armiger';
import { ARM_GLYPHS } from './RoyalArms';

type Layers = { current: (SVGGElement | null)[] };

/** The Royal Arms, drawn tip-up in a box 100 tall, centred on x = 10 (see RoyalArms.tsx). Shared by every blade via <use>. */
export function ArmigerDefs({ uid }: { uid: string }) {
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
}

// Everything EXCEPT the layer's own box (an even-odd "frame"): hides whatever sits behind the target.
const OUTSIDE_BOX =
  'polygon(evenodd, -3000px -3000px, calc(100% + 3000px) -3000px, calc(100% + 3000px) calc(100% + 3000px), -3000px calc(100% + 3000px), -3000px -3000px, 0 0, 0 100%, 100% 100%, 100% 0, 0 0)';

/**
 * One layer of blades. The same blades are mounted in a back layer and a front layer.
 * `hideInsideBox` clips the layer to the area outside its own box: for the back layer of a
 * card, so blades on the far side of the orbit disappear behind the card.
 */
export function ArmigerLayer({
  uid,
  layer,
  side,
  viewBox = '0 0 400 400',
  hideInsideBox = false,
  omit,
  echoes = true,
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
  children?: ReactNode; // drawn underneath the blades (orbit halos, crystal trails)
}) {
  return (
    <svg
      viewBox={viewBox}
      className="armiger-glow absolute inset-0 w-full h-full overflow-visible pointer-events-none"
      style={hideInsideBox ? { clipPath: OUTSIDE_BOX } : undefined}
      aria-hidden="true"
    >
      {children}
      {DRAW_ORDER[side].filter((i) => !omit?.includes(BLADES[i].shape)).map((i) => (
        <g
          key={i}
          opacity="0"
          ref={(el) => {
            layer.current[i] = el;
          }}
        >
          {/* echoes trailing behind the blade (local +y is "behind" the tip) */}
          {echoes && (
            <>
              <use href={`#${uid}-${BLADES[i].shape satisfies BladeShape}`} transform="translate(0 30)" opacity="0.1" />
              <use href={`#${uid}-${BLADES[i].shape satisfies BladeShape}`} transform="translate(0 15)" opacity="0.25" />
            </>
          )}
          <use href={`#${uid}-${BLADES[i].shape satisfies BladeShape}`} />
        </g>
      ))}
    </svg>
  );
}

/** The crystal each weapon forms from and breaks into: one pool per layer, moved by the orbit hook. */
export function CrystalPieces({ pool }: { pool: Layers }) {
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
}

/** One window per weapon, opened from pommel to tip as it forms. `uid` matches the layers' own. */
export function FormWindows({ uid, reveals }: { uid: string; reveals: { current: (SVGRectElement | null)[] } }) {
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
}

/** The flakes of crystal that blades shed as they circle: a fixed pool that the animation hook moves about. */
export function CrystalTrail({ pool, look }: { pool: Layers; look: TrailLook }) {
  const { width, length } = look;
  return (
    <>
      {Array.from({ length: BLADES.length * trailSlots(look) }, (_, i) => (
        <g
          key={i}
          opacity="0"
          ref={(el) => {
            pool.current[i] = el;
          }}
        >
          <path d={`M0 ${-length}L${width} 0L0 ${length}Z`} fill="#dcebff" />
          <path d={`M0 ${-length}L${-width} 0L0 ${length}Z`} fill="var(--arcane)" />
        </g>
      ))}
    </>
  );
}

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
  const back = useRef<(SVGGElement | null)[]>([]);
  const front = useRef<(SVGGElement | null)[]>([]);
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
