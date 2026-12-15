# soteras.dev

Personal portfolio for Joshua Soteras — a moonlit, Final Fantasy XV–inspired single-page site: a night sky, a transmutation circle, and a campfire whose light climbs to a constellation of ways to get in touch.

**Stack:** Next.js 15 (App Router, static export) · React 19 · TypeScript · Tailwind CSS 4 · motion

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint
npm run build    # static export to ./out
```

## Deploy

Pushes to `main` build and publish to GitHub Pages via `.github/workflows/deploy.yml`.
The custom domain is set in `CNAME`.

## Layout

- `app/` — root layout (fonts, theme, night sky), the single page, global styles/animations
- `components/` — `Portfolio` (about / projects / experience), `Skills` (the "Ascension Grid" constellations), `BootSequence` (the Royal Arms gather and circle the title as the load climbs, then plunge), `Navigation`, `Contact` (the campfire and the contact constellation)
- Magic effects: `TransmutationCircle` (the rotating rune circle, which also summons the orbiting Royal Arms around the portrait), `NightSky` (stars, moon, clouds), `SigilBorder` (corner sigils + click ripple), `Manifest` / `Incantation` (letters that ignite into being in the colours of the Royal Arms: a blade of light slashes across the hero headline, headings manifest as they scroll in, hovered experience rows send a wave of light across their text), `SwordCursor` (the sword-shaped menu pointer), `Armiger` (the Royal Arms layers + the click burst around project cards), `ArmigerUnleashed` (the full-screen version), `Moon` (shows the real moon phase; click it to wish on a star), `ShootingStars`, `DialogueBox` (the About text, typed out like an RPG dialogue window), `WarpOverlay` (the light-streak jump between sections)
- `lib/armiger.ts` — the Armiger animation: spectral blades orbit a target (the portrait, a project card on click, or the whole screen when unleashed), then launch outward (skipped for `prefers-reduced-motion`)
- `lib/data.ts` — project and experience content, plus the contact links; `lib/skills.ts` — the skill constellations (the "used in" lists are matched against `data.ts`, never hand-written)
- `lib/sfx.ts` — tiny synthesized sound effects (Web Audio, no audio files); `lib/warp.ts` — section-jump helper
- `public/assets/` — resume PDF, profile photos, project logos

Themes live in `app/globals.css`: **night** (default, `.dark`) and **dawn** (`:root`), toggled from the nav.
Project and experience content, and the contact links, live in `lib/data.ts`.

**Sound** is off by default and remembered in `localStorage`; switch it on from the nav (or from beside the campfire, on phones). Everything respects `prefers-reduced-motion`.

Easter eggs: the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) unleashes the Armiger across the whole screen, and the Kona mug by the campfire takes a sip when clicked.
