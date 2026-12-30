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
 *         The Sony icon is then set in the circle on the blade.
 *   back  it pulses where it stands (the icon with it), pulls out of the ground, turns and slashes away; the party fades back in.
 *
 * The Shield of the Just (Leidos) has its own:
 *   open  the Leidos icon lifts out of its gauge and hangs where it was; shards of crystal light rush in and the shield
 *         forms in front of it; arrows and spears fly at the icon from every side and glance off the shield's ward in
 *         sparks; then the shield winds back and bashes into the job's card; it settles upright beside the page.
 *         The Leidos icon is then set in the shield's boss (the circle at its top).
 *   back  it pulses once where it stands, bashes out at the viewer (drawn back, thrust much bigger, back), and slides to the Leidos gauge, shrinking so its boss
 *         comes down on the icon's place; the shield fades there, leaving the icon, and the party fades back in.
 * The Trident of the Oracle (Aery): the Oracle's arm, whose part is to see another's destiny through:
 *   open  Aery is the light star: its icon lifts out of the gauge and a gold star of light opens round it; the trident
 *         gathers out of shards just under it, tip up toward it; the star brightens like a beacon (a pillar of light, rings
 *         going out); then on: the card shows, the trident forms on the page, and Aery's star shines over it.
 *   back  the star is selected as the icon was (a pulse, a ring); the trident drains up into it as light; it flares once,
 *         then travels back in an arc to Aery's place in the party, giving way to the icon as it lands.
 * The Sword of the Wise (Cal State LA): the Wise King raised a wall that kept the realm; here a shell of light.
 *   open  the sword crashes down out of the sky and buries half its blade, its pommel under the icon (cracks, debris, a
 *         shake); motes of light, the students, drift in; digital hexagons flicker into a sphere round the blade and the
 *         lights while lines of code glitch in round it, each in its own place and time; it glows; the card shows, the
 *         sword forms on the page with the icon in its pommel.
 *   back  as the father: pulse, out, and one cut through the icon's place in the party, where the icon is left.
 * Any arm without its own move (none now) uses a plain slash: the sword crosses the screen corner to corner, the
 * gauges split along the cut, and it flies back in to plant itself; back reverses it.
 * Where the card has no column for the arm (narrower than md), there is no arm on the page to start a back move from, so
 * every arm goes home as the trident does there: its icon, from the card's logo, travels back to its gauge (ArmReturn).
 * Back also returns the visitor to where they were when they chose the job: the window jumps back to that scroll
 * position, unseen, once the card has faded, and the icon flies to where its gauge will be at that position.
 * With reduced motion it simply switches (and still restores the scroll). The sword in flight is drawn on a fixed overlay so it can cross the whole
 * window; the planted sword is part of the page.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  'AERY LLC': 'trident',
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
const SHIELD_BACK = 1750; // the pulse, a bash out at the viewer, and the slide back to the Leidos gauge
const SHIELD_BASH = 820; // when the bash lands (the card goes with it)
/** Where the job icon sits in the arm, as a share of the arm's box (100 wide by 108 tall, tip up): the shield's boss, the
 * circle on the father's blade; and its size there, as a share of the box's height (40 px on the 16rem shield, 32 px on the 22rem sword). */
const ICON_IN: Partial<Record<BladeShape, { top: number; size: number }>> = { shield: { top: 24 / 108, size: 40 / 256 }, father: { top: 61.4 / 108, size: 32 / 352 }, wise: { top: 101 / 108, size: 32 / 352 } };
const FATHER_OUT = 2950; // the father's appearance, the arms' circle and meld, the rise and the cut
const FATHER_CUT_BACK = 760; // on the way back, about when the sword's slash reaches the Sony icon's place (the party comes back)
const WISE_SINK = 0.271; // how far the Sword of the Wise sits below its column's middle on the card: half its blade is under the ground line
const WISE_OUT = 3000; // the crash, the hexagon shell forming round the blade and the students, the code glitches, the glow
const WISE_PAGE = 2500; // when the card shows (all in by the end, when the planted sword on it takes over from the one in flight)
const FATHER_PAGE = 2780; // when the card shows, just after the cut
const ICON_ORBIT = { summon: 0.3, orbit: 0.8, dismiss: 0.45, dismissInto: true }; // the project card's arms, quicker, ending in the centre
const CRYSTAL = 480; // the shards gathering into the planted sword
const ORBIT_ARM_H = 78; // how tall an orbiting arm draws at the icon (0.72 of a 100-unit blade, in its 108-unit box)
const TRIDENT_OUT = 2650; // the star opening round the icon, the trident forming under it, the beacon
const TRIDENT_PAGE = 2350; // when the card shows, as it all fades
/**
 * Phones (below md): each arm plays its desktop move, but in a virtual window of PHONE_VIEW, scaled down into the middle
 * of the screen, with the icon starting from the middle rather than its gauge. The arm then shrinks into the emblem in the
 * card's header (a 'stow' flight), and on Back grows out of it again ('unstow') before its desktop back move.
 */
const PHONE_MQ = '(max-width: 767.98px)';
const PHONE_VIEW = { w: 640, h: 760 };
const STOW = 460; // the arm shrinking into the card's emblem, or growing back out of it
/** The window size the flights lay themselves out in: the virtual one while a phone move plays. Set when a job is chosen
 * or Back pressed (setVirtualView), never while drawing. */
let virtual: { w: number; h: number } | null = null;
function setVirtualView(on: boolean) {
  virtual = on ? PHONE_VIEW : null;
}
const viewW = () => virtual?.w ?? window.innerWidth;
const viewH = () => virtual?.h ?? window.innerHeight;
/** How the virtual window sits on the phone's screen: its scale and its top-left corner. */
function phoneStage() {
  const s = Math.min(window.innerWidth / PHONE_VIEW.w, window.innerHeight / PHONE_VIEW.h) * 0.96;
  return { s, ox: (window.innerWidth - PHONE_VIEW.w * s) / 2, oy: (window.innerHeight - PHONE_VIEW.h * s) / 2 };
}
const toVirtual = (p: { x: number; y: number }) => {
  const { s, ox, oy } = phoneStage();
  return { x: (p.x - ox) / s, y: (p.y - oy) / s };
};
/** In the virtual window: the icon at the middle, the 'section' the moves aim at, and where the arm comes to rest (as the
 * card's arm column would be: 11rem wide, 22rem tall, 16rem for the shield). */
// (functions, not constants: DOMRect exists only in the browser, and this module is also run to pre-render the page)
const phoneIcon = () => new DOMRect(PHONE_VIEW.w / 2 - 32, PHONE_VIEW.h * 0.5 - 32, 64, 64);
const phoneArea = () => new DOMRect(PHONE_VIEW.w * 0.08, PHONE_VIEW.h * 0.12, PHONE_VIEW.w * 0.84, PHONE_VIEW.h * 0.76);
const phoneRest = (arm: BladeShape) => {
  const h = arm === 'shield' ? 256 : 352;
  return new DOMRect(PHONE_VIEW.w / 2 - 88, PHONE_VIEW.h * 0.5 - h / 2, 176, h);
};
/** Where the job's icon sits in the resting arm, from the top of its box (as on the card), and its size there. */
const ICON_AT_REST: Record<string, { y: number; size: number }> = { shield: { y: 57, size: 40 }, father: { y: 151.8, size: 32 }, wise: { y: 118, size: 32 }, trident: { y: 32, size: 32 } };
const RETURN_BACK = 1300; // the trident's back: the star selected, the trident drained into it, its flight back to the gauge
/** Arms whose back is ArmReturn (the icon alone travels back); the father, the shield and the wise keep their own, but
 * use ArmReturn too when the arm is not on the page (a flight marked `home`). */
const hasReturn = (a: BladeShape) => a === 'trident';
/** Arms with their own summon (icon singled out, party fades, card built unseen, a pulse before leaving); the rest slash. */
const isSlash = (a: BladeShape) => a !== 'shield' && a !== 'father' && a !== 'trident' && a !== 'wise';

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

/** The stat sheet's title: the job, shortened to fit (by company, as in lib/data.ts). */
const CLASS_TITLE: Record<string, string> = {
  'SONY PICTURES ENTERTAINMENT': 'AI S.W.E',
  'LEIDOS QTC MANAGEMENT': 'S.W.E',
  'AERY LLC': 'S.W.E',
  'CALIFORNIA STATE UNIVERSITY, LOS ANGELES': 'TA',
};
/** The member's stat sheet: the same four rows for every job, all taken from its data. */
function Stats({ exp }: { exp: Experience }) {
  const served = monthsServed(exp.period);
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-baseline gap-2">
      <dt className="shrink-0 font-mono text-[0.5625rem] tracking-[0.3em] text-foreground/45">{label}</dt>
      <span aria-hidden="true" className="min-w-2 flex-1 -translate-y-[0.1875rem] border-b border-dotted border-glow/25" />
      <dd className="truncate font-mono text-[0.6875rem] text-foreground/85">{value}</dd>
    </div>
  );
  return (
    <dl className="party-stats relative mt-3 space-y-1.5 rounded-sm border border-glow/20 bg-background/45 px-3 py-2.5 transition-colors duration-300 group-hover:border-glow/45 group-focus-visible:border-glow/45">
      {/* corner ticks, like the menu's windows */}
      <span aria-hidden="true" className="absolute -left-px -top-px h-2 w-2 border-l border-t border-glow/70" />
      <span aria-hidden="true" className="absolute -right-px -top-px h-2 w-2 border-r border-t border-glow/70" />
      <span aria-hidden="true" className="absolute -bottom-px -left-px h-2 w-2 border-b border-l border-glow/70" />
      <span aria-hidden="true" className="absolute -bottom-px -right-px h-2 w-2 border-b border-r border-glow/70" />
      {row('TITLE', CLASS_TITLE[exp.company] ?? exp.role)}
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
          {/* one lit pip per skill, no empty ones */}
          <span aria-hidden="true" className="inline-flex gap-[0.1875rem]">
            {exp.stack.map((_, k) => (
              <span key={k} className="h-2 w-1 -skew-x-12 bg-glow shadow-[0_0_4px_var(--glow)]" />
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
      <span className="pl-[0.4em] font-mono text-[0.625rem] tracking-[0.4em] text-foreground/55">CHOOSE A PARTY MEMBER TO EXAMINE</span>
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
      <p className="mt-1 truncate font-mono text-[0.625rem] text-foreground/55">{exp.role}</p>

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
      <div className="grid grid-cols-1 gap-x-4 gap-y-10 min-[27.5rem]:grid-cols-2 xl:grid-cols-4">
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
function FadeParty({ closing, flat = false }: { closing: boolean; flat?: boolean }) {
  const s = flat ? 1 : 0.97; // flat (phones): opacity only, so the icon's gauge can be measured where it will stay
  return (
    <motion.div initial={closing ? { opacity: 0, scale: s } : { opacity: 1, scale: 1 }} animate={closing ? { opacity: 1, scale: 1 } : { opacity: 0, scale: s }} transition={{ duration: 0.35 }}>
      <Party interactive={false} />
    </motion.div>
  );
}

// ─── the job's page ──────────────────────────────────────────────────────────

function JobPage({ exp, onBack, swordRef, showSword }: { exp: Experience; onBack: () => void; swordRef: React.RefObject<HTMLDivElement | null>; showSword: boolean }) {
  const arm = armOf(exp);
  const label = 'font-mono text-[0.625rem] tracking-[0.25em] text-foreground/50';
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
            {/* on a phone the logo waits, unseen, while the icon in flight settles into its place */}
            <span className={`job-logo inline-flex ${showSword ? '' : 'max-md:opacity-0'}`}>
              <CompanyLogo exp={exp} size={64} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-title text-xs tracking-[0.35em] text-gold/90">{ARM_NAMES[arm].toUpperCase()}</p>
              <h3 className="font-title text-2xl leading-tight tracking-[0.06em] sm:text-3xl">{exp.company}</h3>
              <p className="text-sm text-foreground/80">{exp.role}</p>
            </div>
            {/* phones: the arm, shrunk into an emblem beside the title (on wider screens it stands in its own column) */}
            <span className="phone-emblem pointer-events-none h-14 w-[3.25rem] shrink-0 md:hidden" aria-hidden="true" style={{ opacity: showSword ? 1 : 0 }}>
              <ArmArt arm={arm} glow className="h-full w-full" />
            </span>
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

          <ul className="mt-5 space-y-1.5 text-[0.8125rem] leading-relaxed text-foreground/75">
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
              <span key={t} className="rounded-sm border border-glow/25 px-1.5 py-0.5 font-mono text-[0.625rem] text-foreground/75">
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
              {arm === 'trident' ? (
                // butt in the ground, tip up toward Aery's star
                <div className="arm-clip absolute left-1/2 top-0 bottom-[8%] w-[15.8rem] -translate-x-1/2 overflow-hidden" style={{ opacity: showSword ? 1 : 0 }}>
                  <ArmArt arm={arm} glow className="arm-art absolute -bottom-2 left-0 h-[17rem] w-[15.8rem]" />
                </div>
              ) : arm === 'shield' ? (
                <div className="absolute left-1/2 top-0 h-[16rem] w-[14.8rem] -translate-x-1/2" style={{ opacity: showSword ? 1 : 0 }}>
                  <ArmArt arm={arm} glow className="arm-art h-full w-full" />
                </div>
              ) : (
                <div className="arm-clip absolute left-1/2 top-0 bottom-[8%] w-[20.4rem] -translate-x-1/2 overflow-hidden" style={{ opacity: showSword ? 1 : 0 }}>
                  <ArmArt arm={arm} glow className={`arm-art absolute left-0 h-[22rem] w-[20.4rem] rotate-180 ${arm === 'wise' ? 'top-[5.96rem]' : 'top-0'}`} />
                </div>
              )}
              {arm === 'trident' && (
                // the star its light reached, still shining over it
                <div className="arm-icon absolute left-1/2 top-0 h-16 w-16 -translate-x-1/2" style={{ opacity: showSword ? 1 : 0 }}>
                  <div className="absolute inset-0 animate-pulse">
                    <DreamStar />
                  </div>
                  <div className="absolute left-1/2 top-1/2 -ml-4 -mt-4">
                    <FlightIcon exp={exp} size={32} />
                  </div>
                </div>
              )}
              {(arm === 'shield' || arm === 'father' || arm === 'wise') && (
                // the job's icon, set in the arm once it has landed: in the shield's boss, the circle on the father's blade, the wise's pommel
                <div className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 ${arm === 'shield' ? 'top-[3.56rem] h-10 w-10' : arm === 'wise' ? 'top-[7.39rem] h-8 w-8' : 'top-[9.49rem] h-8 w-8'}`}>
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-glow"
                    style={{ boxShadow: '0 0 12px var(--glow)' }}
                    initial={false}
                    animate={showSword && arm !== 'wise' ? { scale: [0.6, 2.4], opacity: [0.9, 0] } : { scale: 0.6, opacity: 0 }}
                    transition={{ duration: 0.5, delay: 0.15 }}
                  />
                  <motion.div
                    className="arm-icon absolute inset-0"
                    style={{ filter: 'drop-shadow(0 0 8px var(--glow))' }}
                    initial={false}
                    animate={{ opacity: showSword ? 1 : 0, scale: showSword ? 1 : 0.4 }}
                    transition={{ duration: showSword && arm !== 'wise' ? 0.35 : 0, delay: showSword && arm !== 'wise' ? 0.15 : 0, ease: 'backOut' }}
                  >
                    <FlightIcon exp={exp} size={arm === 'shield' ? 40 : 32} />
                  </motion.div>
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
type Flight = { kind: 'out' | 'land' | 'back' | 'stow' | 'unstow'; arm: BladeShape; rest?: DOMRect; area?: DOMRect; from?: Point; icon?: DOMRect; exp?: Experience; star?: DOMRect; art?: DOMRect; clip?: DOMRect; to?: { x: number; y: number }; home?: boolean; phone?: boolean } | null;

/** The icon at 72 px, its box exactly round it, so the icon is centred where it is placed and a clip at 50% cuts it
 * down the middle. (CompanyLogo used to pull itself 6 px left, which this box gave back with padding; it no longer does.) */
function FlightIcon({ exp, size = 72 }: { exp: Experience; size?: number }) {
  return (
    <div style={{ width: size }}>
      <CompanyLogo exp={exp} size={size} />
    </div>
  );
}

/** The icon singled out: it lifts and pulses where it sat in its gauge (centred on c), until `gone` (a fraction of t). */
function LiftedIcon({ exp, c, t, gone, cut }: { exp: Experience; c: { x: number; y: number }; t: number; gone: number; cut?: number }) {
  const pulse = { opacity: [0, 1, 1, 1], scale: [0.8, 1, 1.22, 1] };
  const pt = [0, 0.1, 0.2, 0.3].map((v) => v / t); // lift in 0.1 s, then one pulse
  const box = { x: c.x, y: c.y, marginLeft: -36, marginTop: -36 };
  const ring = (
    <motion.span
      className="absolute left-0 top-0 h-[4.5rem] w-[4.5rem] rounded-full border-2 border-glow"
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
          <FlightIcon exp={exp} />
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
        <FlightIcon exp={exp} />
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
            <FlightIcon exp={exp} />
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
  const w = Math.min(180, viewW() * 0.42);
  const h = 110;
  return (
    <div className="absolute" style={{ left: c.x - w / 2, top: c.y - h / 2, width: w, height: h }}>
      <ArmigerBurst castId={cast} timing={ICON_ORBIT} omit={['father']} between={children({ x: w / 2, y: h / 2 })} />
    </div>
  );
}

/** The Sword of the Father's open: appear above the icon, the arms circle it and go, then the sword drops straight through it. */
function FatherFlight({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const vw = viewW();
  const vh = viewH();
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

const swordH = () => Math.min(viewH() * 0.7, 560); // an arm's height in the shared flight layer
/** Where the shield stands for the volley and where its bash lands (both in window px), and its height in flight. */
function shieldGeom(area?: DOMRect) {
  const vw = viewW();
  const vh = viewH();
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
    const wind = (SHIELD_PULSE + 200) / SHIELD_BACK; // drawn back
    const bash = SHIELD_BASH / SHIELD_BACK; // thrust out at the viewer
    const k = (SHIELD_BASH + 170) / SHIELD_BACK; // back to its size, and away
    const D = flight.to;
    // it shrinks as it flies so that its boss, with the icon in it, comes down on the icon's place in the gauge
    const sF = s0 * 0.6;
    const boss = (0.5 - ICON_IN.shield!.top) * H; // the boss above the shield's middle, at scale 1
    const end = D ? { x: D.x, y: D.y + boss * sF } : { x: -W, y: vh * 0.5 };
    const iconPx = ICON_IN.shield!.size * H;
    const grow = 64 / (iconPx * sF); // the icon's own scale at the end, to the gauge's 64 px
    return (
      <>
      {/* the bash: a ring of force bursting out round the shield's face, toward the viewer, and a flash */}
      <motion.span
        className="absolute left-0 top-0 rounded-full border-2 border-glow"
        style={{ width: H * s0, height: H * s0, marginLeft: (-H * s0) / 2, marginTop: (-H * s0) / 2, x: from.x, y: from.y - 6, boxShadow: '0 0 24px var(--glow), inset 0 0 24px color-mix(in srgb, var(--glow) 40%, transparent)' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0.5, 2.6], opacity: [1, 0] }}
        transition={{ duration: 0.5, delay: SHIELD_BASH / 1000 - 0.03, ease: 'easeOut' }}
      />
      <motion.span
        className="absolute left-0 top-0 rounded-full"
        style={{ width: H * s0 * 1.4, height: H * s0 * 1.4, marginLeft: (-H * s0 * 1.4) / 2, marginTop: (-H * s0 * 1.4) / 2, x: from.x, y: from.y - 6, background: 'radial-gradient(circle, color-mix(in srgb, var(--blade-tip) 55%, transparent), color-mix(in srgb, var(--glow) 25%, transparent) 40%, transparent 70%)' }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 1.3], opacity: [0.9, 0] }}
        transition={{ duration: 0.4, delay: SHIELD_BASH / 1000 - 0.03 }}
      />
      <motion.div
        className="absolute left-0 top-0"
        style={box}
        initial={{ x: from.x, y: from.y, scale: s0, rotate: 0, opacity: 1 }}
        animate={{
          // the bash comes at the viewer: drawn back (smaller), then thrust out of the screen (much bigger), back, and the slide home
          x: [from.x, from.x, from.x, from.x, from.x, from.x, end.x],
          y: [from.y, from.y, from.y, from.y + 4, from.y - 6, from.y, end.y],
          scale: [s0, s0 * 1.1, s0, s0 * 0.88, s0 * 1.65, s0, D ? sF : 1],
          rotate: [0, 0, 0, 0, 0, 0, D ? 0 : -20],
          opacity: [1, 1, 1, 1, 1, 1, D ? 1 : 0.6],
        }}
        transition={{ duration: SHIELD_BACK / 1000, times: [0, p / 2, p, wind, bash, k, 1], ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn', 'easeOut', 'easeInOut'] }}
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
        {/* the shield fades as it nears the gauge, leaving the icon */}
        <motion.div className="relative h-full w-full" animate={D ? { opacity: [1, 1, 0] } : undefined} transition={{ duration: SHIELD_BACK / 1000, times: [0, 0.8, 0.96] }}>
          <ArmArt arm="shield" glow className="h-full w-full" />
        </motion.div>
        {flight.exp && D && (
          <motion.div
            className="absolute left-1/2"
            style={{ top: `${ICON_IN.shield!.top * 100}%`, marginLeft: -iconPx / 2, marginTop: -iconPx / 2, filter: 'drop-shadow(0 0 8px var(--glow))' }}
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1, grow] }}
            transition={{ duration: SHIELD_BACK / 1000, times: [0, k, 1], ease: 'easeInOut' }}
          >
            <FlightIcon exp={flight.exp} size={iconPx} />
          </motion.div>
        )}
      </motion.div>
      </>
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
          <FlightIcon exp={flight.exp} />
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

/** A four-pointed star, centred in a 100×100 box: the dream the trident's light reaches. */
function DreamStar() {
  return (
    <svg viewBox="-50 -50 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
      <path d="M0 -50 C3 -12 12 -3 50 0 C12 3 3 12 0 50 C-3 12 -12 3 -50 0 C-12 -3 -3 -12 0 -50 Z" fill="var(--gold)" style={{ filter: 'drop-shadow(0 0 6px var(--gold)) drop-shadow(0 0 16px var(--glow))' }} />
      <circle r="5" fill="var(--blade-tip)" />
    </svg>
  );
}

/** Renders its children only after `ms` (a part of a move that starts later, such as shards that gather when they mount). */
function Later({ ms, children }: { ms: number; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setOn(true), ms);
    return () => window.clearTimeout(t);
  }, [ms]);
  return on ? <>{children}</> : null;
}

/**
 * The Trident of the Oracle's open (Aery): Aery is the light star. Its icon lifts out of the gauge and a gold star of
 * light opens round it; the trident gathers out of shards just under it, tip up toward it; then the star brightens
 * like a beacon (a pillar of light up the window, rings going out); then on: all fades as the card shows, and the
 * trident forms on the page with the star over it.
 */
function TridentFlight({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const vw = viewW();
  const vh = viewH();
  const T = TRIDENT_OUT / 1000;
  const H = Math.min(vh * 0.36, 300);
  const W = H * (100 / 108);
  const ic = flight.icon;
  const C = ic ? { x: ic.left + ic.width / 2, y: ic.top + ic.height / 2 } : { x: vw * 0.5, y: vh * 0.4 };
  const SZ = Math.min(150, vw * 0.34); // the star round the icon
  // the trident stands under the star, its tip just below it, as big as the room under the icon allows
  const gap = SZ * 0.32;
  const s = Math.max(0.4, Math.min(0.72, (vh - 24 - (C.y + gap)) / (H * 0.93)));
  const TC = { x: C.x, y: C.y + gap + H * 0.463 * s };
  const box = new DOMRect(TC.x - (W * s) / 2, TC.y - (H * s) / 2, W * s, H * s);

  // timeline (s)
  const STAR = [0.3, 0.62]; // the star opens round the icon
  const FORM = 0.62; // the shards start gathering into the trident
  const SHOWN = FORM + CRYSTAL / 1000 - 0.08; // the trident is there
  const BEACON = [SHOWN + 0.22, SHOWN + 0.95]; // the star brightens and throws its light
  const f = (v: number) => v / T;

  const ring = (d: number, k: number) => (
    <motion.span
      key={k}
      className="absolute left-0 top-0 rounded-full border-2"
      style={{ x: C.x, y: C.y, width: SZ, height: SZ, marginLeft: -SZ / 2, marginTop: -SZ / 2, borderColor: 'var(--gold)', boxShadow: '0 0 18px var(--gold), inset 0 0 12px color-mix(in srgb, var(--gold) 40%, transparent)' }}
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: [0.5, 3.2], opacity: [0.9, 0] }}
      transition={{ duration: 0.9, delay: d, ease: 'easeOut' }}
    />
  );

  return (
    // everything fades as the card comes in; done when it has
    <motion.div className="absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} transition={{ duration: T, times: [0, f(T - 0.3), 1] }} onAnimationComplete={onDone}>
      {/* the beacon's pillar: up from the star to the top of the window, a soft wide glow round a bright core */}
      {[
        { w: 70, bg: 'linear-gradient(to top, color-mix(in srgb, var(--gold) 45%, transparent), transparent)', blur: 'blur(14px)' },
        { w: 4, bg: 'linear-gradient(to top, var(--blade-tip), color-mix(in srgb, var(--gold) 70%, transparent) 60%, transparent)', blur: 'drop-shadow(0 0 6px var(--gold))' },
      ].map((p) => (
        <motion.div
          key={p.w}
          className="absolute top-0"
          style={{ left: C.x - p.w / 2, width: p.w, height: C.y, background: p.bg, filter: p.blur, transformOrigin: '50% 100%' }}
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: [0, 0, 1, 1], opacity: [0, 0, 1, 0.5] }}
          transition={{ duration: T, times: [0, f(BEACON[0]), f(BEACON[0] + 0.25), 1], ease: 'easeOut' }}
        />
      ))}

      {/* the star of light: opens round the icon, glows while the trident forms, brightens like a beacon, then holds */}
      <motion.div
        className="absolute left-0 top-0"
        style={{ x: C.x, y: C.y, width: SZ, height: SZ, marginLeft: -SZ / 2, marginTop: -SZ / 2 }}
        initial={{ opacity: 0, scale: 0.2, rotate: 45 }}
        animate={{ opacity: [0, 0, 0.75, 0.75, 1, 0.9], scale: [0.2, 0.2, 1, 1, 1.45, 1.15], rotate: [45, 45, 0, 0, 0, 0] }}
        transition={{ duration: T, times: [0, f(STAR[0]), f(STAR[1]), f(BEACON[0]), f(BEACON[0] + 0.2), f(BEACON[1])], ease: 'easeOut' }}
      >
        <DreamStar />
      </motion.div>
      {/* its light, swelling with the beacon */}
      <motion.span
        className="absolute left-0 top-0 rounded-full"
        style={{ x: C.x, y: C.y, width: SZ * 2.4, height: SZ * 2.4, marginLeft: -SZ * 1.2, marginTop: -SZ * 1.2, background: 'radial-gradient(circle, color-mix(in srgb, var(--blade-tip) 70%, transparent), color-mix(in srgb, var(--gold) 30%, transparent) 30%, transparent 65%)' }}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 0, 0.35, 0.35, 1, 0.45], scale: [0.5, 0.5, 0.8, 0.8, 1.2, 1] }}
        transition={{ duration: T, times: [0, f(STAR[0]), f(STAR[1]), f(BEACON[0]), f(BEACON[0] + 0.2), f(BEACON[1])] }}
      />
      {[0, 0.22, 0.44].map((d, k) => ring(BEACON[0] + d, k))}

      {/* Aery: the heart of the star */}
      {flight.exp && <LiftedIcon exp={flight.exp} c={C} t={T} gone={1} />}

      {/* the trident: shards gather under the star, then it stands there, tip up toward the light */}
      <Later ms={FORM * 1000}>
        <CrystalForm rest={box} onDone={() => {}} />
      </Later>
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }}
        initial={{ x: TC.x, y: TC.y + 14, scale: s, opacity: 0 }}
        animate={{ y: [TC.y + 14, TC.y + 14, TC.y, TC.y - 6, TC.y], opacity: [0, 0, 1, 1, 1] }}
        transition={{ duration: T, times: [0, f(SHOWN - 0.05), f(SHOWN + 0.15), f(BEACON[0] + 0.2), f(BEACON[1])], ease: 'easeOut' }}
      >
        <ArmArt arm="trident" glow className="h-full w-full" />
      </motion.div>
      {/* the light running up the trident into the star as the beacon lights */}
      <motion.span
        className="absolute left-0 top-0 rounded-full"
        style={{ x: C.x, y: TC.y - H * 0.463 * s, width: 60, height: 60, marginLeft: -30, marginTop: -30, background: 'radial-gradient(circle, var(--blade-tip), color-mix(in srgb, var(--glow) 55%, transparent) 40%, transparent 70%)' }}
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [1, 0], scale: [0.4, 1.6], y: [TC.y - H * 0.463 * s, C.y] }}
        transition={{ duration: 0.3, delay: BEACON[0] - 0.12, ease: 'easeIn' }}
      />
    </motion.div>
  );
}

/**
 * Back, for the arms that keep the job's icon (the father's guard, the shield's boss, the trident's star): the icon is
 * selected as it was on the way in (a pulse, a ring going out); the arm drains into it as light; it flares once; then
 * it travels across the window, in an arc, to its place in the party, where the gauge takes it back. With no arm on the
 * page (a phone) it starts from the card's logo and only the icon travels; only the trident brings its star.
 */
function ArmReturn({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const vw = viewW();
  const vh = viewH();
  const T = RETURN_BACK / 1000;
  const star = flight.arm === 'trident';
  const st = flight.star; // the icon on the page (for the trident, its star)
  const S = st ? { x: st.left + st.width / 2, y: st.top + st.height / 2 } : { x: vw * 0.5, y: vh * 0.4 };
  const SZ = st ? st.width : 64; // the star's size, or the icon's
  const s0 = (star ? 32 : Math.min(SZ, 64)) / 72; // the icon's size on the page, as a share of the 72 px flight icon
  const sE = 64 / 72; // its size in the gauge
  const D = flight.to ?? { x: S.x, y: S.y };
  const mid = { x: (S.x + D.x) / 2, y: Math.min(S.y, D.y) - Math.min(120, Math.abs(S.x - D.x) * 0.25 + 40) };
  const art = flight.art; // the arm, where it rests on the page
  const clip = flight.clip; // the ground it is planted in hides part of it
  const tone = star ? 'var(--gold)' : 'var(--glow)';

  // timeline (s)
  const DRAIN = [0.15, 0.55];
  const FLARE = 0.55;
  const TRAVEL = [0.68, T - 0.06];
  const f = (v: number) => v / T;
  const tt = [0, f(0.12), f(0.35), f(FLARE), f(FLARE + 0.1), f(TRAVEL[0]), f((TRAVEL[0] + TRAVEL[1]) / 2), f(TRAVEL[1]), 1];
  const far = clip ? Math.min(clip.bottom, art?.bottom ?? clip.bottom) : art?.bottom; // where the light starts its run up the arm

  const drained = art && (
    <motion.div
      className="absolute"
      style={{ left: art.left - (clip?.left ?? 0), top: art.top - (clip?.top ?? 0), width: art.width, height: art.height, transformOrigin: `${S.x - art.left}px ${S.y - art.top}px` }}
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: [1, 1, 0], scale: [1, 1, 0.08] }}
      transition={{ duration: DRAIN[1], times: [0, DRAIN[0] / DRAIN[1], 1], ease: 'easeIn' }}
    >
      <ArmArt arm={flight.arm} glow className={`h-full w-full ${flight.arm === 'father' ? 'rotate-180' : ''}`} />
    </motion.div>
  );

  return (
    <>
      {/* the arm, draining into the icon as light */}
      {drained && (clip ? <div className="absolute overflow-hidden" style={{ left: clip.left, top: clip.top, width: clip.width, height: clip.height }}>{drained}</div> : drained)}
      {art && far !== undefined && (
        <motion.span
          className="absolute left-0 top-0 h-10 w-10 rounded-full"
          style={{ x: S.x, marginLeft: -20, marginTop: -20, background: 'radial-gradient(circle, var(--blade-tip), color-mix(in srgb, var(--glow) 55%, transparent) 40%, transparent 70%)' }}
          initial={{ y: far, opacity: 0 }}
          animate={{ y: [far, S.y], opacity: [0, 1, 1, 0] }}
          transition={{ duration: DRAIN[1] - DRAIN[0], delay: DRAIN[0], ease: 'easeIn', opacity: { duration: DRAIN[1] - DRAIN[0], delay: DRAIN[0], times: [0, 0.2, 0.85, 1] } }}
        />
      )}

      {/* the selection ring, as the icon had on the way in, and the flare's rings */}
      <motion.span
        className="absolute left-0 top-0 rounded-full border-2 border-glow"
        style={{ x: S.x, y: S.y, width: SZ, height: SZ, marginLeft: -SZ / 2, marginTop: -SZ / 2, boxShadow: '0 0 14px var(--glow)' }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 2.2], opacity: [0.9, 0] }}
        transition={{ duration: 0.45, delay: 0.12 }}
      />
      {[0, 0.12].map((d) => (
        <motion.span
          key={d}
          className="absolute left-0 top-0 rounded-full border-2"
          style={{ x: S.x, y: S.y, width: SZ, height: SZ, marginLeft: -SZ / 2, marginTop: -SZ / 2, borderColor: tone, boxShadow: `0 0 16px ${tone}` }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: [0.5, 3], opacity: [0.9, 0] }}
          transition={{ duration: 0.6, delay: FLARE + d, ease: 'easeOut' }}
        />
      ))}

      {/* the icon (in the trident's star): pulse, flare, then the journey back */}
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: 0, height: 0 }}
        initial={{ x: S.x, y: S.y }}
        animate={{ x: [S.x, S.x, S.x, S.x, S.x, S.x, mid.x, D.x, D.x], y: [S.y, S.y, S.y, S.y, S.y, S.y, mid.y, D.y, D.y] }}
        transition={{ duration: T, times: tt, ease: 'easeInOut' }}
        onAnimationComplete={onDone}
      >
        <motion.div
          className="absolute"
          style={{ width: SZ, height: SZ, left: -SZ / 2, top: -SZ / 2 }}
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: [1, 1, 1.35, 1, 1.6, 1.15, 1, 0.6, 0.6], opacity: [1, 1, 1, 1, 1, 1, 1, 0, 0] }}
          transition={{ duration: T, times: tt }}
        >
          <div className="absolute rounded-full" style={{ inset: -SZ * 0.6, background: `radial-gradient(circle, color-mix(in srgb, var(--blade-tip) 60%, transparent), color-mix(in srgb, ${tone} 25%, transparent) 35%, transparent 70%)` }} />
          {star && <DreamStar />}
        </motion.div>
        <motion.div
          className="absolute"
          style={{ left: -36, top: -36, filter: 'drop-shadow(0 0 10px var(--glow))' }}
          initial={{ scale: s0 }}
          animate={{ scale: [s0, s0, s0 * 1.3, s0, s0 * 1.5, s0 * 1.1, (s0 * 1.1 + sE) / 2 + 0.08, sE, sE] }}
          transition={{ duration: T, times: tt }}
        >
          <FlightIcon exp={flight.exp ?? EXPERIENCES[0]} />
        </motion.div>
      </motion.div>
    </>
  );
}

/**
 * The Sword of the Father's back: it pulses where it stands, pulls out of the ground and turns to aim at the Sony icon's
 * place in the party; then one slash, straight through that place and on off the window. The icon rides on the blade's
 * circle until the cut, and is left there, at the gauge's size, as the party comes back.
 */
function FatherBack({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const vw = viewW();
  const vh = viewH();
  const rest = flight.rest!;
  const D = flight.to!;
  const arm = flight.arm; // the father, or the wise
  const H = swordH();
  const W = H * (100 / 108);
  const restS = rest.height / H;
  const c = { x: rest.left + rest.width / 2, y: rest.top + rest.height * (0.5 + (arm === 'wise' ? WISE_SINK : 0)) };
  const up = { x: c.x, y: c.y - (arm === 'wise' ? rest.height * 0.42 : 80) }; // up out of the ground (the wise has half its blade in it)
  const ground = rest.top + rest.height * 0.92; // the card's ground line: what is under it stays hidden until it is out
  const sS = 0.62; // its size in the slash
  // the line of the cut: from above the planted sword, through the icon's place, on off the window
  const v0 = { x: D.x - up.x, y: D.y - up.y };
  const len = Math.hypot(v0.x, v0.y) || 1;
  const v = { x: v0.x / len, y: v0.y / len };
  const far = Math.hypot(vw, vh);
  const start = { x: D.x - v.x * Math.min(len, far * 0.6), y: D.y - v.y * Math.min(len, far * 0.6) };
  const end = { x: D.x + v.x * far * 0.5, y: D.y + v.y * far * 0.5 };
  // tip up is 0°; the slash points the tip along v (a turn on from point down, 180°)
  let aim = (Math.atan2(v.x, -v.y) * 180) / Math.PI;
  while (aim < 180) aim += 360;

  // timeline (ms → shares)
  const P = SHIELD_PULSE;
  const RISE = P + 170;
  const TURN = RISE + 150;
  const SL = 360; // the whole slash, start to end
  const toD = Math.hypot(D.x - start.x, D.y - start.y) / Math.hypot(end.x - start.x, end.y - start.y);
  const CUT = TURN + SL * toD; // the blade passes the icon's place
  const T = TURN + SL;
  const f = (ms: number) => ms / T;
  const times = [0, f(P / 2), f(P), f(RISE), f(TURN), 1];

  // the icon on the blade's circle: below the sword's middle by d (tip up), turned with the sword
  const d = (ICON_IN[arm]!.top - 0.5) * H;
  const at = (p: { x: number; y: number }, deg: number, s: number) => {
    const r = (deg * Math.PI) / 180;
    return { x: p.x - d * s * Math.sin(r), y: p.y + d * s * Math.cos(r) };
  };
  const i0 = at(c, 180, restS);
  const i1 = at(c, 180, restS * 1.1);
  const i3 = at(up, 180, restS);
  const i4 = at(start, aim, sS);
  const iconPage = ICON_IN[arm]!.size * rest.height; // 32 px
  const it = [0, f(P / 2), f(P), f(RISE), f(TURN), f(CUT), 1];

  return (
    <>
      {/* the streak of the cut, through the icon's place */}
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${vw} ${vh}`}>
        <motion.line
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          stroke="var(--glow)"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 0 8px var(--glow))' }}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: [1, 1, 0] }}
          transition={{ pathLength: { duration: SL / 1000, delay: TURN / 1000, ease: 'linear' }, opacity: { duration: (SL + 400) / 1000, delay: TURN / 1000, times: [0, 0.6, 1] } }}
        />
      </svg>
      {/* the flash where it cuts through */}
      <motion.span
        className="absolute left-0 top-0 h-28 w-28 rounded-full"
        style={{ x: D.x, y: D.y, marginLeft: -56, marginTop: -56, background: 'radial-gradient(circle, var(--blade-tip), color-mix(in srgb, var(--glow) 55%, transparent) 40%, transparent 70%)' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0.3, 1.6], opacity: [1, 0] }}
        transition={{ duration: 0.4, delay: CUT / 1000 - 0.02 }}
      />
      {/* the sword: what is in the ground stays hidden until it has come up out of it */}
      <motion.div
        className="absolute inset-0"
        initial={{ clipPath: `inset(0px 0px ${Math.max(0, vh - ground)}px 0px)` }}
        animate={{ clipPath: [`inset(0px 0px ${Math.max(0, vh - ground)}px 0px)`, `inset(0px 0px ${Math.max(0, vh - ground)}px 0px)`, 'inset(0px 0px -4000px 0px)'] }}
        transition={{ duration: T / 1000, times: [0, f(RISE) - 0.002, f(RISE)] }}
      >
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }}
        initial={{ x: c.x, y: c.y, rotate: 180, scale: restS }}
        animate={{
          x: [c.x, c.x, c.x, up.x, start.x, end.x],
          y: [c.y, c.y, c.y, up.y, start.y, end.y],
          rotate: [180, 180, 180, 180, aim, aim],
          scale: [restS, restS * 1.1, restS, restS, sS, sS],
        }}
        transition={{ duration: T / 1000, times, ease: ['easeOut', 'easeIn', 'easeOut', 'easeInOut', 'linear'] }}
        onAnimationComplete={onDone}
      >
        <ArmArt arm={arm} glow className="h-full w-full" />
      </motion.div>
      </motion.div>
      {/* the job's icon: on the blade (the wise: its pommel), then left at its place as the blade goes through */}
      {flight.exp && (
        <motion.div
          className="absolute left-0 top-0"
          style={{ marginLeft: -36, marginTop: -36, filter: 'drop-shadow(0 0 10px var(--glow))' }}
          initial={{ x: i0.x, y: i0.y, scale: iconPage / 72 }}
          animate={{
            x: [i0.x, i1.x, i0.x, i3.x, i4.x, D.x, D.x],
            y: [i0.y, i1.y, i0.y, i3.y, i4.y, D.y, D.y],
            scale: [iconPage / 72, (iconPage / 72) * 1.1, iconPage / 72, iconPage / 72, iconPage / 72, 64 / 72, 64 / 72],
          }}
          transition={{ duration: T / 1000, times: it, ease: ['easeOut', 'easeIn', 'easeOut', 'easeInOut', 'linear', 'easeOut'] }}
        >
          <FlightIcon exp={flight.exp} />
        </motion.div>
      )}
    </>
  );
}

/** Hexagon points (pointy top) round 0,0 with radius r, for an SVG polygon. */
const hexPoints = (r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = ((60 * k - 90) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

/** Snippets of the courses (data structures, algorithms, OOP) that glitch in round the shell. */
const GLITCH_CODE = ['stack.push(node);', 'while (lo <= hi) {', 'def bfs(g, s):', 'O(log n)', 'class Node<T> {', 'queue.offer(x);', 'return memo[n];', 'mid = (lo + hi) / 2'];
/** Where they appear (shares of the window, clear of the middle) and when (s): each at its own time. */
const GLITCH_AT = [
  { x: 0.1, y: 0.16, t: 0.85 },
  { x: 0.74, y: 0.84, t: 1.05 },
  { x: 0.8, y: 0.18, t: 1.3 },
  { x: 0.08, y: 0.76, t: 1.5 },
  { x: 0.42, y: 0.12, t: 1.7 },
  { x: 0.62, y: 0.92, t: 1.9 },
  { x: 0.26, y: 0.46, t: 2.05 },
  { x: 0.88, y: 0.52, t: 2.25 },
];

/** A line of code glitching in and out: jitter, a red and cyan split, slices torn off. */
function CodeGlitch({ x, y, text, delay }: { x: number; y: number; text: string; delay: number }) {
  return (
    <motion.span
      className="absolute left-0 top-0 whitespace-nowrap font-mono text-[0.6875rem] tracking-wider text-glow sm:text-xs"
      style={{ x, y, textShadow: '2px 0 rgba(255, 40, 90, 0.65), -2px 0 rgba(0, 220, 255, 0.65)' }}
      initial={{ opacity: 0 }}
      animate={{
        opacity: [0, 0.9, 0.15, 0.85, 0, 0.7, 0],
        x: [x, x - 7, x + 5, x, x + 9, x - 3, x],
        clipPath: ['inset(0 0 0 0)', 'inset(0 0 55% 0)', 'inset(40% 0 0 0)', 'inset(0 0 0 0)', 'inset(20% 0 30% 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)'],
      }}
      transition={{ duration: 0.55, delay, times: [0, 0.12, 0.25, 0.4, 0.55, 0.75, 1], ease: 'linear' }}
    >
      {text}
    </motion.span>
  );
}

/**
 * The Sword of the Wise's open (Cal State LA). The Wise King raised a wall that kept the realm; here the wall is a
 * shell of light, as a teacher keeps a class. The icon is singled out; the sword comes crashing down out of the sky and
 * buries its blade in the ground, its pommel under the icon (cracks, debris, the window shakes); motes of light, the
 * students, drift in; digital hexagons flicker into a sphere round the blade and the lights, while lines of code
 * glitch in round it, each in its own place and time; the shell glows and a scan line crosses it; the card shows.
 */
function WiseFlight({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const vw = viewW();
  const vh = viewH();
  const T = WISE_OUT / 1000;
  const ic = flight.icon;
  const C = ic ? { x: ic.left + ic.width / 2, y: ic.top + ic.height / 2 } : { x: vw * 0.5, y: vh * 0.35 };
  const rest = flight.rest; // where it stands on the card (none on a phone: the card has no column for it)
  const stay = !!rest; // it lands there and stays: the card comes in round it
  const Hs = rest ? rest.height : Math.max(150, Math.min(vh * 0.4, 320, (vh - 60 - C.y) / 0.62));
  const W = Hs * (100 / 108);
  const pommel = (ICON_IN.wise!.top - 0.5) * Hs; // the pommel's distance from the sword's middle (at the top, point down)
  // planted: as the card draws it (half the blade under its ground line), or with the pommel under the icon
  const P = rest ? { x: rest.left + rest.width / 2, y: rest.top + rest.height * (0.5 + WISE_SINK) } : { x: C.x, y: C.y + pommel };
  const G = rest ? rest.top + rest.height * 0.92 : P.y + Hs * 0.15; // the ground: half the blade is under it
  const Q = { x: P.x, y: P.y - pommel }; // the pommel, where the icon comes to rest
  const iconEnd = rest ? (ICON_IN.wise!.size * rest.height) / 72 : 1; // the icon's size there (32 px on the card)
  const A = { x: P.x, y: Math.min(-Hs, P.y - vh * 0.8) }; // out of the sky
  // the shell: round the icon, the standing sword and the lights
  const S = { x: P.x, y: (Q.y - 40 + G + 20) / 2 };
  const R = Math.min((G + 20 - (Q.y - 40)) / 2 + 24, vw * 0.46);

  // timeline (s)
  const APPEAR = 0.3;
  const HIT = 0.6; // the blade goes in
  const HEX0 = 0.85;
  const HEX_STEP = 0.026;
  const f = (v: number) => v / T;

  // hexagons on the near half of a sphere (a Fibonacci spread), drawn smaller and dimmer toward its edge
  const N = 96;
  const hexes = Array.from({ length: N }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963;
    return { x: Math.cos(th) * r, y, z: Math.sin(th) * r };
  })
    .filter((p) => p.z > 0.12)
    .map((p) => ({ ...p, order: Math.atan2(p.x, -p.y) }))
    .sort((a, b) => a.order - b.order); // formed round the sphere, from the top, clockwise
  const BUILT = HEX0 + hexes.length * HEX_STEP + 0.2;
  const PULSE = BUILT + 0.1;

  const motes = Array.from({ length: 12 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const a = ((i / 12) * 300 + 120) * (Math.PI / 180);
    return {
      x0: P.x + side * (vw * 0.32 + (i % 4) * 40),
      y0: G - 160 - (i % 5) * 50,
      x1: S.x + Math.cos(a) * R * (0.45 + (i % 3) * 0.12),
      y1: Math.min(G - 10, S.y + Math.abs(Math.sin(a)) * R * 0.5),
      d: HEX0 + 0.1 + i * 0.05,
    };
  });
  const debris = Array.from({ length: 12 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const dx = side * (20 + (i % 4) * 26);
    return { dx, up: 50 + (i % 5) * 22, d: (i % 3) * 0.02 };
  });
  const cracks = [
    [-1, 0.06, 0.9],
    [1, -0.04, 1],
    [-1, -0.12, 0.6],
    [1, 0.1, 0.7],
  ] as const;

  return (
    <>
    <motion.div className="absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} transition={{ duration: T, times: [0, f(T - 0.3), 1] }} onAnimationComplete={onDone}>
      {/* the window shakes with the impact */}
      <motion.div className="absolute inset-0" animate={{ x: [0, 0, -7, 6, -4, 3, 0, 0], y: [0, 0, 4, -3, 2, -1, 0, 0] }} transition={{ duration: T, times: [0, f(HIT), f(HIT + 0.03), f(HIT + 0.07), f(HIT + 0.11), f(HIT + 0.15), f(HIT + 0.2), 1] }}>
        {/* code glitching in round the shell, each in its own place and time */}
        {GLITCH_AT.map((g, i) => (
          <CodeGlitch key={i} x={g.x * vw} y={g.y * vh} text={GLITCH_CODE[i % GLITCH_CODE.length]} delay={g.t} />
        ))}
        {GLITCH_AT.slice(0, 5).map((g, i) => (
          // a second, fainter burst for some, later
          <CodeGlitch key={`b${i}`} x={g.x * vw + 14} y={g.y * vh + 16} text={GLITCH_CODE[(i + 3) % GLITCH_CODE.length]} delay={g.t + 0.6 + i * 0.07} />
        ))}

        {/* the streak of its fall */}
        <motion.span
          className="absolute left-0 top-0 w-[0.1875rem] rounded-full"
          style={{ x: P.x - 1.5, y: 0, height: G, background: 'linear-gradient(to bottom, transparent, var(--glow))', filter: 'drop-shadow(0 0 6px var(--glow))', transformOrigin: '50% 100%' }}
          initial={{ opacity: 0, scaleY: 0 }}
          animate={{ opacity: [0, 0, 0.9, 0], scaleY: [0, 0, 1, 1] }}
          transition={{ duration: HIT + 0.35, times: [0, (HIT - 0.12) / (HIT + 0.35), HIT / (HIT + 0.35), 1] }}
        />

        {/* the impact: the ground line, cracks running out along it, debris thrown up, a ring of dust */}
        <motion.span
          className="absolute left-0 top-0 h-px bg-gradient-to-r from-transparent via-glow to-transparent"
          style={{ x: P.x, y: G, width: R * 2.6, marginLeft: -R * 1.3 }}
          initial={{ opacity: 0, scaleX: 0.1 }}
          animate={{ opacity: [0, 0, 1, 1], scaleX: [0.1, 0.1, 1, 1] }}
          transition={{ duration: T, times: [0, f(HIT), f(HIT + 0.12), 1] }}
        />
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${vw} ${vh}`}>
          {cracks.map(([dir, tilt, len], i) => {
            const L = R * len;
            const pts = [0, 0.3, 0.55, 0.8, 1].map((k, j) => `${P.x + dir * L * k},${G + tilt * L * k + (j % 2 ? 3 : -2)}`).join(' ');
            return (
              <motion.polyline
                key={i}
                points={pts}
                fill="none"
                stroke="var(--glow)"
                strokeWidth="1.4"
                strokeLinejoin="round"
                style={{ filter: 'drop-shadow(0 0 4px var(--glow))' }}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: [0, 1, 1, 0.35] }}
                transition={{ pathLength: { duration: 0.3, delay: HIT, ease: 'easeOut' }, opacity: { duration: T - HIT, delay: HIT, times: [0, 0.05, 0.4, 1] } }}
              />
            );
          })}
        </svg>
        {debris.map((b, i) => (
          <motion.span
            key={i}
            className="absolute left-0 top-0 h-2 w-1.5"
            style={{ marginLeft: -3, marginTop: -4, background: 'linear-gradient(var(--blade-tip), var(--glow))', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', boxShadow: '0 0 6px var(--glow)' }}
            initial={{ x: P.x, y: G, opacity: 0 }}
            animate={{ x: [P.x, P.x + b.dx * 0.6, P.x + b.dx], y: [G, G - b.up, G + 6], opacity: [0, 1, 0], rotate: [0, 180, 300] }}
            transition={{ duration: 0.6, delay: HIT + b.d, ease: ['easeOut', 'easeIn'] }}
          />
        ))}
        <motion.span
          className="absolute left-0 top-0 h-8 w-36 rounded-[50%] border-2 border-glow"
          style={{ x: P.x, y: G, marginLeft: -72, marginTop: -16, boxShadow: '0 0 16px var(--glow)' }}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 0.3, 0.3, 2.6, 2.6], opacity: [0, 0, 1, 0, 0] }}
          transition={{ duration: T, times: [0, f(HIT - 0.01), f(HIT), f(HIT + 0.45), 1] }}
        />

        {/* the students: drift in and settle inside the shell */}
        {motes.map((m, i) => (
          <motion.span
            key={i}
            className="absolute left-0 top-0 h-2.5 w-2.5 rounded-full"
            style={{ marginLeft: -5, marginTop: -5, background: 'radial-gradient(circle, var(--blade-tip), color-mix(in srgb, var(--glow) 60%, transparent) 55%, transparent 75%)', boxShadow: '0 0 8px var(--glow)' }}
            initial={{ x: m.x0, y: m.y0, opacity: 0 }}
            animate={{ x: [m.x0, m.x1], y: [m.y0, m.y1], opacity: [0, 1, 1] }}
            transition={{ duration: 0.65, delay: m.d, ease: 'easeOut', opacity: { duration: 0.65, delay: m.d, times: [0, 0.3, 1] } }}
          />
        ))}

        {/* the shell: digital hexagons flickering in round the sphere, then a glow and a scan line across it */}
        <motion.svg
          className="absolute left-0 top-0 overflow-visible"
          style={{ x: S.x - R, y: S.y - R, width: R * 2, height: R * 2 }}
          viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`}
          initial={{ filter: 'drop-shadow(0 0 0px var(--glow))' }}
          animate={{ filter: ['drop-shadow(0 0 0px var(--glow))', 'drop-shadow(0 0 0px var(--glow))', 'drop-shadow(0 0 12px var(--glow))', 'drop-shadow(0 0 4px var(--glow))'] }}
          transition={{ duration: T, times: [0, f(PULSE - 0.05), f(PULSE + 0.1), f(PULSE + 0.45)] }}
        >
          <motion.circle r={R - 1} fill="color-mix(in srgb, var(--glow) 5%, transparent)" stroke="var(--glow)" strokeWidth="1" strokeOpacity="0.5" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: BUILT, times: [0, HEX0 / BUILT, 1] }} />
          {hexes.map((h, i) => {
            const s = R * 0.13 * (0.5 + 0.5 * h.z); // foreshortened toward the rim
            const o = 0.3 + 0.55 * h.z;
            return (
              <motion.polygon
                key={i}
                points={hexPoints(s)}
                transform={`translate(${(h.x * R * 0.9).toFixed(1)} ${(h.y * R * 0.9).toFixed(1)}) scale(${(0.6 + 0.4 * h.z).toFixed(2)} 1)`}
                fill="color-mix(in srgb, var(--glow) 16%, transparent)"
                stroke="var(--glow)"
                strokeWidth="1"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, o, o * 0.2, o, o * 0.5, o] }}
                transition={{ duration: 0.28, delay: HEX0 + i * HEX_STEP, times: [0, 0.2, 0.4, 0.6, 0.8, 1], ease: 'linear' }}
              />
            );
          })}
        </motion.svg>
        <div className="absolute overflow-hidden rounded-full" style={{ left: S.x - R, top: S.y - R, width: R * 2, height: R * 2 }}>
          <motion.div
            className="absolute inset-x-0 h-6"
            style={{ background: 'linear-gradient(to bottom, transparent, color-mix(in srgb, var(--blade-tip) 45%, transparent), transparent)' }}
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: [-30, R * 2 + 10], opacity: [1, 1] }}
            transition={{ duration: 0.6, delay: PULSE, ease: 'easeInOut' }}
          />
        </div>

      </motion.div>
    </motion.div>
    {/* the sword and the icon: they stay where they land (the card comes in round them), or fade with the rest on a phone */}
    <motion.div className="absolute inset-0" initial={{ opacity: 1 }} animate={stay ? { opacity: 1 } : { opacity: [1, 1, 0] }} transition={{ duration: T, times: stay ? undefined : [0, f(T - 0.3), 1] }}>
      {/* the sword: out of the sky, crashing down; its blade buried under the ground */}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 ${Math.max(0, vh - G)}px 0)` }}>
        <motion.div
          className="absolute left-0 top-0"
          style={{ width: W, height: Hs, marginLeft: -W / 2, marginTop: -Hs / 2 }}
          initial={{ x: A.x, y: A.y, rotate: 180, opacity: 0 }}
          animate={{ y: [A.y, A.y, P.y, P.y - 6, P.y], opacity: [0, 1, 1, 1, 1] }}
          transition={{ duration: HIT + 0.14, times: [0, APPEAR / (HIT + 0.14), HIT / (HIT + 0.14), (HIT + 0.06) / (HIT + 0.14), 1], ease: ['linear', 'easeIn', 'easeOut', 'easeIn'] }}
        >
          <ArmArt arm="wise" glow className="h-full w-full" />
        </motion.div>
      </div>
      {flight.exp &&
        (stay ? (
          // lifted out of the gauge, a pulse, then down into the pommel as the blade goes in
          <motion.div
            className="absolute left-0 top-0"
            style={{ marginLeft: -36, marginTop: -36, filter: 'drop-shadow(0 0 10px var(--glow))' }}
            initial={{ x: C.x, y: C.y, scale: 0.8, opacity: 0 }}
            animate={{ x: [C.x, C.x, C.x, C.x, Q.x], y: [C.y, C.y, C.y, C.y, Q.y], scale: [0.8, 1, 1.22, 1, iconEnd], opacity: [0, 1, 1, 1, 1] }}
            transition={{ duration: HIT, times: [0, 0.1 / HIT, 0.2 / HIT, 0.3 / HIT, 1], ease: ['easeOut', 'easeOut', 'easeOut', 'easeIn'] }}
          >
            <FlightIcon exp={flight.exp} />
          </motion.div>
        ) : (
          <LiftedIcon exp={flight.exp} c={C} t={T} gone={1} />
        ))}
    </motion.div>
    </>
  );
}

/**
 * Phones: the arm between its resting place in the middle of the screen (where its desktop move left it) and the emblem in
 * the card's header, with the job's icon between the arm and the card's logo. stow: into the card; unstow: back out.
 */
function StowFlight({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  const [ends] = useState(() => {
    const vis = (sel: string) => {
      const r = document.querySelector(sel)?.getBoundingClientRect();
      return r && r.width > 0 ? r : undefined;
    };
    return { emblem: vis('.phone-emblem'), logo: vis('.job-logo') };
  });
  const { s, ox, oy } = phoneStage();
  const rest = phoneRest(flight.arm);
  const H = rest.height * s; // the arm's height at rest, on screen
  const W = H * (100 / 108);
  const R = { x: ox + (rest.left + rest.width / 2) * s, y: oy + (rest.top + rest.height / 2) * s };
  const at = ICON_AT_REST[flight.arm] ?? { y: rest.height / 2, size: 32 };
  const I = { x: R.x, y: oy + (rest.top + at.y) * s };
  const down = flight.arm === 'father' || flight.arm === 'wise'; // planted point down
  const mid = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const em = ends.emblem;
  const lg = ends.logo;
  const atRest = { x: R.x, y: R.y, scale: 1, rotate: down ? 180 : 0, opacity: 1 };
  const inCard = em ? { x: mid(em).x, y: mid(em).y, scale: em.height / H, rotate: 0, opacity: 1 } : { ...atRest, scale: 0.3, opacity: 0 };
  const iconRest = { x: I.x, y: I.y, scale: (at.size * s) / 64, opacity: 1 };
  const iconCard = lg ? { x: mid(lg).x, y: mid(lg).y, scale: lg.width / 64, opacity: 1 } : { ...iconRest, opacity: 0 };
  const stow = flight.kind === 'stow';
  const t = { duration: STOW / 1000, ease: [0.65, 0, 0.35, 1] as const };
  return (
    <>
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }}
        initial={stow ? { ...atRest, opacity: 0.4 } : inCard}
        animate={stow ? inCard : atRest}
        transition={stow ? { ...t, opacity: { duration: 0.12 } } : t}
      >
        <ArmArt arm={flight.arm} glow className="h-full w-full" />
      </motion.div>
      {flight.exp && (
        <motion.div
          className="absolute left-0 top-0"
          style={{ width: 64, height: 64, marginLeft: -32, marginTop: -32, filter: 'drop-shadow(0 0 8px var(--glow))' }}
          initial={stow ? iconRest : iconCard}
          animate={stow ? iconCard : iconRest}
          transition={t}
          onAnimationComplete={onDone}
        >
          <FlightIcon exp={flight.exp} size={64} />
        </motion.div>
      )}
    </>
  );
}

/** The fixed layer the arm flies on, with the streak of light its slash leaves. */
function FlightLayer({ flight, onDone }: { flight: Flight; onDone: () => void }) {
  const stowing = flight?.kind === 'stow' || flight?.kind === 'unstow';
  if (!flight) return null;
  if (stowing) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <StowFlight key={flight.kind} flight={flight} onDone={onDone} />
      </div>
    );
  }
  if (!flight.phone) return <FlightMoves flight={flight} onDone={onDone} />;
  // the desktop move, in a window of PHONE_VIEW scaled into the middle of the phone. Its layers are 'fixed', and a
  // transformed parent makes 'fixed' children take their box from it, so each fills this window instead of the screen.
  const { s, ox, oy } = phoneStage();
  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[60]" aria-hidden="true" style={{ width: PHONE_VIEW.w, height: PHONE_VIEW.h, transform: `translate(${ox}px, ${oy}px) scale(${s})`, transformOrigin: '0 0' }}>
      <FlightMoves flight={flight} onDone={onDone} />
    </div>
  );
}

/** The arm's move, by arm and by kind, each on its own fixed layer. */
function FlightMoves({ flight, onDone }: { flight: NonNullable<Flight>; onDone: () => void }) {
  if (flight.kind === 'back' && (hasReturn(flight.arm) || flight.home)) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <ArmReturn flight={flight} onDone={onDone} />
      </div>
    );
  }
  if (flight.arm === 'shield' && flight.kind !== 'land') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <ShieldFlight key={flight.kind} flight={flight} onDone={onDone} />
      </div>
    );
  }
  if (flight.arm === 'wise' && flight.kind === 'out') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <WiseFlight flight={flight} onDone={onDone} />
      </div>
    );
  }
  if ((flight.arm === 'father' || flight.arm === 'wise') && flight.kind === 'back' && flight.rest && flight.to) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <FatherBack flight={flight} onDone={onDone} />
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
  if (flight.arm === 'trident' && flight.kind !== 'land') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <TridentFlight flight={flight} onDone={onDone} />
      </div>
    );
  }
  if ((flight.arm === 'father' || flight.arm === 'trident' || flight.arm === 'wise') && flight.kind === 'land' && flight.rest) {
    return (
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
        <CrystalForm rest={flight.rest} onDone={onDone} />
      </div>
    );
  }
  // only ever drawn after a click, so the window is there to measure
  const vw = viewW();
  const vh = viewH();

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
        {flight.kind === 'back' && flight.arm === 'father' && rest && flight.exp && (
          // the Sony icon, riding on the blade's circle: turned with the sword, so upright while it stands point down
          <div
            className="absolute left-1/2"
            style={{ top: `${ICON_IN.father!.top * 100}%`, marginLeft: -(ICON_IN.father!.size * H) / 2, marginTop: -(ICON_IN.father!.size * H) / 2, transform: 'rotate(180deg)', filter: 'drop-shadow(0 0 8px var(--glow))' }}
          >
            <FlightIcon exp={flight.exp} size={ICON_IN.father!.size * H} />
          </div>
        )}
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
  const [pre, setPre] = useState(false); // the card built early, unseen (the wise lands on its place on it)
  const iconAt = useRef<{ x: number; y: number } | null>(null); // the chosen icon's centre, from the section's top-left
  const pickedAt = useRef<{ y: number } | null>(null); // the window's scroll when a job was chosen
  const [partyH, setPartyH] = useState(0); // the party's height then: the section keeps it while Back runs
  const restoreY = useRef<number | null>(null); // the scroll Back is returning the visitor to, until the party is back
  const [home, setHome] = useState(false); // this Back is the icon's plain return (ArmReturn), not the arm's own move
  const [phone, setPhone] = useState(false); // this move is the phone's, scaled into the middle of the screen
  const phoneTo = useRef<{ x: number; y: number } | undefined>(undefined); // phones: where Back's move ends, in the scaled window
  const exp = EXPERIENCES[sel];
  const arm = armOf(exp);

  const pick = (i: number) => {
    play('select');
    setSel(i);
    // where the visitor was, to bring them back there; and how tall the party was, so the page can still scroll that far
    pickedAt.current = { y: window.scrollY };
    setPartyH(top.current?.offsetHeight ?? 0);
    setHome(false);
    if (reduce) {
      setMode('detail');
      setPlanted(true);
      return;
    }
    setPlanted(false);
    setCardIn(true);
    setMode('opening');
    const a = armOf(EXPERIENCES[i]);
    const onPhone = window.matchMedia(PHONE_MQ).matches;
    setPhone(onPhone);
    setVirtualView(onPhone);
    if (onPhone) {
      // the arm's desktop move, scaled into the middle of the screen (FlightLayer); the icon starts there, not at its gauge
      const icon = document.getElementById(experienceId(EXPERIENCES[i].company))?.querySelector('.arms-mount-svg')?.getBoundingClientRect();
      const area = top.current?.getBoundingClientRect();
      iconAt.current = icon && area ? { x: icon.left + icon.width / 2 - area.left, y: icon.top + icon.height / 2 - area.top } : null;
      setPre(false);
      setCardIn(false);
      setFlight({ kind: 'out', arm: a, phone: true, icon: phoneIcon(), area: phoneArea(), exp: EXPERIENCES[i], rest: a === 'wise' ? phoneRest(a) : undefined });
      window.setTimeout(() => setMode('detail'), isSlash(a) ? SPLIT - 80 : SHIELD_MOUNT);
      window.setTimeout(() => setCardIn(true), isSlash(a) ? SPLIT : a === 'father' ? FATHER_PAGE : a === 'trident' ? TRIDENT_PAGE : a === 'wise' ? WISE_PAGE : SHIELD_PAGE);
      return;
    }
    if (isSlash(a)) {
      setFlight({ kind: 'out', arm: a });
      // the page comes in as the halves finish parting
      window.setTimeout(() => setMode('detail'), SPLIT - 80);
    } else {
      // the icon in the chosen gauge, singled out
      const icon = document.getElementById(experienceId(EXPERIENCES[i].company))?.querySelector('.arms-mount-svg')?.getBoundingClientRect();
      const area = top.current?.getBoundingClientRect();
      iconAt.current = icon && area ? { x: icon.left + icon.width / 2 - area.left, y: icon.top + icon.height / 2 - area.top } : null;
      if (a === 'wise') {
        // the sword lands where it will stand on the card, so the card is built (unseen, over the fading party) at once,
        // and the flight starts once its place there can be measured
        setPre(true);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const r = swordRef.current?.getBoundingClientRect();
            setFlight({ kind: 'out', arm: a, area, icon, exp: EXPERIENCES[i], rest: r && r.width > 0 ? r : undefined });
          }),
        );
      } else {
        setPre(false);
        setFlight({ kind: 'out', arm: a, area, icon, exp: EXPERIENCES[i] });
      }
      // the card is built unseen once the party has faded, and shows when the arm's move reaches it
      setCardIn(false);
      window.setTimeout(() => setMode('detail'), SHIELD_MOUNT);
      window.setTimeout(() => setCardIn(true), a === 'father' ? FATHER_PAGE : a === 'trident' ? TRIDENT_PAGE : a === 'wise' ? WISE_PAGE : SHIELD_PAGE);
    }
  };

  const back = useCallback(() => {
    play('select');
    const was = pickedAt.current;
    restoreY.current = was ? was.y : null;
    if (reduce) {
      setMode('select'); // the scroll comes back as the party mounts (see the layout effect below)
      return;
    }
    const onPhone = window.matchMedia(PHONE_MQ).matches;
    setVirtualView(onPhone);
    if (onPhone) {
      // where the chosen icon will be once the window is back where the visitor was, in the scaled window's terms: the
      // arm's desktop back move ends there (after it grows back out of the card's emblem: see flightDone)
      const area = top.current?.getBoundingClientRect();
      const shift = was ? window.scrollY - was.y : 0;
      phoneTo.current = area && iconAt.current ? toVirtual({ x: area.left + iconAt.current.x, y: area.top + shift + iconAt.current.y }) : undefined;
      setPhone(true);
      setHome(false);
      setPre(false);
      setFlight({ kind: 'unstow', arm, phone: true, exp });
      setPlanted(false); // the emblem and logo on the card hide as their copies in flight take over, in the same places
      setMode('closing');
      // the card has faded: the window jumps back to where the visitor was, unseen (the arm is on the fixed layer)
      window.setTimeout(() => {
        if (restoreY.current !== null) window.scrollTo({ top: restoreY.current, behavior: 'instant' });
      }, 320);
      return;
    }
    const rest = swordRef.current?.getBoundingClientRect();
    // the arm is on the page only where the card has its column (md and up); hidden, it measures nothing, and the arm's
    // own back move would have nowhere to start: the icon goes home from the card's logo instead, as the trident's does
    const shown = !!rest && rest.width > 0 && rest.height > 0;
    const plain = hasReturn(arm) || !shown;
    setHome(plain && !hasReturn(arm));
    // where the chosen icon will be once the window is back where the visitor chose it: the section's place now (measured
    // live), moved by the scroll still to come, plus the icon's place in the party (the party's layout does not scroll)
    const area = top.current?.getBoundingClientRect();
    const shift = was ? window.scrollY - was.y : 0;
    const to = area && iconAt.current ? { x: area.left + iconAt.current.x, y: area.top + shift + iconAt.current.y } : undefined;
    setPlanted(false);
    setPre(false);
    if (plain) {
      // the icon resting in the arm (on a phone, with no arm on the page, the card's logo) travels back to its place in the party
      const box = top.current;
      const vis = (r?: DOMRect) => (r && r.width > 0 ? r : undefined);
      const star = vis(box?.querySelector('.arm-icon')?.getBoundingClientRect()) ?? vis(box?.querySelector('.job-logo')?.getBoundingClientRect());
      const art = vis(box?.querySelector('.arm-art')?.getBoundingClientRect());
      const clip = vis(box?.querySelector('.arm-clip')?.getBoundingClientRect());
      setFlight({ kind: 'back', arm, star, art, clip, to, exp, home: true });
    } else {
      setFlight({ kind: 'back', arm, rest: shown ? rest : undefined, to: isSlash(arm) ? undefined : to, exp });
    }
    setMode('closing');
    // the shield's card stays until its pulse is done (see the card's fade below)
    // the party comes back as the arm's move ends: the trident's icon and the shield arrive at their gauges, the father slashes away
    const gap = isSlash(arm) ? 380 : plain ? RETURN_BACK - 420 : arm === 'shield' ? SHIELD_BACK - 120 : arm === 'father' || arm === 'wise' ? FATHER_CUT_BACK : SHIELD_PULSE + 380;
    window.setTimeout(() => setMode('rejoin'), gap);
    window.setTimeout(() => setMode('select'), gap + (isSlash(arm) ? SPLIT : 360));
    // once the card has faded (the same delay and length as its fade below), the window jumps back to where the visitor
    // was, unseen; the section keeps the party's height meanwhile, so the page is tall enough to scroll that far
    const faded = (isSlash(arm) ? 0 : arm === 'shield' && !plain ? SHIELD_BASH : SHIELD_PULSE) + 300;
    window.setTimeout(() => {
      if (restoreY.current !== null && top.current) window.scrollTo({ top: restoreY.current, behavior: 'instant' });
    }, faded);
  }, [arm, exp, reduce]);

  // after the slash, the sword flies back in and plants itself at its place on the page (or, on a phone, just leaves)
  const flightDone = () => {
    if (flight?.phone) {
      const a = flight.arm;
      if (flight.kind === 'out' && a !== 'wise') {
        // as on the desktop, it comes to rest (the shield from where its bash ended), here in the middle of the screen
        const g = shieldGeom(phoneArea());
        const from = a === 'shield' ? { x: g.hit.x, y: g.hit.y, rotate: 4, scale: (1.08 * g.H) / swordH() } : undefined;
        return setFlight({ kind: 'land', arm: a, phone: true, rest: phoneRest(a), from, exp: flight.exp });
      }
      if (flight.kind === 'out' || flight.kind === 'land') return setFlight({ kind: 'stow', arm: a, phone: true, exp: flight.exp });
      if (flight.kind === 'stow') {
        setPlanted(true);
        return setFlight(null);
      }
      if (flight.kind === 'unstow') {
        // grown back out of the emblem to its resting place: now the desktop back move, from there to the icon's gauge
        const rest = phoneRest(a);
        const cx = rest.left + rest.width / 2;
        const trident = a === 'trident';
        const parts = trident
          ? { star: new DOMRect(cx - 32, rest.top, 64, 64), clip: new DOMRect(cx - 126.4, rest.top, 252.8, rest.height * 0.92), art: new DOMRect(cx - 126.4, rest.top + rest.height * 0.92 + 8 - 272, 252.8, 272) }
          : {};
        setFlight({ kind: 'back', arm: a, phone: true, exp: flight.exp, rest, to: isSlash(a) ? undefined : phoneTo.current, ...parts });
        const gap = isSlash(a) ? 380 : trident ? RETURN_BACK - 420 : a === 'shield' ? SHIELD_BACK - 120 : FATHER_CUT_BACK;
        window.setTimeout(() => setMode('rejoin'), gap);
        window.setTimeout(() => setMode('select'), gap + 360);
        return;
      }
      return setFlight(null); // the back move is done
    }
    // the wise landed on its place on the card: the card's own sword takes over, exactly where the one in flight stands
    if (flight?.kind === 'out' && flight.arm === 'wise' && flight.rest) {
      setPlanted(true);
      setFlight(null);
      return;
    }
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

  // phones: no scrolling while a move plays in the middle of the screen (a stray swipe would leave it behind)
  const locked = !!flight?.phone;
  useEffect(() => {
    if (!locked) return;
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener('touchmove', stop, { passive: false });
    window.addEventListener('wheel', stop, { passive: false });
    return () => {
      window.removeEventListener('touchmove', stop);
      window.removeEventListener('wheel', stop);
    };
  }, [locked]);

  // Esc goes back
  useEffect(() => {
    if (mode !== 'detail') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && back();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, back]);

  // Back's scroll, made sure of as the party mounts (and, with reduced motion, done here): before the paint, so the party
  // never shows at the wrong place
  useLayoutEffect(() => {
    const y = restoreY.current;
    if (y !== null && (mode === 'rejoin' || mode === 'select') && Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  }, [mode]);

  // keep the top of the section in view as the page changes (but not when Back has just put the visitor back where they were)
  useEffect(() => {
    if (mode === 'select' && restoreY.current !== null) {
      restoreY.current = null;
      return;
    }
    if (mode === 'detail' || mode === 'select') {
      const r = top.current?.getBoundingClientRect();
      if (r && r.top < 0) top.current?.scrollIntoView({ block: 'start' });
    }
  }, [mode]);

  return (
    <div ref={top} className="relative scroll-mt-28" style={{ minHeight: mode === 'closing' || mode === 'rejoin' ? partyH || undefined : undefined }}>
      {mode === 'select' && <Party onPick={pick} />}
      {(mode === 'opening' || mode === 'rejoin') && (isSlash(arm) && !phone ? <SplitParty closing={mode === 'rejoin'} /> : <FadeParty closing={mode === 'rejoin'} flat={phone} />)}
      <AnimatePresence>
        {(mode === 'detail' || mode === 'closing' || (pre && mode === 'opening')) && (
          <motion.div
            key="page"
            // built early (the wise), it lies over the fading party until the party is gone
            className={mode === 'opening' ? 'absolute inset-x-0 top-0' : undefined}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: mode === 'closing' || !cardIn ? 0 : 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: mode === 'closing' ? 0.3 : 0.35, delay: mode === 'closing' && !isSlash(arm) && !phone ? (arm === 'shield' && !home ? SHIELD_BASH / 1000 : SHIELD_PULSE / 1000) : 0 }}
          >
            <JobPage exp={exp} onBack={back} swordRef={swordRef} showSword={planted} />
          </motion.div>
        )}
      </AnimatePresence>
      <FlightLayer flight={flight} onDone={flightDone} />
    </div>
  );
}
