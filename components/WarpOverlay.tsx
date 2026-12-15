'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { WARP_EVENT, type WarpDetail } from '@/lib/warp';

// Deterministic streaks and shards (no Math.random in render).
const STREAKS = Array.from({ length: 30 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  height: 18 + ((i * 53) % 30), // vh
  width: i % 4 === 0 ? 2 : 1,
  delay: ((i * 29) % 12) / 100,
}));
const SHARDS = Array.from({ length: 14 }, (_, i) => {
  const a = ((i * 360) / 14 + (i % 2 ? 8 : -5)) * (Math.PI / 180);
  const d = 220 + ((i * 61) % 260);
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, delay: 0.12 + (i % 4) * 0.03 };
});

const LEAD_MS = 140; // when the page jumps (the peak of the flash)
const TOTAL_MS = 640; // when the overlay is removed

/**
 * The warp: a full-screen flash of light-streaks and shards. Mount once. The page scrolls to
 * its destination instantly at the peak, hidden behind the light.
 */
export default function WarpOverlay() {
  const [run, setRun] = useState<{ key: number; dir: 'down' | 'up' } | null>(null);
  const runKey = useRef(0);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onWarp = (e: Event) => {
      const target = document.getElementById((e as CustomEvent<WarpDetail>).detail.id);
      if (!target) return;
      timers.forEach(clearTimeout);
      timers.length = 0;
      const dir = target.getBoundingClientRect().top > 0 ? 'down' : 'up';
      runKey.current += 1;
      setRun({ key: runKey.current, dir });
      timers.push(setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), LEAD_MS));
      timers.push(setTimeout(() => setRun(null), TOTAL_MS));
    };
    window.addEventListener(WARP_EVENT, onWarp);
    return () => {
      window.removeEventListener(WARP_EVENT, onWarp);
      timers.forEach(clearTimeout);
    };
  }, []);

  if (!run) return null;
  return (
    <div key={run.key} aria-hidden="true" className="warp fixed inset-0 z-[70] pointer-events-none overflow-hidden">
      <div className="warp-glow absolute inset-0" />
      {STREAKS.map((s, i) => (
        <span
          key={i}
          className={`warp-streak absolute ${run.dir === 'up' ? 'warp-up' : ''}`}
          style={{ left: `${s.left}%`, height: `${s.height}vh`, width: s.width, ['--delay' as string]: `${s.delay}s` } as CSSProperties}
        />
      ))}
      {SHARDS.map((s, i) => (
        <div
          key={i}
          className="sigil-shard absolute left-1/2 top-1/2"
          style={{ ['--dx' as string]: `${s.dx.toFixed(0)}px`, ['--dy' as string]: `${s.dy.toFixed(0)}px`, ['--delay' as string]: `${s.delay}s` } as CSSProperties}
        >
          <div className="w-2 h-2 rotate-45 bg-[#cfe4ff] shadow-[0_0_10px_2px_#8fb8ff]" />
        </div>
      ))}
    </div>
  );
}
