import { useId } from 'react';
import type { BladeShape } from '@/lib/armiger';
import { ArmLabel, armProps, type ArmHandlers } from './ArmLabel';
import { ARM_GLYPHS } from './RoyalArms';

/**
 * A field of weapons driven into the earth round the Sword of the Father, like the Keyblade Graveyard: a barren, cracked
 * plain with fifteen of the orbit's arms (every one but the Father, who stands at the centre: FatherBlade.tsx) left
 * standing at every angle, half buried, the nearest lit on the side that faces the blade. Three rows give it depth: the
 * far row small and dim, the near row large and bright. The same drawings as the orbiting arms (RoyalArms.tsx), shared
 * through <defs>. Dawn fades the dark earth.
 *
 * Every weapon is a link (see ArmLabel.tsx and lib/armTargets.ts): hovered, it glows faintly and names the project or
 * role it stands for; clicked, it jumps there. Without the `arms` prop it is plain scenery.
 *
 * Drawn in a 1000 × 200 box, the blade at x = 500; the ground of each row is its `ground` y. A weapon is placed by the point
 * that goes into the earth, `sink` units below that ground line (the row's clip hides what is beneath it).
 */

/** How each arm is planted: the blade `tip` in the earth with the hilt up, or its `foot` (the lower end) with the head up.
 * `top` and `bottom` are the local y of the drawing's highest and lowest points (the box is 100 tall). */
const HOW: Record<BladeShape, { into: 'tip' | 'foot'; top: number; bottom: number }> = {
  father: { into: 'tip', top: 0, bottom: 100 },
  tall: { into: 'tip', top: 0, bottom: 100 },
  wise: { into: 'tip', top: 0, bottom: 100 },
  mystic: { into: 'tip', top: 0, bottom: 100 },
  katana: { into: 'tip', top: 0, bottom: 99.4 },
  sword: { into: 'tip', top: 0, bottom: 91.2 },
  wanderer: { into: 'tip', top: 0, bottom: 100 },
  axe: { into: 'foot', top: 0, bottom: 100 },
  shield: { into: 'foot', top: 0, bottom: 99.5 },
  mace: { into: 'foot', top: 1, bottom: 100 },
  scepter: { into: 'foot', top: 0, bottom: 100 },
  star: { into: 'foot', top: 4, bottom: 96 },
  bow: { into: 'foot', top: 0, bottom: 100 },
  trident: { into: 'foot', top: 0, bottom: 100 },
  spear: { into: 'foot', top: 0, bottom: 100 },
  laptop: { into: 'foot', top: 29, bottom: 65 },
};

type Planted = [shape: BladeShape, x: number, tilt: number, sink: number, scale: number];

const BLADE_X = 500;
// Fifteen round the centre, each arm once (the Father is the centrepiece, so it is not here): five near, five in the middle,
// five far. The Father blade (about x 465-535) stands in front, so the near and middle rows leave the centre clear. Everything
// sits between x 115 and 885: the box is wider than a phone's screen, and only that part is always in view (and tappable).
const ROWS: { id: string; ground: number; opacity: number; plants: Planted[] }[] = [
  {
    id: 'far',
    ground: 108,
    opacity: 0.5,
    plants: [['tall', 152, -12, 10, 0.56], ['scepter', 300, -6, 4, 0.52], ['shield', 408, 14, 4, 0.46], ['star', 640, 0, 3, 0.48], ['trident', 852, 9, 4, 0.54]],
  },
  {
    id: 'mid',
    ground: 150,
    opacity: 0.8,
    plants: [['mystic', 166, -14, 22, 0.74], ['sword', 290, 22, 18, 0.8], ['laptop', 346, -9, 4, 0.82], ['bow', 656, 10, 6, 0.78], ['wanderer', 836, -17, 20, 0.76]],
  },
  {
    id: 'near',
    ground: 190,
    opacity: 1,
    plants: [['spear', 142, -13, 10, 1.14], ['axe', 236, 9, 14, 1.0], ['katana', 712, 14, 30, 1.1], ['mace', 790, -10, 14, 1.02], ['wise', 868, -20, 34, 1.06]],
  },
];
const USED = new Set<BladeShape>(ROWS.flatMap((r) => r.plants.map((p) => p[0])));

/** Where a planted weapon is: its far end (the label hangs there), the middle of what shows (the glow), and the zone that takes the pointer. */
function geometry([shape, x, tilt, sink, scale]: Planted, ground: number) {
  const how = HOW[shape];
  const length = scale * (how.bottom - how.top); // from the planted point to the far end
  const a = (tilt * Math.PI) / 180;
  const py = ground + sink; // the planted point's y
  const topX = x + length * Math.sin(a);
  const topY = py - length * Math.cos(a);
  const mid = (sink + length) / 2; // along the axis: the middle of the part above ground
  const hx = Math.min(x, topX) - 30; // a zone at least 60 units wide, so a thin spear is still easy to hit
  const hy = topY - 6;
  return {
    topX,
    topY,
    glow: { cx: x + mid * Math.sin(a), cy: py - mid * Math.cos(a), rx: 16 + 20 * scale, ry: (length - sink) / 2 + 10 },
    hit: { x: hx, y: hy, width: Math.abs(topX - x) + 60, height: ground + 8 - hy },
  };
}
const PLANTS = ROWS.flatMap((row) => row.plants.map((plant) => ({ row, plant, ...geometry(plant, row.ground) })));

const CRACKS =
  'M20 194L58 198L84 193M120 196L152 200M236 195L262 199L300 194M690 194L726 199L758 195M820 197L858 193L890 198M910 195L952 199M470 199L430 196L402 199M596 197L640 200';
const PEBBLES: [number, number, number][] = [[102, 196, 3.2], [176, 198, 2.2], [262, 197, 3], [742, 197, 3.4], [830, 198, 2.2], [902, 196, 3], [330, 199, 2], [640, 198, 2.4]];

export default function WeaponGraveyard({ className = '', arms }: { className?: string; arms?: ArmHandlers }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const shapes = (Object.keys(ARM_GLYPHS) as BladeShape[]).filter((shape) => USED.has(shape));
  const tip = arms?.active ? PLANTS.find((f) => f.plant[0] === arms.active) : undefined;

  return (
    <div className={`pointer-events-none ${className}`}>
    <svg
      viewBox="0 0 1000 200"
      className="pointer-events-none block h-auto w-full overflow-hidden"
      style={{ maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}
      {...(arms ? { role: 'group', 'aria-label': 'Weapons left in the earth, each one a link to a project or a role' } : { 'aria-hidden': true })}
      focusable="false"
    >
      <defs>
        {/* steel, lit white down the flank that faces the blade and moonlit down the other (read in each drawing's own 20-wide space) */}
        <linearGradient id={`${uid}-lit-low`} x1="0" y1="0" x2="20" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0.36" stopColor="#f2f9ff" />
          <stop offset="0.5" stopColor="#c9dcf6" />
          <stop offset="0.7" stopColor="#86a8dc" />
        </linearGradient>
        <linearGradient id={`${uid}-lit-high`} x1="20" y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0.36" stopColor="#f2f9ff" />
          <stop offset="0.5" stopColor="#c9dcf6" />
          <stop offset="0.7" stopColor="#86a8dc" />
        </linearGradient>
        {/* the plain: clear at the horizon, dark earth below */}
        <linearGradient id={`${uid}-earth`} x1="0" y1="80" x2="0" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1c1714" stopOpacity="0" />
          <stop offset="0.45" stopColor="#1c1714" stopOpacity="0.5" />
          <stop offset="1" stopColor="#120f0d" stopOpacity="0.88" />
        </linearGradient>
        {/* the faint glow round a weapon that is hovered, focused or tapped */}
        <radialGradient id={`${uid}-halo`}>
          <stop offset="0" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.55" />
          <stop offset="0.6" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.18" />
          <stop offset="1" style={{ stopColor: 'var(--glow)' }} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.34" />
          <stop offset="1" style={{ stopColor: 'var(--glow)' }} stopOpacity="0" />
        </radialGradient>
        {shapes.map((shape) => {
          const Glyph = ARM_GLYPHS[shape];
          return (
            <g key={shape} id={`${uid}-${shape}`}>
              <Glyph />
            </g>
          );
        })}
        {/* each row hides what is below its ground line: the buried part of every arm */}
        {ROWS.map((row) => (
          <clipPath key={row.id} id={`${uid}-clip-${row.id}`}>
            <rect x="0" y="0" width="1000" height={row.ground + 5} />
          </clipPath>
        ))}
      </defs>

      {/* the barren plain, and the blade's light on it */}
      <path className="graveyard-earth" d="M0 96Q125 88 250 94T500 90T750 95T1000 91V200H0Z" fill={`url(#${uid}-earth)`} />
      <ellipse cx={BLADE_X} cy="188" rx="380" ry="46" fill={`url(#${uid}-glow)`} />
      <path d={CRACKS} fill="none" stroke="#0c0a09" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />

      {ROWS.map((row) => (
        <g key={row.id}>
          {PLANTS.filter((f) => f.row === row).map(({ plant, glow, hit }, i) => {
            const [shape, x, tilt, sink, scale] = plant;
            const how = HOW[shape];
            const on = arms?.active === shape;
            // the side facing the blade is lit: a blade turned over has its drawing's low x on the right, an upright one on the left
            const litLow = (how.into === 'tip') === (x < BLADE_X);
            const place =
              how.into === 'tip'
                ? `translate(${x} ${row.ground + sink}) rotate(${tilt}) scale(${scale}) rotate(180) translate(-10 ${-how.top})`
                : `translate(${x} ${row.ground + sink}) rotate(${tilt}) scale(${scale}) translate(-10 ${-how.bottom})`;
            const w = 5 + 11 * scale;
            const side = x < BLADE_X ? 1 : -1;
            return (
              <g
                key={`${shape}-${i}`}
                {...(arms ? armProps(arms, shape) : {})}
                style={{ opacity: on ? 1 : row.opacity, transition: 'opacity .25s' }}
              >
                <g clipPath={`url(#${uid}-clip-${row.id})`}>
                  <ellipse
                    cx={glow.cx}
                    cy={glow.cy}
                    rx={glow.rx}
                    ry={glow.ry}
                    transform={`rotate(${tilt} ${glow.cx} ${glow.cy})`}
                    fill={`url(#${uid}-halo)`}
                    style={{ opacity: on ? 1 : 0, transition: 'opacity .25s' }}
                  />
                  <g
                    transform={place}
                    fill={`url(#${uid}-${litLow ? 'lit-low' : 'lit-high'})`}
                    stroke={on ? 'var(--glow)' : '#46597a'}
                    strokeWidth={on ? 1.5 : 0.9}
                    strokeLinejoin="round"
                    style={{ filter: on ? 'drop-shadow(0 0 3px var(--glow))' : undefined }}
                  >
                    <use href={`#${uid}-${shape}`} />
                  </g>
                </g>
                {/* earth heaved up round it, lit on the blade's side */}
                <ellipse cx={x} cy={row.ground + 4} rx={w} ry={w * 0.3} fill="#2a2420" />
                <path
                  d={`M${x + side * w * 0.2} ${row.ground + 4 - w * 0.3}Q${x + side * w * 0.85} ${row.ground + 4 - w * 0.2} ${x + side * w} ${row.ground + 4}`}
                  fill="none"
                  stroke="var(--glow)"
                  strokeOpacity="0.7"
                  strokeWidth={Math.max(0.8, 1.6 * scale)}
                  strokeLinecap="round"
                />
                {arms && <rect x={hit.x} y={hit.y} width={hit.width} height={hit.height} fill="transparent" pointerEvents="all" />}
              </g>
            );
          })}
        </g>
      ))}

      {PEBBLES.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#3a4658" />
      ))}
    </svg>
      {/* the name over the weapon that is showing one. The box is wider than the scene, and only x 11.5% to 88.5% of it is in
          view whatever the width, so the name's centre is kept at least half its width inside that. */}
      {arms && tip && (
        <ArmLabel
          shape={tip.plant[0]}
          arms={arms}
          style={{ left: `clamp(calc(11.5% + 5.5rem), ${(tip.topX / 10).toFixed(2)}%, calc(88.5% - 5.5rem))`, top: `${(tip.topY / 2).toFixed(2)}%` }}
        />
      )}
    </div>
  );
}
