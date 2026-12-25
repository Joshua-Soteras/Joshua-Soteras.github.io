'use client';

import AscensionGrid from './ascension/AscensionGrid';
import SectionHeading from './SectionHeading';
import { useOffscreenPause } from '@/lib/perf';

/** The skills section: the "Ascension Grid". */
export default function Skills() {
  const ref = useOffscreenPause<HTMLElement>();
  return (
    <section ref={ref} id="skills">
      <SectionHeading kicker="ABILITIES" title="ASCENSION GRID" note="Pick a grid, then touch a lit node to see where I put that skill to work." />
      <AscensionGrid />
    </section>
  );
}
