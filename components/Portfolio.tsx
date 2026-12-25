'use client';

import { motion } from 'motion/react';
import { ExternalLink, Linkedin, Mail } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import GitHubIcon from './GitHubIcon';
import SectionHeading from './SectionHeading';
import Manifest, { igniteDuration, igniteStep, type ManifestMode } from './Manifest';
import SigilBorder from './SigilBorder';
import { WeaponMount, WindowCorners } from './ArmsWindow';
import TransmutationCircle from './TransmutationCircle';
import TargetPortrait, { SeerBackdrop } from './TargetPortrait';
import SwordCursor from './SwordCursor';
import { ArmigerBurst } from './Armiger';
import { prefersReducedMotion } from '@/lib/armiger';
import { useOffscreenPause } from '@/lib/perf';
import { MoonDisc } from './Moon';
import dynamic from 'next/dynamic';
import { play as playSfx } from '@/lib/sfx';
import { PROJECTS as projects, EXPERIENCES as experiences, CONTACT_LINKS, type Experience } from '@/lib/data';
import { experienceId, projectId, SEALED_PROJECT } from '@/lib/armTargets';
import { retryImport } from '@/lib/retryImport';
import ChunkBoundary, { ReloadButton } from './ChunkBoundary';

// The skills grid is a chunk of its own: it is fetched while the intro plays (see app/page.tsx), not with
// the first page of code. Until it arrives the section's place (and its #skills anchor) is already held.
const Skills = dynamic(() => retryImport(() => import('./Skills')), {
  ssr: false,
  loading: () => <section id="skills" aria-hidden="true" className="min-h-screen" />,
});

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
    <h1 className="font-title text-[clamp(2.25rem,11vw,3rem)] sm:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl tracking-[0.06em] overflow-x-clip whitespace-nowrap leading-[1.15]">
      <Manifest key={`${idx}-1`} text={phrase.l1} mode={mode} sweep delayMs={lead} className="inline-block" />{' '}
      <br />
      <Manifest key={`${idx}-2`} text={phrase.l2} mode={mode} sweep delayMs={secondAt} className="inline-block" />
    </h1>
  );
}

// The About text: one line, then three things I do.
const ABOUT_POINTS = [
  { title: '3D Computer Vision', text: 'Expertise in 3D Reconstruction, Image Processing, and spatial data.' },
  { title: 'Edge & On-Device ML', text: 'Optimizing high-performance AI models for local execution.' },
  { title: 'Full-Stack & Cloud', text: 'Architecting end-to-end AI applications on modern cloud infrastructure.' },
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
      className="group arms-window relative p-7 cursor-pointer overflow-hidden h-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="card-glow absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity" />
      <WindowCorners />

      <div className="@container relative z-10 space-y-4">
        <div className="flex justify-between items-start gap-2">
          {/* narrow cards put the title under its emblem, so long words never break in two */}
          <div className="flex flex-col items-start @min-[18.5rem]:flex-row @min-[18.5rem]:items-center gap-3 min-w-0">
            {image && (
              <WeaponMount className="-ml-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="" width={192} height={192} loading="lazy" decoding="async" className="w-full h-full object-cover" />
              </WeaponMount>
            )}
            <h3 className="min-w-0 break-words font-title text-2xl sm:text-3xl leading-tight tracking-[0.07em] transition-[text-shadow] group-hover:glow-text">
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
            // touch, second tap: let the browser open the link itself. A window.open fired from a timer after
            // the tap can be blocked on iOS Safari and in in-app browsers (Instagram, LinkedIn…), which left
            // visitors watching the arms with nothing opening.
            if (!prefersReducedMotion()) play();
            return;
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

// ─── SealedCard (the sealed scroll: the next project, HEXMOIRE) ───────────────
function SealedCard({ index }: { index: number }) {
  const { burstId, play } = useCardBurst();
  return (
    <div id={projectId(SEALED_PROJECT)} className="relative h-full scroll-mt-28" onClick={play}>
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      className="group arms-window animate-arcane-border relative p-7 overflow-hidden h-full cursor-default"
    >
      <WindowCorners />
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
          <div className="flex items-center gap-3">
            <WeaponMount className="-ml-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/images/projects/anon.svg" alt="" loading="lazy" decoding="async" className="w-full h-full p-1 invert opacity-70" />
            </WeaponMount>
            <h3 className="font-title text-2xl sm:text-3xl leading-tight tracking-[0.07em] glow-text">
              HEXMOIRE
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
            <span className="text-foreground/60">TBD</span>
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
export function CompanyLogo({ exp, size = 72 }: { exp: Experience; size?: number }) {
  const plate = exp.logo && exp.logoBackdrop === 'light';
  // a full-bleed tile fills the round mount edge to edge; every other logo sits centred inside it
  const fill = exp.logoFit === 'fill';
  return (
    <WeaponMount size={size} className="-ml-1.5">
      <span className={`flex h-full w-full items-center justify-center ${plate ? 'bg-white' : ''}`}>
        {exp.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={exp.logo}
            alt=""
            loading="lazy"
            decoding="async"
            className={`${fill ? 'h-full w-full object-cover' : 'h-[28px] w-[28px] object-contain'} grayscale group-hover:grayscale-0 transition-[filter]`}
          />
        ) : (
          <span className="text-[11px] font-bold font-mono tracking-tighter text-foreground/80">{exp.monogram}</span>
        )}
      </span>
    </WeaponMount>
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
            <img src={src} alt="" loading="lazy" decoding="async" className="w-full h-auto max-h-36 object-cover object-[50%_70%] grayscale hover:grayscale-0 transition-[filter]" />
          </div>
        ))}
      </div>
    );
  }
  if (process.env.NODE_ENV === 'production') return null;
  return (
    <div className="relative aspect-video border border-dashed border-foreground/25 flex items-center justify-center overflow-hidden">
      <span className="text-[9px] font-mono tracking-widest text-foreground/30">NO SIGNAL — ADD IMAGES</span>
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
      // the frame (border and corner flourishes) stays put; only the inside scrolls when the panel is taller than the window
      className="group arms-window exp-panel relative flex flex-col max-h-[calc(100dvh-16rem)]"
    >
      <WindowCorners />
      <div className="min-h-0 overflow-y-auto no-scrollbar p-6 space-y-4">
      {/* the name drops under the mount when the column is too narrow to hold both */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <CompanyLogo exp={exp} />
        <div className="min-w-0 flex-1 basis-36">
          <div className="text-[8px] font-mono tracking-widest text-foreground/40">▶ SELECTED LOG</div>
          <h4 className="font-title text-2xl leading-tight tracking-[0.06em]"><Manifest text={exp.company} mode="ignite" /></h4>
        </div>
      </div>
      {/* the photo comes first, so it is always in view; anything below that does not fit scrolls inside the panel */}
      <ExpImages exp={exp} />
      <p className="text-sm text-foreground/85 leading-relaxed">{exp.summary}</p>
      <ExpDetails exp={exp} />
      </div>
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
      id={experienceId(exp.company)}
      tabIndex={0}
      onMouseEnter={() => { setHoveredExp(i); onSelect(i); }}
      onMouseLeave={() => setHoveredExp(null)}
      onFocus={() => onSelect(i)}
      className={`group relative scroll-mt-28 pl-5 sm:pl-8 border-l transition-all duration-300 outline-none focus-visible:ring-1 focus-visible:ring-foreground/40 ${
        isActive
          ? 'exp-active'
          : hoveredExp !== null
            ? 'exp-dimmed border-foreground/20'
            : 'border-foreground/20'
      }`}
      style={{ opacity: hoveredExp !== null && !isActive ? 0.55 : 1 }}
    >
      <div className="absolute -left-[5px] top-0 w-[9px] h-[9px] rotate-45 bg-foreground group-hover:bg-glow transition-colors" />
      {/* The sword marks the role shown in the detail panel */}
      {selected && (
        <span aria-hidden="true" className="absolute left-0.5 top-[15px]">
          <SwordCursor className="w-6 h-[7.5px]" />
        </span>
      )}
      {/* framed like a project card; only the role shown in the panel takes the light of the grid's target */}
      <div className={`arms-window relative p-6 sm:p-7${selected ? ' target-glow is-active' : ''}`}>
      <WindowCorners />
      <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-2 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <CompanyLogo exp={exp} />
          <h4 className="min-w-0 font-title text-2xl sm:text-3xl leading-tight tracking-[0.07em]"><Manifest text={exp.company} mode={wave} /></h4>
        </div>
        <span className="shrink-0 text-xs font-mono bg-foreground/5 px-2 py-1 self-start lg:self-auto">{exp.period}</span>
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
      {/* Below xl there is no side panel (and no hover on touch screens), so the details sit inline */}
      <div className="xl:hidden mt-4">
        <ExpDetails exp={exp} />
      </div>
      </div>
    </div>
  );
}

// ─── Sections ─────────────────────────────────────────────────────────────────
// The menu (components/MenuShell.tsx) shows one of these at a time, so each is its own export. Each one is mounted only
// while its entry is open: switching entries unmounts the last one, which keeps the number of live nodes and animations
// to one section's worth (docs/perf/README.md, rule 9).
const HERO_LINKS = [
  { label: 'GitHub', href: CONTACT_LINKS.github, Icon: GitHubIcon, external: true },
  { label: 'LinkedIn', href: CONTACT_LINKS.linkedin, Icon: Linkedin, external: true },
  { label: 'Email', href: CONTACT_LINKS.email, Icon: Mail, external: false },
];

/** The hero: the name, the About card, the resume and links, and the portrait with the Royal Arms circling it. */
export function Hero() {
  const ref = useOffscreenPause<HTMLElement>();
  return (
    // On a wide screen the hero fills the first window (less the title bar and the window's top padding) with its content
    // centred up and down, instead of hanging under a tall empty band. Two rows on the left (the name; the About box and
    // buttons), with the portrait spanning both and centred on the whole column, as before.
    <section
      ref={ref}
      id="about"
      className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-6 pt-14 lg:pt-0 lg:min-h-[calc(100dvh-7rem)] lg:content-center"
    >
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        className="space-y-3 min-w-0 lg:col-start-1 lg:row-start-1"
      >
        <h2 className="text-lg sm:text-2xl font-title text-foreground/60 tracking-[0.18em]">
          Computer Vision / AI Software Engineer
        </h2>
        <AnimatedName />
        <div aria-hidden="true" className="h-px w-full max-w-md bg-gradient-to-r from-foreground/70 via-glow/50 to-transparent" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        className="space-y-6 min-w-0 lg:col-start-1 lg:row-start-2"
      >
        {/* in the same framed card as the Experience and Projects cards; the words are there from the first frame, nothing types itself out */}
        <div className="arms-window relative max-w-lg p-7">
          <WindowCorners />
          <div className="space-y-4">
            <p className="text-lg text-foreground/80 leading-relaxed">
              Specializing in the intersection of <strong className="font-bold text-foreground">Spatial Intelligence</strong> and{' '}
              <strong className="font-bold text-foreground">Scalable Engineering.</strong>
            </p>
            <ul className="space-y-3 text-sm text-foreground/70 leading-relaxed">
              {ABOUT_POINTS.map((point) => (
                <li key={point.title} className="flex gap-3">
                  <span className="text-glow/70 select-none mt-0.5" aria-hidden="true">◆</span>
                  <span>
                    <strong className="font-bold text-foreground">{point.title}</strong> — {point.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-4 sm:gap-x-6">
          {/* a small arms window, lettered like the titles */}
          <a
            href={CONTACT_LINKS.resume}
            download="Joshua_Soteras_Resume.pdf"
            className="group arms-window arms-button relative inline-flex items-center whitespace-nowrap px-7 py-3 sm:px-9 font-title text-xl sm:text-2xl leading-none tracking-[0.18em] text-foreground hover:glow-text focus-visible:glow-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow/70 transition-transform active:scale-95"
          >
            <WindowCorners />
            Download Resume
          </a>
          {/* the links sit in weapon mounts, like the emblems on the project cards */}
          <div className="flex items-center gap-2 sm:gap-3">
            {HERO_LINKS.map(({ label, href, Icon, external }) => (
              <a
                key={label}
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                aria-label={label}
                className="group rounded-full focus-visible:outline-2 focus-visible:outline-glow/70 transition-transform active:scale-95"
              >
                <WeaponMount size={56}>
                  <Icon className="w-full h-full p-1.5 text-[#e8f1fb]" />
                </WeaponMount>
              </a>
            ))}
          </div>
        </div>
      </motion.div>

      {/* The portrait, targeted like a node of the Ascension Grid, with the Royal Arms circling it */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        // 2.5rem narrower than the column: the Royal Arms overhang the portrait box by about 5.5% a side, and the page clips
        // sideways overflow, so on a phone they would lose their tips at the screen edge
        className="relative max-w-md mx-auto w-[calc(100%-2.5rem)] mt-6 lg:mt-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center"
      >
        <SeerBackdrop />
        {/* The moon hangs above the portrait, like it does over the title in the game */}
        <MoonDisc interactive className="hidden lg:block absolute -top-[158px] left-1/2 -translate-x-1/2 w-[150px] h-[150px]" />
        <TargetPortrait>
          <div className="relative w-full h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/images/profile.webp"
              alt="Joshua Soteras"
              decoding="async"
              // the slight zoom hides a see-through strip down each side of the file
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.04]"
              style={{ filter: 'grayscale(0.7) contrast(1.05) brightness(0.95)' }}
            />
            {/* cool moonlight tint toward the rim */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'radial-gradient(circle, transparent 45%, color-mix(in srgb, var(--arcane) 40%, transparent) 100%)', mixBlendMode: 'soft-light' }}
            />
          </div>
        </TargetPortrait>
      </motion.div>
    </section>
  );
}

/** Experience: the role cards, with the detail window following the selected one (desktop). */
export function ExperienceSection() {
  const ref = useOffscreenPause<HTMLElement>();
  const [hoveredExp, setHoveredExp] = useState<number | null>(null);
  const [selectedExp, setSelectedExp] = useState(0);

  return (
    <section ref={ref} id="experience">
      {/* the heading runs across the top, so the detail window and the first card start on the same line */}
      <SectionHeading kicker="CAMPAIGN LOG" title="EXPERIENCE" />
      <div className="grid xl:grid-cols-3 gap-12">
        {/* sticky under the title bar, and never taller than the window, so its photo is always in view */}
        <div className="hidden xl:block xl:sticky xl:top-24 xl:self-start">
          <ExperiencePanel exp={experiences[selectedExp]} />
        </div>
        <div className="xl:col-span-2 space-y-8">
          {experiences.map((exp, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <ExperienceRow exp={exp} i={i} hoveredExp={hoveredExp} setHoveredExp={setHoveredExp} selected={selectedExp === i} onSelect={setSelectedExp} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Projects: the quest cards and the sealed scroll. */
export function ProjectsSection() {
  const ref = useOffscreenPause<HTMLElement>();
  return (
    <section ref={ref} id="projects">
      <SectionHeading kicker="QUEST LOG" title="PROJECTS" note="A collection of experimental builds and production-ready systems." />
      <div className="grid sm:grid-cols-2 2xl:grid-cols-3 gap-6">
        {projects.map((p, i) => (
          <SigilBorder key={i} id={projectId(p.title)} size="sm" corners={false} className="block scroll-mt-28">
            <ProjectCard {...p} index={i} />
          </SigilBorder>
        ))}
        <SealedCard index={projects.length} />
      </div>
    </section>
  );
}

/** Skills: the Ascension Grid, a chunk of its own. */
export function SkillsSection() {
  return (
    <ChunkBoundary
      fallback={
        <section id="skills" className="min-h-[24rem] flex flex-col items-center justify-center gap-6 text-center">
          <p className="text-sm text-foreground/60 max-w-sm">The skills grid did not load.</p>
          <ReloadButton />
        </section>
      }
    >
      <Skills />
    </ChunkBoundary>
  );
}
