# CraftAI Solutions — Project Config

## Stack
- **Framework:** Astro 6 (static site generation)
- **3D & Motion:** Three.js (`^0.183.2`) live WebGL monolith & prismatic fiber scene + Anime.js (`^4.5.0`)
- **Deployment:** Docker (`nginx:alpine`) on VPS, port TBD
- **Domain:** craftai.solutions

## Build & Deploy
```bash
npm run build        # Build to dist/
npm run dev          # Local dev server
npm run preview      # Preview production build
```

## Key Source Files
- `src/layouts/BaseLayout.astro`: Design tokens (Obsidian Dark default + Optical Lab Light), Geist + Geist Mono fonts, accessibility & motion guards
- `src/data/site.ts`: Typed copy, patchbay disciplines, strata, protocol phases, stats
- `src/components/BootLoader.astro`: Rigley-inspired optical boot loading visualization (with `Skip [ESC]`, `?boot=hold`, and on-demand replay)
- `src/components/StackPatchbay.astro`: Direct-manipulation 4-bay patch matrix with SVG catenary fiber bus and brief router
- `src/scripts/monolith-scene.ts`: Live Three.js architectural monolith slabs + custom GLSL prismatic fiber bundles
- `src/pages/index.astro`: Full marketing page composition and contact uplink form
- `docs/DESIGN-TASK.md`: Reference contract, preservation matrix, and visual critique record

## Design Context

### Users
Small business owners and enterprise decision-makers (IT directors, CTOs, ops managers) seeking UniFi network integrations, AI workflow automation, custom software, and IT infrastructure management.

### Brand Personality
**Direct. Architectural. Approachable.**

### Aesthetic Direction ("The Optical Patch Monolith")
- **Reference:** Michael Rigley (`@michaelrigley` / `@datalandmuseum`) Reel `https://www.instagram.com/reel/DdUSHEUu_Iv/`
- **Palette (Obsidian Dark default):** Canvas `#06080d`, surface `#0c1018`, elevated `#121824`, primary ink `#eef2f8`, optical cyan `#67e8f9`, amber highlight `#fbbf24` (zero pure `#000`/`#fff`)
- **Light Mode (Optical Lab Light):** Canvas `#f3f5f9`, surface `#fafbfd`, primary ink `#0b0f17`, cyan `#0e7490`
- **Typography:** `Geist` (display + prose) and `Geist Mono` (telemetry, coordinates, counters with `tabular-nums`)
- **Rules:** Zero em dashes or `--` in rendered copy; reduced motion, reduced transparency, and increased contrast supported across both themes.

<!-- ERTH-WIKI:START -->
## Erth platform wiki — write to it AS YOU WORK

When the work touches anything Erth (the 360 console web/API/iPad app, the PG18 warehouse, syncs/ingest, deploys, or Erth VPS infra), maintain `~/Workspace/erth-platform-wiki` **in the same session** — not after: update the affected entity/concept pages, link new pages from the domain README, add a dated `LOG.md` entry, and fix any claim the change falsifies. The full ingest contract and page format (distilled, hard-to-vary, `[[linked]]`) live in that repo's `AGENTS.md` — follow it. Secrets never; Keychain refs only.
<!-- ERTH-WIKI:END -->
