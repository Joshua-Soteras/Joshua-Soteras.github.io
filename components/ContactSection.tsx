'use client';

import dynamic from 'next/dynamic';
import Incantation from './Incantation';
import ChunkBoundary, { ReloadButton } from './ChunkBoundary';
import { useOffscreenPause } from '@/lib/perf';
import { retryImport } from '@/lib/retryImport';
import { CONTACT_LINKS } from '@/lib/data';

// The contact scene loads as a chunk of its own (app/page.tsx fetches it while the intro plays).
// retryImport: a chunk that fails once on a weak signal is asked for again before anything gives up.
export const loadContact = () => retryImport(() => import('./Contact'));
const Contact = dynamic(loadContact, {
  ssr: false,
  // fills the same height the scene will (the section is one window tall), so nothing shifts when it lands
  loading: () => <div aria-hidden="true" className="min-h-0 flex-1" />,
});

/** BEACON: a glowing Sword of the Father in a field of fallen weapons, its light climbing to a constellation of ways to reach me. */
export default function ContactSection() {
  const ref = useOffscreenPause<HTMLElement>();
  return (
    // overflow-x-clip: the graveyard is wider than a phone column on purpose (docs/perf/README.md, rule 7).
    // Exactly one window tall: the viewport less the title bar (and the phone tab strip) and MenuShell's py-4 for this
    // section. The heading takes what it needs and the scene gets the rest, so nothing needs a scroll. Below 30rem of
    // height (a phone on its side) it stops shrinking and the page scrolls instead.
    <section
      ref={ref}
      id="contact"
      className="overflow-x-clip flex flex-col h-[calc(100dvh-6.25rem-2rem)] md:h-[calc(100dvh-4rem-2rem)] min-h-[30rem]"
    >
      {/* the heading's sizes follow the window's height too (dvh), so a short window keeps more room for the scene */}
      <div className="shrink-0 text-center space-y-1 mb-2">
        <Incantation as="h2" className="text-sm sm:text-base font-title text-foreground/60 tracking-[0.18em]">
          NUNTIUS
        </Incantation>
        <Incantation as="h3" className="font-title leading-tight text-[min(9vw,5.5dvh,3.5rem)] tracking-[0.06em] sm:tracking-[0.12em] max-w-full overflow-x-clip">
          CONTACT
        </Incantation>
        {/* night speaks of the stars, dawn of the morning light (globals.css: .contact-night / .contact-dawn) */}
        <Incantation as="p" className="contact-night text-foreground/60 max-w-md sm:max-w-xl mx-auto text-xs sm:text-sm">
          Follow the firelight up to the stars. Each one is a way to reach me.
        </Incantation>
        <Incantation as="p" className="contact-dawn text-foreground/60 max-w-md sm:max-w-xl mx-auto text-xs sm:text-sm">
          Follow the sunlight from the blade. Each glint is a way to reach me.
        </Incantation>
      </div>

      <ChunkBoundary fallback={<ContactFallback />}>
        <Contact />
      </ChunkBoundary>
    </section>
  );
}

/** What stands in for the contact scene if its code never arrives: the same ways to reach me, as plain links. */
function ContactFallback() {
  const link = 'underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground';
  return (
    <div className="min-h-0 flex-1 flex flex-col items-center justify-center gap-6 text-center">
      <p className="text-sm text-foreground/60 max-w-sm">The contact scene did not load. You can still reach me here:</p>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 font-title tracking-[0.15em] text-sm">
        <a className={link} href={CONTACT_LINKS.email}>EMAIL</a>
        <a className={link} href={CONTACT_LINKS.github} target="_blank" rel="noopener noreferrer">GITHUB</a>
        <a className={link} href={CONTACT_LINKS.linkedin} target="_blank" rel="noopener noreferrer">LINKEDIN</a>
        <a className={link} href={CONTACT_LINKS.resume} target="_blank" rel="noopener noreferrer">RESUME</a>
        <a className={link} href={CONTACT_LINKS.studentGuide} target="_blank" rel="noopener noreferrer">STUDENT GUIDE</a>
        <a className={link} href={CONTACT_LINKS.dsaVisualizers} target="_blank" rel="noopener noreferrer">DSA VISUALIZERS</a>
        <a className={link} href={CONTACT_LINKS.learningJournal} target="_blank" rel="noopener noreferrer">CODEX (LEARNING JOURNAL)</a>
      </div>
      <ReloadButton />
    </div>
  );
}
