/**
 * The Ascension Grid's drawn pieces: emblems, the three kinds of node, the target reticle and the
 * beams between them. All plain SVG, centred on 0,0. Gradients live once in <GridDefs />.
 * Glows are stacked strokes and gradients, never CSS filters: Safari ignores filters on SVG shapes.
 */
import type { Grid } from '@/lib/skills';

export const R = 32; // medallion radius: most other sizes are multiples of it

export type Tone = 'gold' | 'violet' | 'green';
export type Pt = [number, number];

const TONES: Record<Tone, { hi: string; mid: string; lo: string; band: string; glow: string }> = {
  gold: { hi: '#f6f6d2', mid: '#c9ca96', lo: '#777a5c', band: '#55583f', glow: '#d9dca0' },
  violet: { hi: '#efeaff', mid: '#b4abe8', lo: '#6a6598', band: '#4e4b76', glow: '#b9adff' },
  green: { hi: '#e2fbee', mid: '#9ccdb6', lo: '#527a6e', band: '#3c5a52', glow: '#a5ecd0' },
};

const f = (n: number) => Math.round(n * 10) / 10;
const polar = (r: number, deg: number): Pt => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const pt = (p: Pt) => `${f(p[0])} ${f(p[1])}`;
const arc = (r: number, a0: number, a1: number) => `M${pt(polar(r, a0))}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(polar(r, a1))}`;
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A repeatable random sequence, so the grid is drawn the same way every time. */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const Dot = ({ at, r, fill = '#fff', opacity }: { at: Pt; r: number; fill?: string; opacity?: number }) => (
  <circle cx={f(at[0])} cy={f(at[1])} r={r} fill={fill} opacity={opacity} />
);

/* ── Paint ───────────────────────────────────────────────────────────────── */
type Stop = [number, string, number?];
const stops = (list: Stop[]) => list.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />);

/** Kept rendered at 0×0 (not display:none), because some browsers drop paint inside hidden SVGs. */
export function GridDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        {(Object.keys(TONES) as Tone[]).map((name) => {
          const t = TONES[name];
          return (
            <g key={name}>
              <radialGradient id={`asc-disc-${name}`}>{stops([[0, '#3a4050'], [0.62, '#232833'], [0.68, t.band], [0.9, t.band, 0.95], [1, t.lo]])}</radialGradient>
              <linearGradient id={`asc-rim-${name}`} x1="0" y1="1" x2="1" y2="0">{stops([[0, t.lo], [0.45, t.mid], [0.85, t.hi], [1, t.mid]])}</linearGradient>
              <radialGradient id={`asc-glow-${name}`}>{stops([[0.55, t.glow, 0.5], [0.72, t.glow, 0.2], [1, t.glow, 0]])}</radialGradient>
            </g>
          );
        })}
        <radialGradient id="asc-glow-white">{stops([[0, '#ffffff', 0.95], [0.28, '#cfe2ff', 0.6], [0.62, '#7fa8ee', 0.2], [1, '#7fa8ee', 0]])}</radialGradient>
        <radialGradient id="asc-sealed">{stops([[0, '#10161d', 0.98], [0.5, '#19222b', 0.92], [0.78, '#1d2731', 0.55], [1, '#1d2731', 0]])}</radialGradient>
        {/* a ring of dusk inside the reticle; the middle stays clear so the node under it is not dulled */}
        <radialGradient id="asc-well">{stops([[0, '#2e3a63', 0], [0.6, '#2e3a63', 0.04], [0.72, '#2a3657', 0.42], [0.94, '#2a3657', 0.28], [1, '#2a3657', 0]])}</radialGradient>
        <linearGradient id="asc-flare-soft">{stops([[0, '#8d94ff', 0], [0.32, '#97a6ff', 0.35], [0.5, '#e4ebff', 0.75], [0.68, '#97a6ff', 0.35], [1, '#8d94ff', 0]])}</linearGradient>
        <linearGradient id="asc-flare-core">{stops([[0, '#ffffff', 0], [0.3, '#e6eeff', 0.55], [0.5, '#ffffff', 1], [0.7, '#e6eeff', 0.55], [1, '#ffffff', 0]])}</linearGradient>
      </defs>
    </svg>
  );
}

/* ── Emblems (in a 40×40 box) ────────────────────────────────────────────── */
export function Emblem({ name, ink = '#eef3fb', hole = '#232833' }: { name: Grid['emblem']; ink?: string; hole?: string }) {
  const line = { fill: 'none', stroke: ink, strokeLinecap: 'round' as const };
  if (name === 'eye') {
    return (
      <>
        <path d="M-18 1C-10 -11 10 -11 18 1C10 13 -10 13 -18 1Z" {...line} strokeWidth="2.4" />
        <circle cx="0" cy="1" r="5.6" fill={ink} />
        <circle cx="1.6" cy="-0.6" r="1.6" fill={hole} />
        <path d="M0 -20L2.4 -13H-2.4Z M-11 -16L-6.6 -11L-9.4 -9.6Z M11 -16L6.6 -11L9.4 -9.6Z" fill={ink} />
        <path d="M-9 14C-4 18 4 18 9 14M0 17V21" {...line} strokeWidth="2" />
      </>
    );
  }
  if (name === 'crystal') {
    return (
      <>
        <path d="M0 -20L6.5 -11L5 9L0 14L-5 9L-6.5 -11Z" fill={ink} />
        <path d="M-8 -8L-15 -3L-11 11L-6 12Z M8 -8L15 -3L11 11L6 12Z" fill={ink} />
        <path d="M0 -18V12" stroke={hole} strokeWidth="1.3" />
        <path d="M-15 16H15M-9 20H9" {...line} strokeWidth="2.2" />
      </>
    );
  }
  if (name === 'keys') {
    const key = (
      <g transform="rotate(38)">
        <circle cx="0" cy="-13" r="5.6" {...line} strokeWidth="2.6" />
        <path d="M0 -7V18M0 12h6M0 17h4.5" {...line} strokeWidth="2.6" />
      </g>
    );
    return (
      <>
        {key}
        <g transform="scale(-1 1)">{key}</g>
        <path d="M0 -20L3 -15L0 -10L-3 -15Z" fill={ink} />
        <circle cx="0" cy="17" r="2.4" fill={ink} />
      </>
    );
  }
  return (
    <>
      <path d="M-18 -5C-11 -10 -4 -8 0 -4C4 -8 11 -10 18 -5V13C11 9 4 11 0 15C-4 11 -11 9 -18 13Z" fill={ink} />
      <path d="M0 -3V14M-14 -1C-10 -3 -6 -2 -3 0M-14 4C-10 2 -6 3 -3 5M14 -1C10 -3 6 -2 3 0M14 4C10 2 6 3 3 5" fill="none" stroke={hole} strokeWidth="1.5" />
      <path d="M0 -21L2.2 -15.2L8 -13L2.2 -10.8L0 -6L-2.2 -10.8L-8 -13L-2.2 -15.2Z" fill={ink} />
    </>
  );
}

/* ── Nodes ───────────────────────────────────────────────────────────────── */

/** Tells the three kinds apart without colour: gold one line, violet a ring of dots, green two. */
function Mark({ tone }: { tone: Tone }) {
  const ink = TONES[tone].hi;
  if (tone === 'violet') return <circle r={R * 0.81} fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 6.5" opacity="0.95" />;
  if (tone === 'green') {
    return (
      <>
        <circle r={R * 0.76} fill="none" stroke={ink} strokeWidth="1.1" opacity="0.9" />
        <circle r={R * 0.86} fill="none" stroke={ink} strokeWidth="1.1" opacity="0.9" />
      </>
    );
  }
  return <circle r={R * 0.8} fill="none" stroke={ink} strokeWidth="1" opacity="0.6" />;
}

/** A skill used in two or more places. */
export function Medallion({ tone, emblem, spin }: { tone: Tone; emblem: Grid['emblem']; spin: number }) {
  const t = TONES[tone];
  return (
    <>
      <circle r={R * 1.55} fill={`url(#asc-glow-${tone})`} />
      <circle r={R} fill={`url(#asc-disc-${tone})`} />
      <circle r={R * 0.69} fill="none" stroke={t.mid} strokeWidth="0.8" opacity="0.5" />
      {/* the rim, lit unevenly: `spin` turns the bright side so no two look alike */}
      <g transform={`rotate(${spin})`}>
        <circle r={R * 0.95} fill="none" stroke={`url(#asc-rim-${tone})`} strokeWidth="3" />
        <path d={arc(R * 0.96, -70, 10)} fill="none" stroke={t.hi} strokeWidth="2.6" strokeLinecap="round" />
        <path d={arc(R * 1.05, -40, 5)} fill="none" stroke="#fff" strokeWidth="0.9" opacity="0.8" />
        <path d={arc(R * 1.08, 130, 200)} fill="none" stroke={t.hi} strokeWidth="0.7" opacity="0.55" />
        <Dot at={polar(R * 0.98, -22)} r={1.9} />
        <Dot at={polar(R * 0.98, 152)} r={1.2} opacity={0.85} />
      </g>
      <Mark tone={tone} />
      <g transform="scale(0.9)">
        <Emblem name={emblem} />
      </g>
    </>
  );
}

/** A small wheel of dots: a skill used in one place (tinted arcs) or a focus area (white arcs). */
export function Sigil({ tone }: { tone: Tone | null }) {
  const ink = tone ? TONES[tone].mid : '#e8f1ff';
  const ring = (d: string, r: number, width: number, dash?: string) => (
    <path d={d} key={r} fill="none" stroke={ink} strokeWidth={width} opacity={tone ? 0.95 : 0.55} strokeLinecap={dash ? 'round' : undefined} strokeDasharray={dash} />
  );
  return (
    <>
      <circle r={R * 1.3} fill="url(#asc-glow-white)" opacity="0.28" />
      {[[-150, -110], [-70, -30], [30, 70], [110, 150]].map(([a, b]) => (
        <g key={a}>
          {tone === 'violet'
            ? ring(arc(R * 0.95, a, b), R * 0.95, 3, '0.1 5.5')
            : tone === 'green'
              ? [ring(arc(R * 0.91, a, b), R * 0.91, 1.3), ring(arc(R * 1.04, a, b), R * 1.04, 1.3)]
              : ring(arc(R * 0.95, a, b), R * 0.95, tone ? 2.4 : 1)}
        </g>
      ))}
      <circle r={R * 0.66} fill="#5f6f97" opacity="0.38" />
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i * 360) / 22;
        return <Dot key={i} at={polar(R * 0.66, a)} r={2} opacity={a > 20 && a < 160 ? 1 : 0.8} />;
      })}
      <path d={arc(R * 0.67, 40, 140)} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <path d={Array.from({ length: 12 }, (_, i) => `M${pt(polar(R * 0.17, i * 30))}L${pt(polar(R * 0.45, i * 30))}`).join('')} stroke="#eef4ff" strokeWidth="1.8" strokeLinecap="round" />
      <circle r="2.2" fill="#fff" />
    </>
  );
}

/** A dim, locked-looking end of the graph. */
export function Sealed({ seed }: { seed: number }) {
  const rnd = rng(seed);
  const blot = 'M' + Array.from({ length: 22 }, (_, i) => pt(polar(R * (0.4 + rnd() * 0.18), (i * 360) / 22))).join('L') + 'Z';
  return (
    <g opacity="0.9">
      <circle r={R * 0.74} fill="url(#asc-sealed)" />
      <path d={blot} fill="#161e27" opacity="0.5" />
      <circle r={R * 0.3} fill="none" stroke="#56697a" strokeWidth="1" strokeDasharray="2 3" />
    </g>
  );
}

/* ── The target reticle ──────────────────────────────────────────────────── */
// A triple ring whose inner edge is notched at the four diagonals, four thorns, and a lens flare.
const RING = R * 1.6;
const APERTURE =
  [0, 1, 2, 3]
    .map((q) => {
      const c = -90 + q * 90;
      const r = RING * 0.82;
      return `${q ? 'L' : 'M'}${pt(polar(r, c - 32))}A${r} ${r} 0 0 1 ${pt(polar(r, c + 32))}L${pt(polar(RING * 0.64, c + 38))}L${pt(polar(RING * 0.8, c + 54))}`;
    })
    .join('') + 'Z';
const SPIKE = 'M52 -2.3Q66 -.7 87 0Q66 .7 52 2.3Z';
const LOZENGE = 'M37 0Q46 -2.6 50 -7Q54 -2.6 65 0Q54 2.6 50 7Q46 2.6 37 0Z';

export function Reticle() {
  const ring = (r: number, width: number, opacity: number) => <circle r={r} fill="none" stroke="#eaf2ff" strokeWidth={width} opacity={opacity} />;
  return (
    <>
      <circle r={RING * 0.95} fill="url(#asc-well)" />
      {ring(RING, 11, 0.09)}
      {ring(RING, 5, 0.15)}
      {ring(RING, 1.35, 0.95)}
      {ring(RING * 0.905, 0.9, 0.85)}
      <path d={APERTURE} fill="none" stroke="#a9c4f5" strokeWidth="5" opacity="0.2" strokeLinejoin="round" />
      <path d={APERTURE} fill="none" stroke="#f2f7ff" strokeWidth="1.15" />
      {[45, 135, 225, 315].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={SPIKE + LOZENGE} fill="none" stroke="#dce8ff" strokeWidth="4" strokeOpacity="0.2" strokeLinejoin="round" />
          <path d={SPIKE} fill="#eef4ff" />
          <path d={LOZENGE} fill="#f6f9ff" />
          <path d="M45.5 0L50 -2.6L56 0L50 2.6Z" fill="#57689a" />
          <circle cx="50.4" cy="0" r="1.2" fill="#fff" />
        </g>
      ))}
    </>
  );
}

/**
 * The reticle's flare, drawn in a layer of its own over the grid (AscensionGrid.tsx): that whole layer breathes, on the
 * GPU. Breathing inside the nodes' drawing, it made the browser repaint every node each frame.
 */
export function ReticleFlare() {
  return (
    <>
      <g>
        <rect x="-115" y="-6" width="230" height="12" fill="url(#asc-flare-soft)" opacity="0.62" />
        <rect x="-104" y="-0.8" width="208" height="1.6" fill="url(#asc-flare-core)" opacity="0.85" />
        <circle r="14" fill="url(#asc-glow-white)" opacity="0.5" />
      </g>
    </>
  );
}

/* ── Beams ───────────────────────────────────────────────────────────────── */
const Line = ({ a, b, stroke, width, opacity = 1, dash }: { a: Pt; b: Pt; stroke: string; width: number; opacity?: number; dash?: string }) => (
  <line x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])} stroke={stroke} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" strokeDasharray={dash} />
);

export function Beam({ a, b, seed, hot }: { a: Pt; b: Pt; seed: number; hot: boolean }) {
  const rnd = rng(31 + seed * 97);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n: Pt = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  // a core that wavers slightly, so it reads as energy and not as a ruled line
  const core: Pt[] = [a];
  for (let d = 9; d < len - 6; d += 9) {
    const p = lerp(a, b, d / len);
    const j = (rnd() - 0.5) * 1.7;
    core.push([p[0] + n[0] * j, p[1] + n[1] * j]);
  }
  core.push(b);
  return (
    <>
      <Line a={a} b={b} stroke="#4d7fd6" width={hot ? 22 : 14} opacity={hot ? 0.16 : 0.09} />
      <Line a={a} b={b} stroke="#6f9fec" width={hot ? 11 : 8} opacity={hot ? 0.28 : 0.2} />
      <Line a={a} b={b} stroke="#a9c8fb" width={4.4} opacity={hot ? 0.62 : 0.46} />
      <path d={'M' + core.map(pt).join('L')} fill="none" stroke="#e6f0ff" strokeWidth={hot ? 2.3 : 1.9} strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}

/** Bright knots along a beam. Two sets of them cross-fade to make it shimmer. */
export function Beads({ a, b, seed }: { a: Pt; b: Pt; seed: number }) {
  const rnd = rng(seed);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const beads: React.ReactNode[] = [];
  for (let d = 24 + rnd() * 20; d < len - 26; d += 24 + rnd() * 30) {
    const p = lerp(a, b, d / len);
    const rx = 4 + rnd() * 9;
    const turn = `rotate(${f(deg)} ${f(p[0])} ${f(p[1])})`;
    beads.push(
      <g key={beads.length}>
        <ellipse cx={f(p[0])} cy={f(p[1])} rx={f(rx)} ry={f(2.2 + rnd() * 2)} fill="url(#asc-glow-white)" transform={turn} />
        <ellipse cx={f(p[0])} cy={f(p[1])} rx={f(rx * 0.45)} ry="1.1" fill="#fff" transform={turn} />
      </g>,
    );
  }
  return <>{beads}</>;
}

/** A link out to a sealed end: a hairline that dies away. */
export function FaintLink({ a, b, id }: { a: Pt; b: Pt; id: string }) {
  return (
    <>
      {/* userSpaceOnUse, because a level or upright line has an empty box and would lose its gradient */}
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])}>
        {stops([[0, '#e3eefc', 0.95], [0.7, '#bfd4ee', 0.55], [1, '#bfd4ee', 0.12]])}
      </linearGradient>
      <Line a={a} b={b} stroke={`url(#${id})`} width={4.5} opacity={0.2} />
      <Line a={a} b={b} stroke={`url(#${id})`} width={1.25} dash="26 2 9 1.5 40 2.5" />
    </>
  );
}

/** The bright crossing at the grid's empty centre. */
export function Junction() {
  return (
    <>
      <circle r="17" fill="url(#asc-glow-white)" />
      <circle cx="1.5" cy="2" r="5.6" fill="none" stroke="#e8f1ff" strokeWidth="1.6" />
      <path d="M0 0H19M0 0H-19M0 0V17M0 0V-17" stroke="#fff" strokeWidth="1.4" strokeOpacity="0.75" strokeLinecap="round" />
      <circle r="3.4" fill="#fff" />
    </>
  );
}
