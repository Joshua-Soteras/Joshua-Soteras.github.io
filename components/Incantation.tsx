'use client';

import { useEffect, useRef, useState } from 'react';
import { resolveText } from '@/lib/runes';

const FRAMES = 16;
const FRAME_INTERVAL_MS = 40;

type IncantationProps = {
  children: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
};

/**
 * Text that is spoken into being: when it scrolls into view, runes resolve into the real
 * letters from left to right. Plays once.
 */
export default function Incantation({ children, className, as: Tag = 'span' }: IncantationProps) {
  const elRef = useRef<HTMLElement>(null);
  const [displayText, setDisplayText] = useState(children);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    let ivId: ReturnType<typeof setInterval> | null = null;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setVisible(true);
        setDisplayText(resolveText(children, 0));

        let frame = 0;
        ivId = setInterval(() => {
          frame++;
          if (frame >= FRAMES) {
            if (ivId) clearInterval(ivId);
            ivId = null;
            setDisplayText(children);
          } else {
            setDisplayText(resolveText(children, frame / FRAMES));
          }
        }, FRAME_INTERVAL_MS);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (ivId) clearInterval(ivId);
    };
  }, [children]);

  const TagName = Tag as React.ElementType;

  return (
    <TagName
      ref={elRef}
      className={className}
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.5s ease' }}
    >
      {displayText}
    </TagName>
  );
}
