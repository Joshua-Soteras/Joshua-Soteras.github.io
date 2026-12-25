'use client';

import { motion } from 'motion/react';
import { useId } from 'react';
import { Hero, CompanyLogo } from './Portfolio';
import { MoonDisc } from './Moon';
import { EXPERIENCES, PROJECTS, type Experience } from '@/lib/data';
import { GRIDS } from '@/lib/skills';
import { experienceId } from '@/lib/armTargets';
import { warpTo } from '@/lib/warp';
import { play } from '@/lib/sfx';

/**
 * STATUS, the landing entry of the menu: the hero first, then the party (each role as a member of the party, after
 * FFXV's main menu, where every member stands over a ring gauge). Every card here is a door: it warps to the full
 * entry in its own section.
 */
export default function Overview() {
  return (
    <div className="space-y-20">
      {/* Small corner moon on phones. On desktop the moon hangs over the portrait. */}
      <MoonDisc className="lg:hidden absolute z-0 -top-2 right-4 w-14 h-14 pointer-events-none" />
      <Hero />
      <Party />
    </div>
  );
}

// ─── Party ────────────────────────────────────────────────────────────────────

const SKILL_COUNT = GRIDS.reduce((n, g) => n + g.skills.length, 0);
const QUEST_COUNT = PROJECTS.length + 1; // the sealed HEXMOIRE scroll counts too

/** How full a member's gauge is: the "after" of the first metric written as a percentage (51% → 95% fills 95%); a full ring otherwise. */
function gaugeFill(exp: Experience) {
  for (const m of exp.metrics) {
    const hit = m.value.match(/→\s*([\d.]+)\s*%/);
    if (hit) return Math.min(1, Number(hit[1]) / 100);
  }
  return 1;
}

function StatHeader({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="flex items-end gap-4 mb-6">
      <div>
        <p className="text-[10px] font-mono tracking-[0.35em] text-foreground/45">{kicker}</p>
        <h3 className="font-title text-3xl sm:text-4xl tracking-[0.1em] leading-none mt-1">{title}</h3>
      </div>
      <div aria-hidden="true" className="flex-1 h-px mb-2 bg-gradient-to-r from-foreground/40 via-glow/30 to-transparent" />
    </div>
  );
}

function Party() {
  const now = EXPERIENCES[0];
  return (
    <section aria-label="Party: the roles">
      <StatHeader kicker="PARTY" title="CAMPAIGN STATUS" />

      {/* the counters, like the AP and gil boxes in the corner of the game's menu */}
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 sm:gap-3 mb-8 text-[10px] sm:text-[11px] font-mono tracking-[0.12em] sm:tracking-[0.2em]">
        <Counter label="ROLES" value={EXPERIENCES.length} onClick={() => warpTo('campaign')} />
        <Counter label="QUESTS" value={QUEST_COUNT} onClick={() => warpTo('quests')} />
        <Counter label="SKILLS" value={SKILL_COUNT} onClick={() => warpTo('ascension')} />
        <button
          type="button"
          onClick={() => warpTo(experienceId(now.company))}
          onMouseEnter={() => play('hover')}
          className="status-box col-span-3 flex items-center gap-3 px-4 min-h-11 text-left hover:border-glow/60 focus-visible:outline-2 focus-visible:outline-glow/70"
        >
          <span className="text-foreground/45">NOW</span>
          <span className="text-foreground normal-case tracking-[0.06em]">{now.role}, {now.short}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-x-4 gap-y-10">
        {EXPERIENCES.map((exp, i) => (
          <motion.div key={exp.company} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
            <PartyMember exp={exp} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Counter({ label, value, onClick }: { label: string; value: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => play('hover')}
      className="status-box flex items-center justify-between gap-2 sm:gap-6 sm:min-w-[8.5rem] px-3 sm:px-4 min-h-11 hover:border-glow/60 focus-visible:outline-2 focus-visible:outline-glow/70"
    >
      <span className="text-foreground/45">{label}</span>
      <span className="text-foreground text-base tabular-nums">{value}</span>
    </button>
  );
}

/** One role, drawn like a party member's block in the game's main menu: the name on a rule, then the ring gauge. */
function PartyMember({ exp }: { exp: Experience }) {
  return (
    <button
      type="button"
      onClick={() => warpTo(experienceId(exp.company))}
      onMouseEnter={() => play('hover')}
      aria-label={`${exp.company}: ${exp.role}. Open in the campaign log.`}
      className="party-member group block w-full text-left outline-none focus-visible:outline-2 focus-visible:outline-glow/70 focus-visible:outline-offset-4"
    >
      {/* the name on its rule, which runs on into the ring */}
      <div className="relative flex items-end gap-2 border-b border-foreground/35 pb-1">
        <span className="font-title text-lg sm:text-xl leading-none tracking-[0.08em] group-hover:glow-text transition-[text-shadow] truncate">{exp.short}</span>
      </div>
      <p className="mt-1 text-[10px] font-mono text-foreground/55 truncate">{exp.role}</p>

      <Gauge fill={gaugeFill(exp)}>
        <CompanyLogo exp={exp} size={64} />
      </Gauge>
      <p className="-mt-1 text-center text-[10px] font-mono tracking-[0.15em] text-foreground/60">{exp.period}</p>
    </button>
  );
}

/**
 * The ring under each party member: a thin outer circle, a ring of ticks, and an arc that fills clockwise from the
 * bottom left. Static SVG, no filters (docs/perf/README.md, rule 1); only the arc's length is drawn in, once.
 */
function Gauge({ fill, children }: { fill: number; children: React.ReactNode }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const R = 62;
  const sweep = 0.75; // the gauge is three quarters of a circle, open at the bottom
  const C = 2 * Math.PI * R;
  const track = C * sweep;
  const ticks = Array.from({ length: 36 }, (_, i) => (i * 360) / 36);
  return (
    <div className="relative mx-auto mt-3 aspect-square w-full max-w-[11rem]">
      <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-arc`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: 'var(--arcane)' }} />
            <stop offset="1" style={{ stopColor: 'var(--glow)' }} />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r="76" fill="none" className="gauge-ring" strokeWidth="0.8" />
        <circle cx="80" cy="80" r="70" fill="none" className="gauge-ring" strokeWidth="0.5" strokeDasharray="1 3" />
        <g className="gauge-ticks">
          {ticks.map((a) => (
            <line key={a} x1="80" y1="9" x2="80" y2={a % 90 === 0 ? 15 : 12} transform={`rotate(${a} 80 80)`} strokeWidth={a % 90 === 0 ? 1.2 : 0.6} />
          ))}
        </g>
        {/* track, then the filled arc; rotated so both start at the bottom left (135°) */}
        <g transform="rotate(135 80 80)">
          <circle cx="80" cy="80" r={R} fill="none" className="gauge-track" strokeWidth="4" strokeDasharray={`${track} ${C}`} />
          <circle
            cx="80"
            cy="80"
            r={R}
            fill="none"
            stroke={`url(#${uid}-arc)`}
            strokeWidth="4"
            strokeLinecap="butt"
            strokeDasharray={`${track * fill} ${C}`}
            className="gauge-arc"
            style={{ ['--arc' as string]: `${track * fill}` }}
          />
        </g>
        <circle cx="80" cy="80" r="52" fill="none" className="gauge-ring" strokeWidth="0.6" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
