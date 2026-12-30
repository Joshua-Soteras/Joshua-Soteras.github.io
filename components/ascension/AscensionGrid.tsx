'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { WindowCorners } from '../ArmsWindow';
import { Beads, Beam, Emblem, FaintLink, GridDefs, Junction, Medallion, R, Reticle, ReticleFlare, Sealed, Sigil, type Pt, type Tone } from './art';
import { GRIDS, usesOf, type Grid, type Side, type Skill } from '@/lib/skills';
import { play } from '@/lib/sfx';

/** Phones get a taller drawing with the nodes pulled in sideways. */
const WIDE = { view: '-480 -330 960 660', sx: 1.12, sy: 1.02, crest: 1, frame: 1 };
const NARROW = { view: '-250 -342 500 682', sx: 0.73, sy: 1.08, crest: 0.64, frame: 0.7 };
const PHONE = '(max-width: 640px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const isPhone = () => window.matchMedia(PHONE).matches;

const SPINS = [-35, 60, 0, 140, -110, 20, 95, -70];

/** What a skill's node says about where it was used. */
function describe(skill: Skill) {
  const { projects, work } = usesOf(skill);
  const tone: Tone | null = work.length && projects.length ? 'green' : work.length ? 'gold' : projects.length ? 'violet' : null;
  const how = tone ? { green: 'used at work and in projects', gold: 'used at work', violet: 'used in projects' }[tone] : 'focus area';
  return { tone, how, places: [...projects, ...work] };
}

function positions(grid: Grid, layout: typeof WIDE): Record<string, Pt> {
  const pos: Record<string, Pt> = { o: [0, 0] };
  for (const s of grid.skills) pos[s.id] = [s.x * layout.sx, s.y * layout.sy];
  for (const [id, [x, y]] of Object.entries(grid.sealed)) pos[id] = [x * layout.sx, y * layout.sy];
  return pos;
}

function labelAt(s: Skill, narrow: boolean, targeted: boolean): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } {
  // while targeted the name moves clear of the reticle's thorns and flare
  if (targeted) return { x: 0, y: narrow && s.aimUp ? -R * 2.15 : R * 2.45, anchor: 'middle' };
  const side: Side = !narrow ? s.side : (s.phone ?? ((s.side === 'l' || s.side === 'r') && Math.abs(s.x) > 50 ? 'b' : s.side));
  return {
    b: { x: 0, y: R + 19, anchor: 'middle' as const },
    t: { x: 0, y: -R - 11, anchor: 'middle' as const },
    r: { x: R + 12, y: 5, anchor: 'start' as const },
    l: { x: -R - 12, y: 5, anchor: 'end' as const },
  }[side];
}

export default function AscensionGrid() {
  const [index, setIndex] = useState(0);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const nodes = useRef<Record<string, SVGGElement | null>>({});
  const narrow = useSyncExternalStore(subscribe, isPhone, () => false);
  const calm = useReducedMotion();
  const onScreen = useInView(ref, { margin: '100px' });
  const near = useInView(ref, { once: true, margin: '800px' }); // fetch the art shortly before it's seen
  const moving = !paused && !calm && onScreen;

  const grid = GRIDS[index];
  const layout = narrow ? NARROW : WIDE;
  const pos = positions(grid, layout);
  const active = grid.skills.find((s) => s.id === targetId) ?? null;
  const info = active ? describe(active) : null;
  const aim = active ? pos[active.id] : pos.o;

  const target = (id: string | null) => {
    if (id && id !== targetId) play('hover');
    setTargetId(id);
  };

  const show = (i: number) => {
    const next = (i + GRIDS.length) % GRIDS.length;
    if (next !== index) play('hover');
    setIndex(next);
    setTargetId(null);
    return next;
  };

  const onTabKey = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: GRIDS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    tabs.current[show(to)]?.focus();
  };

  // Arrows move the cursor to the nearest node in that direction.
  const onNodeKey = (e: React.KeyboardEvent, from: Skill) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      target(null);
      return;
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    let next: string | undefined;
    if (dir) {
      let best = Infinity;
      for (const s of grid.skills) {
        const dx = pos[s.id][0] - pos[from.id][0];
        const dy = pos[s.id][1] - pos[from.id][1];
        const along = dx * dir[0] + dy * dir[1];
        const score = along + Math.abs(dx * dir[1] - dy * dir[0]) * 1.6;
        if (s.id !== from.id && along > 8 && score < best) {
          best = score;
          next = s.id;
        }
      }
    } else if (e.key === 'Home') next = grid.skills[0].id;
    else if (e.key === 'End') next = grid.skills[grid.skills.length - 1].id;
    else if (e.key === 'Enter' || e.key === ' ') next = from.id;
    else return;
    e.preventDefault();
    if (next) {
      target(next);
      nodes.current[next]?.focus({ preventScroll: true });
    }
  };

  const links = grid.edges.map(([u, v], i) => ({ u, v, i, sealed: u.startsWith('z') || v.startsWith('z') }));
  const lit = links.filter((l) => !l.sealed);

  return (
    <>
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        className={`arms-window ascension relative flex flex-col${moving ? ' asc-motion' : ''}`}
      >
        <GridDefs />

        {/* the game's L1 / R1 row of crest tiles */}
        <div className="flex items-center justify-center gap-2 pt-4 pb-1">
          <button type="button" className="asc-step hidden sm:flex" aria-label="Previous grid" onClick={() => show(index - 1)}>
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div role="tablist" aria-label="Skill grids" className="flex gap-1">
            {GRIDS.map((g, i) => (
              <button
                key={g.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`asc-tab-${g.id}`}
                aria-controls="asc-stage"
                aria-selected={i === index}
                aria-label={g.title}
                title={g.title}
                tabIndex={i === index ? 0 : -1}
                className="asc-tab"
                onClick={() => show(i)}
                onKeyDown={onTabKey}
              >
                <svg viewBox="-28 -24 56 48" className="w-full h-full" aria-hidden="true">
                  <Emblem name={g.emblem} ink="currentColor" hole="#141b22" />
                </svg>
              </button>
            ))}
          </div>
          <button type="button" className="asc-step hidden sm:flex" aria-label="Next grid" onClick={() => show(index + 1)}>
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <h4 className="px-4 pb-2 text-center text-xs sm:text-[0.8125rem] font-mono uppercase tracking-[0.18em] text-[#b9c9ff]">{grid.title}</h4>

        {/* the grid's text, replaced by the targeted skill's */}
        <div className="asc-band" aria-live="polite">
          <p>
            <span className="mr-3 font-display text-[0.9375rem] font-bold tracking-[0.1em] text-glow">{active ? active.label : grid.kicker}</span>
            <span className="text-[0.625rem] uppercase tracking-[0.12em] text-foreground/60">{info ? info.how : 'nexus'}</span>
          </p>
          {!info ? (
            <p className="mt-1 text-foreground/80">{grid.blurb}</p>
          ) : info.places.length ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {info.places.map((place) => (
                <li key={place} className="max-w-full break-words border border-foreground/25 px-2 text-[0.625rem]">
                  {place}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-foreground/80">A core focus area (see the About section).</p>
          )}
        </div>

        {/* stacked drawings that share one set of coordinates; clicking empty space lets go (touch) */}
        <div id="asc-stage" role="tabpanel" aria-labelledby={`asc-tab-${grid.id}`} className="asc-stage" onClick={() => target(null)}>
          <svg viewBox={layout.view} aria-hidden="true" focusable="false">
            {near && (
              <g transform={`scale(${layout.frame})`}>
                <image href="/assets/images/crests/frame.svg" x="-720" y="-520" width="1440" height="1040" />
              </g>
            )}
          </svg>
          <svg key={grid.crest} viewBox={layout.view} className="asc-crest" aria-hidden="true" focusable="false">
            {near && (
              <g transform={`scale(${layout.crest})`}>
                <image href={`/assets/images/crests/${grid.crest}.svg`} x="-480" y="-380" width="960" height="760" />
              </g>
            )}
          </svg>
          <svg viewBox={layout.view} aria-hidden="true" focusable="false">
            {links.map(({ u, v, i, sealed }) => {
              if (!sealed) return <Beam key={`${grid.id}-${i}`} a={pos[u]} b={pos[v]} seed={i} hot={targetId === u || targetId === v} />;
              // a faint link fades away from the lit end
              const [from, to] = u.startsWith('z') && !v.startsWith('z') ? [v, u] : [u, v];
              return <FaintLink key={`${grid.id}-${i}`} id={`asc-fade-${grid.id}-${i}`} a={pos[from]} b={pos[to]} />;
            })}
          </svg>
          <svg viewBox={layout.view} className="asc-shimmer asc-shimmer-a" aria-hidden="true" focusable="false">
            {lit.map(({ u, v, i }) => (
              <Beads key={`${grid.id}-${i}`} a={pos[u]} b={pos[v]} seed={101 + i * 13} />
            ))}
          </svg>
          <svg viewBox={layout.view} className="asc-shimmer asc-shimmer-b" aria-hidden="true" focusable="false">
            {lit.map(({ u, v, i }) => (
              <Beads key={`${grid.id}-${i}`} a={pos[u]} b={pos[v]} seed={977 + i * 29} />
            ))}
            <Junction />
          </svg>
          <svg viewBox={layout.view} className="asc-nodes" role="group" aria-label={`${grid.title}: ${grid.skills.length} skills. Arrow keys move between them.`}>
            {Object.keys(grid.sealed).map((id, i) => (
              <g key={`${grid.id}-${id}`} transform={`translate(${pos[id][0]} ${pos[id][1]})`} aria-hidden="true">
                <Sealed seed={11 + i} />
              </g>
            ))}
            <g aria-hidden="true">
              <Junction />
            </g>
            {grid.skills.map((s, i) => {
              const { tone, how, places } = describe(s);
              const on = targetId === s.id;
              const label = labelAt(s, narrow, on);
              return (
                <g
                  key={`${grid.id}-${s.id}`}
                  ref={(el) => {
                    nodes.current[s.id] = el;
                  }}
                  data-skill={s.id}
                  className="asc-node"
                  role="button"
                  tabIndex={(targetId ?? grid.skills[0].id) === s.id ? 0 : -1}
                  aria-pressed={on}
                  aria-label={`${s.label}, ${how}`}
                  transform={`translate(${pos[s.id][0]} ${pos[s.id][1]})`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && target(s.id)}
                  onFocus={() => target(s.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    target(s.id);
                  }}
                  onKeyDown={(e) => onNodeKey(e, s)}
                >
                  <circle r={R * 1.25} fill="transparent" />
                  <circle r={R * 1.3} className="asc-focus" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="5 4" />
                  {on && <circle r={R * 1.9} fill="url(#asc-glow-white)" fillOpacity="0.62" />}
                  {tone && places.length > 1 ? <Medallion tone={tone} emblem={grid.emblem} spin={SPINS[i % SPINS.length]} /> : <Sigil tone={tone} />}
                  <text className="asc-label" x={label.x} y={label.y} textAnchor={label.anchor} fontWeight={on ? 700 : 500}>
                    {s.label}
                  </text>
                </g>
              );
            })}
            {/* the cursor travels from node to node, and rests on the empty centre */}
            <g className="asc-reticle" aria-hidden="true" style={{ transform: `translate(${aim[0]}px, ${aim[1]}px) scale(${!active && narrow ? 0.74 : 1})` }}>
              <g key={`${grid.id}-${targetId}`} className="asc-arrive">
                <Reticle />
              </g>
            </g>
          </svg>
          {/* the reticle's flare, following it (its own layer: see ReticleFlare) */}
          <div className="asc-flare" aria-hidden="true">
          <svg viewBox={layout.view} focusable="false">
            <g className="asc-reticle" style={{ transform: `translate(${aim[0]}px, ${aim[1]}px) scale(${!active && narrow ? 0.74 : 1})` }}>
              <g key={`${grid.id}-${targetId}`} className="asc-arrive">
                <ReticleFlare />
              </g>
            </g>
          </svg>
          </div>
        </div>

        <div className="asc-foot">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1.5">
            <li><span className="asc-key asc-key-gold" />used at work</li>
            <li><span className="asc-key asc-key-violet" />used in projects</li>
            <li><span className="asc-key asc-key-green" />both</li>
            <li><span className="asc-key asc-key-plain" />small: one place, or a focus area</li>
          </ul>
          {!calm && (
            <button type="button" className="asc-pause" aria-pressed={!paused} onClick={() => setPaused((p) => !p)}>
              Motion: {paused ? 'off' : 'on'}
            </button>
          )}
        </div>
        <WindowCorners />
      </motion.div>

      {/* everything at once, for anyone skimming */}
      <details className="mt-4 text-xs font-mono text-foreground/60">
        <summary className="cursor-pointer py-2">All skills as a list</summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GRIDS.map((g) => (
            <div key={g.id}>
              <h4 className="mb-1 font-display text-xs font-bold tracking-[0.08em] text-foreground">{g.title}</h4>
              <ul className="space-y-1 leading-relaxed">
                {g.skills.map((s) => {
                  const { places } = describe(s);
                  return (
                    <li key={s.id}>
                      <span className="text-foreground/85">{s.label}</span>
                      {places.length > 0 && `: ${places.join(', ')}`}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
