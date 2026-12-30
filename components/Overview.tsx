'use client';

import { motion } from 'motion/react';
import { Hero, CompanyLogo } from './Portfolio';
import { MoonDisc } from './Moon';
import { EXPERIENCES, PROJECTS, type Experience } from '@/lib/data';
import Gauge, { gaugeFill } from './Gauge';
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

function StatHeader({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="flex items-end gap-4 mb-6">
      <div>
        <p className="text-[0.625rem] font-mono tracking-[0.35em] text-foreground/45">{kicker}</p>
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
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 sm:gap-3 mb-8 text-[0.625rem] sm:text-[0.6875rem] font-mono tracking-[0.12em] sm:tracking-[0.2em]">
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
      <p className="mt-1 text-[0.625rem] font-mono text-foreground/55 truncate">{exp.role}</p>

      <Gauge fill={gaugeFill(exp)}>
        <CompanyLogo exp={exp} size={64} />
      </Gauge>
      <p className="-mt-1 text-center text-[0.625rem] font-mono tracking-[0.15em] text-foreground/60">{exp.period}</p>
    </button>
  );
}
