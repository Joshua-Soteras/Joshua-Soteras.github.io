'use client';

import { useState, useEffect, useRef, useCallback, useId, useMemo, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { MoonDisc } from './Moon';
import { CloudLayers, StarField } from './NightSky';
import { ArmigerDefs, ArmigerLayer, CrystalPieces, CrystalTrail, FormWindows } from './Armiger';
import { ARMS_COUNT, LOADER_TRAIL, loaderGeometry, prefersReducedMotion, useArmigerOrbit } from '@/lib/armiger';

const NUMERAL = "[font-family:'Times_New_Roman',Times,serif] text-[1.15em] tracking-normal";

const FIRST_MS = 350; // the first weapon is called
const STEP_MS = 360; // ...then one more each step
const SETTLE_MS = 800; // the last one finishes forming before UNLEASH appears
const LEAVE_MS = 650; // the burst is well under way when the site starts to show

// The boot screen is always night, whatever the page theme: pin the weapon colours it draws with.
const NIGHT_VARS = {
  '--glow': '#a8d0ff',
  '--arcane': '#5f98ee',
  '--blade-tip': '#ffffff',
  '--background': '#0a1216',
  '--cloud-filter': 'none',
} as CSSProperties;

/**
 * BootSequence Component
 * The intro, where the Royal Arms are the loading bar: one is summoned, then two, then three, each
 * crystallising into an orbit around the title, hanging tip-down. When all are in, UNLEASH appears and waits.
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
  const back = useRef<(SVGGElement | null)[]>([]);
  const front = useRef<(SVGGElement | null)[]>([]);
  const shardsBack = useRef<(SVGGElement | null)[]>([]);
  const shardsFront = useRef<(SVGGElement | null)[]>([]);
  const trailBack = useRef<(SVGGElement | null)[]>([]);
  const trailFront = useRef<(SVGGElement | null)[]>([]);
  const reveals = useRef<(SVGRectElement | null)[]>([]);
  const countRef = useRef(0);
  const unleashedAt = useRef<number | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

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
    { summoned: countRef, brokenAt: unleashedAt, back, front, shardsBack, shardsFront, trailBack, trailFront, reveals },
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
    const readyAt = FIRST_MS + (ARMS_COUNT - 1) * STEP_MS + SETTLE_MS;
    const tick = (now: number) => {
      if (unleashedAt.current !== null) return;
      shown += Math.min(50, now - last);
      last = now;
      if (shown >= FIRST_MS) setCount(Math.min(ARMS_COUNT, 1 + Math.floor((shown - FIRST_MS) / STEP_MS)));
      if (shown >= readyAt) setReady(true);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [measured]);

  const unleash = useCallback(() => {
    if (unleashedAt.current !== null) return;
    unleashedAt.current = performance.now();
    setUnleashed(true);
    // with nothing summoned yet there is nothing to shatter, and with reduced motion nothing moves
    leaveTimer.current = setTimeout(finish, countRef.current === 0 || prefersReducedMotion() ? 0 : LEAVE_MS);
  }, [finish]);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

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
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <StarField />
        <CloudLayers />
      </div>
      <MoonDisc always className="absolute -top-20 -right-12 w-[240px] h-[240px] md:w-[300px] md:h-[300px]" />

      <div className="relative w-full max-w-2xl flex flex-col items-center">
        {/* Title card, ringed by the Royal Arms: the far half of the orbit passes behind the
            title, the near half in front of it. Everything they do stays inside this box. */}
        <div ref={stage} className="relative h-[270px] w-full flex items-center justify-center">
          <ArmigerDefs uid={uid} />
          <FormWindows uid={uid} reveals={reveals} />
          <ArmigerLayer uid={uid} layer={back} side="back" viewBox={viewBox} echoes={false}>
            <CrystalPieces pool={shardsBack} />
            <CrystalTrail pool={trailBack} look={LOADER_TRAIL} />
          </ArmigerLayer>
          <div className="relative text-center space-y-3">
            <h1 className="font-title text-5xl tracking-[0.3em] pl-[0.3em]">SOTERAS</h1>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#7fb2ff]/60 to-transparent" />
            <p className="text-[10px] tracking-[0.4em] text-[#dce6ee]/50">PORTFOLIO · MMXXVI</p>
          </div>
          <ArmigerLayer uid={uid} layer={front} side="front" viewBox={viewBox} echoes={false}>
            <CrystalPieces pool={shardsFront} />
            <CrystalTrail pool={trailFront} look={LOADER_TRAIL} />
          </ArmigerLayer>
        </div>

        {/* The load, counted in weapons */}
        <motion.p aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: count > 0 && !unleashed ? 1 : 0 }} className="h-9 font-title text-2xl tracking-[0.25em] pl-[0.25em] text-[#dce6ee]/70">
          {/* the lettering has no numerals, and the fallback's "1" reads as a bar: use a plain serif */}
          <span className={NUMERAL}>{Math.max(1, count)}</span> of <span className={NUMERAL}>{ARMS_COUNT}</span>
        </motion.p>

        <div className="h-24 flex items-center justify-center">
          {ready && (
            <motion.button
              type="button"
              onClick={unleash}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: unleashed ? 0 : 1, y: 0 }}
              className="flex items-center gap-3 sm:gap-5 px-4 py-2 cursor-pointer outline-none rounded-sm focus-visible:ring-1 focus-visible:ring-[#a8d0ff]/60"
            >
              <span aria-hidden="true" className="animate-sigil-breathe h-px w-8 sm:w-16 bg-gradient-to-r from-transparent to-[#a8d0ff]" />
              <span className="font-title text-4xl sm:text-5xl tracking-[0.3em] pl-[0.3em] text-[#eef6ff] [text-shadow:0_0_16px_#5f98ee]">Unleash</span>
              <span aria-hidden="true" className="animate-sigil-breathe h-px w-8 sm:w-16 bg-gradient-to-l from-transparent to-[#a8d0ff]" />
            </motion.button>
          )}
        </div>

        <p role="status" className="sr-only">
          {ready ? `All ${ARMS_COUNT} royal arms summoned. Press Unleash to enter.` : 'Summoning the royal arms.'}
        </p>
      </div>
    </motion.div>
  );
}
