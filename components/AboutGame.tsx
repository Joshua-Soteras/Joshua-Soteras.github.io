'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Gem, Shield, Shirt, Sword } from 'lucide-react';
import CharacterStage from './CharacterStage';
import { WeaponMount, WindowCorners } from './ArmsWindow';
import { AttributeList, LanguageList, Nameplate, StatBlock } from './AboutParts';
import { EQUIPMENT, TITLES } from '@/lib/character';
import { play } from '@/lib/sfx';

/**
 * ABOUT ME, GAME MODE: the character centre stage, as strong game status screens frame their hero.
 *   - TITLES are stars along one shallow arc over his head; the current role is the middle star.
 *   - EQUIPMENT sits at the stage's four corners; on a wide screen a line runs from each plaque to the point on him where
 *     it is "worn" (lib/character.ts, EQUIPMENT[].anchor). Hovering or focusing a plaque lights its line.
 *   - The nameplate sits under him, the attributes in a band at the bottom, the languages as a strip under them.
 * Below xl (1280 px) it becomes one column: title chips, the stage, a 2×2 of equipment, nameplate, attributes.
 * Static SVG with no filters for the arc and the lines (docs/perf/README.md, rule 1); the lines are measured once per
 * resize, not per frame.
 */

const GEAR_ICON = { WEAPON: Sword, SHIELD: Shield, ARMOR: Shirt, ACCESSORY: Gem } as const;
type Slot = keyof typeof GEAR_ICON;
type GearLine = { slot: Slot; d: string; end: { x: number; y: number }; start: { x: number; y: number } };

const WIDE = '(min-width: 1280px)';

export default function AboutGame() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<GearLine[]>([]);
  const [lit, setLit] = useState<Slot | null>(null);

  // the lines from each plaque to the photo: measured from the layout, again whenever it changes size
  const measure = useCallback(() => {
    const box = root.current;
    const img = stage.current?.querySelector('img');
    if (!box || !img || !window.matchMedia(WIDE).matches) return setLines([]);
    const R = box.getBoundingClientRect();
    const B = img.getBoundingClientRect();
    // the photo is square, drawn at the bottom centre of its box (object-fit: contain, object-position: bottom)
    const side = Math.min(B.width, B.height);
    const P = { left: B.left + (B.width - side) / 2, top: B.bottom - side };
    const next: GearLine[] = [];
    for (const e of EQUIPMENT) {
      const plaque = box.querySelector<HTMLElement>(`[data-gear="${e.slot}"]`);
      if (!plaque) continue;
      const r = plaque.getBoundingClientRect();
      const left = e.corner === 'tl' || e.corner === 'bl';
      const start = { x: (left ? r.right : r.left) - R.left, y: r.top + r.height / 2 - R.top };
      const end = { x: P.left + side * e.anchor[0] - R.left, y: P.top + side * e.anchor[1] - R.top };
      const knee = start.x + (left ? 26 : -26); // a short run out of the plaque, then the slant in to him
      next.push({ slot: e.slot, start, end, d: `M${start.x} ${start.y}L${knee} ${start.y}L${end.x} ${end.y}` });
    }
    setLines(next);
  }, []);

  useLayoutEffect(() => {
    // a ResizeObserver reports once as soon as it starts watching, so this also takes the first measurement
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    const img = stage.current?.querySelector('img');
    img?.addEventListener('load', measure);
    return () => {
      ro.disconnect();
      img?.removeEventListener('load', measure);
    };
  }, [measure]);

  const plaque = (slot: Slot) => {
    const e = EQUIPMENT.find((x) => x.slot === slot)!;
    const Icon = GEAR_ICON[slot];
    const on = lit === slot;
    return (
      <div
        key={slot}
        data-gear={slot}
        tabIndex={0}
        onMouseEnter={() => {
          setLit(slot);
          play('hover');
        }}
        onMouseLeave={() => setLit(null)}
        onFocus={() => setLit(slot)}
        onBlur={() => setLit(null)}
        className={`arms-window group relative flex items-center gap-3 p-3 pr-4 w-full xl:max-w-[16rem] outline-none transition-colors focus-visible:outline-2 focus-visible:outline-glow/70 ${on ? 'border-glow/60' : ''}`}
      >
        <WeaponMount size={46}>
          <span className="flex h-full w-full items-center justify-center text-glow">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
        </WeaponMount>
        <div className="min-w-0 font-mono">
          <p className="text-[0.5625rem] tracking-[0.28em] text-foreground/45">{e.slot}</p>
          <p className="text-[0.8125rem] tracking-[0.04em] leading-snug">{e.name}</p>
          {/* the detail always shows on narrow screens; on wide ones it opens on hover, as the line lights */}
          <p className={`text-[0.625rem] text-foreground/55 leading-snug overflow-hidden transition-[max-height] duration-300 max-h-12 xl:max-h-0 ${on ? 'xl:max-h-12' : ''}`}>{e.detail}</p>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={root}
      className="relative grid grid-cols-1 gap-6 xl:gap-x-8 xl:gap-y-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,440px)_minmax(0,1fr)] xl:[grid-template-areas:'crown_crown_crown'_'gearL_stage_gearR'_'plate_plate_plate'_'band_band_band']"
    >
      <Crown />

      <div className="order-3 xl:order-none xl:[grid-area:gearL] grid grid-cols-2 gap-3 xl:flex xl:flex-col xl:items-end xl:justify-around xl:gap-6">
        {plaque('SHIELD')}
        {plaque('ARMOR')}
      </div>

      {/* the stage: its top is empty sky, so it tucks up under the crown */}
      <div ref={stage} className="order-2 xl:order-none xl:[grid-area:stage] relative w-[calc(100%-2.5rem)] max-w-sm mx-auto xl:w-full xl:max-w-none -mt-[14%] xl:-mt-[12%]">
        <CharacterStage />
      </div>

      <div className="order-4 xl:order-none xl:[grid-area:gearR] grid grid-cols-2 gap-3 xl:flex xl:flex-col xl:items-start xl:justify-around xl:gap-6 -mt-3 xl:mt-0">
        {plaque('ACCESSORY')}
        {plaque('WEAPON')}
      </div>

      <div className="order-5 xl:order-none xl:[grid-area:plate] w-full max-w-3xl xl:justify-self-center">
        <Nameplate />
      </div>

      <div className="order-6 xl:order-none xl:[grid-area:band] arms-window relative p-5 sm:p-7 space-y-7">
        <WindowCorners />
        <StatBlock title="ATTRIBUTES">
          <AttributeList columns />
        </StatBlock>
        <StatBlock title="LANGUAGES">
          <LanguageList className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-x-6 gap-y-3" />
        </StatBlock>
      </div>

      {/* the equipment lines (wide screens only), over everything but never in the way of a click */}
      {lines.length > 0 && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full overflow-visible z-10" fill="none">
          {lines.map((l) => {
            const on = lit === l.slot;
            const tone = on ? 'var(--glow)' : 'color-mix(in srgb, var(--glow) 42%, transparent)';
            return (
              <g key={l.slot} style={{ transition: 'opacity 0.3s' }}>
                <path d={l.d} stroke={tone} strokeWidth={on ? 1.4 : 1} />
                <circle cx={l.start.x} cy={l.start.y} r="2" fill="var(--background)" stroke={tone} />
                <circle cx={l.end.x} cy={l.end.y} r="3.2" fill={on ? 'var(--glow)' : 'var(--background)'} stroke={tone} />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

// ─── The crown: titles as stars on one shallow arc ────────────────────────────

const ARC_TOP = 40; // px: the arc's highest point (the middle star, whose label sits above it)
const ARC_SAG = 34; // px: how much lower the end stars sit
const starY = (u: number) => ARC_TOP + ARC_SAG * u * u; // u from -1 (left end) to 1 (right end)

function Crown() {
  const n = TITLES.length;
  return (
    <section aria-label="Titles" className="order-1 xl:order-none xl:[grid-area:crown] relative">
      {/* narrow screens: wrapped chips */}
      <ul className="xl:hidden flex flex-wrap justify-center gap-2">
        {TITLES.map((t) => (
          <li
            key={t.name}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[0.6875rem] font-mono tracking-[0.06em] ${'center' in t && t.center ? 'border-glow/60 text-foreground' : 'border-glow/25 text-foreground/80'}`}
          >
            <span aria-hidden="true" className="w-1.5 h-1.5 rotate-45 border border-glow" />
            {t.short}
          </li>
        ))}
      </ul>

      {/* wide screens: the arc. The line is one SVG stretched to the width (its stroke stays 1 px); the stars sit on it */}
      <div className="hidden xl:block relative h-32">
        <svg aria-hidden="true" viewBox="0 0 1000 128" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
          <defs>
            <linearGradient id="crown-fade" gradientUnits="userSpaceOnUse" x1="20" x2="980" y1="0" y2="0">
              <stop offset="0" stopColor="var(--glow)" stopOpacity="0" />
              <stop offset="0.12" stopColor="var(--glow)" stopOpacity="0.45" />
              <stop offset="0.88" stopColor="var(--glow)" stopOpacity="0.45" />
              <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            d={Array.from({ length: 61 }, (_, k) => {
              const x = 20 + (960 * k) / 60;
              const u = (x - 500) / 400; // the stars span 100..900
              return `${k ? 'L' : 'M'}${x} ${starY(u)}`;
            }).join('')}
            fill="none"
            stroke="url(#crown-fade)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, delay: 0.15, ease: 'easeOut' }}
          />
        </svg>
        <ul>
          {TITLES.map((t, i) => {
            const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
            const center = 'center' in t && t.center;
            return (
              <motion.li
                key={t.name}
                tabIndex={0}
                aria-label={`${t.name}: ${t.detail}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.1 }}
                className={`group absolute flex items-center gap-2 text-center outline-none -translate-x-1/2 ${center ? 'flex-col-reverse -translate-y-[calc(100%-0.5rem)]' : 'flex-col'}`}
                style={{ left: `${10 + ((u + 1) / 2) * 80}%`, top: starY(u) - (center ? 0 : 6) }}
              >
                <span
                  aria-hidden="true"
                  className={`rotate-45 border border-glow bg-background transition-colors group-hover:bg-glow group-focus-visible:bg-glow ${center ? 'w-4 h-4' : 'w-3 h-3'}`}
                  style={{ boxShadow: `0 0 0 3px var(--background), 0 0 ${center ? 12 : 8}px color-mix(in srgb, var(--glow) ${center ? 85 : 65}%, transparent)` }}
                />
                <span className={`font-mono uppercase whitespace-nowrap transition-colors group-hover:text-foreground group-focus-visible:text-foreground ${center ? 'text-[0.6875rem] tracking-[0.2em] text-foreground' : 'text-[0.625rem] tracking-[0.22em] text-foreground/60'}`}>
                  {t.short}
                </span>
                <span className="text-[0.5625rem] font-mono tracking-[0.1em] text-foreground/45 whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t.detail}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
