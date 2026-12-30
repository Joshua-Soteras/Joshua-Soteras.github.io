'use client';

import { useState, useCallback } from 'react';

const CORNER_SIZES = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
} as const;

interface SigilBorderProps {
  children: React.ReactNode;
  className?: string;
  /** An anchor for the element, e.g. the contact scene's weapons jump to a project card by id. */
  id?: string;
  size?: keyof typeof CORNER_SIZES;
  /** Corners breathe softly even when idle (used for the contact icons). */
  idlePulse?: boolean;
  /** Set false when the child draws its own corners; the click ripple stays. */
  corners?: boolean;
}

function Corner({ pos, edges, dot, size }: { pos: string; edges: string; dot: string; size: string }) {
  return (
    <div className={`absolute ${pos} ${size} ${edges} border-glow`}>
      <span className={`absolute ${dot} w-1.5 h-1.5 rotate-45 bg-glow`} />
    </div>
  );
}

/**
 * Wraps an element with four sigil corners (an L-bracket capped with a small diamond).
 * Hover lights them up; a click casts a ripple of light from the pointer.
 */
export default function SigilBorder({ children, className = '', id, size = 'md', idlePulse = false, corners = true }: SigilBorderProps) {
  const [hovered, setHovered] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = performance.now();
    setRipples((r) => [...r, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setTimeout(() => setRipples((r) => r.filter((p) => p.id !== id)), 800);
  }, []);

  const s = CORNER_SIZES[size];
  const cornerState = hovered ? 'opacity-100' : idlePulse ? 'animate-sigil-breathe' : 'opacity-0';

  return (
    <div
      id={id}
      className={`relative ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseDown={handleMouseDown}
    >
      {children}

      {corners && <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${cornerState}`}
        style={hovered ? { filter: 'drop-shadow(0 0 4px var(--glow))' } : undefined}
      >
        <Corner size={s} pos="-top-1 -left-1" edges="border-t-2 border-l-2" dot="-top-[0.1875rem] -left-[0.1875rem]" />
        <Corner size={s} pos="-top-1 -right-1" edges="border-t-2 border-r-2" dot="-top-[0.1875rem] -right-[0.1875rem]" />
        <Corner size={s} pos="-bottom-1 -left-1" edges="border-b-2 border-l-2" dot="-bottom-[0.1875rem] -left-[0.1875rem]" />
        <Corner size={s} pos="-bottom-1 -right-1" edges="border-b-2 border-r-2" dot="-bottom-[0.1875rem] -right-[0.1875rem]" />
      </div>}

      {ripples.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="absolute w-6 h-6 rounded-full border border-glow pointer-events-none animate-ripple"
          style={{ left: p.x, top: p.y }}
        />
      ))}
    </div>
  );
}
