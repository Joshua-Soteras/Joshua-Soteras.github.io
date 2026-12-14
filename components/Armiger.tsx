'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { BLADES, cardGeometry, useArmiger, type BladeShape } from '@/lib/armiger';
import SwordGlyph from './SwordGlyph';

type Layers = { current: (SVGGElement | null)[] };

/** Weapon silhouettes, drawn tip-up in a 20×100 box. Shared by every blade via <use>. */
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

        <g id={`${uid}-sword`} {...paint}>
          <SwordGlyph />
        </g>

        <g id={`${uid}-greatsword`} {...paint}>
          <path d="M10 0 L17 12 L17 58 L3 58 L3 12 Z" />
          <path d="M0 58 H20 V64 H0 Z" />
          <path d="M8 64 H12 V88 H8 Z" />
          <circle cx="10" cy="92" r="3.6" />
          <path d="M10 8 V54" fill="none" stroke="var(--background)" strokeOpacity="0.4" strokeWidth="1" />
        </g>

        <g id={`${uid}-spear`} {...paint}>
          <path d="M10 0 L15.5 17 L10 24 L4.5 17 Z" />
          <path d="M6 24 H14 V26.5 H6 Z" />
          <path d="M9 26 H11 V100 H9 Z" />
        </g>
      </defs>
    </svg>
  );
}

/** One layer of blades. The same blades are mounted in a back layer and a front layer. */
export function ArmigerLayer({
  uid,
  layer,
  viewBox = '0 0 400 400',
}: {
  uid: string;
  layer: Layers;
  viewBox?: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
      style={{ filter: 'drop-shadow(0 0 7px var(--glow))' }}
      aria-hidden="true"
    >
      {BLADES.map((blade, i) => (
        <g
          key={i}
          opacity="0"
          ref={(el) => {
            layer.current[i] = el;
          }}
        >
          {/* echoes trailing behind the blade (local +y is "behind" the tip) */}
          <use href={`#${uid}-${blade.shape satisfies BladeShape}`} transform="translate(0 30)" opacity="0.1" />
          <use href={`#${uid}-${blade.shape satisfies BladeShape}`} transform="translate(0 15)" opacity="0.25" />
          <use href={`#${uid}-${blade.shape satisfies BladeShape}`} />
        </g>
      ))}
    </svg>
  );
}

/**
 * The Armiger around a rectangular target (a project card). Drop it inside a `relative`
 * wrapper that is NOT clipped (no overflow-hidden), as a sibling of the target, and bump
 * `castId` to play it. Mount it only once it's first needed: it costs nothing until then.
 */
export function ArmigerBurst({ castId }: { castId: number }) {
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

  const geometry = useMemo(() => cardGeometry(size.w, size.h), [size]);
  useArmiger(size.w > 0, castId, back, front, geometry);

  const viewBox = `0 0 ${size.w || 1} ${size.h || 1}`;
  return (
    <div ref={box} aria-hidden="true" className="absolute inset-0 z-20 pointer-events-none">
      <ArmigerDefs uid={uid} />
      <ArmigerLayer uid={uid} layer={back} viewBox={viewBox} />
      <ArmigerLayer uid={uid} layer={front} viewBox={viewBox} />
    </div>
  );
}
