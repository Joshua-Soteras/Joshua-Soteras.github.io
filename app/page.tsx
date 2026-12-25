'use client';

import { useEffect, useState } from 'react';
import BootSequence from '@/components/BootSequence';
import MenuShell from '@/components/MenuShell';
import { loadContact } from '@/components/ContactSection';
import { AnimatePresence, motion } from 'motion/react';
import { retryImport } from '@/lib/retryImport';

// The contact scene and the skills grid each load as a chunk of their own, so the first page of code stays small and
// the intro starts sooner. They are fetched once the intro has had a moment to start, well before it ends, so opening
// either entry of the menu is instant.
const loadSkills = () => retryImport(() => import('@/components/Skills'));

/**
 * The site: the loading screen, then the menu (components/MenuShell.tsx), which shows one entry at a time.
 */
export default function Home() {
  // We use state to track if the intro sequence is finished.
  const [isBooted, setIsBooted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      // a failed prefetch is not an error yet: the section asks again when it mounts, and ChunkBoundary catches that
      loadSkills().catch(() => {});
      loadContact().catch(() => {});
      // the hero's portrait and crest, so they are there when the menu opens instead of popping in after (audit C2)
      for (const src of ['/assets/images/profile.webp', '/assets/images/crests/seer.svg']) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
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
      {/* The BootSequence covers the screen until it calls onComplete. AnimatePresence plays its exit animation when it unmounts. */}
      <AnimatePresence>
        {!isBooted && <BootSequence key="boot" onComplete={() => setIsBooted(true)} />}
      </AnimatePresence>

      {isBooted && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} className="relative z-10">
          <MenuShell />
        </motion.div>
      )}
    </div>
  );
}
