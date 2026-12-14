# soteras.dev

Personal portfolio for Joshua Soteras — a moonlit, Final Fantasy XV–inspired single-page site: a night sky, a transmutation circle, and a terminal that casts spells.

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
- `components/` — `Portfolio` (about / projects / experience), `BootSequence`, `Navigation`, `TerminalContact` (the "spellbook")
- Magic effects: `TransmutationCircle` (the rotating rune circle, which also summons the orbiting Royal Arms around the portrait), `NightSky` (stars, moon, clouds, fireflies), `SigilBorder` (corner sigils + click ripple), `Incantation` (text that resolves out of runes), `SwordCursor` (the sword-shaped menu pointer), `Armiger` (the Royal Arms layers + the click burst around project cards)
- `lib/runes.ts` — rune alphabet + the text-resolve helper
- `lib/armiger.ts` — the Armiger animation: spectral blades orbit a target (the portrait, or a project card on click), then launch outward (skipped for `prefers-reduced-motion`)
- `public/assets/` — resume PDF, profile photos, project logos

Themes live in `app/globals.css`: **night** (default, `.dark`) and **dawn** (`:root`), toggled from the nav.
Project and experience content lives in `components/Portfolio.tsx`.

Terminal easter eggs: `help`, `whoami`, `cast <spell>`, `armiger`, `coffee`, `roll d20`, `status`.
