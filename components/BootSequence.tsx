'use client';

import { useState, useEffect, useRef, useCallback, useId, useMemo, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { MoonDisc } from './Moon';
import { ArmigerDefs, ArmigerLayer } from './Armiger';
import { loaderGeometry, useArmigerLoader, type Geometry } from '@/lib/armiger';

const SESSION_KEY = 'soteras:booted';

const BOOT_LOGS = [
  '> LIGHTING THE HEARTH...',
  '> GRINDING KONA BEANS...',
  '> SUMMONING THE CRYSTAL...',
  '> DRAWING THE CIRCLE...',
  '> OPENING THE ROYAL ARCHIVES...',
  '> ACCESS GRANTED.',
];

// The boot screen is always night, whatever the page theme: pin the weapon colours it draws with.
const NIGHT_VARS = {
  '--glow': '#a8d0ff',
  '--arcane': '#5f98ee',
  '--blade-tip': '#ffffff',
  '--background': '#060b14',
} as CSSProperties;

/** The dotted paths the blades ride, split in two like a card's: far half behind the title, near half in front. */
function LoaderHalos({ g, side, on }: { g: Geometry; side: 'back' | 'front'; on: boolean }) {
  const sweep = side === 'back' ? 1 : 0;
  return (
    <g style={{ opacity: on ? 0.4 : 0, transition: 'opacity 0.6s ease' }}>
      {g.rings.map((ring, i) => (
        <g
          key={i}
          transform={`translate(${g.cx} ${g.cy + (ring.dy ?? 0)}) rotate(${((g.tilt * 180) / Math.PI).toFixed(2)})`}
          fill="none"
          stroke="var(--glow)"
          strokeWidth={i === 0 ? 1.4 : 1}
          strokeDasharray="2 7"
          strokeLinecap="round"
        >
          <path d={`M ${-ring.rx} 0 A ${ring.rx} ${ring.ry} 0 0 ${sweep} ${ring.rx} 0`} />
        </g>
      ))}
    </g>
  );
}

/**
 * BootSequence Component
 * The intro: the Royal Arms gather and circle the title as the load climbs, then plunge when it
 * completes. A scroll of log lines runs beneath. Click or press any key to skip; it only plays
 * once per session.
 *
 * The parent owns the lifecycle — it mounts this inside <AnimatePresence> and
 * unmounts it when onComplete fires, which plays the exit animation below.
 * The boot screen is always night, regardless of the page theme.
 */
export default function BootSequence({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* storage can be unavailable (private mode) — not worth failing over */
    }
    onCompleteRef.current();
  }, []);

  // Already played this session → go straight to the site
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      /* ignore */
    }
    if (seen) finish();
  }, [finish]);

  // Progress bar (random jumps) + log lines over time
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => Math.min(prev + (Math.random() > 0.8 ? 15 : 2), 100));
    }, 100);
    const logTimers = BOOT_LOGS.map((log, i) =>
      setTimeout(() => setLogs((prev) => [...prev, log]), i * 600)
    );
    return () => {
      clearInterval(timer);
      logTimers.forEach(clearTimeout);
    };
  }, []);

  // The ring: blades arrive as the load climbs, then plunge once it completes
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stage = useRef<HTMLDivElement>(null);
  const back = useRef<(SVGGElement | null)[]>([]);
  const front = useRef<(SVGGElement | null)[]>([]);
  const progressRef = useRef(0);
  const launchedAt = useRef<number | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    progressRef.current = progress / 100;
  }, [progress]);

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
  useArmigerLoader(size.w > 0, progressRef, launchedAt, back, front, geometry);

  // Finish once the bar is full AND every log has printed: the blades plunge, then we go
  const ready = progress >= 100 && logs.length === BOOT_LOGS.length;
  useEffect(() => {
    if (!ready) return;
    launchedAt.current = performance.now();
    const t = setTimeout(finish, 750);
    return () => clearTimeout(t);
  }, [ready, finish]);

  // Skip: any key or click
  useEffect(() => {
    window.addEventListener('keydown', finish);
    window.addEventListener('pointerdown', finish);
    return () => {
      window.removeEventListener('keydown', finish);
      window.removeEventListener('pointerdown', finish);
    };
  }, [finish]);

  const viewBox = `0 0 ${size.w || 1} ${size.h || 1}`;
  const haloOn = progress > 0 && !ready;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      style={NIGHT_VARS}
      className="fixed inset-0 z-[100] overflow-hidden bg-[radial-gradient(ellipse_at_80%_0%,#14284a_0%,#060b14_62%)] text-[#dce6ee] flex flex-col items-center justify-center p-4 font-mono cursor-pointer"
    >
      <MoonDisc always className="absolute -top-20 -right-12 w-[240px] h-[240px] md:w-[300px] md:h-[300px]" />

      <div className="relative w-full max-w-md space-y-5">
        {/* Title card, ringed by the Royal Arms: the far half of the orbit passes behind the
            title, the near half in front of it */}
        <div ref={stage} className="relative h-[200px] flex items-center justify-center">
          <ArmigerDefs uid={uid} />
          <ArmigerLayer uid={uid} layer={back} viewBox={viewBox}>
            {size.w > 0 && <LoaderHalos g={geometry} side="back" on={haloOn} />}
          </ArmigerLayer>
          <div className="relative text-center space-y-3">
            <h1 className="font-display text-3xl font-bold tracking-[0.35em] pl-[0.35em]">SOTERAS</h1>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#7fb2ff]/60 to-transparent" />
            <p className="text-[10px] tracking-[0.4em] text-[#dce6ee]/50">PORTFOLIO · MMXXVI</p>
          </div>
          <ArmigerLayer uid={uid} layer={front} viewBox={viewBox}>
            {size.w > 0 && <LoaderHalos g={geometry} side="front" on={haloOn} />}
          </ArmigerLayer>
        </div>

        {/* Load bar */}
        <div className="space-y-2">
          <div className="h-[3px] w-full bg-white/10 overflow-hidden relative">
            <motion.div
              className="h-full bg-gradient-to-r from-[#5f98ee] to-[#dce6ee] shadow-[0_0_10px_#5f98ee]"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ type: 'spring', bounce: 0 }}
            />
          </div>
          <div className="flex justify-between text-xs opacity-70">
            <span>SUMMONING: {Math.round(progress)}%</span>
            <span>STATUS: {progress < 100 ? 'LOADING' : 'READY'}</span>
          </div>
        </div>

        {/* Logs */}
        <div className="h-[7.5rem] overflow-hidden text-sm space-y-1">
          {logs.map((log, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className={log.includes('GRANTED') ? 'text-[#a8d0ff] font-bold' : ''}
            >
              {log}
            </motion.div>
          ))}
        </div>

        <p className="text-[10px] tracking-[0.3em] opacity-40 text-center">
          [ PRESS ANY KEY TO SKIP ]
        </p>
      </div>
    </motion.div>
  );
}
