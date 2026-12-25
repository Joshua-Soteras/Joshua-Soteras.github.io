'use client';

import Incantation from './Incantation';

/** A section's heading: the small game label, then the big title in the Final Fantasy lettering. */
export default function SectionHeading({ kicker, title, note }: { kicker: string; title: string; note?: string }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
      <div className="space-y-2 min-w-0">
        <Incantation as="h2" className="text-lg sm:text-xl font-title text-foreground/60 tracking-[0.18em]">
          {kicker}
        </Incantation>
        <Incantation as="h3" className="text-4xl sm:text-5xl lg:text-6xl font-title tracking-[0.08em] whitespace-nowrap overflow-x-clip">
          {title}
        </Incantation>
      </div>
      {note && <p className="text-xs font-mono text-foreground/45 max-w-xs">{note}</p>}
    </div>
  );
}
