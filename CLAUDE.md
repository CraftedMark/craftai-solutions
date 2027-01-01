# CraftAI Solutions

## Stack
- **Framework:** Astro 6 (static site generation)
- **3D & Motion:** Three.js (`^0.183.2`) 60,000-point volumetric GPU morph (`Building -> 42U Data Center Rack -> 10G SFP+ Port -> Laser-Pierced Particle Orb & Plume`) + Anime.js (`^4.5.0`)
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
- `src/scripts/point-cloud-scene.ts`: 60,000-point (32,000 mobile) Gaussian splat GPU morph (`01 Building -> 02 42U Rack -> 03 10G SFP+ Port -> 04 Notch Laser-Pierced Particle Orb & Plume`), wall-clock 5.2s auto-landing sequence (`?flight=1`, `?loop=1`), 4.2s boot sequence, and scroll-scrubbed ring morph
- `src/components/TacticalHud.astro`: Minimal Notch instrument HUD (`CAI-0360`, hairline corner brackets, `L`-baseline with 4 hollow `1px` square stage nodes, 4-segment `RX` bar)
- `src/components/StackPatchbay.astro`: Direct-manipulation 4-bay patch matrix with SVG catenary fiber bus and brief router
- `src/pages/index.astro`: Full marketing page composition, 3D scan triggers (`?flight=1`, `?flight=1&t=`, `?loop=1`), and contact uplink form
- `docs/DESIGN-TASK.md`: Reference contract, preservation matrix, and visual critique record

## Design Context

### Aesthetic Direction
- **References:** Volumetric breakdown density from `sur.render` (`https://www.instagram.com/reel/DehgxUQg9Xe/`) and minimal laser-pierced orb + billowing plume + `1px` tracking square HUD from `pasha.plaha_av` `@notchvfx` (`https://www.instagram.com/reel/Dd6M4e_sfJv/`)
- **Palette & type:** Obsidian `#06080d`, ivory `#f1f4f9`, silver `#b8c2cf`, ash `#687385`, charcoal `#252b38`, molten ember `#fb923c` / `#ea580c`, `Geist` + `Geist Mono` (`tabular-nums`)
- **Rules:** Zero pure `#000`/`#fff` in source CSS; zero em dashes or `--` in rendered copy; reduced motion, reduced transparency, and increased contrast supported across both themes.

<!-- ERTH-WIKI:START -->
## Erth platform wiki — write to it AS YOU WORK

When the work touches anything Erth (the 360 console web/API/iPad app, the PG18 warehouse, syncs/ingest, deploys, or Erth VPS infra), maintain `~/Workspace/erth-platform-wiki` **in the same session** — not after: update the affected entity/concept pages, link new pages from the domain README, add a dated `LOG.md` entry, and fix any claim the change falsifies. The full ingest contract and page format (distilled, hard-to-vary, `[[linked]]`) live in that repo's `AGENTS.md` — follow it. Secrets never; Keychain refs only.
<!-- ERTH-WIKI:END -->
