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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning is needed for next-themes to avoid mismatch errors
    <html lang="en" suppressHydrationWarning>
      <body className={`${firaCode.variable} ${cinzel.variable} ${finalFantasy.variable} font-fira antialiased overflow-x-hidden`}>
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
