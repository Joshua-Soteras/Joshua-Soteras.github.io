'use client';

import { useId, useSyncExternalStore } from 'react';
import { play } from '@/lib/sfx';

// ── Lunar phase ──────────────────────────────────────────────────────────────
const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // a reference new moon

/** Where the moon is in its cycle: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
export function moonPhase(date = new Date()) {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86_400_000;
  return (((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS) / SYNODIC_DAYS;
}

export function phaseName(f: number) {
  if (f < 0.03 || f > 0.97) return 'new moon';
  if (f < 0.22) return 'waxing crescent';
  if (f < 0.28) return 'first quarter';
  if (f < 0.47) return 'waxing gibbous';
  if (f < 0.53) return 'full moon';
  if (f < 0.72) return 'waning gibbous';
  if (f < 0.78) return 'last quarter';
  return 'waning crescent';
}

/**
 * The lit part of the moon, as a path in 0–1 "bounding box" units: the right half-circle plus
 * (or minus) the half-ellipse of the terminator. Waning phases are the same shape mirrored.
 */
function litPath(f: number) {
  const waxing = f <= 0.5;
  const p = waxing ? f : 1 - f; // 0 (new) → 0.5 (full)
  const rt = 0.5 * Math.abs(Math.cos(2 * Math.PI * p)); // terminator half-width
  const gibbous = p > 0.25;
  return {
    d: `M0.5 0 A0.5 0.5 0 0 1 0.5 1 A${rt.toFixed(4)} 0.5 0 0 ${gibbous ? 1 : 0} 0.5 0 Z`,
    mirror: !waxing,
  };
}

const subscribeNoop = () => () => {};
// Quantised to 1/200th of a cycle (~3.5 h) so the snapshot is stable between renders.
const clientPhase = () => Math.round(moonPhase() * 200) / 200;

/**
 * The moon, at tonight's real phase (the server renders it full; the browser corrects it on load).
 * Position it with `className`; it only shows at night unless `always` is set (the boot screen is
 * always night). `interactive` lets you click it to make a wish: a shooting star crosses the sky.
 */
export function MoonDisc({
  className = '',
  always = false,
  interactive = false,
}: {
  className?: string;
  always?: boolean;
  interactive?: boolean;
}) {
  const f = useSyncExternalStore(subscribeNoop, clientPhase, () => 0.5);
  const clipId = `moon-lit-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { d, mirror } = litPath(f);
  const lit = (1 - Math.cos(2 * Math.PI * f)) / 2; // fraction of the disc that is lit

  const wish = () => {
    window.dispatchEvent(new Event('soteras:wish'));
    play('chime');
  };

  return (
    <div
      {...(interactive
        ? {
            role: 'button',
            tabIndex: 0,
            title: `Make a wish (tonight: ${phaseName(f)})`,
            'aria-label': `Make a wish on the moon. Tonight it is a ${phaseName(f)}.`,
            onClick: wish,
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                wish();
              }
            },
          }
        : { 'aria-hidden': true })}
      className={`rounded-full ${interactive ? 'cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-glow/60' : 'pointer-events-none'} ${className}`}
      style={{ opacity: always ? 1 : 'var(--night)', transition: 'opacity 0.7s' }}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={d} transform={mirror ? 'translate(1 0) scale(-1 1)' : undefined} />
          </clipPath>
        </defs>
      </svg>

      {/* halo: dims along with the lit part */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          opacity: 0.2 + 0.8 * lit,
          boxShadow: '0 0 60px 20px rgb(190 220 255 / 0.22), 0 0 170px 60px rgb(120 170 255 / 0.14)',
        }}
      />
      {/* the dark side, faintly visible (earthshine) */}
      <div
        className="absolute inset-0 rounded-full"
        style={{ background: 'radial-gradient(circle at 40% 38%, rgb(70 92 128 / 0.5), rgb(22 32 54 / 0.7))' }}
      />
      {/* the lit side */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          clipPath: `url(#${clipId})`,
          background: 'radial-gradient(circle at 38% 36%, #fbfdf9 0%, #e8efe6 38%, #c3cec8 70%, #98a6a4 100%)',
        }}
      >
        {/* maria: the darker seas */}
        <span className="absolute rounded-full" style={{ left: '27%', top: '28%', width: '24%', height: '19%', background: 'rgb(110 125 132 / 0.32)', filter: 'blur(7px)' }} />
        <span className="absolute rounded-full" style={{ left: '52%', top: '47%', width: '22%', height: '24%', background: 'rgb(110 125 132 / 0.26)', filter: 'blur(8px)' }} />
        <span className="absolute rounded-full" style={{ left: '34%', top: '60%', width: '15%', height: '14%', background: 'rgb(110 125 132 / 0.22)', filter: 'blur(6px)' }} />
      </div>
    </div>
  );
}
