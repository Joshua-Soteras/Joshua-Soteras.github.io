'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '@/lib/armiger';
import { perf } from '@/lib/perf';

type Star = {
  id: number;
  x: number; // % of width
  y: number; // % of height
  len: number; // px
  angle: number; // degrees; 0 = right, 90 = down, 180 = left
  dist: number; // px travelled
  dur: number; // s
  peak: number; // brightest opacity (dim = far away)
};

const MAX_ACTIVE = 2; // never more than this many in the sky at once
const MIN_GAP_MS = 4000; // an ambient star won't appear this soon after another
const MIN_SEPARATION = 0.34; // new star starts at least this far (as a fraction of the screen) from live ones

/**
 * Faint shooting stars far off in the night sky: one now and then, and a pair (never a pile)
 * when the moon is clicked (it fires `soteras:wish`). They live in the fixed sky layer, so they
 * are always BEHIND the page; they're kept small, dim and slow so they read as distant too.
 */
export default function ShootingStars() {
  const [stars, setStars] = useState<Star[]>([]);
  // What's in the sky right now, for spacing decisions (state only drives rendering).
  const live = useRef<Star[]>([]);
  const lastSpawn = useRef(-Infinity);

  const remove = (id: number) => {
    live.current = live.current.filter((s) => s.id !== id);
    setStars((all) => all.filter((s) => s.id !== id));
  };

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let nextId = 0;
    let timer: ReturnType<typeof setTimeout>;
    const pending: ReturnType<typeof setTimeout>[] = [];

    // Of a handful of random candidates, take the one farthest from every star already flying.
    const candidate = (): Star => {
      const dir = Math.random() < 0.5 ? 1 : -1; // flying right-and-down, or left-and-down
      const tilt = 16 + Math.random() * 28;
      const depth = Math.random(); // 0 = nearer/brighter/longer, 1 = farther/dimmer/shorter
      return {
        id: -1,
        x: dir === 1 ? 4 + Math.random() * 56 : 40 + Math.random() * 56,
        y: 3 + Math.random() * 40,
        len: 100 - depth * 45,
        angle: dir === 1 ? tilt : 180 - tilt,
        dist: 260 + Math.random() * 170,
        dur: 1.2 + depth * 0.8,
        peak: 0.78 - depth * 0.3,
      };
    };
    const spawn = (force = false): boolean => {
      const now = performance.now();
      if (perf.lite) return false; // the page is struggling: no extras
      if (live.current.length >= MAX_ACTIVE) return false;
      if (!force && now - lastSpawn.current < MIN_GAP_MS) return false;

      let best = candidate();
      let bestGap = -1;
      for (let i = 0; i < 8; i++) {
        const c = candidate();
        const gap = live.current.length
          ? Math.min(...live.current.map((s) => Math.hypot((s.x - c.x) / 100, (s.y - c.y) / 100)))
          : 1;
        if (gap > bestGap) {
          best = c;
          bestGap = gap;
        }
      }
      if (bestGap < MIN_SEPARATION && live.current.length) return false;

      const star = { ...best, id: nextId++ };
      lastSpawn.current = now;
      live.current = [...live.current, star];
      setStars((s) => [...s, star]);
      return true;
    };

    const loop = () => {
      spawn();
      timer = setTimeout(loop, 14000 + Math.random() * 16000);
    };
    timer = setTimeout(loop, 6000 + Math.random() * 6000);

    // A wish: one star now, and a second a moment later (somewhere else in the sky).
    const onWish = () => {
      if (!spawn(true)) return;
      pending.push(setTimeout(() => spawn(true), 900 + Math.random() * 500));
    };
    window.addEventListener('soteras:wish', onWish);
    return () => {
      clearTimeout(timer);
      pending.forEach(clearTimeout);
      window.removeEventListener('soteras:wish', onWish);
    };
  }, []);

  return (
    <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: 'var(--night)' }}>
      {stars.map((s) => (
        <span
          key={s.id}
          className="shooting-star absolute"
          onAnimationEnd={() => remove(s.id)}
          style={
            {
              left: `${s.x.toFixed(1)}%`,
              top: `${s.y.toFixed(1)}%`,
              width: s.len,
              ['--a' as string]: `${s.angle.toFixed(1)}deg`,
              ['--dist' as string]: `${s.dist.toFixed(0)}px`,
              ['--dur' as string]: `${s.dur.toFixed(2)}s`,
              ['--peak' as string]: s.peak.toFixed(2),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
