'use client';

import Incantation from './Incantation';
import AscensionGrid from './ascension/AscensionGrid';
import { useOffscreenPause } from '@/lib/perf';

/** The skills section: the "Ascension Grid". */
export default function Skills() {
  const ref = useOffscreenPause<HTMLElement>();
  return (
    <section ref={ref} id="skills" className="max-w-7xl mx-auto px-4 py-24 border-t border-foreground/5">
      <div className="space-y-2 mb-12">
        <Incantation as="h2" className="text-xl sm:text-2xl font-title text-foreground/60 tracking-[0.18em]">
          ABILITIES
        </Incantation>
        <h3 className="text-4xl sm:text-5xl lg:text-6xl font-title tracking-[0.08em] whitespace-nowrap overflow-hidden">
          ASCENSION GRID
        </h3>
        <p className="text-xs font-mono text-foreground/40 max-w-md">
          Pick a grid, then touch a lit node to see where I put that skill to work.
        </p>
      </div>
      <AscensionGrid />
    </section>
  );
}
