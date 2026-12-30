'use client';

import { useId } from 'react';

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const RING_TEXT = RUNES + RUNES + RUNES; // 72 runes around the band

// Hexagram: two inscribed triangles (circumradius 150), plus a diamond (circumradius 132).
const TRIANGLE_UP = '200,50 329.9,275 70.1,275';
const TRIANGLE_DOWN = '200,350 70.1,125 329.9,125';
const DIAMOND = '200,68 332,200 200,332 68,200';
const NODES: [number, number][] = [
  [200, 50], [329.9, 125], [329.9, 275], [200, 350], [70.1, 275], [70.1, 125],
];

const LAYER = {
  viewBox: '0 0 400 400',
  className: 'absolute inset-0 w-full h-full overflow-visible',
  style: { filter: 'drop-shadow(0 0 5px color-mix(in srgb, var(--arcane) 70%, transparent))' },
  fill: 'none',
  stroke: 'currentColor',
  'aria-hidden': true,
} as const;

/** A rotating alchemical sigil: rune band, counter-rotating hexagram, glowing rings. */
export default function TransmutationCircle() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const pathId = `rune-path-${uid}`;

  return (
    // Three drawings stacked in one box: the still rings, the rune band and the hexagram. Each turns (or breathes) as a
    // whole box on the GPU, its glow drawn once with it; animating groups inside one svg redrew all of it, glow and all, every frame.
    <div className="relative w-full aspect-square text-glow" aria-hidden="true">
      <div className="absolute inset-0 animate-sigil-breathe">
        <svg {...LAYER}>
          {/* still rings */}
          <circle cx="200" cy="200" r="192" strokeWidth="1.2" />
          <circle cx="200" cy="200" r="196.5" strokeWidth="0.8" strokeDasharray="1 5.2" opacity="0.7" />
          <circle cx="200" cy="200" r="183" strokeWidth="1" />
          <circle cx="200" cy="200" r="157" strokeWidth="1" />
          <circle cx="200" cy="200" r="124" strokeWidth="1.4" />
          <circle cx="200" cy="200" r="119.5" strokeWidth="0.6" opacity="0.8" />
        </svg>
      </div>

      {/* rune band, turning slowly */}
      <div className="absolute inset-0 sigil-spin">
        <svg {...LAYER}>
          <defs>
            {/* clockwise circle, radius 164 — the baseline the runes sit on */}
            <path id={pathId} d="M36,200 a164,164 0 1,1 328,0 a164,164 0 1,1 -328,0" />
          </defs>
          <text
            fontSize="15"
            fill="currentColor"
            stroke="none"
            opacity="0.9"
            style={{ fontFamily: "'Noto Sans Runic', 'Segoe UI Historic', 'Apple Symbols', serif" }}
          >
            <textPath href={`#${pathId}`} textLength="1018" lengthAdjust="spacing">
              {RING_TEXT}
            </textPath>
          </text>
        </svg>
      </div>

      {/* hexagram, turning the other way */}
      <div className="absolute inset-0 sigil-spin-rev">
        <svg {...LAYER} strokeWidth="1.2">
          <polygon points={TRIANGLE_UP} />
          <polygon points={TRIANGLE_DOWN} />
          <polygon points={DIAMOND} strokeWidth="0.8" opacity="0.7" />
          {NODES.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="6.5" fill="var(--background)" />
          ))}
        </svg>
      </div>
    </div>
  );
}
