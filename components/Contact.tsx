'use client';

import { useState, type ComponentType, type SVGProps } from 'react';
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

function Campfire() {
  return (
    <svg viewBox="0 0 120 100" className="w-28 h-auto overflow-visible" aria-hidden="true">
      {/* warm light on the ground */}
      <ellipse cx="60" cy="88" rx="56" ry="11" fill="var(--accent)" opacity="0.28" className="fire-glow" style={{ filter: 'blur(7px)', transformOrigin: '60px 88px' }} />

      {/* ring of stones */}
      {[14, 28, 44, 76, 92, 106].map((x, i) => (
        <ellipse key={x} cx={x} cy={i % 2 ? 93 : 91} rx="6" ry="4.5" fill="#3a4658" />
      ))}

      {/* crossed logs */}
      <rect x="18" y="79" width="84" height="11" rx="5.5" fill="#4a2f1c" transform="rotate(-9 60 85)" />
      <rect x="18" y="79" width="84" height="11" rx="5.5" fill="#5d3b22" transform="rotate(9 60 85)" />

      {/* flames, back to front */}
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
          style={{ ['--dx' as string]: `${e.dx}px`, ['--dur' as string]: `${e.dur}s`, ['--delay' as string]: `${e.delay}s` }}
        />
      ))}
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
