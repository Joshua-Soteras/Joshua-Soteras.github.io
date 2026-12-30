'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ARMS_COUNT, PORTRAIT_GEOMETRY, PORTRAIT_TRAIL, prefersReducedMotion, useArmigerOrbit, type OrbitShape } from '@/lib/armiger';
import { ArmigerDefs, ArmigerLayer, CrystalPieces } from './Armiger';
import { play } from '@/lib/sfx';
import { warpTo } from '@/lib/warp';

/**
 * The portrait, framed by the Ascension Grid's target selector: a double ring, an inner edge notched
 * at the four diagonals and four thorns, dimmed and turning slowly. It is the grid's reticle redrawn
 * for something this big (ring close to the picture, shorter thorns) and without the lens flare,
 * which would cross the face. Drawn in the 400×400 box the Royal Arms orbit in; the picture is r=116.
 */
const polar = (r: number, deg: number) =>
  `${(200 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(200 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;

const RING = 158;
const INNER = 143;
const EDGE = 129;
const NOTCH = 120; // must stay outside the picture
const APERTURE =
  [0, 1, 2, 3]
    .map((q) => {
      const c = -90 + q * 90;
      return `${q ? 'L' : 'M'}${polar(EDGE, c - 32)}A${EDGE} ${EDGE} 0 0 1 ${polar(EDGE, c + 32)}L${polar(NOTCH, c + 38)}L${polar(EDGE - 3, c + 54)}`;
    })
    .join('') + 'Z';
// one thorn, pointing right from the centre: a lozenge set in the ring, then a hairline spike
const LOZENGE = 'M140 0Q153 -4 158 -10Q163 -4 176 0Q163 4 158 10Q153 4 140 0Z';
const SPIKE = 'M168 -3.4Q182 -1 199.5 0Q182 1 168 3.4Z';

// The arms streak in all together, as they do round a project card when it is clicked, but slowly, and then they stay.
// That replaced crystallising in one at a time (the loading screen's way), which drew a clip, gathering crystal and a
// trail for every blade on the landing page.
const HERO_GEOMETRY: OrbitShape = { ...PORTRAIT_GEOMETRY, streak: 1.8 };
const ARRIVE_MS = 600; // a beat after the portrait first comes into view
// A click: the arms whirl faster, as they do round a clicked project card, then burst into crystal, and the warp to
// About Me goes once the burst is under way (950 ms in all, the same wait as a project card's link).
const SURGE_MS = 450;
const OPEN_MS = 950;

/** The Seer's Eye crest from the grid, spread behind the portrait. Place it before the portrait. */
export function SeerBackdrop() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/assets/images/crests/seer.svg"
      alt=""
      aria-hidden="true"
      width={960}
      height={760}
      className="seer-backdrop pointer-events-none absolute left-1/2 top-1/2 w-[172%] max-w-none h-auto -translate-x-1/2 -translate-y-1/2 select-none"
    />
  );
}

type Props = {
  /** Shown inside the frame — the portrait. */
  children: React.ReactNode;
};

/**
 * The Royal Arms streak in round it and keep circling, hanging tip-down. A click or tap whirls them, bursts them into
 * crystal and warps to About Me.
 */
export default function TargetPortrait({ children }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<(Element | null)[]>([]);
  const front = useRef<(Element | null)[]>([]);
  const shardsBack = useRef<(Element | null)[]>([]);
  const shardsFront = useRef<(Element | null)[]>([]);
  const trailBack = useRef<HTMLCanvasElement>(null); // no trail here (the arms streak in), so never mounted
  const trailFront = useRef<HTMLCanvasElement>(null);
  const reveals = useRef<(SVGRectElement | null)[]>([]);
  const summoned = useRef(0);
  const brokenAt = useRef<number | null>(null);
  const paused = useRef(false);
  // 0 until first seen (and for good with reduced motion); each later round calls the weapons again
  const [round, setRound] = useState(0);
  const surgeAt = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // start once it is on screen, and stop drawing whenever it is not
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const io = new IntersectionObserver(([entry]) => {
      paused.current = !entry.isIntersecting;
      if (entry.isIntersecting) setRound((r) => r || 1);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // call them all at once. Declared before the orbit, which reads the count.
  useEffect(() => {
    if (round === 0) return;
    summoned.current = 0;
    const timer = setTimeout(() => {
      summoned.current = ARMS_COUNT;
    }, round === 1 ? ARRIVE_MS : 0);
    return () => clearTimeout(timer);
  }, [round]);

  useArmigerOrbit(
    round > 0,
    { summoned, brokenAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals, paused, surgeAt },
    HERO_GEOMETRY,
    PORTRAIT_TRAIL,
    round,
  );

  const press = () => {
    // reduced motion (round stays 0 there): no arms to burst, just go
    if (round === 0) return warpTo('about');
    if (surgeAt.current !== null) return; // already on its way
    surgeAt.current = performance.now();
    play('summon');
    timers.current.push(
      setTimeout(() => {
        brokenAt.current = performance.now();
        play('chime');
      }, SURGE_MS),
      setTimeout(() => warpTo('about'), OPEN_MS),
    );
  };

  const ring = (r: number, width: number, opacity: number) => <circle cx="200" cy="200" r={r} strokeWidth={width} opacity={opacity} />;

  return (
    <div ref={root} onClick={press} className="group relative w-full aspect-square text-glow cursor-pointer">
      <ArmigerDefs uid={uid} />

      {/* the target selector, turning. The whole drawing turns, so it is the box that rotates (on the GPU): turning a group
          inside the svg would repaint the ring every frame. Its glow is stacked strokes: Safari ignores filters on SVG shapes */}
      <div className="target-spin absolute inset-0" aria-hidden="true">
      <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full overflow-visible" fill="none" aria-hidden="true" focusable="false">
        <g className="target-frame" stroke="currentColor">
          <g>
            {ring(RING, 14, 0.07)}
            {ring(RING, 7, 0.12)}
            {ring(RING, 1.8, 0.95)}
            {ring(INNER, 1.2, 0.8)}
            <path d={APERTURE} strokeWidth="6" opacity="0.16" strokeLinejoin="round" />
            <path d={APERTURE} strokeWidth="1.5" />
            {[45, 135, 225, 315].map((a) => (
              <g key={a} transform={`translate(200 200) rotate(${a})`}>
                <path d={SPIKE + LOZENGE} strokeWidth="6" opacity="0.18" strokeLinejoin="round" />
                <path d={SPIKE + LOZENGE} fill="currentColor" stroke="none" />
                <path d="M150 0L158 -4L167 0L158 4Z" fill="var(--background)" stroke="none" />
                <circle cx="158.5" cy="0" r="1.7" fill="currentColor" stroke="none" />
              </g>
            ))}
          </g>
        </g>
      </svg>
      </div>

      {/* arms circling behind the portrait */}
      <ArmigerLayer uid={uid} layer={back} side="back" echoes={false}>
        <CrystalPieces pool={shardsBack} />
      </ArmigerLayer>

      {/* portrait window: r=116 of 200 → 58% wide. On hover (or keyboard focus) a soft halo of spell light says it can be opened */}
      <div
        className="absolute rounded-full overflow-hidden transition-[box-shadow,filter] duration-300 group-hover:shadow-[0_0_26px_4px_color-mix(in_srgb,var(--glow)_45%,transparent)] group-hover:brightness-110 group-has-[:focus-visible]:shadow-[0_0_26px_4px_color-mix(in_srgb,var(--glow)_45%,transparent)]"
        style={{ inset: '21%' }}
      >
        {children}
      </div>

      {/* arms passing in front of the portrait */}
      <ArmigerLayer uid={uid} layer={front} side="front" echoes={false}>
        <CrystalPieces pool={shardsFront} />
      </ArmigerLayer>

      {/* for keyboards and screen readers; its click reaches the frame like any other */}
      <button
        type="button"
        aria-label="Open About Me"
        className="absolute rounded-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-glow/70"
        style={{ inset: '21%' }}
      />
    </div>
  );
}
