'use client';

import { useState, useEffect, useRef, useCallback, useId, useMemo, useSyncExternalStore, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { MoonDisc } from './Moon';
import { CloudLayers, StarField } from './NightSky';
import { ArmigerDefs, ArmigerLayer, CrystalPieces, FormWindows } from './Armiger';
import { ARMS_COUNT, LOADER_SPEED, LOADER_TRAIL, loaderGeometry, prefersReducedMotion, useArmigerOrbit } from '@/lib/armiger';
import { play } from '@/lib/sfx';

const COARSE = '(pointer: coarse)';
function subscribeCoarse(notify: () => void) {
  const mq = window.matchMedia(COARSE);
  mq.addEventListener('change', notify);
  return () => mq.removeEventListener('change', notify);
}
const isCoarse = () => window.matchMedia(COARSE).matches;

/** What the loading line says, in order: the site first, then the things a Final Fantasy fan would expect it to be loading.
 *  It has its own slow clock (LINE_MS), not the weapons': each line stays long enough to read. */
const LOADING_LINES = ['Website loading', 'Waking the Crystal', 'Gathering the Royal Arms', 'Raising the Ascension Grid'];
const READY_LINE = 'Website ready';

/** 1 → I … 16 → XVI. The title lettering draws I, V and X, so the stage reads in the same hand as the logo. */
function toRoman(n: number) {
  const parts: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [value, glyph] of parts) {
    while (n >= value) {
      out += glyph;
      n -= value;
    }
  }
  return out;
}

// The build-up runs LOADER_SPEED times quicker than the 350 / 360 / 800 ms it started at (each weapon's forming time is sped up the same way: lib/armiger.ts)
const FIRST_MS = 350 / LOADER_SPEED; // the first weapon is called
const STEP_MS = 360 / LOADER_SPEED; // ...then one more each step
const SETTLE_MS = 800 / LOADER_SPEED; // the last one finishes forming before UNLEASH appears
const LOAD_MS = FIRST_MS + (ARMS_COUNT - 1) * STEP_MS + SETTLE_MS; // the whole build-up, until UNLEASH appears
const LINE_MS = LOAD_MS / LOADING_LINES.length; // the loading line changes this often: slower than the weapons arrive
// Unleash plays the hero portrait's click (TargetPortrait.tsx): the arms whirl up to speed, as round a clicked project
// card, then burst into crystal, and the site starts to show once the burst is well under way.
const SURGE_MS = 450;
const LEAVE_MS = 650; // after the burst begins
// The build-up counts frames actually shown (so a stutter holds it back), which on a struggling phone can stretch it
// to many times LOAD_MS. This is the cap in real time: past it the prompt appears whatever the frame rate is,
// and "TAP ANYWHERE" tells the visitor they can go in. (Measured 2026-12-24: WebKit at iPhone size took 31 s.)
const READY_CAP_MS = 7000;

// The boot screen is always night, whatever the page theme: pin the weapon colours it draws with.
const NIGHT_VARS = {
  '--glow': '#a8d0ff',
  '--arcane': '#5f98ee',
  '--blade-tip': '#ffffff',
  '--background': '#0a1216',
} as CSSProperties;

/**
 * BootSequence Component
 * The intro, where the Royal Arms are the loading bar: one is summoned, then two, then three, each
 * crystallising into an orbit around the title, hanging tip-down. A loading bar fills as they arrive: a line above it says
 * what is loading (the website, then Final Fantasy things) and a tiny Roman numeral (I to XVI) at its end says which arm
 * is in. When all are in, UNLEASH appears and waits.
 * A click or key at any point, mid-summon included, shatters whatever has arrived into crystal and
 * opens the site. It plays on every load.
 *
 * The parent owns the lifecycle — it mounts this inside <AnimatePresence> and
 * unmounts it when onComplete fires, which plays the exit animation below.
 * The boot screen is always night, regardless of the page theme.
 */
export default function BootSequence({ onComplete }: { onComplete: () => void }) {
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState(0); // which loading line is showing
  const [unleashed, setUnleashed] = useState(false);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  }, []);

  // The weapons themselves
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stage = useRef<HTMLDivElement>(null);
  const back = useRef<(Element | null)[]>([]);
  const front = useRef<(Element | null)[]>([]);
  const shardsBack = useRef<(Element | null)[]>([]);
  const shardsFront = useRef<(Element | null)[]>([]);
  const trailBack = useRef<HTMLCanvasElement>(null);
  const trailFront = useRef<HTMLCanvasElement>(null);
  const reveals = useRef<(SVGRectElement | null)[]>([]);
  const countRef = useRef(0);
  const fill = useRef<HTMLDivElement>(null); // the loading bar's fill, scaled each frame (no re-render)
  const unleashedAt = useRef<number | null>(null); // the prompt was answered: the load stops counting
  const surgeAt = useRef<number | null>(null); // the arms start to whirl
  const brokenAt = useRef<number | null>(null); // ...and then burst
  const breakTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const touch = useSyncExternalStore(subscribeCoarse, isCoarse, () => false); // a phone or tablet: there is no keyboard to press

  useEffect(() => {
    countRef.current = count;
  }, [count]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setSize({ w: Math.round(entry.contentRect.width), h: Math.round(entry.contentRect.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geometry = useMemo(() => loaderGeometry(size.w, size.h), [size]);
  useArmigerOrbit(
    size.w > 0,
    { summoned: countRef, brokenAt, surgeAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals },
    geometry,
    LOADER_TRAIL,
  );

  // The load: one weapon at a time, then the prompt. It is counted in frames actually shown, so a
  // stutter while the page is still loading holds the summoning back instead of calling several at once.
  const measured = size.w > 0;
  useEffect(() => {
    if (!measured) return;
    let raf = 0;
    let last = performance.now();
    let shown = 0; // ms of animation the visitor has seen
    let capped = false; // the wall-clock cap has fired: the bar stays full
    const readyAt = LOAD_MS;
    const tick = (now: number) => {
      if (unleashedAt.current !== null) return;
      shown += Math.min(50, now - last);
      last = now;
      if (shown >= FIRST_MS) setCount(Math.min(ARMS_COUNT, 1 + Math.floor((shown - FIRST_MS) / STEP_MS)));
      setLine(Math.min(LOADING_LINES.length - 1, Math.floor(shown / LINE_MS)));
      if (fill.current && !capped) fill.current.style.transform = `scaleX(${Math.min(1, shown / readyAt)})`;
      if (shown >= readyAt) setReady(true);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const cap = setTimeout(() => {
      if (unleashedAt.current !== null) return;
      capped = true;
      if (fill.current) fill.current.style.transform = 'scaleX(1)';
      setReady(true);
    }, READY_CAP_MS);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(cap);
    };
  }, [measured]);

  const unleash = useCallback(() => {
    if (unleashedAt.current !== null) return;
    unleashedAt.current = performance.now();
    setUnleashed(true);
    // with nothing summoned yet there is nothing to shatter, and with reduced motion nothing moves
    if (countRef.current === 0 || prefersReducedMotion()) {
      leaveTimer.current = setTimeout(finish, 0);
      return;
    }
    surgeAt.current = performance.now();
    play('summon');
    breakTimer.current = setTimeout(() => {
      brokenAt.current = performance.now();
      play('chime');
    }, SURGE_MS);
    leaveTimer.current = setTimeout(finish, SURGE_MS + LEAVE_MS);
  }, [finish]);

  useEffect(
    () => () => {
      clearTimeout(leaveTimer.current);
      clearTimeout(breakTimer.current);
    },
    [],
  );

  // Any click, tap or ordinary key unleashes, whether or not the summoning has finished
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // shortcuts (reload, new tab…), bare modifiers and focus moves are not an answer to the prompt
      if (e.metaKey || e.ctrlKey || e.altKey || /^(Shift|Control|Alt|Meta|CapsLock|Tab|F\d+)$/.test(e.key)) return;
      unleash();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.button === 0) unleash();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [unleash]);

  const viewBox = `0 0 ${size.w || 1} ${size.h || 1}`;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1, pointerEvents: 'none', transition: { duration: 0.6 } }}
      style={NIGHT_VARS}
      className="fixed inset-0 z-[100] overflow-hidden bg-[linear-gradient(180deg,#0d171c,#142328)] text-[#dce6ee] flex flex-col items-center justify-center p-4 font-mono cursor-pointer"
    >
      <div aria-hidden="true" className="boot-sky absolute inset-0 pointer-events-none">
        <StarField />
        <CloudLayers />
      </div>
      <MoonDisc always className="absolute -top-20 -right-12 w-[15rem] h-[15rem] md:w-[18.75rem] md:h-[18.75rem]" />

      <div className="relative w-full max-w-2xl flex flex-col items-center">
        {/* Title card, ringed by the Royal Arms: the far half of the orbit passes behind the
            title, the near half in front of it. Everything they do stays inside this box. */}
        <div ref={stage} className="relative h-[16.875rem] w-full flex items-center justify-center">
          <ArmigerDefs uid={uid} />
          <FormWindows uid={uid} reveals={reveals} />
          <ArmigerLayer uid={uid} layer={back} trail={trailBack} side="back" viewBox={viewBox} echoes={false}>
            <CrystalPieces pool={shardsBack} />
          </ArmigerLayer>
          <div className="relative text-center space-y-3">
            <h1 className="font-title text-5xl tracking-[0.3em] pl-[0.3em]">SOTERAS</h1>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#7fb2ff]/60 to-transparent" />
            <p className="text-[0.625rem] tracking-[0.4em] text-[#dce6ee]/50">PORTFOLIO · MMXXVI</p>
          </div>
          <ArmigerLayer uid={uid} layer={front} trail={trailFront} side="front" viewBox={viewBox} echoes={false}>
            <CrystalPieces pool={shardsFront} />
          </ArmigerLayer>
        </div>

        {/* The load: what is loading, over a bar that fills as the arms arrive, with the stage in tiny Roman numerals at its end */}
        <motion.div aria-hidden="true" animate={{ opacity: unleashed ? 0 : 1 }} className="w-full max-w-sm sm:max-w-md">
          <div className="h-9 flex items-center">
            <motion.span
              key={ready ? READY_LINE : LOADING_LINES[line]}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 0.85, y: 0 }}
              transition={{ duration: 0.25 }}
              className="font-title whitespace-nowrap text-sm sm:text-lg tracking-[0.15em] sm:tracking-[0.2em] text-[#dce6ee]"
            >
              {ready ? READY_LINE : LOADING_LINES[line]}
            </motion.span>
          </div>
          <div className="relative h-[0.1875rem] w-full overflow-hidden rounded-full bg-[#a8d0ff]/15">
            <div
              ref={fill}
              style={{ transform: 'scaleX(0)' }}
              className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#5f98ee] to-[#cfe4ff] shadow-[0_0_10px_#5f98ee]"
            />
          </div>
          <div className="h-6 pt-1.5 flex justify-end">
            {count > 0 && (
              <motion.span
                key={count}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.7 }}
                transition={{ duration: 0.2 }}
                className="font-title text-xs tracking-[0.2em] -mr-[0.2em] leading-none text-[#dce6ee]"
              >
                {toRoman(count)}
              </motion.span>
            )}
          </div>
        </motion.div>

        <div className="h-28 flex items-center justify-center">
          {ready && (
            <motion.button
              type="button"
              onClick={unleash}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: unleashed ? 0 : 1, y: 0 }}
              className="flex flex-col items-center gap-2 px-4 py-2 cursor-pointer outline-none rounded-sm focus-visible:ring-1 focus-visible:ring-[#a8d0ff]/60"
            >
              <span className="flex items-center gap-3 sm:gap-5">
                <span aria-hidden="true" className="animate-sigil-breathe h-px w-8 sm:w-16 bg-gradient-to-r from-transparent to-[#a8d0ff]" />
                <span className="font-title text-4xl sm:text-5xl tracking-[0.3em] pl-[0.3em] text-[#eef6ff] [text-shadow:0_0_16px_#5f98ee]">Unleash</span>
                <span aria-hidden="true" className="animate-sigil-breathe h-px w-8 sm:w-16 bg-gradient-to-l from-transparent to-[#a8d0ff]" />
              </span>
              <span className="text-[0.625rem] tracking-[0.4em] pl-[0.4em] text-[#dce6ee]/60">{touch ? 'TAP' : 'CLICK'} ANYWHERE TO PROCEED</span>
            </motion.button>
          )}
        </div>

        <p role="status" className="sr-only">
          {ready ? `All ${ARMS_COUNT} royal arms summoned. Press Unleash, or ${touch ? 'tap anywhere' : 'click anywhere or press any key'}, to proceed.` : 'Website loading. Summoning the royal arms.'}
        </p>
      </div>
    </motion.div>
  );
}
