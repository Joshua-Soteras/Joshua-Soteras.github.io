'use client';

/**
 * CAMPAIGN LOG (Experience): the party's ring gauges, each with its job's Royal Arm standing behind it.
 *
 * Choosing a member plays that arm's transition. Each one first singles out the job: its icon lifts out of the gauge
 * and pulses while the rest of the party fades.
 *
 * The Sword of the Father (Sony):
 *   open  the sword appears at the icon, the size of an orbiting arm; the other Royal Arms circle it, as they circle a
 *         project card when it is clicked, then spiral in and meld into it; it swells, rises above the icon turning point
 *         down and growing, and drops straight down through the icon (which falls apart in two halves) and off the screen; the job's card shows, and the
 *         sword crystallises out of gathering shards at its place beside the page, planted point down.
 *   back  it pulses where it stands, pulls out of the ground, turns and slashes away; the party fades back in.
 *
 * The Shield of the Just (Leidos) has its own:
 *   open  the Leidos icon lifts out of its gauge and hangs where it was; shards of crystal light rush in and the shield
 *         forms in front of it; arrows and spears fly at the icon from every side and glance off the shield's ward in
 *         sparks; then the shield winds back and bashes into the job's card; it settles upright beside the page.
 *   back  it pulses once where it stands, then pulls away from the card and leaves the way it came; the party fades back in.
 * The other arms (Bow, Sword of the Wise) use a plain slash until they get their own: the sword crosses the screen
 * corner to corner, the gauges split along the cut, and it flies back in to plant itself; back reverses it.
 * With reduced motion it simply switches. The sword in flight is drawn on a fixed overlay so it can cross the whole
 * window; the planted sword is part of the page.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ARM_GLYPHS, ARM_NAMES } from './RoyalArms';
import { ArmigerBurst } from './Armiger';
import { WindowCorners } from './ArmsWindow';
import { CompanyLogo } from './Portfolio';
import Gauge, { gaugeFill } from './Gauge';
import type { BladeShape } from '@/lib/armiger';
import { EXPERIENCES, type Experience } from '@/lib/data';
import { experienceId } from '@/lib/armTargets';
import { play } from '@/lib/sfx';

const ARM_OF: Record<string, BladeShape> = {
  'SONY PICTURES ENTERTAINMENT': 'father',
  'LEIDOS QTC MANAGEMENT': 'shield',
  'AERY LLC': 'bow',
  'CALIFORNIA STATE UNIVERSITY, LOS ANGELES': 'wise',
};
const armOf = (e: Experience) => ARM_OF[e.company] ?? 'sword';

type Mode = 'select' | 'opening' | 'detail' | 'closing' | 'rejoin';

// timings (ms)
const SLASH = 420; // the sword crossing the window
const SPLIT = 520; // the halves parting / rejoining
const LAND = 620; // the sword flying back in to plant itself
const SHIELD_OUT = 1450; // the shield's summon, block and bash
const SHIELD_PAGE = 1120; // when the card shows, under the shield's charge
const SHIELD_MOUNT = 380; // when the card is built (unseen), once the party has faded: building it later would stall the windup
const SHIELD_PULSE = 420; // the shield's pulse before it leaves
const SHIELD_BACK = SHIELD_PULSE + 600;
const FATHER_OUT = 2950; // the father's appearance, the arms' circle and meld, the rise and the cut
const FATHER_PAGE = 2780; // when the card shows, just after the cut
const ICON_ORBIT = { summon: 0.3, orbit: 0.8, dismiss: 0.45, dismissInto: true }; // the project card's arms, quicker, ending in the centre
const ORBIT_ARM_H = 78; // how tall an orbiting arm draws at the icon (0.72 of a 100-unit blade, in its 108-unit box)
const CRYSTAL = 480; // the shards gathering into the planted sword
/** Arms with their own summon (icon singled out, party fades, card built unseen, a pulse before leaving); the rest slash. */
const isSlash = (a: BladeShape) => a !== 'shield' && a !== 'father';

/** A Royal Arm drawn on its own, tip up, in a 100×108 box (the glyphs are 100 tall, centred on x=10). */
function ArmArt({ arm, glow = false, className = '' }: { arm: BladeShape; glow?: boolean; className?: string }) {
  const Glyph = ARM_GLYPHS[arm];
  return (
    <svg viewBox="-40 -4 100 108" className={`overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`cl-${arm}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.7" />
          <stop offset="1" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <g fill={`url(#cl-${arm})`} stroke="var(--glow)" strokeWidth="0.6" strokeLinejoin="round" style={{ filter: glow ? 'drop-shadow(0 0 6px var(--glow))' : undefined }}>
        <Glyph />
      </g>
    </svg>
  );
}

// ─── the selection: the party, with each arm behind its gauge ────────────────

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** A finished job's length in months, counting both ends ("AUG 2024 — MAY 2025" is 10); null while it is still going. */
function monthsServed(period: string): number | null {
  const [a, b] = period.split('—').map((x) => x.trim().split(/\s+/));
  if (!a || !b || b[0] === 'PRESENT') return null;
  const m = (p: string[]) => Number(p[1]) * 12 + MONTHS.indexOf(p[0]);
  const n = m(b) - m(a) + 1;
  return Number.isFinite(n) && n > 0 ? n : null;
}

const PIPS = 8; // the skills row's scale
/** The member's stat sheet: the same four rows for every job, all taken from its data. */
function Stats({ exp }: { exp: Experience }) {
  const served = monthsServed(exp.period);
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-baseline gap-2">
      <dt className="shrink-0 font-mono text-[9px] tracking-[0.3em] text-foreground/45">{label}</dt>
      <span aria-hidden="true" className="min-w-2 flex-1 -translate-y-[3px] border-b border-dotted border-glow/25" />
      <dd className="truncate font-mono text-[11px] text-foreground/85">{value}</dd>
    </div>
  );
  return (
    <dl className="party-stats relative mt-3 space-y-1.5 rounded-sm border border-glow/20 bg-background/45 px-3 py-2.5 transition-colors duration-300 group-hover:border-glow/45 group-focus-visible:border-glow/45">
      {/* corner ticks, like the menu's windows */}
      <span aria-hidden="true" className="absolute -left-px -top-px h-2 w-2 border-l border-t border-glow/70" />
      <span aria-hidden="true" className="absolute -right-px -top-px h-2 w-2 border-r border-t border-glow/70" />
      <span aria-hidden="true" className="absolute -bottom-px -left-px h-2 w-2 border-b border-l border-glow/70" />
      <span aria-hidden="true" className="absolute -bottom-px -right-px h-2 w-2 border-b border-r border-glow/70" />
      {row('PERIOD', exp.period.replace('—', '–'))}
      {row(
        'STATUS',
        served === null ? (
          <span className="text-glow">
            <span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-px animate-pulse rounded-full bg-glow shadow-[0_0_6px_var(--glow)]" />
            ACTIVE
          </span>
        ) : (
          <span className="text-gold/90">CLEARED · {served} MO</span>
        ),
      )}
      {row('BASE', exp.location)}
      {row(
        'SKILLS',
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-flex gap-[3px]">
            {Array.from({ length: PIPS }, (_, k) => (
              <span key={k} className={`h-2 w-1 -skew-x-12 ${k < exp.stack.length ? 'bg-glow shadow-[0_0_4px_var(--glow)]' : 'bg-foreground/15'}`} />
            ))}
          </span>
          {exp.stack.length}
        </span>,
      )}
    </dl>
  );
}

/** The prompt over the party, after the loading screen's UNLEASH: a title between two breathing rules, and a hint. */
function SelectPrompt() {
  return (
    <div className="mb-8 flex flex-col items-center gap-1.5" aria-hidden="true">
      <span className="flex items-center gap-3 sm:gap-5">
        <span className="animate-sigil-breathe h-px w-8 bg-gradient-to-r from-transparent to-glow sm:w-16" />
        <span className="font-title pl-[0.3em] text-xl tracking-[0.3em] text-foreground [text-shadow:0_0_14px_var(--glow)] sm:text-3xl">Select Experience</span>
        <span className="animate-sigil-breathe h-px w-8 bg-gradient-to-l from-transparent to-glow sm:w-16" />
      </span>
      <span className="pl-[0.4em] font-mono text-[10px] tracking-[0.4em] text-foreground/55">CHOOSE A PARTY MEMBER TO EXAMINE</span>
    </div>
  );
}

function Member({ exp, onPick, interactive }: { exp: Experience; onPick?: () => void; interactive: boolean }) {
  const arm = armOf(exp);
  return (
    <button
      type="button"
      id={interactive ? experienceId(exp.company) : undefined}
      tabIndex={interactive ? 0 : -1}
      onClick={onPick}
      onMouseEnter={() => interactive && play('hover')}
      aria-label={interactive ? `${exp.company}: ${exp.role}. Open.` : undefined}
      className="party-member group relative block w-full scroll-mt-28 text-left outline-none focus-visible:outline-2 focus-visible:outline-glow/70 focus-visible:outline-offset-4"
    >
      <div className="relative flex items-end gap-2 border-b border-foreground/35 pb-1">
        <span className="truncate font-title text-lg leading-none tracking-[0.08em] transition-[text-shadow] group-hover:glow-text sm:text-xl">{exp.short}</span>
      </div>
      <p className="mt-1 truncate font-mono text-[10px] text-foreground/55">{exp.role}</p>

      <div className="relative">
        {/* the arm, standing behind the gauge: tip above the ring, the rest showing through it */}
        <ArmArt
          arm={arm}
          className="pointer-events-none absolute left-1/2 top-[-8%] h-[108%] -translate-x-1/2 opacity-30 transition-opacity duration-300 group-hover:opacity-60 group-focus-visible:opacity-60"
        />
        <div className="relative">
          <Gauge fill={gaugeFill(exp)}>
            <CompanyLogo exp={exp} size={64} />
          </Gauge>
        </div>
      </div>
      <Stats exp={exp} />
    </button>
  );
}

function Party({ onPick, interactive = true }: { onPick?: (i: number) => void; interactive?: boolean }) {
  return (
    <div aria-hidden={interactive ? undefined : true}>
      <SelectPrompt />
      <div className="grid grid-cols-1 gap-x-4 gap-y-10 min-[440px]:grid-cols-2 xl:grid-cols-4">
        {EXPERIENCES.map((exp, i) => (
          <Member key={exp.company} exp={exp} interactive={interactive} onPick={onPick ? () => onPick(i) : undefined} />
        ))}
      </div>
    </div>
  );
}

/** The party cut in two along the slash (top-left corner to bottom-right), the halves parting or coming back together. */
function SplitParty({ closing }: { closing: boolean }) {
  const apart = { x: 46, y: -46, opacity: 0 };
  const apart2 = { x: -46, y: 46, opacity: 0 };
  const shut = { x: 0, y: 0, opacity: 1 };
  const t = { duration: SPLIT / 1000, ease: [0.3, 0.7, 0.2, 1] as const };
  return (
    <div className="relative">
      <motion.div style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }} initial={closing ? apart : shut} animate={closing ? shut : apart} transition={t}>
        <Party interactive={false} />
      </motion.div>
      <motion.div className="absolute inset-0" style={{ clipPath: 'polygon(0 0, 100% 100%, 0 100%)' }} initial={closing ? apart2 : shut} animate={closing ? shut : apart2} transition={t}>
        <Party interactive={false} />
      </motion.div>
    </div>
  );
}

/** The party fading out (or back in), for arms that do not cut it in two. */
function FadeParty({ closing }: { closing: boolean }) {
  return (
    <motion.div initial={closing ? { opacity: 0, scale: 0.97 } : { opacity: 1, scale: 1 }} animate={closing ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.97 }} transition={{ duration: 0.35 }}>
      <Party interactive={false} />
    </motion.div>
  );
}

// ─── the job's page ──────────────────────────────────────────────────────────

function JobPage({ exp, onBack, swordRef, showSword }: { exp: Experience; onBack: () => void; swordRef: React.RefObject<HTMLDivElement | null>; showSword: boolean }) {
  const arm = armOf(exp);
  const label = 'font-mono text-[10px] tracking-[0.25em] text-foreground/50';
  return (
    <div className="arms-window group relative rounded-sm border border-glow/30 bg-background/70 p-5 backdrop-blur-sm sm:p-7">
      <WindowCorners />
      <button
        type="button"
        onClick={onBack}
        onMouseEnter={() => play('hover')}
        className="mb-4 inline-flex min-h-11 items-center gap-2 font-title text-xs tracking-[0.3em] text-foreground/70 outline-none transition-colors hover:text-glow focus-visible:text-glow"
      >
        <span aria-hidden="true">◀</span> BACK
      </button>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_11rem]">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <CompanyLogo exp={exp} size={64} />
            <div className="min-w-0">
              <p className="font-title text-xs tracking-[0.35em] text-gold/90">{ARM_NAMES[arm].toUpperCase()}</p>
              <h3 className="font-title text-2xl leading-tight tracking-[0.06em] sm:text-3xl">{exp.company}</h3>
              <p className="text-sm text-foreground/80">{exp.role}</p>
            </div>
          </div>

          <dl className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            <div className="flex justify-between gap-4 border-b border-glow/10 pb-1">
              <dt className={label}>PERIOD</dt>
              <dd className="font-mono text-xs text-foreground/80">{exp.period}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-glow/10 pb-1">
              <dt className={label}>LOCATION</dt>
              <dd className="font-mono text-xs text-foreground/80">{exp.location}</dd>
            </div>
            {exp.metrics.map((m) => (
              <div key={m.label} className="flex items-baseline justify-between gap-4 border-b border-glow/10 pb-1">
                <dt className={label}>{m.label}</dt>
                <dd className="font-title text-lg text-glow">{m.value}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-5 text-sm leading-relaxed text-foreground/85">{exp.summary}</p>
          <ul className="mt-4 space-y-1.5 text-[13px] leading-relaxed text-foreground/75">
            {exp.bullets.map((b) => (
              <li key={b} className="pl-4 -indent-4">
                <span className="text-gold">◆ </span>
                {b}
              </li>
            ))}
          </ul>
          <p className={`${label} mt-5`}>ABILITIES</p>
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            {exp.stack.map((t) => (
              <span key={t} className="rounded-sm border border-glow/25 px-1.5 py-0.5 font-mono text-[10px] text-foreground/75">
                {t}
              </span>
            ))}
          </p>
        </div>

        {/* where the arm comes to rest: a blade planted point down with its tip under the ground line; the shield stands upright on it */}
        <div className="pointer-events-none relative hidden md:block" aria-hidden="true">
          <div className="sticky top-28">
            <div ref={swordRef} className={`relative mx-auto w-[11rem] ${arm === 'shield' ? 'h-[16rem]' : 'h-[22rem]'}`}>
              {/* the drawing is sized by its height (its box is 100 wide by 108 tall), so it is wider than the column */}
              {arm === 'shield' ? (
                <div className="absolute left-1/2 top-0 h-[16rem] w-[14.8rem] -translate-x-1/2" style={{ opacity: showSword ? 1 : 0 }}>
                  <ArmArt arm={arm} glow className="h-full w-full" />
                </div>
              ) : (
                <div className="absolute left-1/2 top-0 bottom-[8%] w-[20.4rem] -translate-x-1/2 overflow-hidden" style={{ opacity: showSword ? 1 : 0 }}>
                  <ArmArt arm={arm} glow className="absolute left-0 top-0 h-[22rem] w-[20.4rem] rotate-180" />
                </div>
              )}
              <div className="absolute bottom-[8%] left-1/2 h-px w-32 -translate-x-1/2 bg-gradient-to-r from-transparent via-glow/60 to-transparent" style={{ opacity: showSword ? 1 : 0 }} />
              <div className="absolute bottom-[4%] left-1/2 h-4 w-28 -translate-x-1/2 rounded-full bg-glow/15 blur-md" style={{ opacity: showSword ? 1 : 0 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── the sword in flight ─────────────────────────────────────────────────────

type Point = { x: number; y: number; rotate: number; scale: number };
/** rest: where it comes to rest on the page; area: the section (the shield aims its bash at it); from: where a landing starts */
type Flight = { kind: 'out' | 'land' | 'back'; arm: BladeShape; rest?: DOMRect; area?: DOMRect; from?: Point; icon?: DOMRect; exp?: Experience } | null;

/** The icon singled out: it lifts and pulses where it sat in its gauge (centred on c), until `gone` (a fraction of t). */
function LiftedIcon({ exp, c, t, gone, cut }: { exp: Experience; c: { x: number; y: number }; t: number; gone: number; cut?: number }) {
  const pulse = { opacity: [0, 1, 1, 1], scale: [0.8, 1, 1.22, 1] };
  const pt = [0, 0.1, 0.2, 0.3].map((v) => v / t); // lift in 0.1 s, then one pulse
  const box = { x: c.x, y: c.y, marginLeft: -36, marginTop: -36 };
  const ring = (
    <motion.span
      className="absolute left-0 top-0 h-[72px] w-[72px] rounded-full border-2 border-glow"
      style={{ ...box, boxShadow: '0 0 14px var(--glow)' }}
      initial={{ scale: 1, opacity: 0 }}
      animate={{ scale: [1, 2.2], opacity: [0.9, 0] }}
      transition={{ duration: 0.45, delay: 0.15 }}
    />
  );
  if (cut === undefined) {
    return (
      <>
        {ring}
        <motion.div className="absolute left-0 top-0" style={{ ...box, filter: 'drop-shadow(0 0 10px var(--glow))' }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: [...pulse.opacity, 1, 0], scale: [...pulse.scale, 1, 0.9] }} transition={{ duration: t, times: [...pt, gone - 0.08, gone] }}>
          <CompanyLogo exp={exp} size={72} />
        </motion.div>
      </>
    );
  }
  // cut in two straight down the middle, the halves falling apart to either side: [clip, x push, y push]
  const halves: [string, number, number][] = [
    ['polygon(0 0, 50% 0, 50% 100%, 0 100%)', -1, 0],
    ['polygon(50% 0, 100% 0, 100% 100%, 50% 100%)', 1, 0],
  ];
  // Whole until the cut, then swapped for the halves in the same instant: two halves side by side leave a hairline
  // seam down the middle (each one's edge is antialiased), so they only show once they are moving apart.
  const swap = Math.max(pt[3], cut - 0.002);
  return (
    <>
      {ring}
      <motion.div
        className="absolute left-0 top-0"
        style={{ ...box, filter: 'drop-shadow(0 0 10px var(--glow))' }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: [...pulse.opacity, 1, 0], scale: [...pulse.scale, 1, 1] }}
        transition={{ duration: t, times: [...pt, swap, cut] }}
      >
        <CompanyLogo exp={exp} size={72} />
      </motion.div>
      {halves.map(([clip, sx, sy]) => (
        <motion.div
          key={clip}
          className="absolute left-0 top-0"
          style={{ ...box, filter: 'drop-shadow(0 0 10px var(--glow))' }}
          initial={{ opacity: 0, x: c.x, y: c.y }}
          animate={{ opacity: [0, 0, 1, 1, 0], x: [c.x, c.x, c.x, c.x + 26 * sx, c.x + 40 * sx], y: [c.y, c.y, c.y, c.y + 26 * sy + 10, c.y + 40 * sy + 40] }}
          // the halves part in whatever time is left after the cut (the flight ends at 1)
          transition={{ duration: t, times: [0, swap, cut, cut + (1 - cut) * 0.45, 1], ease: 'easeOut' }}
        >
          {/* the cut half: clipped inside the glowing wrapper, so the glow round it is not cut square */}
          <div style={{ clipPath: clip }}>
            <CompanyLogo exp={exp} size={72} />
          </div>
        </motion.div>
      ))}
    </>
  );
}

/**
 * The Royal Arms circling the icon, as they circle a clicked project card; they arrive `delay` seconds in. The icon is
 * drawn inside the orbit, between its far and near sides, so the arms pass behind and in front of it.
 */
function IconOrbit({ c, delay, children }: { c: { x: number; y: number }; delay: number; children: (mid: { x: number; y: number }) => React.ReactNode }) {
  const [cast, setCast] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => setCast(1), delay * 1000);
    return () => window.clearTimeout(t);
  }, [delay]);
  const w = Math.min(180, window.innerWidth * 0.42);
  const h = 110;
  return (
    <div className="absolute" style={{ left: c.x - w / 2, top: c.y - h / 2, width: w, height: h }}>
      <ArmigerBurst castId={cast} timing={ICON_ORBIT} omit={['father']} between={children({ x: w / 2, y: h / 2 })} />
    </div>
  );
}

/** The Sword of the Father's open: appear above the icon, the arms circle it and go, then the sword drops straight through it. */
function FatherFlight({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const T = FATHER_OUT / 1000;
  const H = Math.min(vh * 0.36, 300);
  const W = H * (100 / 108);
  const ic = flight.icon;
  const C = ic ? { x: ic.left + ic.width / 2, y: ic.top + ic.height / 2 } : { x: vw * 0.4, y: vh * 0.5 };
  // it stands at the icon at an orbiting arm's size, then rises above it point down at full size and falls through it
  const small = ORBIT_ARM_H / H;
  const A = { x: C.x, y: Math.max(C.y - H * 0.66, H * 0.5 - 40) };
  const end = { x: C.x, y: vh + H };

  // timeline (s)
  const APPEAR = [0.3, 0.5];
  const ORBIT = 0.4; // the arms arrive
  const melded = ORBIT + ICON_ORBIT.summon + ICON_ORBIT.orbit + ICON_ORBIT.dismiss; // the last of them is in the sword
  const SWELL = [melded, melded + 0.28];
  const RISE = [SWELL[1] + 0.02, SWELL[1] + 0.4]; // up above the icon, turning point down, growing
  const CUT = [RISE[1] + 0.06, T];
  const tipGap = C.y - (A.y + H * 0.46); // how far the tip falls before it meets the icon
  const cutAt = CUT[0] + (CUT[1] - CUT[0]) * Math.pow(Math.max(0, tipGap) / (end.y - A.y), 1 / 1.8);
  const f = (v: number) => v / T;

  return (
    <>
      <IconOrbit c={C} delay={ORBIT}>
        {(mid) =>
          flight.exp && (
            // the icon steps back while the sword stands on it, and comes forward again to be cut
            <motion.div className="absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0.12, 0.12, 1] }} transition={{ duration: T, times: [0, f(APPEAR[0]), f(APPEAR[1]), f(SWELL[1]), f(RISE[1])] }}>
              <LiftedIcon exp={flight.exp} c={mid} t={T} gone={1} cut={f(cutAt)} />
            </motion.div>
          )
        }
      </IconOrbit>
      {/* the light the sword stands in while the arms circle it */}
      <motion.span
        className="absolute left-0 top-0 rounded-full"
        style={{ x: C.x, y: C.y, width: 120, height: 120, marginLeft: -60, marginTop: -60, background: 'radial-gradient(circle, color-mix(in srgb, var(--glow) 16%, transparent), transparent 70%)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 1, 1, 0] }}
        transition={{ duration: T, times: [0, f(APPEAR[0]), f(APPEAR[1]), f(SWELL[1]), f(RISE[1])] }}
      />

      {/* the streak of the cut: straight down through the icon to the bottom of the screen */}
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${vw} ${vh}`}>
        <motion.line
          x1={C.x}
          y1={A.y + H * 0.46}
          x2={C.x}
          y2={vh}
          stroke="var(--glow)"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 0 8px var(--glow))' }}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: [1, 1, 0] }}
          transition={{ pathLength: { duration: (CUT[1] - CUT[0]) * 0.8, delay: CUT[0], ease: 'easeIn' }, opacity: { duration: CUT[1] - CUT[0] + 0.45, delay: CUT[0], times: [0, 0.6, 1] } }}
        />
      </svg>

      {/* the sword: at the icon, arm-sized, while the arms circle and meld into it; swells; rises point down; drops */}
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }}
        initial={{ x: C.x, y: C.y, rotate: 0, scale: small * 0.6, opacity: 0 }}
        animate={{
          x: C.x,
          y: [C.y, C.y, C.y, C.y, C.y, A.y, A.y, end.y],
          scale: [small * 0.6, small * 0.6, small, small, small * 1.35, 1, 1, 1],
          opacity: [0, 0, 1, 1, 1, 1, 1, 1],
          rotate: [0, 0, 0, 0, 0, 180, 180, 180],
        }}
        transition={{
          duration: T,
          times: [0, f(APPEAR[0]), f(APPEAR[1]), f(SWELL[0]), f(SWELL[1]), f(RISE[1]), f(CUT[0]), 1],
          ease: ['linear', 'easeOut', 'linear', 'easeOut', 'easeInOut', 'linear', 'easeIn'],
        }}
        onAnimationComplete={onDone}
      >
        <ArmArt arm="father" glow className="h-full w-full" />
      </motion.div>
      {/* the flash as the last arm melds in, and the ring off the swell */}
      <motion.span
        className="absolute left-0 top-0 h-32 w-32 rounded-full"
        style={{ x: C.x, y: C.y, marginLeft: -64, marginTop: -64, background: 'radial-gradient(circle, var(--blade-tip), color-mix(in srgb, var(--glow) 55%, transparent) 40%, transparent 70%)' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0.3, 1.6], opacity: [1, 0] }}
        transition={{ duration: 0.4, delay: melded - 0.08 }}
      />
      <motion.span
        className="absolute left-0 top-0 h-24 w-24 rounded-full border-2 border-glow"
        style={{ x: C.x, y: C.y, marginLeft: -48, marginTop: -48, boxShadow: '0 0 20px var(--glow)' }}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: [0.4, 2], opacity: [1, 0] }}
        transition={{ duration: 0.45, delay: SWELL[0] + 0.1 }}
      />
    </>
  );
}

/** Shards of crystal light gathering into the place the arm rests, which it then appears in. */
function CrystalForm({ rest, onDone }: { rest: DOMRect; onDone: () => void }) {
  const cx = rest.left + rest.width / 2;
  const n = 16;
  const shards = Array.from({ length: n }, (_, i) => {
    const ty = rest.top + rest.height * (0.06 + 0.86 * (i / (n - 1))); // along the blade, hilt to tip
    const deg = (i * 137.5) % 360; // spread round evenly
    const r = 120 + (i % 3) * 40;
    return { ty, x0: cx + r * Math.cos((deg * Math.PI) / 180), y0: ty + r * Math.sin((deg * Math.PI) / 180), d: (i % 5) * 0.03, deg };
  });
  const D = CRYSTAL / 1000;
  return (
    <>
      {shards.map((sh, i) => (
        <motion.span
          key={i}
          className="absolute left-0 top-0 h-4 w-2"
          style={{ marginLeft: -4, marginTop: -8, background: 'linear-gradient(var(--blade-tip), var(--glow))', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', boxShadow: '0 0 8px var(--glow)' }}
          initial={{ x: sh.x0, y: sh.y0, rotate: sh.deg + 90, opacity: 0, scale: 1.4 }}
          animate={{ x: [sh.x0, cx], y: [sh.y0, sh.ty], opacity: [0, 1, 1, 0], scale: [1.4, 1, 0.5] }}
          transition={{ duration: D - sh.d, delay: sh.d, ease: 'easeIn', opacity: { duration: D - sh.d, delay: sh.d, times: [0, 0.2, 0.85, 1] } }}
          onAnimationComplete={i === 0 ? onDone : undefined}
        />
      ))}
      {/* the flash it forms in */}
      <motion.span
        className="absolute left-0 top-0 rounded-full"
        style={{ x: cx, y: rest.top + rest.height * 0.45, width: rest.width * 1.4, height: rest.height * 1.1, marginLeft: -rest.width * 0.7, marginTop: -rest.height * 0.55, background: 'radial-gradient(ellipse, color-mix(in srgb, var(--blade-tip) 80%, transparent), color-mix(in srgb, var(--glow) 35%, transparent) 35%, transparent 65%)' }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 1, 0], scale: [0.6, 1, 1.15] }}
        transition={{ duration: 0.6, delay: D - 0.12, times: [0, 0.3, 1] }}
      />
    </>
  );
}

/** An arrow, drawn pointing right, 120 long and 16 tall: shaft, head, fletching. */
function Arrow() {
  return (
    <svg viewBox="0 0 120 16" className="h-full w-full overflow-visible" aria-hidden="true">
      <g stroke="var(--glow)" strokeWidth="1.4" strokeLinecap="round" fill="color-mix(in srgb, var(--glow) 35%, transparent)">
        <path d="M14 8 H104" />
        <path d="M104 3 L119 8 L104 13 Z" />
        <path d="M2 2 L16 8 L2 14 M10 2 L24 8 L10 14" fill="none" />
      </g>
    </svg>
  );
}

const swordH = () => Math.min(window.innerHeight * 0.7, 560); // an arm's height in the shared flight layer
/** Where the shield stands for the volley and where its bash lands (both in window px), and its height in flight. */
function shieldGeom(area?: DOMRect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const H = Math.min(vh * 0.42, 340);
  const W = H * (100 / 108);
  const hold = { x: Math.max(W * 0.7, vw * 0.3), y: vh * 0.5 };
  const hit = area ? { x: Math.min(area.left + area.width * 0.5, vw * 0.7), y: Math.min(Math.max(area.top + 220, vh * 0.35), vh * 0.6) } : { x: vw * 0.6, y: vh * 0.5 };
  return { vw, vh, H, W, hold, hit };
}

/** A spear, drawn pointing right, 170 long and 14 tall: a long shaft and a leaf-shaped head. */
function SpearArt() {
  return (
    <svg viewBox="0 0 170 14" className="h-full w-full overflow-visible" aria-hidden="true">
      <g stroke="var(--glow)" strokeWidth="1.4" strokeLinecap="round" fill="color-mix(in srgb, var(--glow) 35%, transparent)">
        <path d="M2 7 H140" strokeWidth="2.2" />
        <path d="M138 7 C146 1 158 2 169 7 C158 12 146 13 138 7 Z" />
        <path d="M132 3 V11" />
      </g>
    </svg>
  );
}

/** The Shield of the Just's moves: block a volley, bash the card (out); pull away and leave (back). */
function ShieldFlight({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const { vw, vh, H, W, hold, hit } = shieldGeom(flight.area);
  const rest = flight.rest;
  const restC = rest ? { x: rest.left + rest.width / 2, y: rest.top + rest.height / 2 } : null;
  const restS = rest ? rest.height / H : 1;
  const box = { width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 };

  if (flight.kind === 'back') {
    const from = restC ?? hit;
    const s0 = restC ? restS : 1;
    const p = SHIELD_PULSE / SHIELD_BACK; // the share of the move that is the pulse
    return (
      <motion.div
        className="absolute left-0 top-0"
        style={box}
        initial={{ x: from.x, y: from.y, scale: restC ? restS : 1, rotate: 0, opacity: 1 }}
        animate={{
          x: [from.x, from.x, from.x, from.x + 36, -W],
          y: [from.y, from.y, from.y, from.y - 10, vh * 0.5],
          scale: [s0, s0 * 1.1, s0, s0, 1],
          rotate: [0, 0, 0, 6, -20],
          opacity: [1, 1, 1, 1, 0.6],
        }}
        transition={{ duration: SHIELD_BACK / 1000, times: [0, p / 2, p, p + (1 - p) * 0.3, 1], ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn'] }}
        onAnimationComplete={onDone}
      >
        {/* the pulse of light that goes with the swell */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--glow) 45%, transparent), transparent 65%)' }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.9, 0], scale: [0.8, 1.25, 1.4] }}
          transition={{ duration: SHIELD_PULSE / 1000 }}
        />
        <ArmArt arm="shield" glow className="relative h-full w-full" />
      </motion.div>
    );
  }

  // out. C is the icon: where it sat in its gauge, kept on screen
  const T = SHIELD_OUT / 1000;
  const ic = flight.icon;
  const C = ic ? { x: Math.min(Math.max(ic.left + ic.width / 2, W), vw - W), y: Math.min(Math.max(ic.top + ic.height / 2, H * 0.6), vh - H * 0.6) } : hold;
  const ward = H * 0.62; // the radius of the ward the projectiles strike
  const at = (deg: number, r: number) => ({ x: C.x + r * Math.cos((deg * Math.PI) / 180), y: C.y + r * Math.sin((deg * Math.PI) / 180) });

  // 1. the crystal summon (0 to 0.42 s): shards rush in from all round and the shield forms where they meet
  const shards = Array.from({ length: 14 }, (_, i) => ({ deg: i * (360 / 14) + (i % 2 ? 9 : -6), r: 150 + (i % 3) * 45, d: (i % 4) * 0.03 }));
  const FORM = 0.36;

  // 2. the volley (from 0.5 s): arrows and spears, turn about, each aimed at the icon from its own side
  const FLY = 0.2;
  const volley = [195, -15, 150, 35, 235, -60, 120, 70].map((deg, i) => ({ deg, d: 0.46 + i * 0.05, spear: i % 2 === 1 }));
  const far = Math.hypot(vw, vh) * 0.75;
  const hits = volley.map((v) => (v.d + FLY) / T);
  const recoilT = [0];
  const recoilX = [0];
  hits.forEach((h, n) => {
    recoilT.push(h, h + 0.012, h + 0.04);
    recoilX.push(0, n % 2 ? 8 : -8, 0);
  });
  recoilT.push(1);
  recoilX.push(0);

  // 3. the bash (last 0.3 s): wind back, then into the card
  const wind = { x: C.x - (hit.x - C.x) * 0.12, y: C.y - 20 };
  const tForm = FORM / T;
  const tWind = 1 - 0.3 / T;
  const tBack = 1 - 0.16 / T;

  return (
    <>
      {/* the icon, lifted out of its gauge: the target */}
      {flight.exp && (
        <motion.div
          className="absolute left-0 top-0"
          style={{ x: C.x, y: C.y, marginLeft: -36, marginTop: -36, filter: 'drop-shadow(0 0 10px var(--glow))' }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1.1, 1.1, 0.9] }}
          transition={{ duration: T, times: [0, 0.12, tWind, tBack] }}
        >
          <CompanyLogo exp={flight.exp} size={72} />
        </motion.div>
      )}

      {/* shards of crystal light rushing in */}
      {shards.map((sh, n) => {
        const p = at(sh.deg, sh.r);
        return (
          <motion.span
            key={`c${n}`}
            className="absolute left-0 top-0 h-4 w-2"
            style={{ marginLeft: -4, marginTop: -8, background: 'linear-gradient(var(--blade-tip), var(--glow))', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', boxShadow: '0 0 8px var(--glow)' }}
            initial={{ x: p.x, y: p.y, rotate: sh.deg + 90, opacity: 0, scale: 1.4 }}
            animate={{ x: [p.x, C.x], y: [p.y, C.y], opacity: [0, 1, 0.9, 0], scale: [1.4, 1, 0.4] }}
            transition={{ duration: FORM - sh.d, delay: sh.d, ease: 'easeIn', opacity: { duration: FORM - sh.d, delay: sh.d, times: [0, 0.2, 0.85, 1] } }}
          />
        );
      })}
      {/* the flash where they meet */}
      <motion.span
        className="absolute left-0 top-0 h-28 w-28 rounded-full"
        style={{ x: C.x, y: C.y, marginLeft: -56, marginTop: -56, background: 'radial-gradient(circle, var(--blade-tip), color-mix(in srgb, var(--glow) 60%, transparent) 40%, transparent 70%)' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.8], opacity: [1, 0] }}
        transition={{ duration: 0.4, delay: FORM - 0.04 }}
      />
      {/* the ward the volley strikes */}
      <motion.span
        className="absolute left-0 top-0 rounded-full border border-glow/60"
        style={{ x: C.x, y: C.y, width: ward * 2, height: ward * 2, marginLeft: -ward, marginTop: -ward, boxShadow: 'inset 0 0 24px color-mix(in srgb, var(--glow) 35%, transparent), 0 0 12px color-mix(in srgb, var(--glow) 40%, transparent)' }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 0.9, 0.9, 0], scale: [0.6, 1, 1, 1.1] }}
        transition={{ duration: T, times: [tForm, tForm + 0.08, tWind, tBack] }}
      />

      {/* the shield: forms out of the light, holds (flinching at each strike), winds back, bashes */}
      <motion.div
        className="absolute left-0 top-0"
        style={box}
        initial={{ x: C.x, y: C.y, scale: 0.3, rotate: 0, opacity: 0 }}
        animate={{
          x: [C.x, C.x, C.x, wind.x, hit.x],
          y: [C.y, C.y, C.y, wind.y, hit.y],
          scale: [0.3, 0.3, 1, 1, 1.08],
          rotate: [0, 0, 0, -6, 4],
          opacity: [0, 0, 1, 1, 1],
        }}
        transition={{ duration: T, times: [0, tForm - 0.02, tForm + 0.12, tWind + 0.1, 1], ease: 'easeInOut' }}
        onAnimationComplete={onDone}
      >
        <motion.div className="h-full w-full" animate={{ x: recoilX }} transition={{ duration: T, times: recoilT }}>
          <ArmArt arm="shield" glow className="h-full w-full" />
        </motion.div>
      </motion.div>

      {/* the volley: each flies at the icon, strikes the ward, and glances off, spinning away */}
      {volley.map((v, n) => {
        const start = at(v.deg, far);
        const strike = at(v.deg, ward + (v.spear ? 70 : 50)); // the sprite's centre when its point meets the ward
        const off = at(v.deg + (n % 2 ? 40 : -40), ward + 260);
        const len = v.spear ? 170 : 112;
        const h = v.spear ? 14 : 16;
        const aim = v.deg + 180; // the sprites point right; this turns them toward the icon
        return (
          <motion.div
            key={`v${n}`}
            className="absolute left-0 top-0"
            style={{ width: len, height: h, marginLeft: -len / 2, marginTop: -h / 2 }}
            initial={{ x: start.x, y: start.y, rotate: aim, opacity: 1 }}
            animate={{ x: [start.x, strike.x, off.x], y: [start.y, strike.y, off.y + 140], rotate: [aim, aim, aim + (n % 2 ? 220 : -220)], opacity: [1, 1, 0] }}
            transition={{ duration: FLY + 0.32, times: [0, FLY / (FLY + 0.32), 1], delay: v.d, ease: ['linear', 'easeOut'] }}
          >
            {v.spear ? <SpearArt /> : <Arrow />}
          </motion.div>
        );
      })}
      {/* a spark on the ward at each strike */}
      {volley.map((v, n) => {
        const p = at(v.deg, ward);
        return (
          <motion.span
            key={`s${n}`}
            className="absolute left-0 top-0 h-10 w-10 rounded-full border-2 border-glow"
            style={{ x: p.x, y: p.y, marginLeft: -20, marginTop: -20, boxShadow: '0 0 12px var(--glow)' }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.5], opacity: [1, 0] }}
            transition={{ duration: 0.3, delay: v.d + FLY }}
          />
        );
      })}

      {/* the bash: a ring of force where the shield meets the card */}
      <motion.span
        className="absolute left-0 top-0 h-24 w-24 rounded-full border-2 border-glow"
        style={{ marginLeft: -48, marginTop: -48, x: hit.x + W * 0.3, y: hit.y, boxShadow: '0 0 20px var(--glow)' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0.2, 2.4], opacity: [1, 0] }}
        transition={{ duration: 0.45, delay: T - 0.02 }}
      />
    </>
  );
}

/** The fixed layer the arm flies on, with the streak of light its slash leaves. */
function FlightLayer({ flight, onDone }: { flight: Flight; onDone: () => void }) {
  if (!flight) return null;
  if (flight.arm === 'shield' && flight.kind !== 'land') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <ShieldFlight key={flight.kind} flight={flight} onDone={onDone} />
      </div>
    );
  }
  if (flight.arm === 'father' && flight.kind === 'out') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <FatherFlight flight={flight} onDone={onDone} />
      </div>
    );
  }
  if (flight.arm === 'father' && flight.kind === 'land' && flight.rest) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <CrystalForm rest={flight.rest} onDone={onDone} />
      </div>
    );
  }
  // only ever drawn after a click, so the window is there to measure
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const H = swordH(); // the arm's height in flight
  const W = H * (100 / 108);
  const tl = { x: -0.12 * vw, y: -0.12 * vh }; // off the top-left corner
  const br = { x: 1.12 * vw, y: 1.12 * vh }; // off the bottom-right corner
  const rest = flight.rest;
  const restC = rest ? { x: rest.left + rest.width / 2, y: rest.top + rest.height / 2 } : { x: vw * 0.8, y: vh * 0.55 };
  const restS = rest ? rest.height / H : 0.6;

  // the arm is drawn tip up, so 135° points it down-right (along the forward slash) and 180° is point down (planted)
  let anim: Record<string, number[]>;
  let times: number[] | undefined;
  let dur: number;
  let streak: { x1: number; y1: number; x2: number; y2: number } | null = null;
  let streakDelay = 0;
  if (flight.kind === 'out') {
    anim = { x: [tl.x, br.x], y: [tl.y, br.y], rotate: [135, 135], scale: [1, 1] };
    dur = SLASH;
    streak = { x1: 0, y1: 0, x2: vw, y2: vh };
  } else if (flight.kind === 'land' && flight.from) {
    // from wherever its move ended (the shield after its bash), straight to its place, upright
    const f = flight.from;
    anim = { x: [f.x, restC.x], y: [f.y, restC.y], rotate: [f.rotate, 0], scale: [f.scale, restS] };
    dur = 520;
  } else if (flight.kind === 'land') {
    anim = { x: [br.x, restC.x - 40, restC.x], y: [br.y, restC.y - 70, restC.y], rotate: [135, 200, 180], scale: [1, restS * 1.05, restS] };
    times = [0, 0.75, 1];
    dur = LAND;
  } else if (!rest) {
    // nowhere it was planted (a phone): just the slash back, bottom-right to top-left
    anim = { x: [br.x, tl.x], y: [br.y, tl.y], rotate: [315, 315], scale: [1, 1] };
    dur = SLASH;
    streak = { x1: vw, y1: vh, x2: 0, y2: 0 };
  } else if (flight.arm === 'father') {
    // a pulse where it stands, then out of the ground, a turn, and the slash away
    const c = restC;
    anim = { x: [c.x, c.x, c.x, c.x, c.x, tl.x], y: [c.y, c.y, c.y, c.y - 80, c.y - 80, tl.y], rotate: [180, 180, 180, 180, 315, 315], scale: [restS, restS * 1.1, restS, restS, 1, 1] };
    const P = SHIELD_PULSE;
    dur = P + SLASH + 380;
    times = [0, P / 2 / dur, P / dur, (P + 0.3 * (SLASH + 380)) / dur, (P + 0.5 * (SLASH + 380)) / dur, 1];
    streak = { x1: vw, y1: vh, x2: 0, y2: 0 };
    streakDelay = (P + 190) / 1000;
  } else {
    anim = { x: [restC.x, restC.x, restC.x, tl.x], y: [restC.y, restC.y - 80, restC.y - 80, tl.y], rotate: [180, 180, 315, 315], scale: [restS, restS, 1, 1] };
    times = [0, 0.3, 0.5, 1];
    dur = SLASH + 380;
    streak = { x1: vw, y1: vh, x2: 0, y2: 0 };
    streakDelay = 0.19;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
      {streak && (
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${vw} ${vh}`}>
          <motion.line
            {...streak}
            stroke="var(--glow)"
            strokeWidth="3"
            strokeLinecap="round"
            style={{ filter: 'drop-shadow(0 0 8px var(--glow))' }}
            initial={{ pathLength: 0, opacity: streakDelay ? 0 : 1 }}
            animate={{ pathLength: 1, opacity: [1, 1, 0] }}
            transition={{ pathLength: { duration: SLASH / 1000, delay: streakDelay, ease: 'easeIn' }, opacity: { duration: (SLASH + 400) / 1000, times: [0, 0.6, 1], delay: streakDelay } }}
          />
        </svg>
      )}
      <motion.div
        key={flight.kind}
        className="absolute left-0 top-0"
        style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }}
        initial={{ x: anim.x[0], y: anim.y[0], rotate: anim.rotate[0], scale: anim.scale[0] }}
        animate={anim}
        transition={{ duration: dur / 1000, times, ease: flight.kind === 'land' ? 'easeOut' : 'easeIn' }}
        onAnimationComplete={onDone}
      >
        <ArmArt arm={flight.arm} glow className="h-full w-full" />
      </motion.div>
    </div>
  );
}

// ─── the section ─────────────────────────────────────────────────────────────

export default function CampaignLog() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>('select');
  const [sel, setSel] = useState(0);
  const [flight, setFlight] = useState<Flight>(null);
  const [planted, setPlanted] = useState(false);
  const [cardIn, setCardIn] = useState(true); // the card is built before it shows, for the shield
  const swordRef = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const exp = EXPERIENCES[sel];
  const arm = armOf(exp);

  const pick = (i: number) => {
    play('select');
    setSel(i);
    if (reduce) {
      setMode('detail');
      setPlanted(true);
      return;
    }
    setPlanted(false);
    setCardIn(true);
    setMode('opening');
    const a = armOf(EXPERIENCES[i]);
    if (isSlash(a)) {
      setFlight({ kind: 'out', arm: a });
      // the page comes in as the halves finish parting
      window.setTimeout(() => setMode('detail'), SPLIT - 80);
    } else {
      // the icon in the chosen gauge, singled out
      const icon = document.getElementById(experienceId(EXPERIENCES[i].company))?.querySelector('.arms-mount-svg')?.getBoundingClientRect();
      setFlight({ kind: 'out', arm: a, area: top.current?.getBoundingClientRect(), icon, exp: EXPERIENCES[i] });
      // the card is built unseen once the party has faded, and shows when the arm's move reaches it
      setCardIn(false);
      window.setTimeout(() => setMode('detail'), SHIELD_MOUNT);
      window.setTimeout(() => setCardIn(true), a === 'father' ? FATHER_PAGE : SHIELD_PAGE);
    }
  };

  const back = useCallback(() => {
    play('select');
    if (reduce) {
      setMode('select');
      return;
    }
    const rest = swordRef.current?.getBoundingClientRect();
    setPlanted(false);
    setFlight({ kind: 'back', arm, rest: rest && rest.width > 0 ? rest : undefined });
    setMode('closing');
    // the shield's card stays until its pulse is done (see the card's fade below)
    const gap = isSlash(arm) ? 380 : SHIELD_PULSE + (arm === 'father' ? 380 : 260);
    window.setTimeout(() => setMode('rejoin'), gap);
    window.setTimeout(() => setMode('select'), gap + (isSlash(arm) ? SPLIT : 360));
  }, [arm, reduce]);

  // after the slash, the sword flies back in and plants itself at its place on the page (or, on a phone, just leaves)
  const flightDone = () => {
    if (flight?.kind === 'out') {
      // the page may still be mounting: look for the sword's place for a few frames
      const a = flight.arm;
      const started = performance.now();
      // the shield lands from where its bash ended; the sword comes back in from off screen
      const from = a === 'shield' ? (() => {
        const g = shieldGeom(flight.area);
        return { x: g.hit.x, y: g.hit.y, rotate: 4, scale: (1.08 * g.H) / swordH() };
      })() : undefined;
      const look = () => {
        const rest = swordRef.current?.getBoundingClientRect();
        if (rest && rest.width > 0) return setFlight({ kind: 'land', arm: a, rest, from });
        if (performance.now() - started < 500) return requestAnimationFrame(look);
        setFlight(null); // a phone: no place to plant it, the slash alone is the transition
        setPlanted(true);
      };
      requestAnimationFrame(look);
      return;
    }
    if (flight?.kind === 'land') setPlanted(true);
    setFlight(null);
  };

  // Esc goes back
  useEffect(() => {
    if (mode !== 'detail') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && back();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, back]);

  // keep the top of the section in view as the page changes
  useEffect(() => {
    if (mode === 'detail' || mode === 'select') {
      const r = top.current?.getBoundingClientRect();
      if (r && r.top < 0) top.current?.scrollIntoView({ block: 'start' });
    }
  }, [mode]);

  return (
    <div ref={top} className="relative scroll-mt-28">
      {mode === 'select' && <Party onPick={pick} />}
      {(mode === 'opening' || mode === 'rejoin') && (isSlash(arm) ? <SplitParty closing={mode === 'rejoin'} /> : <FadeParty closing={mode === 'rejoin'} />)}
      <AnimatePresence>
        {(mode === 'detail' || mode === 'closing') && (
          <motion.div
            key="page"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: mode === 'closing' || !cardIn ? 0 : 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: mode === 'closing' ? 0.3 : 0.35, delay: mode === 'closing' && !isSlash(arm) ? SHIELD_PULSE / 1000 : 0 }}
          >
            <JobPage exp={exp} onBack={back} swordRef={swordRef} showSword={planted} />
          </motion.div>
        )}
      </AnimatePresence>
      <FlightLayer flight={flight} onDone={flightDone} />
    </div>
  );
}
