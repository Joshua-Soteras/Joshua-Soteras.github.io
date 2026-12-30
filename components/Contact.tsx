'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import { motion } from 'motion/react';
import { Binary, BookOpen, FileText, Sparkles, Linkedin, Mail, Volume2, VolumeX } from 'lucide-react';
import GitHubIcon from './GitHubIcon';
import { ArmLabel, type ArmHandlers } from './ArmLabel';
import FatherBlade from './FatherBlade';
import WeaponGraveyard from './WeaponGraveyard';
import type { BladeShape } from '@/lib/armiger';
import { ARM_POINTS } from '@/lib/armTargets';
import { CONTACT_LINKS } from '@/lib/data';
import { play, setSound, useSoundOn } from '@/lib/sfx';
import { warpTo } from '@/lib/warp';

/**
 * The contact section: the Sword of the Father driven into a field of fallen weapons, and its light climbing up
 * into the night sky, where the ways to reach me hang as a constellation. Every contact star is a real link.
 *
 * Positions are percentages of the scene, so the whole thing scales from phone to desktop.
 * Labels sit ABOVE their star because the rays of light arrive from below.
 *
 * Two layers:
 *   1  the sky constellation (email, GitHub, LinkedIn, resume), in the cool starlight blue;
 *   2  the guides I've written and the learning journal, a small arch of stars hung just above the blade, in pale gold.
 *
 * At dawn there is no constellation in the morning sky: the joining lines and filler stars go, each star becomes a
 * glint of sunlight at the end of its ray, and the words speak of the morning light (globals.css: .contact-night /
 * .contact-dawn). The links, their places and the rays stay the same.
 */

type Layer = 1 | 2;

type Star = {
  id: 'email' | 'github' | 'linkedin' | 'resume' | 'studentguide' | 'dsa' | 'journal';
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
  { id: 'resume', layer: 1, label: 'RESUME', hint: 'Download the scroll', href: CONTACT_LINKS.resume, x: 26, y: 56, Icon: FileText, download: 'Joshua_Soteras_Resume.pdf' },
  // layer 2: the guides, round the blade
  { id: 'studentguide', layer: 2, label: 'STUDENT GUIDE', hint: 'A field guide for CS students', href: CONTACT_LINKS.studentGuide, x: 30, y: 75, Icon: BookOpen, external: true },
  { id: 'dsa', layer: 2, label: 'DSA VISUALIZERS', hint: 'Algorithms you can watch', href: CONTACT_LINKS.dsaVisualizers, x: 74, y: 71, Icon: Binary, external: true },
  { id: 'journal', layer: 2, label: 'CODEX', hint: 'Acta Diurna: my learning journal, as it grows', href: CONTACT_LINKS.learningJournal, x: 14, y: 82, Icon: Sparkles, external: true },
  // (they sit at different heights so their labels never run into each other on a phone)
];

// Dim stars that complete each constellation's shape (not links).
const FILLER: { id: string; layer: Layer; x: number; y: number }[] = [
  { id: 'f1', layer: 1, x: 74, y: 54 },
  { id: 'f2', layer: 1, x: 5, y: 54 },
  { id: 'f3', layer: 1, x: 95, y: 47 },
  { id: 'f4', layer: 1, x: 33, y: 9 },
  // the arch over the blade
  { id: 'g2', layer: 2, x: 50, y: 67 },
  { id: 'g3', layer: 2, x: 88, y: 76 },
];

const EDGES: [string, string][] = [
  ['github', 'email'], ['email', 'linkedin'], ['linkedin', 'f1'], ['f1', 'resume'], ['resume', 'github'],
  ['github', 'f2'], ['linkedin', 'f3'], ['email', 'f4'],
  // layer 2
  ['journal', 'studentguide'], ['studentguide', 'g2'], ['g2', 'dsa'], ['dsa', 'g3'],
];

// Layer 1 is starlight blue; layer 2 is the pale gold of the blade's guard.
const TONE: Record<Layer, string> = { 1: 'var(--glow)', 2: 'var(--gold)' };

// Where the light leaves the blade: the glint on its pommel. The blade's height and its drop below the floor are both
// fixed fractions of the scene's height (see where it is placed below), so this is the same fraction of the scene at any size.
const FIRE = { x: 50, y: 83.8 };

const pos = (id: string) => {
  const s = STARS.find((st) => st.id === id) ?? FILLER.find((f) => f.id === id)!;
  return { x: s.x, y: s.y, layer: s.layer };
};

// A four-point sparkle, centred on 0,0 (same shape the skills constellations use).
const SPARKLE = 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z';

// The dawn glint's rays: eight round a small sun, the four upright ones longer.
const GLINT_RAYS = Array.from({ length: 8 }, (_, k) => {
  const a = (k * Math.PI) / 4;
  const r2 = k % 2 ? 7.5 : 10;
  const f = (v: number) => Number(v.toFixed(2));
  return [f(Math.cos(a) * 5.2), f(Math.sin(a) * 5.2), f(Math.cos(a) * r2), f(Math.sin(a) * r2)];
});

// Motes of light that float up the beam (deterministic, so server and client agree).
const MOTES = [
  { dx: -3.5, dur: 5.2, delay: 0 }, { dx: 4, dur: 6.1, delay: 1.1 }, { dx: -1, dur: 5.6, delay: 2.4 },
  { dx: 6, dur: 6.6, delay: 3.2 }, { dx: -6.5, dur: 6.3, delay: 0.7 }, { dx: 2, dur: 5.0, delay: 4.1 },
  { dx: -4.5, dur: 6.8, delay: 2.9 }, { dx: 7.5, dur: 7.0, delay: 1.8 }, { dx: 0.5, dur: 5.8, delay: 4.8 },
  { dx: -8, dur: 7.2, delay: 3.6 }, { dx: 3, dur: 6.0, delay: 5.4 }, { dx: -2, dur: 5.4, delay: 0.3 },
];

export default function Contact() {
  const [activeId, setActiveId] = useState<string | null>(null);
  // The weapon whose name is showing (hovered, focused, or tapped once on a phone), and whether the last press was a finger.
  const [armId, setArmId] = useState<BladeShape | null>(null);
  const fingerRef = useRef(false);
  // Flips once the scene has scrolled into view; the constellation lines then draw themselves in (see globals.css).
  const [seen, setSeen] = useState(false);
  const soundOn = useSoundOn();

  // Jump to what a weapon stands for with the same warp as the nav, and let the card or row glow once on arrival so the eye finds it.
  const go = (shape: BladeShape) => {
    const { id } = ARM_POINTS[shape];
    play('select');
    setArmId(null);
    warpTo(id);
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('arm-arrive');
      void el.offsetWidth; // restart the animation if it is already running
      el.classList.add('arm-arrive');
      window.setTimeout(() => el.classList.remove('arm-arrive'), 2200);
    }, 700);
  };
  const arms: ArmHandlers = {
    active: armId,
    onDown: (pointerType) => {
      fingerRef.current = pointerType !== 'mouse';
    },
    onEnter: (shape, pointerType) => {
      if (pointerType !== 'mouse') return; // a finger's "enter" is its tap, handled by onClick
      play('hover');
      setArmId(shape);
    },
    onLeave: (shape, pointerType) => {
      if (pointerType !== 'mouse') return; // a finger "leaves" the moment it lifts; the name must stay for the second tap
      setArmId((cur) => (cur === shape ? null : cur));
    },
    // first tap: show the name; second tap (the same weapon, or the name): go
    onClick: (shape) => {
      if (fingerRef.current && armId !== shape) {
        play('hover');
        setArmId(shape);
        return;
      }
      go(shape);
    },
    onFocus: (shape) => {
      play('hover');
      setArmId(shape);
    },
    onBlur: (shape) => setArmId((cur) => (cur === shape ? null : cur)),
    onGo: go,
  };
  // a press anywhere but a weapon or its name puts the name away
  useEffect(() => {
    if (!armId) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('[data-arm]')) setArmId(null);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [armId]);

  return (
    // The section gives this the height left under its heading, so the whole scene fits in one window (no scrolling).
    <div className="flex min-h-0 flex-1 flex-col">
      {/* The stage takes all the height there is and is a size container: the scene inside is sized from it in cq units,
          as tall as the stage and at most 1.4 times as wide as it is tall (so a short, wide window does not flatten it),
          and everything in the scene that is not a percentage (the blade, the graveyard, the motes' climb) scales with it. */}
      <div className="relative min-h-0 flex-1 [container-type:size]">
      {/* The scene. --scene-h (the stage's height) drives how far the motes of light climb. */}
      <motion.div
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={() => setSeen(true)}
        className={`relative mx-auto h-full w-[min(100cqw,48rem,140cqh)] min-[1800px]:w-[min(100cqw,66rem,140cqh)] [--scene-h:100cqh]${seen ? ' contact-seen' : ''}`}
        style={{ ['--fire-y' as string]: `${FIRE.y}%` }}
      >
        {/* the beam of light from the blade, and the starlight it catches */}
        <div aria-hidden="true" className="haven-beam pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="haven-skyglow pointer-events-none absolute inset-0" />

        {/* the weapons left standing in the earth round the blade, like the Keyblade Graveyard; behind the stars and the blade.
            Each is a link to a project or a role (lib/armTargets.ts). */}
        <WeaponGraveyard arms={arms} className="absolute bottom-0 left-1/2 w-[min(max(26rem,130%),62rem,110cqh)] min-[1800px]:w-[min(115%,76rem,110cqh)] -translate-x-1/2" />

        {/* motes of light floating up the beam toward the stars */}
        {MOTES.map((m, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="beam-mote pointer-events-none absolute w-[0.1875rem] h-[0.1875rem] rounded-full"
            style={{
              left: `${FIRE.x}%`,
              top: `${FIRE.y}%`,
              ['--dx' as string]: `${m.dx}rem`,
              ['--dur' as string]: `${m.dur}s`,
              ['--delay' as string]: `${m.delay}s`,
            }}
          />
        ))}

        {/* rays from the blade to each contact star, and the lines of the constellation */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full overflow-visible">
          {STARS.map((s, i) => {
            const lit = activeId === s.id;
            return (
              <g key={`ray-${s.id}`}>
                <line
                  className={`contact-ray${lit ? ' is-lit' : ''}`}
                  x1={`${FIRE.x}%`} y1={`${FIRE.y}%`} x2={`${s.x}%`} y2={`${s.y}%`}
                  stroke="var(--glow)"
                  strokeWidth={lit ? 1.6 : 1}
                  strokeOpacity={lit ? 0.55 : 0.1}
                  style={{ transition: 'stroke-opacity .3s, stroke-width .3s' }}
                />
                {/* a pulse of light climbing the ray */}
                <line
                  className="ray-pulse"
                  x1={`${FIRE.x}%`} y1={`${FIRE.y}%`} x2={`${s.x}%`} y2={`${s.y}%`}
                  pathLength={100}
                  stroke="var(--glow)"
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
                className="contact-line contact-night"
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
            className="contact-night pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full animate-twinkle"
            style={{ left: `${f.x}%`, top: `${f.y}%`, background: TONE[f.layer], boxShadow: `0 0 6px ${TONE[f.layer]}`, ['--dur' as string]: `${3 + i}s`, ['--delay' as string]: `${i * 0.8}s` }}
          />
        ))}

        {/* layer 2's name, hung over the arch. An empty half as wide as the word sits on the other
            side, so the beam of light runs up beside "GUIDES" and never strikes through a letter.
            From sm up the star labels carry a (hidden until hovered) hint line and are taller than the gap a short window
            leaves, so there it is kept at least 4.8rem above the Student Guide star (75%) to stay clear of that label. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center whitespace-nowrap font-title text-base sm:text-xl tracking-[0.2em] text-gold top-[var(--guides-y)] [--guides-y:62.5%] sm:[--guides-y:min(62.5%,calc(75%-4.8rem))]"
          style={{ left: '50%' }}
        >
          <span className="w-[7em] text-right">GUIDES</span>
          <span className="w-[1.4em]" />
          <span className="w-[7em]" />
        </span>

        {/* the contact stars: each one is a link */}
        <ul className="pointer-events-none absolute inset-0 m-0 p-0 list-none">
          {STARS.map((s, i) => {
            const lit = activeId === s.id;
            return (
              <li key={s.id}>
                <a
                  href={s.href}
                  {...(s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  {...(s.download ? { download: s.download } : {})}
                  aria-label={`${s.id === 'journal' ? 'Codex, my learning journal' : `${s.label.charAt(0)}${s.label.slice(1).toLowerCase()}`}: ${s.hint}`}
                  className="group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 outline-none"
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
                      className={`flex items-center gap-1.5 font-display text-[0.6875rem] sm:text-sm font-bold tracking-[0.14em] sm:tracking-[0.2em] transition-colors ${
                        lit ? 'text-foreground' : 'text-foreground/70'
                      }`}
                    >
                      <s.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      {s.label}
                    </span>
                    <span
                      className={`hidden sm:block text-[0.625rem] font-mono transition-opacity ${lit ? `opacity-90 ${s.layer === 2 ? 'text-gold' : 'text-glow'}` : 'opacity-0'}`}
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
                        {/* night: a star */}
                        <path className="contact-night" d={SPARKLE} fill={TONE[s.layer]} style={{ filter: `drop-shadow(0 0 4px ${TONE[s.layer]})` }} />
                        {/* dawn: a glint of sunlight, a small sun with its rays */}
                        <g className="contact-dawn" fill={TONE[s.layer]} stroke={TONE[s.layer]} strokeLinecap="round">
                          <circle r="3.4" stroke="none" />
                          {GLINT_RAYS.map(([x1, y1, x2, y2], k) => (
                            <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={k % 2 ? 1 : 1.4} />
                          ))}
                        </g>
                      </g>
                    </svg>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>

        {/* the Sword of the Father, planted at the centre. Its box is 17.86% of the scene's height and hangs 0.893% below the
            floor (the old 10rem blade, 0.5rem low, in a 56rem scene): its pommel glint (y 5 of the box's 120) is then 83.8%
            of the way down, which is what FIRE.y says (keep them in step if any is changed). Its name hangs over the pommel. */}
        <div className="pointer-events-none absolute bottom-[-0.893cqh] left-1/2 aspect-[1/2] h-[17.86cqh] -translate-x-1/2">
          <FatherBlade arms={arms} className="h-full w-full" />
          {armId === 'father' && <ArmLabel shape="father" arms={arms} style={{ left: '50%', top: '0%' }} />}
        </div>
      </motion.div>
      </div>

      {/* the caption under the field: one line on a wide screen, stacked tight on a phone */}
      <div className="flex shrink-0 flex-col items-center gap-x-5 gap-y-1 pt-2 text-center sm:flex-row sm:flex-wrap sm:justify-center">
        <p className="font-display text-xs font-bold tracking-[0.45em] text-foreground/60">WHERE THE ARMS REST</p>
        <p className="text-[0.625rem] font-mono text-foreground/40">
          The blades remember. Touch one, or follow the light <span className="contact-night">to the stars.</span>
          <span className="contact-dawn">where it lands.</span>
        </p>
        <button
          type="button"
          onClick={() => setSound(!soundOn)}
          aria-pressed={soundOn}
          className="flex items-center gap-2 text-[0.625rem] font-mono tracking-[0.25em] text-foreground/50 hover:text-foreground transition-colors pointer-coarse:min-h-11 pointer-coarse:px-3"
        >
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          SOUND: {soundOn ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
