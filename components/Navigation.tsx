'use client';

import { useTheme } from 'next-themes';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import CrossedArms from './CrossedArms';
import SwordCursor from './SwordCursor';
import { play, setSound, useSoundOn } from '@/lib/sfx';
import { warpTo } from '@/lib/warp';

// false during SSR/hydration, true once mounted on the client.
const subscribeNoop = () => () => {};
const useMounted = () => useSyncExternalStore(subscribeNoop, () => true, () => false);

/**
 * Navigation Component
 * The top bar. Hovering a tab brings up the sword pointer and a light streak, like the
 * title-screen menu; clicking one warps you to the section. The right-hand buttons flip
 * between night and dawn, and switch sound effects on and off.
 */
export default function Navigation() {
  const { theme, setTheme } = useTheme();
  const soundOn = useSoundOn();

  // Wait until mounted to avoid hydration mismatch with theme
  const mounted = useMounted();

  const tabs = [
    { name: 'ABOUT', id: 'about' },
    { name: 'EXPERIENCE', id: 'experience' },
    { name: 'PROJECTS', id: 'projects' },
    { name: 'SKILLS', id: 'skills', hideOnPhones: true }, // no room for a fifth tab on a phone
    { name: 'CONTACT', id: 'contact' },
  ];

  if (!mounted) return null;

  const isNight = theme !== 'light';

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-foreground/10 bg-background/55 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 min-[360px]:px-4 h-16 flex items-center justify-between">
        {/* Logo / Brand */}
        <div className="flex items-center gap-2 font-display font-bold tracking-[0.2em]">
          <CrossedArms className="w-6 h-6 text-glow" />
          <span className="hidden lg:inline font-title text-[1.75rem] leading-none tracking-[0.2em]">SOTERAS</span>
        </div>

        {/* Tabs & toggles */}
        <div className="flex items-center gap-2 min-[360px]:gap-3 sm:gap-4 lg:gap-8">
          <div className="flex gap-2 min-[360px]:gap-3 sm:gap-5 lg:gap-10">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => warpTo(tab.id)}
                onMouseEnter={() => play('hover')}
                className={`group relative py-1 text-[10px] sm:text-xs font-medium tracking-[0.05em] min-[360px]:tracking-[0.15em] sm:tracking-[0.12em] lg:tracking-[0.25em] text-foreground/70 hover:text-foreground focus-visible:text-foreground transition-colors ${
                  tab.hideOnPhones ? 'hidden sm:block' : ''
                }`}
              >
                {/* the sword needs ~40px of room, which only the widest layout has */}
                <span
                  aria-hidden="true"
                  className="absolute -left-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity hidden lg:block"
                >
                  <SwordCursor className="w-8 h-[10px]" />
                </span>
                {tab.name}
                <span
                  aria-hidden="true"
                  className="menu-streak absolute left-0 right-0 -bottom-0.5 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {/* Time of day: night = moonlit, dawn = pale ivory */}
            <button
              onClick={() => {
                play('select');
                setTheme(isNight ? 'light' : 'dark');
              }}
              className="flex items-center gap-2 p-1.5 min-[360px]:p-2 sm:px-3 border border-foreground/20 rounded-md hover:bg-foreground/5 hover:border-glow/60 transition-all active:scale-95"
              aria-label={`Time of day: ${isNight ? 'night' : 'dawn'}. Click to switch.`}
            >
              {isNight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span className="hidden lg:inline text-[10px] font-bold tracking-widest">
                {isNight ? 'NIGHT' : 'DAWN'}
              </span>
            </button>

            {/* Sound effects (off by default). On phones the switch lives in the footer. */}
            <button
              onClick={() => setSound(!soundOn)}
              aria-pressed={soundOn}
              aria-label={`Sound effects ${soundOn ? 'on' : 'off'}. Click to switch.`}
              className="hidden sm:flex items-center justify-center p-2 border border-foreground/20 rounded-md hover:bg-foreground/5 hover:border-glow/60 transition-all active:scale-95"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
