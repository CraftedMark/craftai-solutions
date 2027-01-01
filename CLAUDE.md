# CraftAI Solutions — Project Config

## Stack
- **Framework:** Astro 6 (static site generation)
- **3D & Motion:** Three.js (`^0.183.2`) procedural hidden-line wireframe metropolis, expressway spline packets, radar shockwave, sub-surface vault + Anime.js (`^4.5.0`)
- **Deployment:** Docker (`nginx:alpine`) on VPS
- **Domain:** craftai.solutions

## Build & Deploy
```bash
npm run build        # Build to dist/
npm run dev          # Local dev server
npm run preview      # Preview production build
```

## Key Source Files
- `src/layouts/BaseLayout.astro`: Design tokens (Obsidian Dark default + Optical Lab Light, tactical orange `#fb923c`/`#c2410c` accent), Geist + Geist Mono fonts, `html.flight-mode` and accessibility guards
- `src/data/site.ts`: Typed copy, patchbay disciplines, strata, protocol phases, stats
- `src/scripts/city-flight-scene.ts`: Procedural 440-building hidden-line wireframe city, 800 spline light packets, radar shockwave, sub-surface infrastructure vault, scroll flight & 20s 5-shot cinema director timeline
- `src/components/TacticalHud.astro`: Perimeter tactical HUD (`CAI-0360`, compass, `ALT/DEPTH` ruler, `SECTORS`, `FOV/ROLL/HDG`, 3D projected target reticle, aerial dive boot bar, `RX` cinema subtitle bar)
- `src/components/StackPatchbay.astro`: Direct-manipulation 4-bay patch matrix with SVG catenary fiber bus and brief router
- `src/pages/index.astro`: Full marketing page composition, flight triggers (`?flight=1`, `?flight=1&t=`), and contact uplink form
- `docs/DESIGN-TASK.md`: Reference contract, preservation matrix, and visual critique record

## Design Context

### Aesthetic Direction
- **Primary motion reference:** `mirudake.ai` (`https://www.instagram.com/reel/Dg2eA0HhuvD/`) — procedural Three.js wireframe city flythrough, street-canyon dive, radial radar sweep, sub-surface column vault, tactical HUD
- **Typography & palette reference:** Michael Rigley (`https://www.instagram.com/reel/DdUSHEUu_Iv/`) — obsidian ground `#06080d`, silver ink `#eef2f8`, tactical orange `#fb923c`, optical cyan `#38bdf8`, `Geist` + `Geist Mono` (`tabular-nums`)
- **Rules:** Zero pure `#000`/`#fff` in source CSS; zero em dashes or `--` in rendered copy; reduced motion, reduced transparency, and increased contrast supported across both themes.

<!-- ERTH-WIKI:START -->
## Erth platform wiki — write to it AS YOU WORK

When the work touches anything Erth (the 360 console web/API/iPad app, the PG18 warehouse, syncs/ingest, deploys, or Erth VPS infra), maintain `~/Workspace/erth-platform-wiki` **in the same session** — not after: update the affected entity/concept pages, link new pages from the domain README, add a dated `LOG.md` entry, and fix any claim the change falsifies. The full ingest contract and page format (distilled, hard-to-vary, `[[linked]]`) live in that repo's `AGENTS.md` — follow it. Secrets never; Keychain refs only.
<!-- ERTH-WIKI:END -->
