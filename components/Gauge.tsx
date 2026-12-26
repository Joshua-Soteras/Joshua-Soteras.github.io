'use client';

import { useId } from 'react';
import type { Experience } from '@/lib/data';

/** How full a member's gauge is: the "after" of the first metric written as a percentage (51% → 95% fills 95%); a full ring otherwise. */
export function gaugeFill(exp: Experience) {
  for (const m of exp.metrics) {
    const hit = m.value.match(/→\s*([\d.]+)\s*%/);
    if (hit) return Math.min(1, Number(hit[1]) / 100);
  }
  return 1;
}

/**
 * The ring under each party member: a thin outer circle, a ring of ticks, and an arc that fills clockwise from the
 * bottom left. Static SVG, no filters (docs/perf/README.md, rule 1); only the arc's length is drawn in, once.
 */
export default function Gauge({ fill, children }: { fill: number; children: React.ReactNode }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const R = 62;
  const sweep = 0.75; // the gauge is three quarters of a circle, open at the bottom
  const C = 2 * Math.PI * R;
  const track = C * sweep;
  const ticks = Array.from({ length: 36 }, (_, i) => (i * 360) / 36);
  return (
    <div className="relative mx-auto mt-3 aspect-square w-full max-w-[11rem]">
      <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-arc`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: 'var(--arcane)' }} />
            <stop offset="1" style={{ stopColor: 'var(--glow)' }} />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r="76" fill="none" className="gauge-ring" strokeWidth="0.8" />
        <circle cx="80" cy="80" r="70" fill="none" className="gauge-ring" strokeWidth="0.5" strokeDasharray="1 3" />
        <g className="gauge-ticks">
          {ticks.map((a) => (
            <line key={a} x1="80" y1="9" x2="80" y2={a % 90 === 0 ? 15 : 12} transform={`rotate(${a} 80 80)`} strokeWidth={a % 90 === 0 ? 1.2 : 0.6} />
          ))}
        </g>
        {/* track, then the filled arc; rotated so both start at the bottom left (135°) */}
        <g transform="rotate(135 80 80)">
          <circle cx="80" cy="80" r={R} fill="none" className="gauge-track" strokeWidth="4" strokeDasharray={`${track} ${C}`} />
          <circle
            cx="80"
            cy="80"
            r={R}
            fill="none"
            stroke={`url(#${uid}-arc)`}
            strokeWidth="4"
            strokeLinecap="butt"
            strokeDasharray={`${track * fill} ${C}`}
            className="gauge-arc"
            style={{ ['--arc' as string]: `${track * fill}` }}
          />
        </g>
        <circle cx="80" cy="80" r="52" fill="none" className="gauge-ring" strokeWidth="0.6" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
