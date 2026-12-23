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

// The contact scene (Contact) and the skills grid (Portfolio) each load as a chunk of their own, so the first
// page of code stays small and the intro starts sooner. They are fetched once the intro has had a moment
// to start, well before it ends. The placeholders hold each one's space, so nothing below jumps.
const loadContact = () => import('@/components/Contact');
const loadSkills = () => import('@/components/Skills');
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
      void loadSkills();
      void loadContact();
    }, 1200);
    return () => clearTimeout(t);
  }, []);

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
          <section ref={contactRef} id="contact" className="max-w-7xl mx-auto px-4 pt-24 pb-6 border-t border-foreground/10">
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

            <Contact />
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
