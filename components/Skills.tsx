'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import Incantation from './Incantation';
import { CONSTELLATIONS, GRID_H, GRID_W, usedIn, type Constellation, type Skill } from '@/lib/skills';
import { play } from '@/lib/sfx';

// A four-point sparkle, centred on 0,0.
const SPARKLE = 'M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z';

const labelPos = (s: Skill) => {
  switch (s.at) {
    case 'l': return { x: s.x - 12, y: s.y, anchor: 'end' as const, dy: '0.35em' };
    case 't': return { x: s.x, y: s.y - 13, anchor: 'middle' as const, dy: '0' };
    case 'b': return { x: s.x, y: s.y + 20, anchor: 'middle' as const, dy: '0' };
    default: return { x: s.x + 12, y: s.y, anchor: 'start' as const, dy: '0.35em' };
  }
};

function ConstellationCard({ c, index }: { c: Constellation; index: number }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Set once the card has scrolled into view; this is what starts the lines drawing themselves in.
  const [seen, setSeen] = useState(false);
  const byId = Object.fromEntries(c.skills.map((s) => [s.id, s]));
  const active = activeId ? byId[activeId] : null;
  const uses = active ? usedIn(active) : [];

  const pick = (id: string) => {
    if (activeId !== id) play('hover');
    setActiveId(id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      onViewportEnter={() => setSeen(true)}
      transition={{ delay: index * 0.1 }}
      className={`ff-window p-4 sm:p-5 flex flex-col min-w-0${seen ? ' constellation-seen' : ''}`}
    >
      <div className="mb-1">
        <div className="text-[9px] font-mono tracking-[0.35em] text-glow/80">✦ {c.kicker}</div>
        <h4 className="font-display text-lg font-bold tracking-[0.08em]">{c.title}</h4>
      </div>

      <svg
        viewBox={`0 0 ${GRID_W} ${GRID_H}`}
        className="w-full h-auto select-none"
        role="group"
        aria-label={`${c.title} constellation`}
        onClick={() => setActiveId(null)} // tapping empty sky clears the selection (touch)
      >
        {/* The lines of the constellation. They are plain, fully drawn lines by default; once the card is
            on screen a CSS animation (see `.sky-line` in globals.css) redraws them from star to star.
            Nothing here depends on a per-line scroll observer or on SVG `pathLength`, so a browser that
            lacks either still shows every connection. */}
        {c.edges.map(([a, b], i) => {
          const A = byId[a];
          const B = byId[b];
          const lit = activeId === a || activeId === b;
          const len = Math.ceil(Math.hypot(B.x - A.x, B.y - A.y)) + 1;
          return (
            <line
              key={`${a}-${b}`}
              className="sky-line"
              x1={A.x}
              y1={A.y}
              x2={B.x}
              y2={B.y}
              strokeWidth={lit ? 1.8 : 1}
              strokeOpacity={lit ? 0.95 : 0.28}
              strokeLinecap="round"
              style={{
                ['--len' as string]: len,
                ['--d' as string]: `${0.3 + index * 0.1 + i * 0.08}s`,
                filter: lit ? 'drop-shadow(0 0 3px var(--glow))' : undefined,
                transition: 'stroke-opacity .25s, stroke-width .25s',
              }}
            />
          );
        })}

        {c.skills.map((s, i) => {
          const isActive = activeId === s.id;
          const lp = labelPos(s);
          return (
            <g
              key={s.id}
              tabIndex={0}
              role="button"
              aria-label={s.label}
              aria-pressed={isActive}
              className="outline-none cursor-pointer"
              onPointerEnter={(e) => e.pointerType === 'mouse' && pick(s.id)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setActiveId((cur) => (cur === s.id ? null : cur))}
              onFocus={() => pick(s.id)}
              onBlur={() => setActiveId((cur) => (cur === s.id ? null : cur))}
              onClick={(e) => {
                e.stopPropagation();
                pick(s.id);
              }}
            >
              {/* generous hit area */}
              <circle cx={s.x} cy={s.y} r={17} fill="transparent" />
              {isActive && <circle cx={s.x} cy={s.y} r={13} fill="none" stroke="var(--glow)" strokeWidth={1} strokeOpacity={0.7} strokeDasharray="2 3" />}
              <g transform={`translate(${s.x} ${s.y}) scale(${isActive ? 1.45 : 1})`} style={{ transition: 'transform .25s' }}>
                <path
                  d={SPARKLE}
                  fill="var(--glow)"
                  className={isActive ? '' : 'animate-twinkle'}
                  style={{
                    filter: 'drop-shadow(0 0 4px var(--glow))',
                    ['--dur' as string]: `${3 + ((i * 7) % 4)}s`,
                    ['--delay' as string]: `${(i * 0.7) % 3}s`,
                  }}
                />
              </g>
              <text
                x={lp.x}
                y={lp.y}
                dy={lp.dy}
                textAnchor={lp.anchor}
                fontSize={12}
                fill="currentColor"
                className={isActive ? 'text-foreground' : 'text-foreground/65'}
                style={{ fontWeight: isActive ? 700 : 400, transition: 'fill .2s' }}
              >
                {s.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* what the selected star was used for (reserved height, so nothing jumps) */}
      <div className="mt-2 pt-3 border-t border-foreground/10 min-h-[4.25rem]" aria-live="polite">
        {active ? (
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono tracking-widest text-foreground/50">
              <span className="font-display text-sm font-bold tracking-[0.1em] text-glow">{active.label}</span>
              {'  '}· USED IN
            </div>
            <div className="flex flex-wrap gap-1.5">
              {uses.length ? (
                uses.map((u) => (
                  <span key={u} className="text-[10px] px-2 py-0.5 border border-foreground/20 font-mono max-w-full break-words">
                    {u}
                  </span>
                ))
              ) : (
                <span className="text-[11px] font-mono text-foreground/60">A core focus area (see the About section).</span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-[11px] font-mono text-foreground/40">Hover or tap a star to see where it was put to work.</p>
        )}
      </div>
    </motion.div>
  );
}

/** The "Ascension Grid": skills drawn as constellations, like the night sky they hang in. */
export default function Skills() {
  return (
    <section id="skills" className="max-w-7xl mx-auto px-4 py-24 border-t border-foreground/5">
      <div className="space-y-2 mb-12">
        <Incantation as="h2" className="text-sm font-mono text-foreground/50 uppercase tracking-[0.3em]">
          {'// ABILITIES'}
        </Incantation>
        <h3 className="text-xl sm:text-2xl md:text-4xl font-display font-bold tracking-[0.08em] whitespace-nowrap overflow-hidden">
          ASCENSION_GRID
        </h3>
        <p className="text-xs font-mono text-foreground/40 max-w-md">
          Every star is a skill I&apos;ve put to work. Touch one to see where.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CONSTELLATIONS.map((c, i) => (
          <ConstellationCard key={c.id} c={c} index={i} />
        ))}
      </div>
    </section>
  );
}
