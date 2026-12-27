'use client';

import { MoonDisc } from './Moon';
import { useSection } from '@/lib/route';

/**
 * The moon in the sky behind every section but STATUS, where it hangs over the portrait instead (components/Portfolio.tsx).
 * It sits in the fixed sky layer (components/NightSky.tsx), so it stays put while the page scrolls and the clouds drift
 * across it, and it fades out at dawn like the stars. Nothing animates: one static disc and its halo.
 */
export default function SkyMoon() {
  const section = useSection();
  if (section === 'status') return null;
  // desktop only: on a phone the page runs under it and it would sit behind the cards, so phones get a corner moon at
  // the top of each section instead (components/MenuShell.tsx), as STATUS has
  return <MoonDisc className="hidden md:block absolute top-[4.75rem] right-5 w-20 h-20 xl:w-24 xl:h-24" />;
}
