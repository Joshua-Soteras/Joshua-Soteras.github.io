'use client';

import { useEffect, useState } from 'react';
import BootSequence from '@/components/BootSequence';
import Navigation from '@/components/Navigation';
import Portfolio from '@/components/Portfolio';
import dynamic from 'next/dynamic';
import Incantation from '@/components/Incantation';
import { MoonDisc } from '@/components/Moon';
import { AnimatePresence, motion } from 'motion/react';
import { useOffscreenPause } from '@/lib/perf';
import { retryImport } from '@/lib/retryImport';
import ChunkBoundary, { ReloadButton } from '@/components/ChunkBoundary';
import { CONTACT_LINKS } from '@/lib/data';

// The contact scene (Contact) and the skills grid (Portfolio) each load as a chunk of their own, so the first
// page of code stays small and the intro starts sooner. They are fetched once the intro has had a moment
// to start, well before it ends. The placeholders hold each one's space, so nothing below jumps.
// retryImport: a chunk that fails once on a weak signal is asked for again before anything gives up.
const loadContact = () => retryImport(() => import('@/components/Contact'));
const loadSkills = () => retryImport(() => import('@/components/Skills'));
const Contact = dynamic(loadContact, {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ minHeight: 640 }} />,
});

/**
 * Main Page Component
 * This is the entry point for our portfolio.
 * It manages the "Boot" state and renders the main sections.
 */
export default function Home() {
  // We use state to track if the intro sequence is finished.
  const [isBooted, setIsBooted] = useState(false);
  const contactRef = useOffscreenPause<HTMLElement>();

  useEffect(() => {
    const t = setTimeout(() => {
      // a failed prefetch is not an error yet: the section asks again when it mounts, and ChunkBoundary catches that
      loadSkills().catch(() => {});
      loadContact().catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, []);

  // <html data-booting> is in the server HTML (app/layout.tsx): on phones the page's own sky stays out of
  // the way while the loading screen, which draws a sky of its own on top, is up. See globals.css.
  useEffect(() => {
    if (isBooted) document.documentElement.removeAttribute('data-booting');
  }, [isBooted]);

  return (
    <div className="relative min-h-screen">
      {/* Small corner moon on phones. On desktop the moon hangs over the portrait (see Portfolio). */}
      <MoonDisc className="md:hidden absolute z-0 top-[76px] right-5 w-16 h-16" />

      {/*
        The BootSequence covers the screen until it calls onComplete.
        AnimatePresence plays its exit animation when it unmounts.
      */}
      <AnimatePresence>
        {!isBooted && <BootSequence key="boot" onComplete={() => setIsBooted(true)} />}
      </AnimatePresence>

      {/*
        We only show the main content once the boot sequence is finished.
        We use motion.div for a smooth fade-in effect.
      */}
      {isBooted && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="relative z-10"
        >
          {/* Navigation stays at the top */}
          <Navigation />

          {/* Main sections of the portfolio */}
          <Portfolio />

          {/* Contact: a glowing Sword of the Father in a field of fallen weapons, its light climbing to a constellation of ways to reach me */}
          <section ref={contactRef} id="contact" className="max-w-7xl mx-auto px-4 pt-24 pb-6 border-t border-foreground/10 overflow-x-clip">
            <div className="text-center space-y-4 mb-8">
              <Incantation as="h2" className="text-xl sm:text-2xl font-title text-foreground/60 tracking-[0.18em]">
                BEACON
              </Incantation>
              <Incantation as="h3" className="font-title text-[clamp(1.75rem,10vw,2.25rem)] sm:text-5xl lg:text-6xl tracking-[0.06em] sm:tracking-[0.12em] max-w-full overflow-x-clip">
                ESTABLISH CONNECTION
              </Incantation>
              <Incantation as="p" className="text-foreground/60 max-w-md mx-auto text-sm">
                Follow the firelight up to the stars. Each one is a way to reach me.
              </Incantation>
            </div>

            <ChunkBoundary fallback={<ContactFallback />}>
              <Contact />
            </ChunkBoundary>
          </section>

          {/* Footer */}
          <footer className="pt-6 pb-12 text-center">
            <p className="text-[10px] font-mono opacity-30 uppercase tracking-[0.5em]">
              © 2026 JOSHUA_SOTERAS // ALL_RIGHTS_RESERVED // CRYSTAL_STABLE
            </p>
          </footer>
        </motion.div>
      )}
    </div>
  );
}

/** What stands in for the contact scene if its code never arrives: the same ways to reach me, as plain links. */
function ContactFallback() {
  const link = 'underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground';
  return (
    <div className="min-h-[24rem] flex flex-col items-center justify-center gap-6 text-center">
      <p className="text-sm text-foreground/60 max-w-sm">The contact scene did not load. You can still reach me here:</p>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 font-title tracking-[0.15em] text-sm">
        <a className={link} href={CONTACT_LINKS.email}>EMAIL</a>
        <a className={link} href={CONTACT_LINKS.github} target="_blank" rel="noopener noreferrer">GITHUB</a>
        <a className={link} href={CONTACT_LINKS.linkedin} target="_blank" rel="noopener noreferrer">LINKEDIN</a>
        <a className={link} href={CONTACT_LINKS.resume} target="_blank" rel="noopener noreferrer">RESUME</a>
        <a className={link} href={CONTACT_LINKS.studentGuide} target="_blank" rel="noopener noreferrer">STUDENT GUIDE</a>
        <a className={link} href={CONTACT_LINKS.dsaVisualizers} target="_blank" rel="noopener noreferrer">DSA VISUALIZERS</a>
      </div>
      <ReloadButton />
    </div>
  );
}
