'use client';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { ARMS_COUNT, PORTRAIT_TRAIL, prefersReducedMotion, useArmigerOrbit, type OrbitShape } from '@/lib/armiger';
import { ringsFor } from '@/lib/orbitLayouts';
import { ArmigerDefs, ArmigerLayer, CrystalPieces, CrystalTrail, FormWindows } from './Armiger';
import { CHARACTER, CHARACTER_IMAGE, CHARACTER_IMAGE_IS_CUTOUT } from '@/lib/character';
import { play } from '@/lib/sfx';

/**
 * The character on the ABOUT ME screen, standing in the Royal Arms as the hero does in the game's status screen. The same
 * orbit as the hero portrait (components/TargetPortrait.tsx) but drifting about a third as fast, and with no target
 * frame: here the arms are the frame. Click to shatter, click or hover to call them back.
 */
const STAGE_GEOMETRY: OrbitShape = {
  cx: 200,
  cy: 250, // low, so the near arms pass the waist and not the face
  tilt: -0.08,
  form: 1.1, // they also crystallise slower than the hero's
  rings: ringsFor('portrait', { rx: 200, ry: 58, dir: 1, speed: 0.32, scale: 0.62 }, { rx: 178, ry: 42, dir: -1, speed: 0.42, scale: 0.44, dy: -30 }),
};
const STEP_MS = 220;
const ARRIVE_MS = 500;

export default function CharacterStage() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<(SVGGElement | null)[]>([]);
  const front = useRef<(SVGGElement | null)[]>([]);
  const shardsBack = useRef<(SVGGElement | null)[]>([]);
  const shardsFront = useRef<(SVGGElement | null)[]>([]);
  const trailBack = useRef<(SVGGElement | null)[]>([]);
  const trailFront = useRef<(SVGGElement | null)[]>([]);
  const reveals = useRef<(SVGRectElement | null)[]>([]);
  const summoned = useRef(0);
  const brokenAt = useRef<number | null>(null);
  const paused = useRef(false);
  const [round, setRound] = useState(0);
  const [broken, setBroken] = useState(false);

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

  useEffect(() => {
    if (round === 0) return;
    summoned.current = 0;
    let timer = setTimeout(function next() {
      if (!paused.current) summoned.current += 1;
      if (summoned.current < ARMS_COUNT) timer = setTimeout(next, STEP_MS);
    }, round === 1 ? ARRIVE_MS : 0);
    return () => clearTimeout(timer);
  }, [round]);

  useArmigerOrbit(
    round > 0,
    { summoned, brokenAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals, paused },
    STAGE_GEOMETRY,
    PORTRAIT_TRAIL,
    round,
  );

  const reform = () => {
    brokenAt.current = null;
    setBroken(false);
    setRound((r) => r + 1);
    play('cast');
  };
  const press = () => {
    if (round === 0) return;
    if (brokenAt.current !== null) return reform();
    brokenAt.current = performance.now();
    setBroken(true);
    play('chime');
  };
  const hover = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && brokenAt.current !== null) reform();
  };

  return (
    <div ref={root} onClick={press} onPointerEnter={hover} className={`relative w-full aspect-square text-glow${round > 0 ? ' cursor-pointer' : ''}`}>
      <ArmigerDefs uid={uid} />
      <FormWindows uid={uid} reveals={reveals} />

      {/* the ground: a faint glowing disc the character stands on */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 -translate-x-1/2 rounded-[50%] pointer-events-none"
        style={{ bottom: '6%', width: '62%', height: '12%', background: 'radial-gradient(closest-side, color-mix(in srgb, var(--glow) 28%, transparent), transparent)' }}
      />

      <ArmigerLayer uid={uid} layer={back} side="back" echoes={false}>
        <CrystalPieces pool={shardsBack} />
        <CrystalTrail pool={trailBack} look={PORTRAIT_TRAIL} />
      </ArmigerLayer>

      {/* the character. A cut-out stands free; a square photo sits in a soft round vignette until then */}
      <div className="absolute" style={CHARACTER_IMAGE_IS_CUTOUT ? { left: '22%', right: '22%', top: '6%', bottom: '10%' } : { inset: '20%', top: '16%', bottom: '24%' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={CHARACTER_IMAGE}
          alt={CHARACTER.name}
          decoding="async"
          className={`w-full h-full select-none ${CHARACTER_IMAGE_IS_CUTOUT ? 'object-contain object-bottom' : 'object-cover rounded-full'}`}
          style={
            CHARACTER_IMAGE_IS_CUTOUT
              ? undefined
              : { maskImage: 'radial-gradient(circle, #000 55%, transparent 71%)', WebkitMaskImage: 'radial-gradient(circle, #000 55%, transparent 71%)', filter: 'grayscale(0.5)' }
          }
          draggable={false}
        />
      </div>

      <ArmigerLayer uid={uid} layer={front} side="front" echoes={false}>
        <CrystalPieces pool={shardsFront} />
        <CrystalTrail pool={trailFront} look={PORTRAIT_TRAIL} />
      </ArmigerLayer>

      {round > 0 && (
        <button
          type="button"
          aria-label={broken ? 'Reform the royal arms' : 'Shatter the royal arms'}
          className="absolute rounded-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-glow/70"
          style={{ inset: '22%' }}
        />
      )}
    </div>
  );
}
