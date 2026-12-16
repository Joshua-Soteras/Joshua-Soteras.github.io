'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { prefersReducedMotion } from '@/lib/armiger';
import { play } from '@/lib/sfx';
import { WindowCorners } from './ArmsWindow';

export type Part = { t: string; strong?: boolean };
export type Block = { kind: 'lead' | 'bullet'; parts: Part[] };

const CHARS_PER_TICK = 2;
const TICK_MS = 24;

/**
 * A classic RPG dialogue window: a speaker's name tag, text that types itself out once it
 * scrolls into view, and a bobbing ▼ when it's done. Click (or Enter/Space) to skip ahead.
 *
 * The full text is always in the DOM (the not-yet-typed part is just transparent), so layout
 * never jumps, copy/paste works, and screen readers read everything straight away.
 */
export default function DialogueBox({
  speaker,
  blocks,
  className = '',
}: {
  speaker: string;
  blocks: Block[];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const partsLen = (parts: Part[]) => parts.reduce((m, p) => m + p.t.length, 0);
  const total = blocks.reduce((n, b) => n + partsLen(b.parts), 0);
  const [shown, setShown] = useState(0);
  const done = shown >= total;

  useEffect(() => {
    if (!inView || done) return;
    if (prefersReducedMotion()) {
      const id = setTimeout(() => setShown(total), 0);
      return () => clearTimeout(id);
    }
    let ticks = 0;
    const id = setInterval(() => {
      ticks += 1;
      if (ticks % 4 === 0) play('type');
      setShown((s) => Math.min(total, s + CHARS_PER_TICK));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [inView, done, total]);

  const skip = () => setShown(total);

  // Renders block `bi`'s parts: typed text solid, the remainder transparent (but laid out).
  // Every part's start position is computed from the blocks before it, so this stays pure.
  const renderParts = (bi: number) => {
    const base = partsLen(blocks.slice(0, bi).flatMap((b) => b.parts));
    const parts = blocks[bi].parts;
    return parts.map((p, i) => {
      const start = base + partsLen(parts.slice(0, i));
      const visible = Math.max(0, Math.min(p.t.length, shown - start));
      return (
        <span key={i} className={p.strong ? 'font-bold text-foreground' : undefined}>
          {p.t.slice(0, visible)}
          <span className="opacity-0">{p.t.slice(visible)}</span>
        </span>
      );
    });
  };

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`${speaker} speaks`}
      tabIndex={done ? undefined : 0}
      onClick={done ? undefined : skip}
      onKeyDown={(e) => {
        if (!done && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          skip();
        }
      }}
      className={`arms-window relative p-7 ${done ? '' : 'cursor-pointer'} ${className}`}
    >
      <WindowCorners />

      {/* name tag */}
      <span className="absolute -top-3 left-12 px-3 py-0.5 text-[11px] font-display font-bold tracking-[0.3em] bg-background border border-glow/50 text-glow">
        {speaker}
      </span>

      <div className="space-y-4">
        {blocks.map((b, i) =>
          b.kind === 'lead' ? (
            <p key={i} className="text-lg text-foreground/80 leading-relaxed">
              {renderParts(i)}
            </p>
          ) : null,
        )}
        <ul className="space-y-3 text-sm text-foreground/70 leading-relaxed">
          {blocks.map((b, i) =>
            b.kind === 'bullet' ? (
              <li key={i} className="flex gap-3">
                <span className="text-glow/70 select-none mt-0.5" aria-hidden="true">◆</span>
                <span>{renderParts(i)}</span>
              </li>
            ) : null,
          )}
        </ul>
      </div>

      {/* "press to continue" */}
      <span
        aria-hidden="true"
        className={`absolute bottom-3 right-12 text-glow text-sm ${done ? 'dialogue-arrow' : 'opacity-0'}`}
      >
        ▼
      </span>
    </div>
  );
}
