'use client';

import { motion } from 'motion/react';
import { ExternalLink, Linkedin, Mail } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import GitHubIcon from './GitHubIcon';
import Incantation from './Incantation';
import SigilBorder from './SigilBorder';
import TransmutationCircle from './TransmutationCircle';
import SwordCursor from './SwordCursor';
import { ArmigerBurst } from './Armiger';
import { prefersReducedMotion } from '@/lib/armiger';
import { MoonDisc } from './NightSky';
import { resolveText } from '@/lib/runes';

// ─── Incantation timing ──────────────────────────────────────────────────────
const PHRASES = [
  { l1: 'JOSHUA JOAL', l2: 'SOTERAS'      },
  { l1: 'KING OF',     l2: 'ADAPTABILITY' },
] as const;

const HOLD_MS        = 3500; // time each phrase is visible
const RESOLVE_FRAMES = 16;   // frames for runes to resolve into text
const FRAME_MS       = 40;   // ms per frame (~640ms total)

/** Cycles through phrases; each change resolves out of runes into the new text. */
function useCyclingLabel(phrases: readonly string[]): string {
  const [label, setLabel] = useState<string>(phrases[0]);
  const idx = useRef(0);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let iv: ReturnType<typeof setInterval>;

    const cycle = () => {
      idx.current = (idx.current + 1) % phrases.length;
      const target = phrases[idx.current];
      let frame = 0;
      iv = setInterval(() => {
        frame++;
        if (frame < RESOLVE_FRAMES) {
          setLabel(resolveText(target, frame / RESOLVE_FRAMES));
        } else {
          clearInterval(iv);
          setLabel(target);
          timeout = setTimeout(cycle, 5000 + Math.random() * 3000);
        }
      }, FRAME_MS);
    };

    timeout = setTimeout(cycle, 4000 + Math.random() * 2000);
    return () => { clearTimeout(timeout); clearInterval(iv); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return label;
}

/** While `active`, `target` resolves out of runes; otherwise it just reads as `target`. */
function useResolve(target: string, active: boolean) {
  const [text, setText] = useState(target);
  useEffect(() => {
    if (!active) { setText(target); return; }
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      if (frame >= RESOLVE_FRAMES) { clearInterval(id); setText(target); }
      else setText(resolveText(target, frame / RESOLVE_FRAMES));
    }, FRAME_MS);
    return () => clearInterval(id);
  }, [active, target]);
  return text;
}

// ─── AnimatedName ─────────────────────────────────────────────────────────────
function AnimatedName() {
  const [l1, setL1] = useState<string>(PHRASES[0].l1);
  const [l2, setL2] = useState<string>(PHRASES[0].l2);

  useEffect(() => {
    let holdId: ReturnType<typeof setTimeout>  | null = null;
    let ivId:   ReturnType<typeof setInterval> | null = null;
    let currentIdx = 0;

    const runCycle = () => {
      const nextIdx = (currentIdx + 1) % PHRASES.length;

      holdId = setTimeout(() => {
        let frame = 0;
        ivId = setInterval(() => {
          frame++;
          const progress = Math.min(frame / RESOLVE_FRAMES, 1);
          setL1(resolveText(PHRASES[nextIdx].l1, progress));
          setL2(resolveText(PHRASES[nextIdx].l2, progress));
          if (frame >= RESOLVE_FRAMES) {
            clearInterval(ivId!);
            ivId = null;
            currentIdx = nextIdx;
            runCycle();
          }
        }, FRAME_MS);
      }, HOLD_MS);
    };

    runCycle();

    return () => {
      if (holdId) clearTimeout(holdId);
      if (ivId)   clearInterval(ivId);
    };
  }, []);

  return (
    <h1 className="font-display text-3xl sm:text-5xl md:text-4xl lg:text-5xl xl:text-6xl font-bold tracking-[0.06em] overflow-hidden whitespace-nowrap leading-[1.1]">
      {l1 || ' '}
      <br />
      {l2 || ' '}
    </h1>
  );
}

// ─── Click → Armiger ──────────────────────────────────────────────────────────
// Clicking a project calls the Royal Arms around its card. For links, the new tab opens once
// the arms have arrived (otherwise the new tab would steal focus before you saw anything).
// Raise or lower this to taste. Keep it under ~1s so Safari still treats the open as a click.
const OPEN_DELAY_MS = 800;

function useCardBurst() {
  const [burstId, setBurstId] = useState(0);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (openTimer.current) clearTimeout(openTimer.current);
  }, []);

  const play = () => setBurstId((b) => b + 1);

  /** Play the burst, then open `href` in a new tab. Ignored while an open is already pending. */
  const playAndOpen = (href: string) => {
    if (openTimer.current) return;
    play();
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
  const [linkText, setLinkText] = useState<string>('');
  const [tapped, setTapped] = useState(false);
  const wasTouchRef = useRef(false);
  const aRef = useRef<HTMLAnchorElement>(null);
  const { burstId, play, playAndOpen } = useCardBurst();

  useEffect(() => {
    if (!href || !isHovered) {
      setLinkText('');
      return;
    }
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      if (frame >= RESOLVE_FRAMES) {
        clearInterval(id);
        setLinkText(OPEN_LINK_TARGET);
      } else {
        setLinkText(resolveText(OPEN_LINK_TARGET, frame / RESOLVE_FRAMES));
      }
    }, FRAME_MS);
    return () => clearInterval(id);
  }, [isHovered, href]);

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
            {linkText && (
              <div className="text-[10px] font-mono tracking-widest font-bold text-foreground glow-text">
                {linkText}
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
type Experience = {
  company: string;
  role: string;
  location: string;
  period: string;
  bullets: string[];
  /** Text shown in the logo tile until a logo file is provided. */
  monogram: string;
  /** Optional logo, e.g. '/assets/images/companies/leidos.svg' (put the file in public/). */
  logo?: string;
  /** Short plain-language summary for the hover panel. */
  summary: string;
  metrics: { value: string; label: string }[];
  stack: string[];
  /** Optional screenshots/photos for the hover panel, e.g. '/assets/images/experience/aery-1.png'. */
  images?: string[];
};

function CompanyLogo({ exp }: { exp: Experience }) {
  return (
    <div className="w-9 h-9 shrink-0 overflow-hidden border border-foreground/20 bg-foreground/5 flex items-center justify-center">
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="w-full h-auto grayscale hover:grayscale-0 transition-[filter]" />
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
  const title = useResolve(exp.company, true);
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
          <h4 className="text-base font-bold tracking-tight truncate">{title}</h4>
        </div>
      </div>
      <p className="text-sm text-foreground/70 leading-relaxed">{exp.summary}</p>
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
  const companyText = useResolve(exp.company, isActive);
  const roleText    = useResolve(exp.role,    isActive);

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
          <h4 className="text-xl font-bold tracking-tight">{companyText}</h4>
        </div>
        <span className="text-xs font-mono bg-foreground/5 px-2 py-1 self-start sm:self-auto">{exp.period}</span>
      </div>
      <p className="text-sm font-bold text-foreground/60 mb-4">
        {roleText}
        <span className="font-normal text-foreground/40"> · {exp.location}</span>
      </p>
      <ul className="space-y-2">
        {exp.bullets.map((b, j) => (
          <li key={j} className="flex gap-3 text-sm text-foreground/70 leading-relaxed">
            <span className="text-foreground/30 select-none mt-0.5 shrink-0">▸</span>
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
  const projects = [
    {
      title: "VISIO_MEMORIA",
      desc: "A real-time facial recognition pipeline combining YOLOv8-Face detection with DINOv3 ViT-B/16 embeddings, running locally on Apple Silicon with a planned FAISS + SQLite identity database.",
      tags: ["Python", "PyTorch", "YOLOv8", "DINOv3", "RAG"],
      image: "/assets/images/projects/vm_cropped.png",
      href: "https://github.com/Joshua-Soteras/Visio_Memoria",
    },
    {
      title: "END-TO-END DIFFERENTIABLE 3D RECONSTRUCTION",
      desc: "Building a unified, end-to-end differentiable pipeline that addresses current constraints in Structure from Motion (SfM) for more robust, context-aware 3D spatial models.",
      tags: ["Python", "PyTorch", "COLMAP", "DINOv3"],
      image: "/assets/images/projects/thesis-logo.png",
    },
    {
      title: "AGENT-BAY",
      desc: "An intelligent e-commerce platform using Google ADK's Agent-to-Agent protocol to automatically create, manage, and negotiate product listings across eBay and Etsy with AI-powered pricing strategies.",
      tags: ["Google ADK", "Python", "React", "FastAPI"],
      image: "/assets/images/projects/agentbay-logo.png",
      href: "https://github.com/sskarz/AgentBay",
    },
    {
      title: "CONSTELLATION TRACKER",
      desc: "A web app that turns daily habits into constellations in the night sky. Each completed day lights up a star — connect them all to complete the constellation. 3rd place at FullyHacks 2025.",
      tags: ["React", "OpenAI", "Cerebras"],
      image: "/assets/images/projects/constellation-tracker.png",
      href: "https://github.com/sskarz/constellation-tracker",
    },
    {
      title: "SIGHT",
      desc: "A React web app for the visually impaired featuring YOLOv5 object detection with 92% accuracy across 80 object classes and sub-200ms inference time for real-time awareness.",
      tags: ["YOLOv5", "JavaScript", "React", "Node.js"],
      image: "/assets/images/projects/sightIcon.svg",
      href: "https://github.com/jasonly027/Sight",
    },
  ];

  const projectsLabel    = useCyclingLabel(['PROJECTS', 'VĪSIŌ_CREĀTŌRIS'] as const);
  const experienceLabel  = useCyclingLabel(['EXPERIENCE', 'EXPERIENTIA'] as const);
  const projectsSubLabel = useCyclingLabel(['A collection of experimental builds and production-ready systems.', 'Fabricae experimentales et systemata parata.'] as const);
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
        // a summon (hover or terminal) is still playing — let it finish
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

  // The terminal's `cast` command wakes the circle too
  useEffect(() => {
    const onCast = () => {
      lastCastRef.current = performance.now();
      setCastId((c) => c + 1);
    };
    window.addEventListener('soteras:cast', onCast);
    return () => window.removeEventListener('soteras:cast', onCast);
  }, []);

  const experiences: Experience[] = [
    {
      company: "LEIDOS_QTC_MGMT",
      role: "Software Engineer Intern",
      location: "Los Angeles, CA",
      period: "AUG 2024 — MAY 2025",
      monogram: "LQ",
      summary: "Part of a 10+ person team building survey-analytics tooling: a KPI dashboard, a RESTful ingestion pipeline on ASP.NET Core and Azure, and an LLM-based sentiment model that automated manual review.",
      metrics: [
        { value: "6h → 2.4h", label: "WEEKLY DATA ANALYSIS" },
        { value: "75% → 95%", label: "SENTIMENT ACCURACY" },
      ],
      stack: ["ASP.NET Core", "Azure", "REST API", "CI/CD", "LLM"],
      bullets: [
        "Collaborated cross-functionally with a 10+ person team developing a KPI dashboard that cut weekly data analysis time from 6 to 2.4 hours, boosting team efficiency by 40%.",
        "Engineered a RESTful data processing pipeline in ASP .NET Core + Azure Services to automate survey ingestion and dashboard analytics, with CI/CD practices.",
        "Optimized a Sentiment Analysis model's accuracy from 75% to 95% using a trained LLM, automating manual review and enabling faster responses to critical feedback.",
      ],
    },
    {
      company: "AERY_LLC",
      role: "Software Engineer",
      location: "Los Angeles, CA",
      period: "JAN 2025 — JUN 2025",
      monogram: "AE",
      summary: "Shipped a cross-platform email client with a swipe-card UI where summarizing, categorizing and smart replies run on-device. Tuned model and memory trade-offs with ExecuTorch and secured sessions with OAuth 2.0 + JWT.",
      metrics: [
        { value: "3x", label: "ON-DEVICE INFERENCE SPEED" },
        { value: "100+", label: "TESTFLIGHT USERS" },
      ],
      stack: ["React Native", "ExecuTorch", "On-device LLMs", "OAuth 2.0", "JWT"],
      bullets: [
        "Launched a cross-platform React Native email client with a swipe-card UI and on-device LLMs for summarize/categorize/smart-reply; shipped to 100+ TestFlight users.",
        "Achieved 3x on-device inference speed by embedding ExecuTorch and tuning model/memory trade-offs, enabling minimal latency for real-time AI-powered features.",
        "Implemented OAuth 2.0 + JWT with secure keystore token storage for robust auth/session management.",
      ],
    },
    {
      company: "CSULA",
      role: "Computer Science Teaching Associate",
      location: "Los Angeles, CA",
      period: "AUG 2025 — PRESENT",
      monogram: "CS",
      summary: "Teaching associate for Data Structures, Algorithms and OOP: targeted technical instruction plus weekly lab facilitation.",
      metrics: [
        { value: "60+", label: "STUDENTS MENTORED" },
        { value: "+15%", label: "AVG TEST SCORES" },
      ],
      stack: ["Java", "C++", "Python", "Data Structures", "Algorithms", "OOP"],
      bullets: [
        "Mentored 60+ students in Data Structures, Algorithms (DSA), and OOP (Java/C++/Python), driving a 15% increase in average test scores through targeted technical instruction and weekly lab facilitation.",
      ],
    },
  ];

  return (
    <main className="min-h-screen pb-20 overflow-x-clip">

      {/* ── About ──────────────────────────────────────────────────────────── */}
      <section id="about" className="max-w-7xl mx-auto px-4 py-24 md:py-32 grid md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-6"
        >
          <div className="space-y-3">
            {/* Static label — about section is the landing view, no scroll trigger needed */}
            <h2 className="text-sm font-mono text-foreground/50 uppercase tracking-[0.3em]">
              {"// Computer Vision / Software Engineer"}
            </h2>
            <AnimatedName />
            <div aria-hidden="true" className="h-px w-full max-w-md bg-gradient-to-r from-foreground/70 via-glow/50 to-transparent" />
          </div>

          <div className="max-w-md space-y-4">
            <p className="text-lg text-foreground/80 leading-relaxed">
              Specializing in the intersection of{' '}
              <span className="font-bold">Spatial Intelligence</span> and{' '}
              <span className="font-bold">Scalable Engineering.</span>
            </p>
            <ul className="space-y-3 text-sm text-foreground/70 leading-relaxed">
              <li className="flex gap-3">
                <span className="text-glow/70 select-none mt-0.5">◆</span>
                <span>
                  <span className="font-bold text-foreground">3D Computer Vision</span>
                  {' — '}Expertise in 3D Reconstruction, Image Processing, and spatial data.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-glow/70 select-none mt-0.5">◆</span>
                <span>
                  <span className="font-bold text-foreground">Edge &amp; On-Device ML</span>
                  {' — '}Optimizing high-performance AI models for local execution.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-glow/70 select-none mt-0.5">◆</span>
                <span>
                  <span className="font-bold text-foreground">Full-Stack &amp; Cloud</span>
                  {' — '}Architecting end-to-end AI applications on modern cloud infrastructure.
                </span>
              </li>
            </ul>
          </div>

          <div className="flex gap-4 items-center">
            <SigilBorder>
              <a
                href="/assets/docs/resume.pdf"
                download="Joshua_Soteras_Resume.pdf"
                className="px-6 py-3 bg-foreground text-background font-bold text-sm tracking-widest hover:scale-105 transition-transform active:scale-95 inline-block"
              >
                DOWNLOAD RESUME
              </a>
            </SigilBorder>
            <div className="flex items-center gap-6 px-4">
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
          }}
        >
          {/* The moon hangs above the circle, like it does over the title in the game */}
          <MoonDisc className="hidden md:block absolute -top-36 left-1/2 -translate-x-1/2 w-[110px] h-[110px]" />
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
            <h3 className="text-xl sm:text-2xl md:text-4xl font-display font-bold tracking-[0.08em] whitespace-nowrap overflow-hidden">{projectsLabel}</h3>
          </div>
          <p className="text-xs font-mono text-foreground/40 max-w-xs">{projectsSubLabel}</p>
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
              <h3 className="text-xl sm:text-2xl md:text-4xl font-display font-bold tracking-[0.08em] whitespace-nowrap overflow-hidden">{experienceLabel}</h3>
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
    </main>
  );
}
