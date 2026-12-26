'use client';

import { useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import { play } from '@/lib/sfx';
import SectionHeading from './SectionHeading';
import CharacterStage from './CharacterStage';
import { WindowCorners } from './ArmsWindow';
import { ATTRIBUTES, CHARACTER, EQUIPMENT, LANGUAGES, TITLES, VITALS, attrLevel, rankOf, shownLevel, shownRank, SHOW_LEVELS } from '@/lib/character';

/**
 * ABOUT ME as a character's status screen: the character standing in the Royal Arms on the left (CharacterStage),
 * name, job, level and the HP/MP-style vitals under it, and the stat window on the right with a bar per field.
 * Scaffold: the content lives in lib/character.ts, and the bar fills there are placeholders to tune.
 */
/**
 * LOCAL ONLY: the level-up pages. The test is written out here (not imported) so the bundler sees a constant and, in a
 * production build, drops this branch, AttributeDetail and lib/levelUp.ts from the live site entirely.
 */
const AttributeDetail =
  process.env.NODE_ENV !== 'production' ? dynamic(() => import('./AttributeDetail'), { ssr: false }) : null;

/** The attribute open in the address (`#/about/rag`), or null on the main screen. */
function useOpenAttribute() {
  const key = useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      window.addEventListener('popstate', cb);
      return () => {
        window.removeEventListener('hashchange', cb);
        window.removeEventListener('popstate', cb);
      };
    },
    () => location.hash.replace(/^#\/?/, '').split('/')[1]?.toUpperCase() ?? '',
    () => '',
  );
  return ATTRIBUTES.find((a) => a.key === key) ?? null;
}

/** Open an attribute's page (or, with null, go back to the main screen), as a history entry so Back works. */
export function openAttribute(key: string | null) {
  history.pushState(null, '', key ? `#/about/${key.toLowerCase()}` : '#/about');
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export default function AboutSection() {
  const open = useOpenAttribute();
  if (open && AttributeDetail) return <AttributeDetail attr={open} onBack={() => openAttribute(null)} />;
  return (
    <section aria-labelledby="about-title">
      <SectionHeading kicker="QUIS SUM" title="ABOUT ME" />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-12 items-start">
        {/* ── the character ── */}
        <div className="space-y-6 min-w-0">
          <div className="relative max-w-sm mx-auto w-[calc(100%-2.5rem)]">
            <CharacterStage />
          </div>

          <div>
            <div className="flex items-end justify-between gap-3 border-b border-foreground/35 pb-1">
              <h4 id="about-title" className="font-title text-2xl sm:text-3xl tracking-[0.08em] leading-none">{CHARACTER.name}</h4>
              <p className="font-mono text-xs tracking-[0.2em] text-foreground/70 whitespace-nowrap">
                LV <span className="text-foreground text-lg tabular-nums">{shownLevel(CHARACTER.level)}</span>
              </p>
            </div>
            <p className="mt-1 text-[11px] font-mono tracking-[0.15em] text-foreground/60 uppercase">{CHARACTER.job}</p>

            <div className="mt-4 space-y-3">
              {VITALS.map((v, i) => (
                <div key={v.key}>
                  <div className="flex items-baseline justify-between text-[11px] font-mono tracking-[0.15em]">
                    <span className="text-foreground/55">{v.key}</span>
                    <span className="tabular-nums">{v.shown}</span>
                  </div>
                  <Bar fill={(v.value / v.max) * 100} delay={0.2 + i * 0.1} thick />
                  <p className="mt-1 text-[10px] font-mono text-foreground/45">{v.note}</p>
                </div>
              ))}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-foreground/80">{CHARACTER.bio}</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[11px] font-mono">
              <dt className="text-foreground/45 tracking-[0.15em]">HOME</dt>
              <dd>{CHARACTER.home}</dd>
              <dt className="text-foreground/45 tracking-[0.15em]">GUILD</dt>
              <dd>{CHARACTER.guild}</dd>
            </dl>
          </div>
        </div>

        {/* ── the stat window ── */}
        <div className="arms-window relative p-5 sm:p-7 space-y-8">
          <WindowCorners />

          <StatBlock title="ATTRIBUTES" note={SHOW_LEVELS ? 'SELECT TO SEE HOW TO LEVEL UP' : undefined}>
            <ul className="space-y-2">
              {ATTRIBUTES.map((a, i) => {
                const level = attrLevel(a);
                const done = a.milestones;
                const row = (
                  <>
                      <div className="flex items-baseline gap-3 text-[12px] font-mono">
                        <span className="w-9 shrink-0 text-glow tracking-[0.12em]">{a.key}</span>
                        <span className="flex-1 truncate tracking-[0.06em] group-hover:glow-text">{a.name}</span>
                        <span className="text-[9px] tracking-[0.2em] text-foreground/45">{shownRank(rankOf(level).name)}</span>
                        <span className="tabular-nums text-foreground/80 w-14 text-right">
                          {shownLevel(level)}
                          <span className="text-foreground/40">/100</span>
                        </span>
                        {SHOW_LEVELS && <span aria-hidden="true" className="text-foreground/35 group-hover:text-glow transition-colors">›</span>}
                      </div>
                      <div className="pl-12">
                        <Bar fill={level} delay={0.25 + i * 0.06} />
                        <p className="mt-1 text-[10px] font-mono text-foreground/45 leading-snug truncate">
                          {done.length} earned · {done[0]?.proof}
                        </p>
                      </div>
                  </>
                );
                return (
                  <li key={a.key}>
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
          </StatBlock>

          <StatBlock title="LANGUAGES">
            <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
              {LANGUAGES.map((l, i) => (
                <li key={l.name}>
                  <div className="flex justify-between text-[11px] font-mono tracking-[0.08em]">
                    <span>{l.name}</span>
                    <span className="tabular-nums text-foreground/60">{l.fill}</span>
                  </div>
                  <Bar fill={l.fill} delay={0.5 + i * 0.04} />
                </li>
              ))}
            </ul>
          </StatBlock>

          <div className="grid sm:grid-cols-2 gap-8">
            <StatBlock title="EQUIPMENT">
              <ul className="space-y-2.5">
                {EQUIPMENT.map((e) => (
                  <li key={e.slot} className="text-[11px] font-mono">
                    <span className="block text-[9px] tracking-[0.25em] text-foreground/45">{e.slot}</span>
                    <span className="block text-[13px] tracking-[0.04em]">{e.name}</span>
                    <span className="block text-foreground/50">{e.detail}</span>
                  </li>
                ))}
              </ul>
            </StatBlock>
            <StatBlock title="TITLES">
              <ul className="space-y-2.5">
                {TITLES.map((t) => (
                  <li key={t.name} className="text-[11px] font-mono">
                    <span className="block text-[13px] tracking-[0.04em]">{t.name}</span>
                    <span className="block text-foreground/50">{t.detail}</span>
                  </li>
                ))}
              </ul>
            </StatBlock>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StatBlock({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <h5 className="font-title text-lg tracking-[0.14em] leading-none">{title}</h5>
        <div aria-hidden="true" className="flex-1 h-px bg-gradient-to-r from-foreground/35 via-glow/25 to-transparent" />
        {note && <span className="text-[9px] font-mono tracking-[0.2em] text-foreground/40 whitespace-nowrap">{note}</span>}
      </div>
      {children}
    </div>
  );
}

/** A stat bar, like the game's HP bar: a dark track with ticks every tenth, and a blue fill that draws in once. */
export function Bar({ fill, delay = 0, thick = false }: { fill: number; delay?: number; thick?: boolean }) {
  const pct = Math.max(0, Math.min(100, fill));
  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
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
