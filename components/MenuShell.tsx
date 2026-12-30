'use client';

import { useTheme } from 'next-themes';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import CrossedArms from './CrossedArms';
import SwordCursor from './SwordCursor';
import Overview from './Overview';
import { ExperienceSection, ProjectsSection, SkillsSection } from './Portfolio';
import ContactSection from './ContactSection';
import AboutSection from './AboutSection';
import { play, setSound, useSoundOn } from '@/lib/sfx';
import { warpTo } from '@/lib/warp';
import { SECTIONS, useSection, type SectionId } from '@/lib/route';
import { CODEX, CONTACT_LINKS } from '@/lib/data';
import { MoonDisc } from './Moon';

/**
 * The whole site as one game menu, after FFXV's main menu: a title bar across the top ("MAIN MENU"), the list of
 * entries down the left with the sword as the pointer, and the chosen entry filling the rest of the window. Picking an
 * entry warps to it; the page never becomes one long scroll. On phones the list becomes a strip under the title bar.
 *
 * Only the open entry is mounted (see lib/route.ts for how the entry lives in the address).
 */
// sections that widen on big screens (the rest keep the max-w-6xl column)
const WIDE = new Set<SectionId>(['status', 'ascension', 'about', 'beacon']);

export default function MenuShell() {
  const section = useSection();
  const current = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];

  return (
    <div className="relative min-h-dvh">
      <TitleBar title={current.title} />
      <MenuRail section={section} />
      <MenuStrip section={section} />

      <main className="relative md:pl-[17rem] pt-[6.25rem] md:pt-16">
        <motion.div
          key={section}
          // opacity only: a transform here would become the containing block of the fixed layers inside (the card bursts)
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          // BEACON is one window tall (ContactSection.tsx), so it takes a slim, even margin instead of the usual one
          // big screens: STATUS, SKILLS, ABOUT ME and CONTACT spread into a wider column; EXPERIENCE and PROJECTS keep the original one
          className={`relative max-w-6xl ${WIDE.has(section) ? 'min-[1800px]:max-w-[90rem] min-[2300px]:max-w-[104rem]' : ''} mx-auto px-4 sm:px-8 lg:px-12 ${section === 'beacon' ? 'py-4' : 'pt-8 md:pt-12 pb-16'}`}
        >
          {/* phones: a small corner moon at the top of every section (STATUS draws its own; desktop has it in the sky, SkyMoon.tsx) */}
          {section !== 'status' && <MoonDisc className="md:hidden absolute z-0 top-3 right-4 w-12 h-12 pointer-events-none" />}
          <SectionView id={section} />
        </motion.div>

        {/* not under BEACON on a phone: that section fills the window exactly, and the footer would make it scroll */}
        <footer className={`pb-10 text-center md:hidden ${section === 'beacon' ? 'hidden' : ''}`}>
          <p className="text-[0.625rem] font-mono opacity-30 uppercase tracking-[0.4em]">© 2026 JOSHUA_SOTERAS // CRYSTAL_STABLE</p>
        </footer>
      </main>
    </div>
  );
}

function SectionView({ id }: { id: SectionId }) {
  switch (id) {
    case 'about':
      return <AboutSection />;
    case 'campaign':
      return <ExperienceSection />;
    case 'quests':
      return <ProjectsSection />;
    case 'ascension':
      return <SkillsSection />;
    case 'beacon':
      return <ContactSection />;
    default:
      return <Overview />;
  }
}

// ─── Title bar ────────────────────────────────────────────────────────────────

/** The bar across the top: the crest and name on the left, the entry's title centred on a rule, the toggles on the right. */
function TitleBar({ title }: { title: string }) {
  return (
    <header className="menu-titlebar fixed inset-x-0 top-0 z-40 h-14 md:h-16">
      <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => warpTo('status')}
          className="flex items-center gap-2 min-h-11 font-display font-bold tracking-[0.2em]"
          aria-label="Soteras: back to the overview"
        >
          <CrossedArms className="w-6 h-6 text-glow" />
          <span className="hidden sm:inline font-title text-2xl leading-none tracking-[0.2em]">SOTERAS</span>
        </button>

        {/* the entry's title, centred like MAIN MENU in the game */}
        <div className="absolute left-1/2 md:left-[calc(50%+8.5rem)] -translate-x-1/2 pointer-events-none">
          <motion.p
            key={title}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-fira text-[0.6875rem] sm:text-[0.8125rem] tracking-[0.35em] text-foreground/85 whitespace-nowrap"
          >
            {title}
          </motion.p>
        </div>

        <Toggles />
      </div>
      {/* the rule under the bar, bright in the middle and fading out at both ends */}
      <div aria-hidden="true" className="menu-rule absolute inset-x-0 bottom-0 h-px" />
    </header>
  );
}

function Toggles() {
  const { theme, setTheme } = useTheme();
  const soundOn = useSoundOn();
  const isNight = theme !== 'light';
  const btn =
    'flex items-center justify-center gap-2 min-h-10 min-w-10 px-2.5 border border-foreground/20 rounded-md hover:bg-foreground/5 hover:border-glow/60 transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-glow/70';
  return (
    <div className="flex items-center gap-2">
      {/* Time of day: night = moonlit, dawn = pale ivory */}
      <button
        type="button"
        onClick={() => {
          play('select');
          setTheme(isNight ? 'light' : 'dark');
        }}
        className={btn}
        aria-label={`Time of day: ${isNight ? 'night' : 'dawn'}. Click to switch.`}
      >
        {isNight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        <span className="hidden lg:inline text-[0.625rem] font-bold tracking-widest">{isNight ? 'NIGHT' : 'DAWN'}</span>
      </button>
      {/* Sound effects (off by default) */}
      <button
        type="button"
        onClick={() => setSound(!soundOn)}
        aria-pressed={soundOn}
        aria-label={`Sound effects ${soundOn ? 'on' : 'off'}. Click to switch.`}
        className={btn}
      >
        {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      </button>
    </div>
  );
}

// ─── The menu list (desktop) ──────────────────────────────────────────────────

/** Up and down arrows walk the list, like a controller's d-pad; Home and End jump to the ends. */
function useListKeys() {
  const listRef = useRef<HTMLUListElement>(null);
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>, axis: 'y' | 'x') => {
    const next = axis === 'y' ? 'ArrowDown' : 'ArrowRight';
    const prev = axis === 'y' ? 'ArrowUp' : 'ArrowLeft';
    if (![next, prev, 'Home', 'End'].includes(e.key)) return;
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? []);
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (at + (e.key === next ? 1 : -1) + items.length) % items.length;
    items[to].focus();
    play('hover');
  };
  return { listRef, onKeyDown };
}

function MenuRail({ section }: { section: SectionId }) {
  const { listRef, onKeyDown } = useListKeys();
  return (
    <aside className="menu-rail fixed left-0 top-16 bottom-0 z-30 hidden md:flex w-[17rem] flex-col">
      <nav aria-label="Main menu" className="flex-1 flex flex-col justify-center pb-10">
        <ul ref={listRef} onKeyDown={(e) => onKeyDown(e, 'y')} className="menu-list space-y-1">
          {SECTIONS.map((s) => {
            const active = s.id === section;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  data-menu-item
                  aria-current={active ? 'page' : undefined}
                  onClick={() => (active ? play('select') : warpTo(s.id))}
                  onMouseEnter={() => play('hover')}
                  className={`menu-item group relative flex w-full items-center min-h-12 pl-16 pr-4 py-1.5 text-left outline-none ${active ? 'is-active' : ''}`}
                >
                  {/* the pointer: one sword only, on the entry under the mouse (or, from the keyboard, the focused one) */}
                  <span aria-hidden="true" className="menu-sword absolute left-5 top-1/2 -translate-y-1/2">
                    <SwordCursor className="w-8 h-[0.625rem]" />
                  </span>
                  <span className="block">
                    <span className="menu-label block text-[0.9375rem] tracking-[0.16em] leading-tight">{s.game}</span>
                    <span className="block text-[0.625rem] tracking-[0.22em] uppercase text-foreground/40 group-hover:text-foreground/60 transition-colors">{s.plain}</span>
                  </span>
                  {/* the open entry keeps the underline (and a soft glow on its name, in globals.css) */}
                  <span aria-hidden="true" className={`menu-streak absolute left-14 right-6 bottom-0.5 transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`} />
                </button>
              </li>
            );
          })}
          <li className="pt-3">
            {/* ARCHIVES, like the game's: the resume, kept as a document */}
            <a
              data-menu-item
              href={CONTACT_LINKS.resume}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => play('hover')}
              className="menu-item group relative flex w-full items-center min-h-12 pl-16 pr-4 py-1.5 text-left outline-none"
            >
              <span aria-hidden="true" className="menu-sword absolute left-5 top-1/2 -translate-y-1/2">
                <SwordCursor className="w-8 h-[0.625rem]" />
              </span>
              <span className="block">
                <span className="menu-label block text-[0.9375rem] tracking-[0.16em] leading-tight">ARCHIVES</span>
                <span className="block text-[0.625rem] tracking-[0.22em] uppercase text-foreground/40 group-hover:text-foreground/60 transition-colors">Resume (PDF)</span>
              </span>
            </a>
          </li>
          <li>
            {/* CODEX: the learning journal, a site of its own (lib/data.ts) */}
            <a
              data-menu-item
              href={CODEX.href}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => play('hover')}
              aria-label={`${CODEX.name}, ${CODEX.latin}: my learning journal, ${CODEX.about} (opens in a new tab)`}
              title={`My learning journal: ${CODEX.about}`}
              className="menu-item group relative flex w-full items-center min-h-12 pl-16 pr-4 py-1.5 text-left outline-none"
            >
              <span aria-hidden="true" className="menu-sword absolute left-5 top-1/2 -translate-y-1/2">
                <SwordCursor className="w-8 h-[0.625rem]" />
              </span>
              <span className="block">
                <span className="menu-label block text-[0.9375rem] tracking-[0.16em] leading-tight">{CODEX.name}</span>
                <span className="block text-[0.625rem] tracking-[0.22em] uppercase text-foreground/40 group-hover:text-foreground/60 transition-colors">{CODEX.latin}</span>
              </span>
            </a>
          </li>
        </ul>
      </nav>

      <div className="px-5 pb-6 space-y-3">
        <p className="text-[0.5625rem] font-mono opacity-30 uppercase tracking-[0.3em] leading-relaxed">
          © 2026 JOSHUA_SOTERAS
          <br />
          CRYSTAL_STABLE
        </p>
      </div>
    </aside>
  );
}

// ─── The menu strip (phones and small tablets) ────────────────────────────────

/** The strip's scroll hint: a chevron cut like the windows' corner ticks, nudging outward, over a fade into the strip. */
function StripArrow({ side, shown, onClick }: { side: 'left' | 'right'; shown: boolean; onClick: () => void }) {
  const left = side === 'left';
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      onClick={onClick}
      className={`absolute inset-y-0 ${left ? 'left-0 pl-1 pr-6 justify-start' : 'right-0 pr-1 pl-6 justify-end'} z-10 flex items-center transition-opacity duration-300 ${shown ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      style={{ background: `linear-gradient(to ${left ? 'right' : 'left'}, var(--background) 55%, transparent)` }}
    >
      <span className={`strip-arrow relative h-5 w-8 ${left ? 'strip-arrow-left' : 'strip-arrow-right'}`} style={{ filter: 'drop-shadow(0 0 4px var(--glow))' }}>
        {/* two chevrons cut like the windows' corner ticks, the fainter one behind, and a small gold diamond at the point */}
        <span className={`absolute top-1/2 h-2.5 w-2.5 -mt-[0.3125rem] rotate-45 ${left ? 'left-[0.875rem] border-b border-l' : 'right-[0.875rem] border-r border-t'} border-glow/45`} />
        <span className={`absolute top-1/2 h-2.5 w-2.5 -mt-[0.3125rem] rotate-45 ${left ? 'left-[0.5rem] border-b border-l' : 'right-[0.5rem] border-r border-t'} border-glow`} />
        <span className={`absolute top-1/2 h-[0.3125rem] w-[0.3125rem] -mt-[0.1562rem] rotate-45 bg-gold ${left ? 'left-[0.0625rem]' : 'right-[0.0625rem]'}`} />
      </span>
    </button>
  );
}

function MenuStrip({ section }: { section: SectionId }) {
  const { listRef, onKeyDown } = useListKeys();
  // which ends still have tabs past them: an arrow shows on that side
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    const check = () => setMore({ left: ul.scrollLeft > 4, right: ul.scrollLeft + ul.clientWidth < ul.scrollWidth - 4 });
    check();
    ul.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      ul.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [listRef]);
  // the chosen tab is scrolled into view, so it is never hidden past an edge
  useEffect(() => {
    const ul = listRef.current;
    const center = () => {
      const li = ul?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement;
      if (ul && li) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: 'smooth' });
    };
    center();
    const t = window.setTimeout(center, 400); // again once the fonts have settled the tabs' widths
    return () => window.clearTimeout(t);
  }, [section, listRef]);
  const nudge = (dir: 1 | -1) => {
    play('hover');
    listRef.current?.scrollBy({ left: dir * listRef.current.clientWidth * 0.6, behavior: 'smooth' });
  };
  return (
    <nav aria-label="Main menu" className="menu-strip md:hidden fixed inset-x-0 top-14 z-30">
      <StripArrow side="left" shown={more.left} onClick={() => nudge(-1)} />
      <StripArrow side="right" shown={more.right} onClick={() => nudge(1)} />
      <ul ref={listRef} onKeyDown={(e) => onKeyDown(e, 'x')} className="flex justify-between sm:justify-center sm:gap-4 overflow-x-auto no-scrollbar px-1.5">
        {SECTIONS.map((s) => {
          const active = s.id === section;
          return (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                data-menu-item
                aria-current={active ? 'page' : undefined}
                onClick={() => (active ? play('select') : warpTo(s.id))}
                className={`menu-item group relative min-h-11 px-2 min-[25rem]:px-3 text-[0.6562rem] tracking-[0.08em] min-[25rem]:tracking-[0.12em] outline-none ${active ? 'is-active' : ''}`}
              >
                <span className="flex flex-col items-center leading-none">
                  <span className="menu-label">{s.strip}</span>
                  {s.latin && <span className="mt-1 text-[0.5rem] normal-case tracking-[0.14em] text-foreground/40">{s.latin}</span>}
                </span>
                <span aria-hidden="true" className={`menu-streak absolute left-1 right-1 bottom-1 transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`} />
              </button>
            </li>
          );
        })}
        {/* CODEX, the learning journal: a link out, last in the strip */}
        <li className="shrink-0">
          <a
            data-menu-item
            href={CODEX.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${CODEX.name}, ${CODEX.latin}: my learning journal (opens in a new tab)`}
            className="menu-item group relative flex items-center min-h-11 px-2 min-[25rem]:px-3 text-[0.6562rem] tracking-[0.08em] min-[25rem]:tracking-[0.12em] outline-none"
          >
            <span className="flex flex-col items-center leading-none">
              <span className="menu-label">{CODEX.name}</span>
              <span className="mt-1 text-[0.5rem] normal-case tracking-[0.14em] text-foreground/40">{CODEX.latin}</span>
            </span>
          </a>
        </li>
      </ul>
    </nav>
  );
}
