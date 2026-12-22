'use client';

import { useId, useState, type ComponentType, type SVGProps } from 'react';
import { motion } from 'motion/react';
import { Binary, BookOpen, FileText, Linkedin, Mail, Volume2, VolumeX } from 'lucide-react';
import GitHubIcon from './GitHubIcon';
import PlantedSword from './PlantedSword';
import { CONTACT_LINKS } from '@/lib/data';
import { play, setSound, useSoundOn } from '@/lib/sfx';

/**
 * The contact section: a campfire at the bottom, and its light climbing up into the night sky,
 * where the ways to reach me hang as a constellation. Every contact star is a real link.
 *
 * Positions are percentages of the scene, so the whole thing scales from phone to desktop.
 * Labels sit ABOVE their star because the rays of firelight arrive from below.
 *
 * Two layers:
 *   1  the sky constellation (email, GitHub, LinkedIn, resume), in the cool starlight blue;
 *   2  the guides I've written, a small arch of stars hung just above the flames, in the fire's amber.
 */

type Layer = 1 | 2;

type Star = {
  id: 'email' | 'github' | 'linkedin' | 'resume' | 'studentguide' | 'dsa';
  layer: Layer;
  label: string;
  hint: string;
  href: string;
  x: number;
  y: number;
  Icon: ComponentType<{ className?: string }>;
  external?: boolean;
  download?: string;
};

const STARS: Star[] = [
  // layer 1: the sky
  { id: 'email', layer: 1, label: 'EMAIL', hint: 'Send a moogle', href: CONTACT_LINKS.email, x: 50, y: 15, Icon: Mail },
  { id: 'github', layer: 1, label: 'GITHUB', hint: 'Joshua-Soteras', href: CONTACT_LINKS.github, x: 16, y: 35, Icon: GitHubIcon, external: true },
  { id: 'linkedin', layer: 1, label: 'LINKEDIN', hint: 'joshua-soteras', href: CONTACT_LINKS.linkedin, x: 84, y: 33, Icon: Linkedin, external: true },
  { id: 'resume', layer: 1, label: 'RESUME', hint: 'Download the scroll', href: CONTACT_LINKS.resume, x: 26, y: 62, Icon: FileText, download: 'Joshua_Soteras_Resume.pdf' },
  // layer 2: the guides, by the fire
  { id: 'studentguide', layer: 2, label: 'STUDENT GUIDE', hint: 'A field guide for CS students', href: CONTACT_LINKS.studentGuide, x: 30, y: 80, Icon: BookOpen, external: true },
  { id: 'dsa', layer: 2, label: 'DSA VISUALIZERS', hint: 'Algorithms you can watch', href: CONTACT_LINKS.dsaVisualizers, x: 74, y: 75, Icon: Binary, external: true },
  // (the two sit at different heights so their labels never run into each other on a phone)
];

// Dim stars that complete each constellation's shape (not links).
const FILLER: { id: string; layer: Layer; x: number; y: number }[] = [
  { id: 'f1', layer: 1, x: 74, y: 60 },
  { id: 'f2', layer: 1, x: 5, y: 54 },
  { id: 'f3', layer: 1, x: 95, y: 47 },
  { id: 'f4', layer: 1, x: 33, y: 9 },
  // the arch over the fire
  { id: 'g1', layer: 2, x: 12, y: 83 },
  { id: 'g2', layer: 2, x: 50, y: 70 },
  { id: 'g3', layer: 2, x: 88, y: 81 },
];

const EDGES: [string, string][] = [
  ['github', 'email'], ['email', 'linkedin'], ['linkedin', 'f1'], ['f1', 'resume'], ['resume', 'github'],
  ['github', 'f2'], ['linkedin', 'f3'], ['email', 'f4'],
  // layer 2
  ['g1', 'studentguide'], ['studentguide', 'g2'], ['g2', 'dsa'], ['dsa', 'g3'],
];

// Layer 1 is starlight blue; layer 2 borrows the fire's amber (the same copper the coffee uses).
const TONE: Record<Layer, string> = { 1: 'var(--glow)', 2: 'var(--accent)' };

// Where the firelight leaves the scene: the top of the flames.
const FIRE = { x: 50, y: 85 };

const pos = (id: string) => {
  const s = STARS.find((st) => st.id === id) ?? FILLER.find((f) => f.id === id)!;
  return { x: s.x, y: s.y, layer: s.layer };
};

// A four-point sparkle, centred on 0,0 (same shape the skills constellations use).
const SPARKLE = 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z';

// Motes of ember that float up the beam (deterministic, so server and client agree).
const MOTES = [
  { dx: -3.5, dur: 5.2, delay: 0 }, { dx: 4, dur: 6.1, delay: 1.1 }, { dx: -1, dur: 5.6, delay: 2.4 },
  { dx: 6, dur: 6.6, delay: 3.2 }, { dx: -6.5, dur: 6.3, delay: 0.7 }, { dx: 2, dur: 5.0, delay: 4.1 },
  { dx: -4.5, dur: 6.8, delay: 2.9 }, { dx: 7.5, dur: 7.0, delay: 1.8 }, { dx: 0.5, dur: 5.8, delay: 4.8 },
  { dx: -8, dur: 7.2, delay: 3.6 }, { dx: 3, dur: 6.0, delay: 5.4 }, { dx: -2, dur: 5.4, delay: 0.3 },
];

const EMBERS = [
  { x: 52, dx: -10, dur: 2.4, delay: 0 },
  { x: 64, dx: 12, dur: 3.1, delay: 0.8 },
  { x: 58, dx: -4, dur: 2.7, delay: 1.5 },
  { x: 70, dx: 8, dur: 3.4, delay: 2.1 },
  { x: 48, dx: -14, dur: 2.9, delay: 0.4 },
];

// ── The realistic fire (full look). Lite mode shows the plain fire below instead (see .fire-lite). ──
// Every tongue is anchored at the bottom of the fire (y 86) and tapers to a tip. Back to front: the
// outer red-orange, the orange, the yellow, and a small white-hot core. Each sways and stretches on
// its own timing (.tongue-N in globals.css), so the shape never repeats in a way the eye can follow.
const TONGUES: { id: string; fill: 'outer' | 'mid' | 'inner'; d: string }[] = [
  { id: 't1', fill: 'outer', d: 'M62 5 C63 22 82 34 81 58 C80 76 70 86 60 86 C49 86 39 75 40 56 C41 38 55 28 62 5 Z' },
  { id: 't2', fill: 'outer', d: 'M43 22 C45 35 57 43 56 61 C55 76 53 86 48 86 C38 86 32 75 33 62 C34 48 42 37 43 22 Z' },
  { id: 't3', fill: 'outer', d: 'M79 25 C77 38 87 49 85 65 C84 78 75 86 69 86 C62 86 63 71 66 61 C69 49 78 41 79 25 Z' },
  { id: 't4', fill: 'mid', d: 'M59 17 C61 32 74 42 73 62 C72 78 66 86 60 86 C53 86 47 77 47 62 C47 46 57 36 59 17 Z' },
  { id: 't5', fill: 'mid', d: 'M49 38 C50 47 56 53 55 64 C54 76 53 86 50 86 C44 86 41 78 42 68 C43 58 48 50 49 38 Z' },
  { id: 't6', fill: 'mid', d: 'M71 37 C70 46 77 54 75 66 C74 77 70 86 66 86 C61 86 61 76 63 67 C65 57 70 49 71 37 Z' },
  { id: 't7', fill: 'inner', d: 'M60 42 C62 54 69 62 68 72 C67 81 63 86 60 86 C56 86 52 81 52 72 C51 62 58 54 60 42 Z' },
];
// small flames that tear off the tips and die as they rise: where from (x, y), how far they drift, timing
const LICKS = [
  { x: 61, y: 12, lx: 4, dur: 1.5, delay: 0 }, { x: 44, y: 26, lx: -6, dur: 1.2, delay: 0.55 },
  { x: 78, y: 30, lx: 7, dur: 1.35, delay: 1.1 }, { x: 58, y: 24, lx: -3, dur: 1.7, delay: 0.9 },
];
// sparks: start x, how high they climb, how far they sway, fall-off size, and timing. They cool as they rise.
const SPARKS = [
  { x: 56, r: 1.5, rise: -70, sway: 5, dur: 3.3, sd: 1.1, delay: 0 }, { x: 64, r: 1.1, rise: -58, sway: 7, dur: 2.6, sd: 0.9, delay: 0.7 },
  { x: 60, r: 1.8, rise: -82, sway: 4, dur: 4.0, sd: 1.5, delay: 1.5 }, { x: 52, r: 1.0, rise: -52, sway: 6, dur: 2.4, sd: 1.0, delay: 2.1 },
  { x: 68, r: 1.3, rise: -66, sway: 8, dur: 3.0, sd: 1.2, delay: 2.8 }, { x: 58, r: 0.9, rise: -48, sway: 5, dur: 2.2, sd: 0.8, delay: 3.4 },
  { x: 62, r: 1.2, rise: -75, sway: 6, dur: 3.6, sd: 1.4, delay: 0.3 },
];
const SMOKE = [
  { x: 60, drift: 9, dur: 6.4, delay: 0 }, { x: 55, drift: -7, dur: 7.2, delay: 2.4 }, { x: 65, drift: 12, dur: 5.8, delay: 4.1 },
];
const style = (v: Record<string, string>) => v as React.CSSProperties;

function Campfire() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const fills = { outer: `url(#${uid}-outer)`, mid: `url(#${uid}-mid)`, inner: `url(#${uid}-inner)` };

  return (
    <svg viewBox="0 0 120 100" className="w-28 h-auto overflow-visible" aria-hidden="true">
      <defs>
        {/* heat runs up each tongue: white-yellow at the root, orange, then red as it thins and fades out at the tip */}
        <linearGradient id={`${uid}-outer`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff9a24" />
          <stop offset="0.42" stopColor="#ee5a1c" />
          <stop offset="0.82" stopColor="#c0321a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#8f1d12" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-mid`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffd25c" />
          <stop offset="0.5" stopColor="#ff9c2e" />
          <stop offset="1" stopColor="#f26a1f" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset="0.55" stopColor="#ffd860" />
          <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${uid}-coals`}>
          <stop offset="0" stopColor="#ffa040" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#d9461a" stopOpacity="0.7" />
          <stop offset="1" stopColor="#7a1d0a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-smoke`}>
          <stop offset="0" stopColor="#b4bfd0" />
          <stop offset="1" stopColor="#b4bfd0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-ground`}>
          <stop offset="0" style={{ stopColor: 'var(--accent)' }} stopOpacity="0.6" />
          <stop offset="1" style={{ stopColor: 'var(--accent)' }} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* the lit ground (lite mode: the plain glow) */}
      <g className="fire-lite">
        <ellipse cx="60" cy="88" rx="56" ry="11" fill="var(--accent)" opacity="0.28" className="fire-glow" style={{ filter: 'blur(7px)', transformOrigin: '60px 88px' }} />
      </g>
      <g className="fire-full">
        <ellipse cx="60" cy="88" rx="62" ry="13" fill={`url(#${uid}-ground)`} className="fire-light" />
      </g>

      {/* ring of stones */}
      {[14, 28, 44, 76, 92, 106].map((x, i) => (
        <ellipse key={x} cx={x} cy={i % 2 ? 93 : 91} rx="6" ry="4.5" fill="#3a4658" />
      ))}

      {/* crossed logs */}
      <rect x="18" y="79" width="84" height="11" rx="5.5" fill="#4a2f1c" transform="rotate(-9 60 85)" />
      <rect x="18" y="79" width="84" height="11" rx="5.5" fill="#5d3b22" transform="rotate(9 60 85)" />

      {/* LITE: the plain fire: three flat flames and a few embers */}
      <g className="fire-lite">
        <path className="flame" fill="#e8742a" d="M60 8 C70 26 88 40 84 62 C82 78 66 86 60 86 C54 86 38 78 36 62 C32 42 52 32 60 8 Z" />
        <path className="flame flame-b" fill="#f5a63c" d="M60 26 C67 40 78 50 75 66 C73 78 64 84 60 84 C56 84 47 78 45 66 C42 52 54 44 60 26 Z" />
        <path className="flame flame-c" fill="#ffe28a" d="M60 48 C65 56 70 62 68 72 C67 80 62 83 60 83 C58 83 53 80 52 72 C50 62 56 56 60 48 Z" />
        {EMBERS.map((e, i) => (
          <circle
            key={i}
            className="ember"
            cx={e.x}
            cy="50"
            r="1.4"
            fill="#ffd27a"
            style={style({ '--dx': `${e.dx}px`, '--dur': `${e.dur}s`, '--delay': `${e.delay}s` })}
          />
        ))}
      </g>

      {/* FULL: the fire */}
      <g className="fire-full">
        {/* the bed of coals under the logs, and the logs' lit edges */}
        <ellipse cx="60" cy="85" rx="31" ry="6" fill={`url(#${uid}-coals)`} className="coals" />
        <ellipse cx="60" cy="83" rx="22" ry="3.2" fill="#ff8a2a" opacity="0.32" className="coals coals-b" />
        {[[47, 87], [72, 86], [58, 88], [66, 88]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.1" fill="#ffc060" className="coal-glint" style={style({ '--delay': `${-i * 0.7}s` })} />
        ))}

        {/* smoke: faint, rising past the tips */}
        {SMOKE.map((m, i) => (
          <ellipse
            key={i}
            className="smoke"
            cx={m.x}
            cy="10"
            rx="6"
            ry="9"
            fill={`url(#${uid}-smoke)`}
            style={style({ '--drift': `${m.drift}px`, '--dur': `${m.dur}s`, '--delay': `${m.delay}s` })}
          />
        ))}

        {/* the tongues, back to front */}
        {TONGUES.map((t, i) => (
          <path key={t.id} className={`tongue tongue-${i + 1}`} fill={fills[t.fill]} d={t.d} />
        ))}
        <path className="tongue tongue-core" fill="#fff8dc" opacity="0.92" d="M60 62 C62 68 65 73 64 79 C63 84 61 86 60 86 C58 86 56 84 56 79 C55 73 58 68 60 62 Z" />

        {/* flames that tear off the tips */}
        {LICKS.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y})`}>
            <path
              className="lick"
              fill="#ffb347"
              d="M0 -6 C2.4 -2.5 3.2 0.5 0 4 C-3.2 0.5 -2.4 -2.5 0 -6 Z"
              style={style({ '--lx': `${l.lx}px`, '--dur': `${l.dur}s`, '--delay': `${l.delay}s` })}
            />
          </g>
        ))}

        {/* sparks: they climb in a wobble, cooling from yellow to red as they go */}
        {SPARKS.map((sp, i) => (
          <g key={i} transform={`translate(${sp.x} 58)`}>
            <g className="spark-sway" style={style({ '--sway': `${sp.sway}px`, '--sd': `${sp.sd * 2}s`, '--delay': `${sp.delay}s` })}>
              <circle
                className="spark-rise"
                r={sp.r}
                fill="#ffd27a"
                style={style({ '--rise': `${sp.rise}px`, '--dur': `${sp.dur}s`, '--delay': `${sp.delay}s` })}
              />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}

function Mug({ onSip }: { onSip: () => void }) {
  return (
    <button
      type="button"
      onClick={onSip}
      aria-label="Take a sip of Kona"
      className="rounded-md outline-none focus-visible:ring-1 focus-visible:ring-glow/60 transition-transform active:scale-95"
    >
      <svg viewBox="0 0 70 84" className="w-14 h-auto overflow-visible" aria-hidden="true">
        {/* steam */}
        {[24, 34, 44].map((x, i) => (
          <path
            key={x}
            className="steam"
            d={`M${x} 26 q-4 -6 0 -12 q4 -6 0 -12`}
            fill="none"
            stroke="var(--foreground)"
            strokeOpacity="0.5"
            strokeWidth="1.6"
            strokeLinecap="round"
            style={{ ['--delay' as string]: `${i * 0.7}s` }}
          />
        ))}
        {/* handle */}
        <path d="M50 38 h5 a9 9 0 0 1 0 19 h-5" fill="none" stroke="var(--foreground)" strokeOpacity="0.55" strokeWidth="3.2" strokeLinecap="round" />
        {/* body */}
        <rect x="10" y="30" width="42" height="40" rx="6" fill="#222838" stroke="var(--glow)" strokeOpacity="0.5" strokeWidth="1.2" />
        <ellipse cx="31" cy="31" rx="21" ry="4" fill="#3b2416" />
        <text x="31" y="55" textAnchor="middle" fontSize="7" letterSpacing="1.5" fill="var(--glow)" fontFamily="var(--font-display)" fontWeight="700">
          KONA
        </text>
      </svg>
    </button>
  );
}

export default function Contact() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sips, setSips] = useState(0);
  // Flips once the scene has scrolled into view; the constellation lines then draw themselves in (see globals.css).
  const [seen, setSeen] = useState(false);
  const soundOn = useSoundOn();

  return (
    <div>
      {/* The scene. --scene-h drives both its height and how far the embers climb. */}
      <motion.div
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={() => setSeen(true)}
        className={`relative mx-auto max-w-3xl h-[var(--scene-h)] [--scene-h:34rem] sm:[--scene-h:40rem]${seen ? ' contact-seen' : ''}`}
      >
        {/* the beam of firelight, and the starlight it catches */}
        <div aria-hidden="true" className="haven-beam pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="haven-skyglow pointer-events-none absolute inset-0" />

        {/* embers floating up the beam toward the stars */}
        {MOTES.map((m, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="beam-mote pointer-events-none absolute w-[3px] h-[3px] rounded-full"
            style={{
              left: `${FIRE.x}%`,
              top: `${FIRE.y}%`,
              ['--dx' as string]: `${m.dx}rem`,
              ['--dur' as string]: `${m.dur}s`,
              ['--delay' as string]: `${m.delay}s`,
            }}
          />
        ))}

        {/* rays from the fire to each contact star, and the lines of the constellation */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full overflow-visible">
          {STARS.map((s, i) => {
            const lit = activeId === s.id;
            return (
              <g key={`ray-${s.id}`}>
                <line
                  x1={`${FIRE.x}%`} y1={`${FIRE.y}%`} x2={`${s.x}%`} y2={`${s.y}%`}
                  stroke="var(--accent)"
                  strokeWidth={lit ? 1.6 : 1}
                  strokeOpacity={lit ? 0.55 : 0.1}
                  style={{ transition: 'stroke-opacity .3s, stroke-width .3s' }}
                />
                {/* a pulse of light climbing the ray */}
                <line
                  className="ray-pulse"
                  x1={`${FIRE.x}%`} y1={`${FIRE.y}%`} x2={`${s.x}%`} y2={`${s.y}%`}
                  pathLength={100}
                  stroke="#ffd9a0"
                  strokeWidth={2}
                  strokeLinecap="round"
                  style={{ ['--delay' as string]: `${-i * 0.9}s` }}
                />
              </g>
            );
          })}

          {EDGES.map(([a, b], i) => {
            const A = pos(a);
            const B = pos(b);
            const lit = activeId === a || activeId === b;
            const tone = TONE[A.layer];
            return (
              <line
                key={`${a}-${b}`}
                className="contact-line"
                x1={`${A.x}%`} y1={`${A.y}%`} x2={`${B.x}%`} y2={`${B.y}%`}
                pathLength={1}
                stroke={tone}
                strokeWidth={lit ? 1.8 : 1}
                strokeOpacity={lit ? 0.95 : A.layer === 2 ? 0.45 : 0.3}
                strokeLinecap="round"
                style={{
                  ['--d' as string]: `${0.3 + i * 0.1}s`,
                  filter: lit ? `drop-shadow(0 0 3px ${tone})` : undefined,
                  transition: 'stroke-opacity .25s, stroke-width .25s',
                }}
              />
            );
          })}
        </svg>

        {/* dim filler stars */}
        {FILLER.map((f, i) => (
          <span
            key={f.id}
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full animate-twinkle"
            style={{ left: `${f.x}%`, top: `${f.y}%`, background: TONE[f.layer], boxShadow: `0 0 6px ${TONE[f.layer]}`, ['--dur' as string]: `${3 + i}s`, ['--delay' as string]: `${i * 0.8}s` }}
          />
        ))}

        {/* layer 2's name, hung over the arch. An empty half as wide as the word sits on the other
            side, so the beam of firelight runs up beside "GUIDES" and never strikes through a letter. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center whitespace-nowrap font-title text-base sm:text-xl tracking-[0.2em] text-accent"
          style={{ left: '50%', top: '64.5%' }}
        >
          <span className="w-[7em] text-right">GUIDES</span>
          <span className="w-[1.4em]" />
          <span className="w-[7em]" />
        </span>

        {/* the contact stars: each one is a link */}
        <ul className="absolute inset-0 m-0 p-0 list-none">
          {STARS.map((s, i) => {
            const lit = activeId === s.id;
            return (
              <li key={s.id}>
                <a
                  href={s.href}
                  {...(s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  {...(s.download ? { download: s.download } : {})}
                  aria-label={`${s.label.charAt(0)}${s.label.slice(1).toLowerCase()}: ${s.hint}`}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 outline-none"
                  style={{ left: `${s.x}%`, top: `${s.y}%` }}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    play('hover');
                    setActiveId(s.id);
                  }}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && setActiveId((cur) => (cur === s.id ? null : cur))}
                  onFocus={() => setActiveId(s.id)}
                  onBlur={() => setActiveId((cur) => (cur === s.id ? null : cur))}
                  onClick={() => play('select')}
                >
                  {/* label + hint, above the star */}
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-0.5 flex flex-col items-center whitespace-nowrap">
                    <span
                      className={`flex items-center gap-1.5 font-display text-[11px] sm:text-sm font-bold tracking-[0.14em] sm:tracking-[0.2em] transition-colors ${
                        lit ? 'text-foreground' : 'text-foreground/70'
                      }`}
                    >
                      <s.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      {s.label}
                    </span>
                    <span
                      className={`hidden sm:block text-[10px] font-mono transition-opacity ${lit ? `opacity-90 ${s.layer === 2 ? 'text-accent' : 'text-glow'}` : 'opacity-0'}`}
                    >
                      {s.hint}
                    </span>
                  </span>

                  {/* the star (44px hit area) */}
                  <span className="grid place-items-center w-11 h-11 rounded-full group-focus-visible:ring-1 group-focus-visible:ring-glow/70">
                    <svg viewBox="-12 -12 24 24" className="w-9 h-9 overflow-visible" aria-hidden="true">
                      {/* the glow behind the star breathes; the star itself stays bright so it reads as a link */}
                      <circle
                        r="10"
                        fill={TONE[s.layer]}
                        fillOpacity={lit ? 0.3 : 0.2}
                        className={lit ? '' : 'animate-twinkle'}
                        style={{ transition: 'opacity .3s', ['--dur' as string]: `${3 + i}s`, ['--delay' as string]: `${i * 0.6}s` }}
                      />
                      <g style={{ transform: `scale(${lit ? 1.45 : 1})`, transition: 'transform .25s' }}>
                        <path d={SPARKLE} fill={TONE[s.layer]} style={{ filter: `drop-shadow(0 0 4px ${TONE[s.layer]})` }} />
                      </g>
                    </svg>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>

        {/* the fire itself, a sword planted in the ground on one side of it and the Kona on the other */}
        <PlantedSword className="pointer-events-none absolute -bottom-1 left-[calc(50%-8.5rem)] w-14 h-auto" />
        <div className="absolute inset-x-0 bottom-0 flex justify-center pointer-events-none">
          <Campfire />
        </div>
        <div className="absolute bottom-1 left-[calc(50%+5rem)] z-10">
          <Mug
            onSip={() => {
              setSips((n) => n + 1);
              play('chime');
            }}
          />
          {sips > 0 && (
            <span
              key={sips}
              aria-hidden="true"
              className="sip-text pointer-events-none absolute left-1/2 -top-1 whitespace-nowrap text-[10px] font-mono font-bold tracking-widest text-accent"
            >
              FOCUS +10
            </span>
          )}
        </div>
      </motion.div>

      <div className="flex flex-col items-center gap-3 mt-4">
        <p className="font-display text-xs font-bold tracking-[0.45em] text-foreground/60">REST AT THE HAVEN</p>
        <p className="text-[10px] font-mono text-foreground/40">The Kona&apos;s brewing. Follow the firelight to the stars.</p>
        <button
          type="button"
          onClick={() => setSound(!soundOn)}
          aria-pressed={soundOn}
          className="flex items-center gap-2 text-[10px] font-mono tracking-[0.25em] text-foreground/50 hover:text-foreground transition-colors"
        >
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          SOUND: {soundOn ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
