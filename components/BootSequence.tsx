'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import { MoonDisc } from './NightSky';

const SESSION_KEY = 'soteras:booted';

const BOOT_LOGS = [
  '> LIGHTING THE HEARTH...',
  '> GRINDING EBONY BEANS...',
  '> SUMMONING THE CRYSTAL...',
  '> DRAWING THE CIRCLE...',
  '> OPENING THE ROYAL ARCHIVES...',
  '> ACCESS GRANTED.',
];

/**
 * BootSequence Component
 * The intro: a title card under the moon, a brewing cup that fills as it loads, and a
 * scroll of log lines. Click or press any key to skip; it only plays once per session.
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

  // Finish once the bar is full AND every log has printed
  const ready = progress >= 100 && logs.length === BOOT_LOGS.length;
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(finish, 700);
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

  // Steam wobbles as the bar fills; the cup fills from the bottom up
  const steamFrame = Math.floor(progress / 6) % 2 === 0;
  const steam = steamFrame ? ['   ( (  ', '    ) ) '] : ['    ) ) ', '   ( (  '];
  const fill = (threshold: number) => (progress >= threshold ? '▒▒▒▒▒▒▒' : '       ');
  const cup = [
    ...steam,
    ' .-------. ',
    ` |${fill(70)}|]`,
    ` |${fill(40)}| `,
    ` |${fill(10)}| `,
    "  '-----'  ",
  ];

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      className="fixed inset-0 z-[100] overflow-hidden bg-[radial-gradient(ellipse_at_80%_0%,#14284a_0%,#060b14_62%)] text-[#dce6ee] flex flex-col items-center justify-center p-4 font-mono cursor-pointer"
    >
      <MoonDisc always className="absolute -top-20 -right-12 w-[240px] h-[240px] md:w-[300px] md:h-[300px]" />

      <div className="relative w-full max-w-md space-y-8">
        {/* Title card */}
        <div className="space-y-3">
          <h1 className="font-display text-3xl font-bold tracking-[0.35em]">SOTERAS</h1>
          <div className="h-px w-full bg-gradient-to-r from-[#dce6ee]/80 via-[#7fb2ff]/50 to-transparent" />
          <p className="text-[10px] tracking-[0.4em] text-[#dce6ee]/50">PORTFOLIO · MMXXVI</p>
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
            <span>BREWING: {Math.round(progress)}%</span>
            <span>STATUS: {progress < 100 ? 'LOADING' : 'READY'}</span>
          </div>
        </div>

        {/* Cup + logs */}
        <div className="flex gap-6 items-start">
          <pre aria-hidden="true" className="text-[#d08a43] text-xs leading-tight select-none shrink-0">
            {cup.join('\n')}
          </pre>
          <div className="h-40 overflow-hidden text-sm space-y-1 min-w-0">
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
        </div>

        <p className="text-[10px] tracking-[0.3em] opacity-40 text-center">
          [ PRESS ANY KEY TO SKIP ]
        </p>
      </div>
    </motion.div>
  );
}
