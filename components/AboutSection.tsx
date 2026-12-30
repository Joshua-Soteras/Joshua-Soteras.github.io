'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { play } from '@/lib/sfx';
import SectionHeading from './SectionHeading';
import CharacterStage from './CharacterStage';
import AboutGame from './AboutGame';
import { WindowCorners } from './ArmsWindow';
import { AttributeList, LanguageList, Nameplate, StatBlock, openAttribute } from './AboutParts';
import { ATTRIBUTES, EQUIPMENT, TITLES, SHOW_LEVELS } from '@/lib/character';

/**
 * ABOUT ME as a character's status screen, in two layouts the visitor picks with the tabs under the heading:
 *   GAME MODE (the default, components/AboutGame.tsx): the character centre stage, titles as stars on an arc over his
 *             head, equipment at the stage's corners with lines that end on him, the nameplate under him and the
 *             attributes in a band at the bottom.
 *   SIMPLE    the first layout: the character and nameplate on the left, one stats window on the right.
 * Both draw from lib/character.ts and share the pieces in components/AboutParts.tsx (nameplate, attributes, bars).
 * On the live site every level is "?", attribute and language bars are drawn full, and ranks are left out (SHOW_LEVELS).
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

// ─── The layout tabs ──────────────────────────────────────────────────────────

type Layout = 'game' | 'simple';
const LAYOUT_KEY = 'soteras:about-layout';

/** The chosen layout, remembered on this device. Game Mode until the visitor picks Simple. */
function useLayout(): [Layout, (l: Layout) => void] {
  const [layout, setLayout] = useState<Layout>('game');
  useEffect(() => {
    // read after mounting, so the server render and the first client render agree
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(LAYOUT_KEY) === 'simple') setLayout('simple');
    } catch {
      // storage blocked: stay on Game Mode
    }
  }, []);
  const choose = (l: Layout) => {
    setLayout(l);
    try {
      localStorage.setItem(LAYOUT_KEY, l);
    } catch {
      // private browsing: the choice just isn't remembered
    }
  };
  return [layout, choose];
}

function LayoutTabs({ layout, onPick }: { layout: Layout; onPick: (l: Layout) => void }) {
  const tabs: { id: Layout; label: string }[] = [
    { id: 'game', label: 'GAME MODE' },
    { id: 'simple', label: 'SIMPLE' },
  ];
  return (
    <div role="tablist" aria-label="About Me layout" className="inline-flex border border-foreground/25 rounded-md overflow-hidden">
      {tabs.map((t) => {
        const on = layout === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => {
              play('select');
              onPick(t.id);
            }}
            onMouseEnter={() => play('hover')}
            className={`min-h-11 px-4 sm:px-5 font-title text-[0.9375rem] tracking-[0.14em] transition-colors outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-glow/70 ${
              on ? 'bg-glow/15 text-foreground' : 'text-foreground/55 hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export default function AboutSection() {
  const open = useOpenAttribute();
  const [layout, setLayout] = useLayout();
  if (open && AttributeDetail) return <AttributeDetail attr={open} onBack={() => openAttribute(null)} />;
  return (
    <section aria-labelledby="about-title">
      <div className="flex flex-wrap items-end justify-between gap-x-6">
        <SectionHeading kicker="QUIS SUM" title="ABOUT ME" />
        <div className="mb-10">
          <LayoutTabs layout={layout} onPick={setLayout} />
        </div>
      </div>
      {layout === 'game' ? <AboutGame /> : <AboutSimple />}
    </section>
  );
}

// ─── SIMPLE: the first layout ─────────────────────────────────────────────────

function AboutSimple() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-12 items-start">
      {/* ── the character ── */}
      <div className="space-y-6 min-w-0">
        <div className="relative max-w-sm mx-auto w-[calc(100%-2.5rem)]">
          <CharacterStage />
        </div>
        <Nameplate />
      </div>

      {/* ── the stat window ── */}
      <div className="arms-window relative p-5 sm:p-7 space-y-8">
        <WindowCorners />

        <StatBlock title="ATTRIBUTES" note={SHOW_LEVELS ? 'SELECT TO SEE HOW TO LEVEL UP' : undefined}>
          <AttributeList />
        </StatBlock>

        <StatBlock title="LANGUAGES">
          <LanguageList className="grid sm:grid-cols-2 gap-x-8 gap-y-3" />
        </StatBlock>

        <div className="grid sm:grid-cols-2 gap-8">
          <StatBlock title="EQUIPMENT">
            <ul className="space-y-2.5">
              {EQUIPMENT.map((e) => (
                <li key={e.slot} className="text-[0.6875rem] font-mono">
                  <span className="block text-[0.5625rem] tracking-[0.25em] text-foreground/45">{e.slot}</span>
                  <span className="block text-[0.8125rem] tracking-[0.04em]">{e.name}</span>
                  <span className="block text-foreground/50">{e.detail}</span>
                </li>
              ))}
            </ul>
          </StatBlock>
          <StatBlock title="TITLES">
            <ul className="space-y-2.5">
              {TITLES.map((t) => (
                <li key={t.name} className="text-[0.6875rem] font-mono">
                  <span className="block text-[0.8125rem] tracking-[0.04em]">{t.name}</span>
                  <span className="block text-foreground/50">{t.detail}</span>
                </li>
              ))}
            </ul>
          </StatBlock>
        </div>
      </div>
    </div>
  );
}
