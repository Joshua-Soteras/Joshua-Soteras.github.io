'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { WindowCorners } from './ArmsWindow';
import { Bar, StatBlock } from './AboutParts';
import { RANKS, SHOW_LEVELS, attrLevel, rankOf, shownLevel, shownRank, type Attribute } from '@/lib/character';
import { play } from '@/lib/sfx';
import { LEVEL_UP } from '@/lib/levelUp';

/**
 * One attribute's page (`#/about/<key>`): the level and rank, what earned it, and the milestones still to do, the
 * biggest first, each with what to learn and what to build to prove it. A personal level-up plan; the data is in
 * lib/character.ts (earned) and lib/levelUp.ts (to do). LOCAL ONLY: AboutSection loads this page only in `npm run dev`.
 * Escape or BACK returns to the status screen.
 */
export default function AttributeDetail({ attr, onBack }: { attr: Attribute; onBack: () => void }) {
  const level = attrLevel(attr);
  const rank = rankOf(level);
  const done = attr.milestones;
  const todo = [...(LEVEL_UP[attr.key] ?? [])].sort((a, b) => b.pts - a.pts);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        play('select');
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <section aria-labelledby="attr-title" className="space-y-8">
      <button
        type="button"
        onClick={() => {
          play('select');
          onBack();
        }}
        className="flex items-center gap-2 min-h-11 text-[0.6875rem] font-mono tracking-[0.25em] text-foreground/60 hover:text-glow outline-none focus-visible:outline-2 focus-visible:outline-glow/70"
      >
        <span aria-hidden="true">‹</span> BACK TO CHARACTER
      </button>

      {/* the header: key, name, level, rank, and the bar with the rank thresholds marked */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm font-mono tracking-[0.3em] text-glow">{attr.key}</p>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-foreground/35 pb-2">
          <h3 id="attr-title" className="font-title text-4xl sm:text-5xl tracking-[0.08em] leading-none">
            {attr.name}
          </h3>
          <p className="font-mono text-foreground/70 tracking-[0.15em]">
            <span className="text-3xl text-foreground tabular-nums">{shownLevel(level)}</span> / 100 · <span className="text-glow">{shownRank(rank.name)}</span>
          </p>
        </div>
        <p className="mt-3 text-sm text-foreground/75 max-w-2xl">{attr.blurb}</p>

        <div className="relative mt-5">
          <Bar fill={level} delay={0.15} thick />
          {/* rank marks under the bar */}
          {/* on phones every other mark drops to a second row, so EXPERT and MASTER (75% and 90%) do not run into each other */}
          <div className="relative h-8 sm:h-5 mt-1 text-[0.5625rem] font-mono tracking-[0.15em] text-foreground/45">
            {RANKS.slice(1).map((r, i) => (
              <span
                key={r.name}
                className={`absolute -translate-x-1/2 whitespace-nowrap ${i % 2 ? 'top-3.5 sm:top-0' : 'top-0'}`}
                style={{ left: `${r.at}%` }}
              >
                │ {r.name}
              </span>
            ))}
          </div>
        </div>
        {SHOW_LEVELS && rank.next && (
          <p className="mt-2 text-[0.6875rem] font-mono text-foreground/60">
            <span className="text-glow">{rank.next.at - level}</span> points to {rank.next.name} ·{' '}
            <span className="text-glow">{100 - level}</span> points to 100
          </p>
        )}
      </motion.div>

      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 items-start">
        {/* what earned the level */}
        <div className="arms-window relative p-5 sm:p-6">
          <WindowCorners />
          <StatBlock title="ACQUIRED" note={SHOW_LEVELS ? `${done.length} · +${level}` : `${done.length}`}>
            <ul className="space-y-3">
              {done.map((m) => (
                <li key={m.title} className="flex gap-3">
                  <Check aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-glow" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                      <span>{m.title}</span>
                      <span className="font-mono text-[0.6875rem] text-glow tabular-nums">+{m.pts}</span>
                    </div>
                    <p className="text-[0.6875rem] font-mono text-foreground/50 leading-snug">{m.proof}</p>
                  </div>
                </li>
              ))}
            </ul>
          </StatBlock>
        </div>

        {/* what is missing, biggest first */}
        <div className="arms-window relative p-5 sm:p-6">
          <WindowCorners />
          <StatBlock title="TO LEVEL UP" note={SHOW_LEVELS ? `${todo.length} · +${100 - level}` : `${todo.length}`}>
            <ol className="space-y-4">
              {todo.map((m, i) => (
                <motion.li
                  key={m.title}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="border-l-2 border-foreground/15 pl-4 hover:border-glow/70 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[0.875rem] tracking-[0.02em]">{m.title}</span>
                    <span className="font-mono text-[0.6875rem] text-foreground/60 tabular-nums whitespace-nowrap">
                      +{m.pts}
                      {SHOW_LEVELS && (
                        <>
                          {' '}→ <span className="text-glow">{level + m.pts}</span>
                        </>
                      )}
                    </span>
                  </div>
                  {m.learn && (
                    <p className="mt-1 text-[0.6875rem] font-mono leading-snug">
                      <span className="text-foreground/40 tracking-[0.2em] mr-2">LEARN</span>
                      <span className="text-foreground/75">{m.learn}</span>
                    </p>
                  )}
                  {m.quest && (
                    <p className="mt-1 text-[0.6875rem] font-mono leading-snug">
                      <span className="text-foreground/40 tracking-[0.2em] mr-2">QUEST</span>
                      <span className="text-foreground/75">{m.quest}</span>
                    </p>
                  )}
                </motion.li>
              ))}
            </ol>
          </StatBlock>
        </div>
      </div>
    </section>
  );
}
