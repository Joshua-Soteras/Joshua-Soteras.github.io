'use client';

import { useId, useRef, type CSSProperties } from 'react';
import { useArmiger } from '@/lib/armiger';
import { ArmigerDefs, ArmigerLayer } from './Armiger';

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const RING_TEXT = RUNES + RUNES + RUNES; // 72 runes around the band

// Hexagram: two inscribed triangles (circumradius 150), plus a diamond (circumradius 132).
const TRIANGLE_UP = '200,50 329.9,275 70.1,275';
const TRIANGLE_DOWN = '200,350 70.1,125 329.9,125';
const DIAMOND = '200,68 332,200 200,332 68,200';
const NODES: [number, number][] = [
  [200, 50], [329.9, 125], [329.9, 275], [200, 350], [70.1, 275], [70.1, 125],
];

// Crystal shards thrown outward when the Armiger is called (deterministic, so SSR matches).
const SHARDS = Array.from({ length: 12 }, (_, i) => {
  const angle = ((i * 30 + (i % 2 ? 9 : -6)) * Math.PI) / 180;
  const dist = 120 + ((i * 37) % 70);
  return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, delay: (i % 4) * 0.04 };
});

type Layers = { current: (SVGGElement | null)[] };

type Props = {
  /** Bump this number to "cast": rings of light expand out of the circle. 0 = idle. */
  castId?: number;
  /** Also summon the orbiting Royal Arms on each cast. */
  armiger?: boolean;
  /** Shown inside the inner ring — the portrait. */
  children?: React.ReactNode;
};

/**
 * A rotating alchemical sigil: rune band, counter-rotating hexagram, glowing rings.
 * The centre (r ≈ 116 of 200) is left open for the portrait. With `armiger`, each cast also
 * summons spectral weapons that orbit the portrait: behind it, then in front of it.
 */
export default function TransmutationCircle({ castId = 0, armiger = false, children }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const pathId = `rune-path-${uid}`;
  const back = useRef<(SVGGElement | null)[]>([]);
  const front = useRef<(SVGGElement | null)[]>([]);

  useArmiger(armiger, castId, back, front);

  return (
    <div className="relative w-full aspect-square text-glow">
      {armiger && <ArmigerDefs uid={uid} />}

      <svg
        viewBox="0 0 400 400"
        className="absolute inset-0 w-full h-full overflow-visible"
        style={{ filter: 'drop-shadow(0 0 5px color-mix(in srgb, var(--arcane) 70%, transparent))' }}
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <defs>
          {/* clockwise circle, radius 164 — the baseline the runes sit on */}
          <path id={pathId} d="M36,200 a164,164 0 1,1 328,0 a164,164 0 1,1 -328,0" />
        </defs>

        {/* still rings */}
        <g className="animate-sigil-breathe">
          <circle cx="200" cy="200" r="192" strokeWidth="1.2" />
          <circle cx="200" cy="200" r="196.5" strokeWidth="0.8" strokeDasharray="1 5.2" opacity="0.7" />
          <circle cx="200" cy="200" r="183" strokeWidth="1" />
          <circle cx="200" cy="200" r="157" strokeWidth="1" />
          <circle cx="200" cy="200" r="124" strokeWidth="1.4" />
          <circle cx="200" cy="200" r="119.5" strokeWidth="0.6" opacity="0.8" />
        </g>

        {/* rune band, turning slowly */}
        <g className="sigil-spin">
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
        </g>

        {/* hexagram, turning the other way */}
        <g className="sigil-spin-rev" strokeWidth="1.2">
          <polygon points={TRIANGLE_UP} />
          <polygon points={TRIANGLE_DOWN} />
          <polygon points={DIAMOND} strokeWidth="0.8" opacity="0.7" />
          {NODES.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="6.5" fill="var(--background)" />
          ))}
        </g>

        {/* a cast sends two rings of light outward (and, for the Armiger, a burst of shards) */}
        {castId > 0 && (
          <g key={castId}>
            <circle className="sigil-cast" cx="200" cy="200" r="118" strokeWidth="3" />
            <circle className="sigil-cast sigil-cast-2" cx="200" cy="200" r="118" strokeWidth="3" />
            {armiger &&
              SHARDS.map((s, i) => (
                <g key={i} transform="translate(200 200)">
                  <polygon
                    className="sigil-shard"
                    points="0,-6 3.5,0 0,6 -3.5,0"
                    fill="var(--glow)"
                    stroke="none"
                    style={{ '--dx': `${s.dx.toFixed(1)}px`, '--dy': `${s.dy.toFixed(1)}px`, '--delay': `${s.delay}s` } as CSSProperties}
                  />
                </g>
              ))}
          </g>
        )}
      </svg>

      {/* arms circling behind the portrait */}
      {armiger && <ArmigerLayer uid={uid} layer={back} />}

      {/* portrait window: r=116 of 200 → 58% wide */}
      <div className="absolute rounded-full overflow-hidden" style={{ inset: '21%' }}>
        {children}
      </div>

      {/* arms passing in front of the portrait */}
      {armiger && <ArmigerLayer uid={uid} layer={front} />}
    </div>
  );
}
