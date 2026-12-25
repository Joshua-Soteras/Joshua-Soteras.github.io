'use client';

import { useEffect } from 'react';
import { ReloadButton } from '@/components/ChunkBoundary';

/** Shown if something in the page throws after it has loaded. Themed, with a way back, instead of Next's white screen. */
export default function ErrorPage() {
  // page.tsx lifts this once the loader is done; if the page failed first, lift it here so the sky is not left bare
  useEffect(() => {
    document.documentElement.removeAttribute('data-booting');
  }, []);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-title text-3xl tracking-[0.2em]">THE CRYSTAL FLICKERED</h1>
      <p className="text-sm text-foreground/60 max-w-sm">Something on this page did not load. A reload usually sets it right.</p>
      <ReloadButton />
    </div>
  );
}
