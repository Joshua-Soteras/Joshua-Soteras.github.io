'use client';

import { useEffect, useRef, useState } from 'react';
import Manifest from './Manifest';

type IncantationProps = {
  children: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
};

/**
 * Text that is spoken into being: when it scrolls into view, its letters manifest from left to
 * right (see Manifest). Plays once.
 */
export default function Incantation({ children, className, as: Tag = 'span' }: IncantationProps) {
  const elRef = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setSeen(true);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const TagName = Tag as React.ElementType;

  return (
    <TagName ref={elRef} className={className}>
      <Manifest text={children} mode={seen ? 'ignite' : 'pre'} />
    </TagName>
  );
}
