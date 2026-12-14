'use client';

import { useState } from 'react';
import BootSequence from '@/components/BootSequence';
import Navigation from '@/components/Navigation';
import Portfolio from '@/components/Portfolio';
import TerminalContact from '@/components/TerminalContact';
import Incantation from '@/components/Incantation';
import SigilBorder from '@/components/SigilBorder';
import GitHubIcon from '@/components/GitHubIcon';
import { MoonDisc } from '@/components/NightSky';
import { AnimatePresence, motion } from 'motion/react';
import { Linkedin, Mail } from 'lucide-react';

/**
 * Main Page Component
 * This is the entry point for our portfolio.
 * It manages the "Boot" state and renders the main sections.
 */
export default function Home() {
  // We use state to track if the intro sequence is finished.
  const [isBooted, setIsBooted] = useState(false);

  return (
    <div className="relative min-h-screen">
      {/* Small corner moon on phones. On desktop the moon hangs over the transmutation circle (see Portfolio). */}
      <MoonDisc className="md:hidden absolute z-0 top-[76px] right-5 w-14 h-14" />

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

          {/* Contact Section with the Terminal Input */}
          <section id="contact" className="max-w-7xl mx-auto px-4 py-24 border-t border-foreground/10">
            <div className="text-center space-y-4 mb-12">
              <Incantation as="h2" className="text-sm font-mono text-foreground/50 uppercase tracking-[0.3em]">
                {"// SPELLBOOK"}
              </Incantation>
              <Incantation as="h3" className="font-display text-[clamp(1.1rem,5.6vw,1.875rem)] sm:text-3xl md:text-4xl font-bold tracking-[0.06em] sm:tracking-[0.12em] max-w-full overflow-hidden">
                ESTABLISH_CONNECTION
              </Incantation>
              <Incantation as="p" className="text-foreground/60 max-w-md mx-auto text-sm">
                Speak a command into the spellbook below to reach out, or explore my digital footprint. Try casting something.
              </Incantation>
            </div>

            <TerminalContact />

            <div className="flex justify-center gap-8 mt-8">
              <SigilBorder size="sm" idlePulse>
                <a href="https://github.com/Joshua-Soteras" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="block p-1 hover:text-foreground/60 transition-colors">
                  <GitHubIcon className="w-6 h-6 icon-glow" />
                </a>
              </SigilBorder>
              <SigilBorder size="sm" idlePulse>
                <a href="https://www.linkedin.com/in/joshua-soteras/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="block p-1 hover:text-foreground/60 transition-colors">
                  <Linkedin className="w-6 h-6 icon-glow" />
                </a>
              </SigilBorder>
              <SigilBorder size="sm" idlePulse>
                <a href="mailto:soterasjoshua@gmail.com" aria-label="Email" className="block p-1 hover:text-foreground/60 transition-colors">
                  <Mail className="w-6 h-6 icon-glow" />
                </a>
              </SigilBorder>
            </div>
          </section>

          {/* Footer */}
          <footer className="py-12 border-t border-foreground/10 text-center">
            <p className="text-[10px] font-mono opacity-30 uppercase tracking-[0.5em]">
              © 2026 JOSHUA_SOTERAS // ALL_RIGHTS_RESERVED // CRYSTAL_STABLE
            </p>
          </footer>
        </motion.div>
      )}
    </div>
  );
}
