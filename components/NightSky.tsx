import type { CSSProperties } from 'react';
import ShootingStars from './ShootingStars';

// Deterministic pseudo-random numbers, so the server and the client draw the same sky.
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = rng(15);
const STARS = Array.from({ length: 80 }, () => {
  const roll = rand();
  return {
    x: rand() * 100,
    y: rand() * 100,
    size: roll < 0.1 ? 2.5 : roll < 0.4 ? 1.6 : 1,
    dur: 3 + rand() * 5,
    delay: rand() * 6,
  };
});
const MOTES = Array.from({ length: 14 }, () => ({
  x: rand() * 100,
  y: 55 + rand() * 45,
  dur: 12 + rand() * 10,
  delay: rand() * 14,
  dx: (rand() - 0.5) * 80,
}));
const CLOUDS = [
  { top: '6%', left: '-10%', width: '70%', height: '22%', dur: 90 },
  { top: '30%', left: '30%', width: '80%', height: '26%', dur: 120 },
  { top: '62%', left: '-20%', width: '90%', height: '30%', dur: 150 },
];

const vars = (v: Record<string, string>) => v as CSSProperties;

/**
 * The page background: a night sky with twinkling stars, drifting cloud banks and
 * rising fireflies. Fixed behind everything. At dawn the stars fade and the clouds go white.
 */
export default function NightSky() {
  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, var(--sky-top), var(--sky-bottom))' }}
      />

      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: 'var(--night)' }}>
        {STARS.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-[#dfeaff] animate-twinkle"
            style={{
              left: `${s.x.toFixed(2)}%`,
              top: `${s.y.toFixed(2)}%`,
              width: s.size,
              height: s.size,
              ...vars({ '--dur': `${s.dur.toFixed(2)}s`, '--delay': `${s.delay.toFixed(2)}s` }),
            }}
          />
        ))}
      </div>

      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="absolute animate-drift"
          style={{
            top: c.top,
            left: c.left,
            width: c.width,
            height: c.height,
            background: 'radial-gradient(ellipse at center, var(--cloud), transparent 68%)',
            filter: 'blur(18px)',
            ...vars({ '--dur': `${c.dur}s` }),
          }}
        />
      ))}

      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: 'var(--night)' }}>
        {MOTES.map((m, i) => (
          <span
            key={i}
            className="absolute w-[3px] h-[3px] rounded-full bg-accent animate-mote shadow-[0_0_8px_2px_var(--accent)]"
            style={{
              left: `${m.x.toFixed(2)}%`,
              top: `${m.y.toFixed(2)}%`,
              ...vars({
                '--dur': `${m.dur.toFixed(2)}s`,
                '--delay': `${m.delay.toFixed(2)}s`,
                '--dx': `${m.dx.toFixed(0)}px`,
              }),
            }}
          />
        ))}
      </div>

      <ShootingStars />

      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: 'var(--night)',
          background: 'radial-gradient(ellipse at center, transparent 55%, rgb(0 0 0 / 0.4) 100%)',
        }}
      />
    </div>
  );
}
