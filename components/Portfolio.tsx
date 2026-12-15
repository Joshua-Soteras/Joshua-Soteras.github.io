'use client';

import { motion } from 'motion/react';
import { ExternalLink, Linkedin, Mail } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import GitHubIcon from './GitHubIcon';
import Incantation from './Incantation';
import Manifest, { igniteDuration, igniteStep, type ManifestMode } from './Manifest';
import SigilBorder from './SigilBorder';
import TransmutationCircle from './TransmutationCircle';
import SwordCursor from './SwordCursor';
import { ArmigerBurst } from './Armiger';
import { prefersReducedMotion } from '@/lib/armiger';
import { MoonDisc } from './Moon';
import DialogueBox, { type Block } from './DialogueBox';
import Skills from './Skills';
import { play as playSfx } from '@/lib/sfx';
import { PROJECTS as projects, EXPERIENCES as experiences, type Experience } from '@/lib/data';

// ─── Hero headline ────────────────────────────────────────────────────────────
const PHRASES = [
  { l1: 'JOSHUA JOAL', l2: 'SOTERAS'      },
  { l1: 'ADAPTABILITY', l2: 'AND LEADERSHIP' },
] as const;

const HOLD_MS     = 3500; // how long each phrase stays up once it has manifested
const DISSOLVE_MS = 420;  // the old phrase fading out before the next one manifests
const FIRST_LEAD  = 250;  // the first phrase waits for the page to start fading in

/** When the second line should start (as the blade finishes line one) and when the phrase is done. */
function phraseTiming(p: { l1: string; l2: string }, lead: number) {
  const secondAt = lead + Math.round(p.l1.length * igniteStep(p.l1.length)) + 120;
  return { secondAt, end: secondAt + igniteDuration(p.l2.length) };
}

/**
 * The hero headline. Each phrase is struck into being: a blade of light slashes across the first
 * line, then the second, and the letters flare in its wake in the colours of the Royal Arms. After a
 * pause it dissolves and the next phrase manifests.
 */
function AnimatedName() {
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState<ManifestMode>('ignite');
  const [lead, setLead] = useState(FIRST_LEAD);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let cur = 0;

    const play = (leadMs: number) => {
      setIdx(cur);
      setLead(leadMs);
      setMode('ignite');
      const { end } = phraseTiming(PHRASES[cur], leadMs);
      timer = setTimeout(() => {
        setMode('dissolve');
        timer = setTimeout(() => {
          cur = (cur + 1) % PHRASES.length;
          play(0);
        }, DISSOLVE_MS);
      }, end + HOLD_MS);
    };

    play(FIRST_LEAD);
    return () => clearTimeout(timer);
  }, []);

  const phrase = PHRASES[idx];
  const { secondAt } = phraseTiming(phrase, lead);

  return (
    <h1 className="font-display text-[clamp(1.5rem,8.4vw,1.875rem)] sm:text-5xl md:text-4xl lg:text-5xl xl:text-[3.5rem] font-bold tracking-[0.06em] overflow-x-clip whitespace-nowrap leading-[1.1]">
      <Manifest key={`${idx}-1`} text={phrase.l1} mode={mode} sweep delayMs={lead} className="inline-block" />{' '}
      <br />
      <Manifest key={`${idx}-2`} text={phrase.l2} mode={mode} sweep delayMs={secondAt} className="inline-block" />
    </h1>
  );
}

// What Joshua "says" in the About dialogue box (see DialogueBox).
const ABOUT_BLOCKS: Block[] = [
  {
    kind: 'lead',
    parts: [
      { t: 'Specializing in the intersection of ' },
      { t: 'Spatial Intelligence', strong: true },
      { t: ' and ' },
      { t: 'Scalable Engineering.', strong: true },
    ],
  },
  {
    kind: 'bullet',
    parts: [
      { t: '3D Computer Vision', strong: true },
      { t: ' — Expertise in 3D Reconstruction, Image Processing, and spatial data.' },
    ],
  },
  {
    kind: 'bullet',
    parts: [
      { t: 'Edge & On-Device ML', strong: true },
      { t: ' — Optimizing high-performance AI models for local execution.' },
    ],
  },
  {
    kind: 'bullet',
    parts: [
      { t: 'Full-Stack & Cloud', strong: true },
      { t: ' — Architecting end-to-end AI applications on modern cloud infrastructure.' },
    ],
  },
];

// ─── Click → Armiger ──────────────────────────────────────────────────────────
// Clicking a project calls the Royal Arms around its card. For links, the new tab opens once
// the arms have arrived (otherwise the new tab would steal focus before you saw anything).
// Raise or lower this to taste. Keep it under ~1s so Safari still treats the open as a click.
const OPEN_DELAY_MS = 950;

function useCardBurst() {
  const [burstId, setBurstId] = useState(0);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (openTimer.current) clearTimeout(openTimer.current);
  }, []);

  const play = () => {
    setBurstId((b) => b + 1);
    playSfx('summon');
  };

  /** Play the burst, then open `href` in a new tab. Ignored while an open is already pending. */
  const playAndOpen = (href: string) => {
    if (openTimer.current) return;
    play(); // (also plays the summon sound)
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      window.open(href, '_blank', 'noopener,noreferrer');
    }, OPEN_DELAY_MS);
  };

  return { burstId, play, playAndOpen };
}

// ─── ProjectCard ──────────────────────────────────────────────────────────────
const OPEN_LINK_TARGET = 'OPEN_LINK';

function ProjectCard({ title, desc, tags, index, image, href }: {
  title: string; desc: string; tags: string[]; index: number;
  image?: string; href?: string;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [tapped, setTapped] = useState(false);
  const wasTouchRef = useRef(false);
  const aRef = useRef<HTMLAnchorElement>(null);
  const { burstId, play, playAndOpen } = useCardBurst();

  // Reset tap-hover state when user touches outside the card
  useEffect(() => {
    if (!tapped) return;
    const reset = (e: TouchEvent) => {
      if (aRef.current && !aRef.current.contains(e.target as Node)) {
        setTapped(false);
        setIsHovered(false);
      }
    };
    document.addEventListener('touchstart', reset);
    return () => document.removeEventListener('touchstart', reset);
  }, [tapped]);

  const card = (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      className="group relative border border-foreground/10 bg-background/35 backdrop-blur-[2px] p-6 hover:border-glow/50 transition-all cursor-pointer overflow-hidden h-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="card-glow absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity" />

      <div className="relative z-10 space-y-4">
        <div className="flex justify-between items-start gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {image && (
              <div className="w-9 h-9 shrink-0 overflow-hidden border border-foreground/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <h3 className="text-xl font-bold tracking-tighter transition-[text-shadow] group-hover:glow-text">
              {title}
            </h3>
          </div>
          {href
            ? <ExternalLink className="w-4 h-4 opacity-50 shrink-0" />
            : <span className="text-[8px] font-mono border border-foreground/30 px-1.5 py-0.5 text-foreground/40 shrink-0">SEALED</span>
          }
        </div>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span key={tag} className="text-[10px] px-2 py-1 border border-foreground/20 font-mono uppercase">
              {tag}
            </span>
          ))}
        </div>
        <p className="text-sm text-foreground/70 leading-relaxed">{desc}</p>
        {/* Seal bar */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between items-center">
            <div className={`text-[8px] font-mono tracking-widest ${href ? 'text-foreground/30' : 'text-foreground/25'}`}>
              {href ? 'UNSEALED' : 'SEALED'}
            </div>
            {href && isHovered && (
              <div className="text-[10px] font-mono tracking-widest font-bold text-foreground glow-text">
                <Manifest text={OPEN_LINK_TARGET} mode="ignite" />
              </div>
            )}
          </div>
          <div className="h-px bg-foreground/10 relative overflow-hidden">
            {href
              ? <div className="absolute inset-y-0 left-0 bg-glow/60" style={{ width: '100%' }} />
              : <div className="absolute inset-y-0 left-0 bg-foreground/30 animate-pulse" style={{ width: '0%' }} />
            }
          </div>
        </div>
      </div>
    </motion.div>
  );

  if (href) {
    return (
      <a
        ref={aRef}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block h-full"
        onTouchStart={() => { wasTouchRef.current = true; }}
        onClick={(e) => {
          if (wasTouchRef.current) {
            wasTouchRef.current = false;
            if (!tapped) {
              // touch: the first tap only "hovers" the card
              e.preventDefault();
              setIsHovered(true);
              setTapped(true);
              return;
            }
            setTapped(false);
          }
          // modified clicks (new window, download…) and reduced motion keep the browser's own behaviour
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || prefersReducedMotion()) return;
          e.preventDefault();
          playAndOpen(href);
        }}
      >
        {card}
        {burstId > 0 && <ArmigerBurst castId={burstId} />}
      </a>
    );
  }
  // sealed project: no link to open, but the arms still answer the click
  return (
    <div className="relative h-full" onClick={play}>
      {card}
      {burstId > 0 && <ArmigerBurst castId={burstId} />}
    </div>
  );
}

// ─── VictusCard (the sealed scroll) ───────────────────────────────────────────
function VictusCard({ index }: { index: number }) {
  const { burstId, play } = useCardBurst();
  return (
    <div className="relative h-full" onClick={play}>
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      className="animate-arcane-border relative border bg-background/35 backdrop-blur-[2px] p-6 overflow-hidden h-full cursor-default"
    >
      {/* The seal: a faint transmutation circle keeping the scroll shut */}
      <div aria-hidden="true" className="absolute -right-12 -bottom-12 w-56 opacity-[0.16] pointer-events-none">
        <TransmutationCircle />
      </div>

      <div className="relative">
        {/* Seal label */}
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-block w-1.5 h-1.5 rotate-45 bg-glow animate-sigil-breathe shrink-0" />
          <span className="text-[8px] font-mono text-foreground/40 tracking-widest">SEALED_BY_RUNES ᛟᛟᛟᛟᛟᛟ</span>
        </div>

        {/* Header */}
        <div className="flex justify-between items-start gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 shrink-0 border border-foreground/20 flex items-center justify-center bg-foreground/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/images/projects/anon.svg" alt="" className="w-6 h-6 opacity-60 animate-sigil-breathe" />
            </div>
            <h3 className="text-xl font-bold tracking-tighter glow-text">
              CIBI
            </h3>
          </div>
          <span className="text-[8px] font-mono border border-foreground/30 px-1.5 py-0.5 text-foreground/40 shrink-0">
            SEALED
          </span>
        </div>

        {/* Redacted description */}
        <div className="space-y-1.5 mb-4 text-sm font-mono text-foreground/20 select-none leading-relaxed">
          <div>██████████ ████████ ██████</div>
          <div>████ ████████ █████ ████</div>
          <div>███ ██████████ ████ ██</div>
        </div>

        {/* Status fields */}
        <div className="space-y-1 text-[10px] font-mono mb-4">
          <div className="flex gap-3">
            <span className="text-foreground/30 w-14 shrink-0">STATUS</span>
            <span className="text-foreground/90 animate-sigil-breathe">▶ INCOMING</span>
          </div>
          <div className="flex gap-3">
            <span className="text-foreground/30 w-14 shrink-0">ETA</span>
            <span className="text-foreground/60">MAR_2026</span>
          </div>
        </div>

        {/* Unsealing progress bar */}
        <div className="space-y-1">
          <div className="text-[8px] font-mono text-foreground/25 tracking-widest">UNSEALING...</div>
          <div className="h-px bg-foreground/10 relative overflow-hidden">
            <div className="absolute inset-y-0 left-0 bg-glow/70 animate-pulse" style={{ width: '67%' }} />
          </div>
        </div>
      </div>
    </motion.div>
    {burstId > 0 && <ArmigerBurst castId={burstId} />}
    </div>
  );
}

// ─── Experience ───────────────────────────────────────────────────────────────
function CompanyLogo({ exp }: { exp: Experience }) {
  return (
    <div
      className={`w-9 h-9 shrink-0 overflow-hidden border border-foreground/20 flex items-center justify-center ${
        exp.logo && exp.logoBackdrop === 'light' ? 'bg-white' : 'bg-foreground/5'
      }`}
    >
      {exp.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={exp.logo}
          alt=""
          className="w-full h-full object-contain p-1 grayscale group-hover:grayscale-0 transition-[filter]"
        />
      ) : (
        <span className="text-[11px] font-bold font-mono tracking-tighter text-foreground/70">{exp.monogram}</span>
      )}
    </div>
  );
}

/** Metric tiles + stack tags. Shown inline on mobile and inside the panel on desktop. */
function ExpDetails({ exp }: { exp: Experience }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {exp.metrics.map((m) => (
          <div key={m.label} className="border border-foreground/15 px-3 py-2">
            <div className="text-lg font-bold tracking-tighter leading-none">{m.value}</div>
            <div className="text-[8px] font-mono tracking-widest text-foreground/40 mt-1">{m.label}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {exp.stack.map((t) => (
          <span key={t} className="text-[10px] px-2 py-1 border border-foreground/20 font-mono uppercase">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Screenshots for a role. Until images are added, dev builds show a placeholder slot (production shows nothing). */
function ExpImages({ exp }: { exp: Experience }) {
  if (exp.images?.length) {
    return (
      <div className="space-y-3">
        {exp.images.map((src) => (
          <div key={src} className="border border-foreground/20 p-1">
            {/* max-h keeps a tall portrait photo from pushing the sticky panel off-screen; landscape photos are unaffected */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="w-full h-auto max-h-64 object-cover object-[50%_70%] grayscale hover:grayscale-0 transition-[filter]" />
          </div>
        ))}
      </div>
    );
  }
  if (process.env.NODE_ENV === 'production') return null;
  return (
    <div className="relative aspect-video border border-dashed border-foreground/25 flex items-center justify-center overflow-hidden">
      <span className="text-[9px] font-mono tracking-widest text-foreground/30">NO_SIGNAL // ADD IMAGES</span>
    </div>
  );
}

/** FF-menu-style detail window that follows the selected role (desktop only). */
function ExperiencePanel({ exp }: { exp: Experience }) {
  return (
    <motion.div
      key={exp.company}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="ff-window p-5 space-y-4"
    >
      <div className="flex items-center gap-3">
        <CompanyLogo exp={exp} />
        <div className="min-w-0">
          <div className="text-[8px] font-mono tracking-widest text-foreground/40">▶ SELECTED_LOG</div>
          <h4 className="text-base font-bold tracking-tight truncate"><Manifest text={exp.company} mode="ignite" /></h4>
        </div>
      </div>
      <p className="text-sm text-foreground/85 leading-relaxed">{exp.summary}</p>
      <ExpDetails exp={exp} />
      <ExpImages exp={exp} />
    </motion.div>
  );
}

function ExperienceRow({ exp, i, hoveredExp, setHoveredExp, selected, onSelect }: {
  exp: Experience;
  i: number;
  hoveredExp: number | null;
  setHoveredExp: (i: number | null) => void;
  selected: boolean;
  onSelect: (i: number) => void;
}) {
  const isActive = hoveredExp === i;
  // hovering sends a wave of light across the company and role; the words stay readable
  const wave: ManifestMode = isActive ? 'glint' : 'idle';

  return (
    <div
      tabIndex={0}
      onMouseEnter={() => { setHoveredExp(i); onSelect(i); }}
      onMouseLeave={() => setHoveredExp(null)}
      onFocus={() => onSelect(i)}
      className={`group relative pl-8 border-l transition-all duration-300 outline-none focus-visible:ring-1 focus-visible:ring-foreground/40 ${
        isActive
          ? 'exp-active'
          : hoveredExp !== null
            ? 'exp-dimmed border-foreground/20'
            : 'border-foreground/20'
      }`}
      style={{ opacity: hoveredExp !== null && !isActive ? 0.4 : 1 }}
    >
      <div className="absolute -left-[5px] top-0 w-[9px] h-[9px] rotate-45 bg-foreground group-hover:bg-glow transition-colors" />
      {/* The sword marks the role shown in the detail panel */}
      {selected && (
        <span aria-hidden="true" className="absolute left-0.5 top-[15px]">
          <SwordCursor className="w-6 h-[7.5px]" />
        </span>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <CompanyLogo exp={exp} />
          <h4 className="text-xl font-bold tracking-tight"><Manifest text={exp.company} mode={wave} /></h4>
        </div>
        <span className="text-xs font-mono bg-foreground/5 px-2 py-1 self-start sm:self-auto">{exp.period}</span>
      </div>
      {/* The hovered role reads at full strength; the rest sit a little softer (but still readable: no hover on phones). */}
      <p className={`text-sm font-bold mb-4 transition-colors duration-300 ${isActive ? 'text-foreground/90' : 'text-foreground/70'}`}>
        <Manifest text={exp.role} mode={wave} />
        <span className={`font-normal transition-colors duration-300 ${isActive ? 'text-foreground/70' : 'text-foreground/50'}`}> · {exp.location}</span>
      </p>
      <ul className="space-y-2">
        {exp.bullets.map((b, j) => (
          <li key={j} className={`flex gap-3 text-sm leading-relaxed transition-colors duration-300 ${isActive ? 'text-foreground' : 'text-foreground/80'}`}>
            <span className={`select-none mt-0.5 shrink-0 transition-colors duration-300 ${isActive ? 'text-glow' : 'text-foreground/35'}`}>▸</span>
            <span>{b}</span>
          </li>
        ))}
      </ul>
      {/* No hover on touch screens, so the details sit inline on mobile */}
      <div className="md:hidden mt-4">
        <ExpDetails exp={exp} />
      </div>
    </div>
  );
}

// ─── Portfolio ────────────────────────────────────────────────────────────────
export default function Portfolio() {
  const [hoveredExp, setHoveredExp] = useState<number | null>(null);
  const [selectedExp, setSelectedExp] = useState(0);
  const [castId, setCastId] = useState(0); // bumps each time the circle "casts"

  const lastCastRef = useRef(-Infinity); // when the circle last cast, so hovering can't spam it

  // Every so often the circle casts: rings of light, crystal shards, and the Royal Arms
  // swirl around the portrait before launching away.
  useEffect(() => {
    let castTimer: ReturnType<typeof setTimeout>;
    const cast = () => {
      const sinceLast = performance.now() - lastCastRef.current;
      if (sinceLast < 6000) {
        // a summon (e.g. from hovering) is still playing — let it finish
        castTimer = setTimeout(cast, 6500 - sinceLast);
        return;
      }
      lastCastRef.current = performance.now();
      setCastId((c) => c + 1);
      castTimer = setTimeout(cast, 10000 + Math.random() * 5000);
    };
    castTimer = setTimeout(cast, 3500 + Math.random() * 2000);
    return () => clearTimeout(castTimer);
  }, []);

  return (
    <main className="min-h-screen pb-20 overflow-x-clip">

      {/* ── About ──────────────────────────────────────────────────────────── */}
      <section id="about" className="max-w-7xl mx-auto px-4 py-24 md:py-32 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-6"
        >
          <div className="space-y-3">
            {/* Static label — about section is the landing view, no scroll trigger needed */}
            <h2 className="text-sm font-mono text-foreground/50 uppercase tracking-[0.3em]">
              {"// Computer Vision / AI Software Engineer"}
            </h2>
            <AnimatedName />
            <div aria-hidden="true" className="h-px w-full max-w-md bg-gradient-to-r from-foreground/70 via-glow/50 to-transparent" />
          </div>

          <DialogueBox speaker="JOSHUA" blocks={ABOUT_BLOCKS} className="max-w-lg" />

          <div className="flex flex-wrap gap-y-3 gap-x-2 sm:gap-x-4 items-center">
            <SigilBorder>
              <a
                href="/assets/docs/resume.pdf"
                download="Joshua_Soteras_Resume.pdf"
                className="px-4 py-2.5 text-xs tracking-[0.15em] whitespace-nowrap sm:px-6 sm:py-3 sm:text-sm sm:tracking-widest bg-foreground text-background font-bold hover:scale-105 transition-transform active:scale-95 inline-block"
              >
                DOWNLOAD RESUME
              </a>
            </SigilBorder>
            <div className="flex items-center gap-4 px-2 sm:gap-6 sm:px-4">
              <SigilBorder size="sm">
                <a href="https://github.com/Joshua-Soteras" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="block p-1">
                  <GitHubIcon className="w-5 h-5 icon-glow" />
                </a>
              </SigilBorder>
              <SigilBorder size="sm">
                <a href="https://www.linkedin.com/in/joshua-soteras/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="block p-1">
                  <Linkedin className="w-5 h-5 icon-glow" />
                </a>
              </SigilBorder>
              <SigilBorder size="sm">
                <a href="mailto:soterasjoshua@gmail.com" aria-label="Email" className="block p-1">
                  <Mail className="w-5 h-5 icon-glow" />
                </a>
              </SigilBorder>
            </div>
          </div>
        </motion.div>

        {/* The portrait, held inside a transmutation circle that casts every few seconds */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative max-w-md mx-auto w-full"
          // hovering the portrait calls the Royal Arms (not more than once every ~6s)
          onMouseEnter={() => {
            const now = performance.now();
            if (now - lastCastRef.current < 6000) return;
            lastCastRef.current = now;
            setCastId((c) => c + 1);
            playSfx('cast');
          }}
        >
          {/* The moon hangs above the circle, like it does over the title in the game */}
          <MoonDisc interactive className="hidden md:block absolute -top-36 left-1/2 -translate-x-1/2 w-[110px] h-[110px]" />
          <TransmutationCircle castId={castId} armiger>
            <div className="relative w-full h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/images/profile.png"
                alt="Joshua Soteras"
                className="absolute inset-0 w-full h-full object-cover object-center"
                style={{ filter: 'grayscale(0.7) contrast(1.05) brightness(0.95)' }}
              />
              {/* cool moonlight tint toward the rim */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(circle, transparent 45%, color-mix(in srgb, var(--arcane) 40%, transparent) 100%)', mixBlendMode: 'soft-light' }}
              />
              {/* the flash of a cast */}
              {castId > 0 && (
                <div
                  key={castId}
                  className="animate-cast-flash absolute inset-0 pointer-events-none"
                  style={{ background: 'radial-gradient(circle, rgb(255 255 255 / 0.95), color-mix(in srgb, var(--glow) 60%, transparent) 60%, transparent 85%)' }}
                />
              )}
            </div>
          </TransmutationCircle>
        </motion.div>
      </section>

      {/* ── Projects ───────────────────────────────────────────────────────── */}
      <section id="projects" className="max-w-7xl mx-auto px-4 py-24 border-t border-foreground/5">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div className="space-y-2">
            <Incantation as="h2" className="text-sm font-mono text-foreground/50 uppercase tracking-[0.3em]">
              {"// QUEST_LOG"}
            </Incantation>
            <Incantation as="h3" className="text-xl sm:text-2xl md:text-4xl font-display font-bold tracking-[0.08em] whitespace-nowrap overflow-x-clip">PROJECTS</Incantation>
          </div>
          <Incantation as="p" className="text-xs font-mono text-foreground/40 max-w-xs">A collection of experimental builds and production-ready systems.</Incantation>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p, i) => (
            <SigilBorder key={i} size="sm" className="block">
              <ProjectCard {...p} index={i} />
            </SigilBorder>
          ))}
          <VictusCard index={projects.length} />
        </div>
      </section>

      {/* ── Experience ─────────────────────────────────────────────────────── */}
      <section id="experience" className="max-w-7xl mx-auto px-4 py-24 border-t border-foreground/5">
        <div className="grid md:grid-cols-3 gap-12">
          <div className="space-y-8 md:sticky md:top-24 md:self-start">
            <div className="space-y-2">
              <Incantation as="h2" className="text-sm font-mono text-foreground/50 uppercase tracking-[0.3em]">
                {"// CAMPAIGN_LOG"}
              </Incantation>
              <Incantation as="h3" className="text-xl sm:text-2xl md:text-4xl font-display font-bold tracking-[0.08em] whitespace-nowrap overflow-x-clip">EXPERIENCE</Incantation>
            </div>
            <div className="hidden md:block">
              <ExperiencePanel exp={experiences[selectedExp]} />
            </div>
          </div>
          <div className="md:col-span-2 space-y-12">
            {experiences.map((exp, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                <ExperienceRow exp={exp} i={i} hoveredExp={hoveredExp} setHoveredExp={setHoveredExp} selected={selectedExp === i} onSelect={setSelectedExp} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Skills (the Ascension Grid) ─────────────────────────────────────── */}
      <Skills />
    </main>
  );
}
