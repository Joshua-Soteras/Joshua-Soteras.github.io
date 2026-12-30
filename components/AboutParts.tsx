'use client';

import { motion } from 'motion/react';
import { play } from '@/lib/sfx';
import { ATTRIBUTES, CHARACTER, LANGUAGES, VITALS, attrLevel, rankOf, shownFill, shownLevel, shownRank, SHOW_LEVELS } from '@/lib/character';
import { CODEX } from '@/lib/data';

/**
 * The pieces both About Me layouts share (components/AboutSection.tsx for Simple, components/AboutGame.tsx for Game
 * Mode), kept apart so neither imports the other. The level-up page (components/AttributeDetail.tsx) uses Bar and StatBlock.
 */

/** Open an attribute's page (or, with null, go back to the main screen), as a history entry so Back works. */
export function openAttribute(key: string | null) {
  history.pushState(null, '', key ? `#/about/${key.toLowerCase()}` : '#/about');
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ─── Shared pieces ────────────────────────────────────────────────────────────

/** Name, job, level, the GPA / XP bars, bio, home and guild. The page's only h4: the section is labelled by it. */
export function Nameplate() {
  return (
    <div>
      <div className="flex items-end justify-between gap-3 border-b border-foreground/35 pb-1">
        <h4 id="about-title" className="font-title text-2xl sm:text-3xl tracking-[0.08em] leading-none">{CHARACTER.name}</h4>
        <p className="font-mono text-xs tracking-[0.2em] text-foreground/70 whitespace-nowrap">
          LV <span className="text-foreground text-lg tabular-nums">{shownLevel(CHARACTER.level)}</span>
        </p>
      </div>
      <p className="mt-1 text-[0.6875rem] font-mono tracking-[0.15em] text-foreground/60 uppercase">{CHARACTER.job}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-x-8">
        {VITALS.map((v, i) => (
          <div key={v.key}>
            <div className="flex items-baseline justify-between text-[0.6875rem] font-mono tracking-[0.15em]">
              <span className="text-foreground/55">{v.key}</span>
              <span className="tabular-nums">{v.shown}</span>
            </div>
            <Bar fill={(v.value / v.max) * 100} delay={0.2 + i * 0.1} thick />
            <p className="mt-1 text-[0.625rem] font-mono text-foreground/45">{v.note}</p>
          </div>
        ))}
      </div>

      <p className="mt-5 text-sm leading-relaxed text-foreground/80">{CHARACTER.bio}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.6875rem] font-mono">
        <dt className="text-foreground/45 tracking-[0.15em]">HOME</dt>
        <dd>{CHARACTER.home}</dd>
        <dt className="text-foreground/45 tracking-[0.15em]">GUILD</dt>
        <dd>{CHARACTER.guild}</dd>
        {/* the learning journal, kept like a character's chronicle */}
        <dt className="text-foreground/45 tracking-[0.15em]">{CODEX.name}</dt>
        <dd>
          <a
            href={CODEX.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="underline decoration-glow/50 underline-offset-2 hover:text-glow hover:glow-text focus-visible:outline-2 focus-visible:outline-glow/70"
          >
            {CODEX.latin} ↗
          </a>
          <span className="text-foreground/50">, {CODEX.about}</span>
        </dd>
      </dl>
    </div>
  );
}

/** The attribute rows. `columns` lays them out two across (Game Mode's band) where there is room. */
export function AttributeList({ columns = false }: { columns?: boolean }) {
  return (
    <ul className={`@container ${columns ? 'grid gap-x-10 gap-y-2 md:grid-cols-2' : 'space-y-2'}`}>
      {ATTRIBUTES.map((a, i) => {
        const level = attrLevel(a);
        const done = a.milestones;
        const rank = shownRank(rankOf(level).name);
        const row = (
          <>
            <div className="flex items-baseline gap-2 @[26rem]:gap-3 text-[0.75rem] font-mono">
              <span className="w-9 shrink-0 text-glow tracking-[0.12em]">{a.key}</span>
              <span className="flex-1 min-w-0 leading-tight @[26rem]:truncate @[26rem]:leading-normal tracking-[0.06em] group-hover:glow-text">{a.name}</span>
              {/* the rank (local only) sits beside the name where the window is wide; in a narrow one it moves under the bar */}
              {rank && <span className="hidden @[26rem]:inline text-[0.5625rem] tracking-[0.2em] text-foreground/45">{rank}</span>}
              <span className="shrink-0 tabular-nums text-foreground/80 min-w-14 text-right whitespace-nowrap">
                {shownLevel(level)}
                <span className="text-foreground/40">/100</span>
              </span>
              {SHOW_LEVELS && <span aria-hidden="true" className="text-foreground/35 group-hover:text-glow transition-colors">›</span>}
            </div>
            <div className="pl-12">
              <Bar fill={shownFill(level)} delay={0.25 + i * 0.06} secret={!SHOW_LEVELS} />
              {/* one truncated line in a wide window; in a narrow one (phones) the proof wraps so none of it is cut off */}
              <p className="mt-1 text-[0.625rem] font-mono text-foreground/45 leading-snug @[26rem]:truncate">
                {rank && <span className="@[26rem]:hidden tracking-[0.2em]">{rank} · </span>}
                {SHOW_LEVELS && <>{done.length} earned · </>}
                {done[0]?.proof}
              </p>
            </div>
          </>
        );
        return (
          <li key={a.key} className="min-w-0">
            {SHOW_LEVELS ? (
              <button
                type="button"
                onClick={() => {
                  play('select');
                  openAttribute(a.key);
                }}
                onMouseEnter={() => play('hover')}
                aria-label={`${a.name}: level ${level} of 100, ${rankOf(level).name}. Open what is missing.`}
                className="attr-row group block w-full text-left -mx-2 px-2 py-1.5 rounded-sm outline-none hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-glow/70"
              >
                {row}
              </button>
            ) : (
              <div className="-mx-2 px-2 py-1.5">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The language bars: the real number locally, "?" and a full bar on the live site. */
export function LanguageList({ className = '' }: { className?: string }) {
  return (
    <ul className={className}>
      {LANGUAGES.map((l, i) => (
        <li key={l.name}>
          <div className="flex justify-between text-[0.6875rem] font-mono tracking-[0.08em]">
            <span>{l.name}</span>
            <span className="tabular-nums text-foreground/60">{shownLevel(l.fill)}</span>
          </div>
          <Bar fill={shownFill(l.fill)} delay={0.5 + i * 0.04} secret={!SHOW_LEVELS} />
        </li>
      ))}
    </ul>
  );
}

export function StatBlock({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div>
      {/* wraps so a long note drops under the heading in a narrow window instead of running out of it */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-4">
        <h5 className="font-title text-lg tracking-[0.14em] leading-none">{title}</h5>
        <div aria-hidden="true" className="flex-1 min-w-6 h-px bg-gradient-to-r from-foreground/35 via-glow/25 to-transparent" />
        {note && <span className="text-[0.5625rem] font-mono tracking-[0.2em] text-foreground/40 whitespace-nowrap">{note}</span>}
      </div>
      {children}
    </div>
  );
}

/**
 * A stat bar, like the game's HP bar: a dark track with ticks every tenth, and a blue fill that draws in once.
 * `secret`: the level is hidden (the live site), so the bar is decoration only and says nothing to screen readers.
 */
export function Bar({ fill, delay = 0, thick = false, secret = false }: { fill: number; delay?: number; thick?: boolean; secret?: boolean }) {
  const pct = Math.max(0, Math.min(100, fill));
  return (
    <div
      {...(secret ? { 'aria-hidden': true } : { role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct) })}
      className={`relative mt-1 ${thick ? 'h-2' : 'h-1.5'} bg-foreground/10 border border-foreground/15 overflow-hidden`}
    >
      <motion.div
        className="absolute inset-y-0 left-0 origin-left"
        style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--arcane), var(--glow))' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* tick marks every 10% */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), color-mix(in srgb, var(--background) 70%, transparent) calc(10% - 1px) 10%)' }}
      />
    </div>
  );
}
