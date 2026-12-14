import { useId } from 'react';
import SwordGlyph from './SwordGlyph';

/**
 * The menu pointer: one of the Royal Arms swords lying on its side, tip pointing right at the
 * item. Pair it with the `menu-streak` bar for the light-streak look.
 *
 * The sword is turned 90° and widened a little (scale 1.6 across the blade) so it still reads
 * at ~30px wide.
 */
export default function SwordCursor({ className = '' }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg
      viewBox="0 0 100 32"
      aria-hidden="true"
      className={`sword-cursor drop-shadow-[0_0_4px_var(--glow)] ${className}`}
    >
      <defs>
        {/* white at the tip, fading to crystal blue at the hilt (blade axis = y in sword space) */}
        <linearGradient id={`${uid}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
          <stop offset="0" style={{ stopColor: 'var(--blade-tip)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--glow)' }} />
          <stop offset="1" style={{ stopColor: 'var(--arcane)' }} />
        </linearGradient>
      </defs>
      <g
        transform="translate(100 0) rotate(90) scale(1.6 1)"
        fill={`url(#${uid}-g)`}
        stroke="var(--glow)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      >
        <SwordGlyph />
      </g>
    </svg>
  );
}
