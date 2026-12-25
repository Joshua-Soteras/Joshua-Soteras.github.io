import type { Metadata } from 'next';
import { Fira_Code, Cinzel } from 'next/font/google';
import localFont from 'next/font/local';
import { ThemeProvider } from 'next-themes';
import NightSky from '@/components/NightSky';
import WarpOverlay from '@/components/WarpOverlay';
import ArmigerUnleashed from '@/components/ArmigerUnleashed';
import PerfGovernor from '@/components/PerfGovernor';
import './globals.css';

// Fira Code: monospaced body text and labels (the terminal side of the site).
const firaCode = Fira_Code({
  subsets: ['latin'],
  variable: '--font-fira',
});

// Cinzel: engraved capitals for titles (the fantasy side).
const cinzel = Cinzel({
  subsets: ['latin'],
  variable: '--font-display',
});

// The Final Fantasy logo lettering, for the big titles (see .font-title in globals.css).
// Font by Juan Pablo Reyes Altamirano, 1999: fonts/final-fantasy.txt.
const finalFantasy = localFont({
  src: './fonts/final-fantasy.woff2',
  variable: '--font-ff',
  display: 'swap',
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: 'soteras.dev',
  description: 'Joshua Soteras — computer vision and software engineer.',
};

// Runs before the first paint: puts a remembered "lite" verdict (or ?perf=lite) on <html> at once, so the
// phone-and-laptop cuts in globals.css apply from the start instead of after hydration. Mirrors lib/perf.ts
// (key `soteras-perf`, a 7-day memory); PerfGovernor stays in charge afterwards. It also reads `?look=full`, which
// switches off the phone-only cuts in globals.css (the weapon glow, the Contact beam) so the two looks can be
// compared on a real phone: soteras.dev/?look=full&perf=full (perf=full also stops lite mode switching on).
const PERF_FIRST_PAINT = `try{var d=document.documentElement,p=new URLSearchParams(location.search).get('perf'),r=localStorage.getItem('soteras-perf'),l=p==='lite'||(p!=='full'&&p!=='auto'&&r!==null&&r.indexOf('lite:')===0&&Date.now()-Number(r.slice(5))<6048e5);d.dataset.perf=l?'lite':'full';if(new URLSearchParams(location.search).get('look')==='full')d.dataset.look='full'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning is needed for next-themes to avoid mismatch errors
    // data-booting: the loading screen is up (page.tsx removes it); on phones the page's own sky waits (globals.css)
    <html lang="en" suppressHydrationWarning data-booting="">
      <head>
        <script dangerouslySetInnerHTML={{ __html: PERF_FIRST_PAINT }} />
      </head>
      <body className={`${firaCode.variable} ${cinzel.variable} ${finalFantasy.variable} font-fira antialiased`}>
        {/* Night is the default; the nav toggles to a pale "dawn".
            storageKey is deliberately not the default "theme": earlier designs saved
            light/dark choices there, and those must not override night. */}
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="soteras-theme">
          <PerfGovernor />
          <NightSky />
          {children}
          <WarpOverlay />
          <ArmigerUnleashed />
        </ThemeProvider>
      </body>
    </html>
  );
}
