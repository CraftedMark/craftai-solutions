# Design task: craftai.solutions ("The Optical Patch Monolith")

Status: AWAITING_USER_APPROVAL
Owner: Antigravity execution agent  |  Reviewer: Independent Design Reviewer (`research` subagent `e76bb25d-0ceb-4ab7-b264-710fd7aab2c3`)
Source revision: branch `feat/rigley-optical-monolith` from `main` (`343a6c7`)  |  Started: 2026-12-31

## Reference contract

Audience and job: Small business owners and enterprise decision-makers (IT directors, CTOs, ops managers) evaluating CraftAI Solutions for UniFi network integrations, AI workflow automation, custom software, and ongoing IT infrastructure management.
Register: brand (marketing site with one signature interactive hardware metaphor and an opening optical boot loading visualization)
One bounded surface and journey: Full single-page marketing site (`/`) from BootLoader through Hero, spatial Extrusion Interlude, interactive `StackPatchbay`, Signal Corridor process, Field Ledger & Principal story, and Formspree Contact Uplink.
Deliverable fidelity: Production Astro 6 + Three.js + Anime.js build served live on `http://127.0.0.1:4321`.
Target devices and dimensions: `390x844` (mobile), `768x1024` (tablet), `1440x900` (desktop), plus overflow checks at `320px` and `1024px`.
Positive references (1-3):
- Michael Rigley `@datalandmuseum` Reel: `https://www.instagram.com/reel/DdUSHEUu_Iv/`
- Local cover frame (`00:07.000`): `/Users/mn/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/a2542038-8610-4df8-8aa7-d9d7acaea342/scratch/rigley-cover.jpg`
- Local video (`13.5s` MP4): `/Users/mn/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/a2542038-8610-4df8-8aa7-d9d7acaea342/scratch/rigley-reel.mp4`
Anti-references (1-2):
- Cluttered MSP/IT company sites with server stock photos and corporate buzzwords.
- Generic SaaS blue dot-cloud hero paired with three identical icon-heading-text cards.
Production components and tokens: Astro 6, Three.js `^0.183.2`, Anime.js `^4.5.0`, Google Fonts `Geist` (`400-700`) + `Geist Mono` (`400-600`), CSS custom properties in `src/layouts/BaseLayout.astro` (zero pure `#000`/`#fff`, obsidian dark default with optical-lab light plate mode).

## Feature and workflow preservation

| Existing or required action, state, binding, or handoff | Source or brief | Required behavior | How checked in render/real view | Result |
| --- | --- | --- | --- | --- |
| Top navigation + mobile menu | `src/pages/index.astro` | Jump links to Strata, Patchbay, Protocol, Principal, Uplink; `[BOOT]` replay trigger; mobile menu opens/closes with Escape + focus return; `44px` touch targets on `<=900px` | Chrome 159 `iter2-mobile-drawer.png` + Escape dismissal | PASS |
| Optical boot loading visualization | `src/components/BootLoader.astro` | Rigley frames `00:00.000 - 00:01.250` inspired preloader: 22 stepped `[ ]` port sockets, scientific-notation scrambling-to-locking telemetry, prismatic diffraction scan bands, determinate `000%` to `100%` bar synced to font + WebGL readiness, `Skip [ESC]`, `?boot=hold`, replay trigger, static reduced-motion skip | Chrome 159 `iter2-desktop-bootloader.png` (`074%` synced) + Escape -> `loaderHidden: true` + `rmBootHidden: true` | PASS |
| Light / dark theme switch | `src/layouts/BaseLayout.astro`, `src/scripts/monolith-scene.ts` | Obsidian Dark default; Optical Lab Light drafting-plate inversion persists in `localStorage` (`craftai-theme`) with transition suppression | Chrome 159 `iter2-desktop-light.png`, `iter2-desktop-light-patchbay.png`, `iter2-desktop-light-corridor.png` | PASS |
| Live 3D scroll-driven monolith scene | `src/scripts/monolith-scene.ts` | Live WebGL Three.js scene with 4 primary slabs (dense `8x14` Rigley port matrices + 3 status strips), 20 background slabs, 6 catenary fiber bundles (52 strands/bundle desktop, 22 mobile) with chromatic dispersion shader | Chrome 159 renders, `glReady: true`, 0 console/page errors | PASS |
| Scroll-scrubbed extrusion chapter | `#extrusion` | Scrubs Physical Fabric, Workflow Matrix, Bespoke Software with `role="tab"`/`role="tabpanel"` jump pills; static 3-column grid under reduced motion | Chrome 159 `iter2-desktop-extrusion.png` & `iter2-reduced-motion-extrusion.png` | PASS |
| 4 service disciplines + interactive Patchbay | `src/components/StackPatchbay.astro` | UniFi, AI Automation, Custom Software, IT Infrastructure; click, arrow-key roving tabindex, 1:1 pointer drag with spring settle, Reset button, brief router | Click Port 02 (`LINK: MTX-02 ACTIVE`), ArrowDown (`tabSoftwareSelected: true`), Reset (`LINK: SFP-01 ACTIVE`), route (`scopeAfterRoute: "UniFi Networks, AI Automation"`, focus `cf-name`) | PASS |
| Stats ledger | `#about` | `500+`, `50+`, `100%`, `<1d` rendered tightly in `Geist Mono` `tabular-nums` | Chrome 159 `iter2-desktop-principal.png` | PASS |
| 4-step process corridor | `#process` | Valid semantic `<ol>` `01` to `04` centered with sibling optical spine fill, Gate & Cadence metadata | Chrome 159 `iter2-desktop-corridor.png` & `iter2-desktop-light-corridor.png` | PASS |
| Principal engineer story | `#about` | Mark, Los Angeles, direct line, documentation & training, replies within one business day | Chrome 159 `iter2-desktop-principal.png` | PASS |
| Contact form + validation + Formspree target | `#contact` | POST `https://formspree.io/f/mark@craftai.solutions`, `_gotcha` honeypot, 2x2 scope check-pills synced from Patchbay, inline submit validation focusing first invalid field, pre-mounted `role="status"` and `role="alert"` | Empty submit -> inline error + focus `cf-name` (`iter2-desktop-contact.png`); live POST intentionally not fired | PASS (live POST untested) |
| SEO / JSON-LD / OG / PWA | `src/layouts/BaseLayout.astro`, `public/manifest.json`, `public/favicon.svg`, `public/sw.js` | Canonical URL, OG/Twitter tags, `ProfessionalService` JSON-LD, updated icon and manifest, SW `craftai-v3` disabled on localhost | Build output + static gate | PASS |
| Reduced motion, reduced transparency, increased contrast | `src/layouts/BaseLayout.astro` | Static fallback with all content visible; solid chrome on reduced transparency; separate increased-contrast token overrides | Reduced motion verified in Chrome 159; reduced-transparency & increased-contrast CSS reviewed (not screenshotted) | PASS (partial capture) |

## Iteration 1

Deliverable revision: working tree on `feat/rigley-optical-monolith` (initial build)
Browser verification: Headless Google Chrome 159 via local `playwright-core` (because `playwright` MCP extension is not installed in default Chrome) with SwiftShader WebGL.
Static gate: `STATIC GATES PASSED: build ok, 0 pure #000/#fff, 0 em-dashes/--, all doc paths resolve.`
Independent critique (`e76bb25d-0ceb-4ab7-b264-710fd7aab2c3`):
1. **Light mode 3D textures broken:** `emissiveLight` mapped onto near-black `emissive` turned slabs into flat untextured blue-grey boxes.
2. **Dark mode monoliths sparse & fuzzy sprites:** Sparse `6x9` grids, single top bar, circular radial-gradient sprites smudging foreground text, faint 24-strand fibers.
3. **Hero `think.` synthetic italic glyph collision + mobile scrim:** Unloaded Geist italic collided under `-0.04em` tracking and horizontal-only scrim let port cells cut through mobile copy.
Secondary findings: `052%` vs `074%` bootloader hold mismatch; `aria-live` on whole dialog; `500 +` whitespace gap; invalid `<div>` inside `<ol>`; extrusion `role="tablist"` with `aria-pressed`; Patchbay vertical height & `TRK` node; Contact `"Jordan Rivera"` placeholder & orphan scope pill; missing `44px` mobile chrome targets.

## Iteration 2

Deliverable revision: committed on `feat/rigley-optical-monolith`
All Iteration 1 findings fixed in `src/layouts/BaseLayout.astro`, `src/scripts/monolith-scene.ts`, `src/components/BootLoader.astro`, `src/components/StackPatchbay.astro`, and `src/pages/index.astro`:
- Light mode uses diffuse `map` albedo + crisp `#0b0f17` drafting strokes, `emissiveIntensity = 0`, subdued rim lights, and crisp edges.
- Removed circular radial-gradient `Sprite` glints; upgraded slab grids to `8x14` with 3 stacked Rigley status strips (`OPEN`, `ACTIVE`, `LOCKED`); upgraded fibers to 52 strands/bundle desktop (22 mobile) with wider cyan/amber chromatic dispersion and stronger base opacity.
- Pushed hero slabs rightward and doubled Stage 1 extrusion separation.
- Removed synthetic italic from `think.`; added mobile vertical scrim, top-aligned eyebrow dot, full-width stacked mobile CTAs, and `44px` mobile header touch targets.
- Locked BootLoader hold text directly to displayed percentage (`074%` synced), moved `aria-live="polite"` to `#boot-meta` only, sharpened diffraction scan bands, enlarged socket cells (`56x40`).
- Tightened `500+`/`50+`/`100%`/`<1d` spans, moved corridor spine out of `<ol>` and centered Stage 3 corridor, switched extrusion tabs to `role="tab"`/`role="tabpanel"`, added `TRK` manifold node and unified Patchbay chassis seam, replaced `"Jordan Rivera"` placeholder with `"Your name"` and `2x2` scope pills.

Captured Iteration 2 renders (0 console errors, 0 page errors, 0 overflow at `320`, `390`, `768`, `1024`, `1440`):
- `iter2-desktop-bootloader.png`
- `iter2-desktop-hero.png`
- `iter2-desktop-extrusion.png`
- `iter2-desktop-patchbay.png`
- `iter2-desktop-corridor.png`
- `iter2-desktop-principal.png`
- `iter2-desktop-contact.png`
- `iter2-desktop-light.png`
- `iter2-desktop-light-patchbay.png`
- `iter2-desktop-light-corridor.png`
- `iter2-tablet.png`
- `iter2-mobile-hero.png`
- `iter2-mobile-drawer.png`
- `iter2-mobile-patchbay.png`
- `iter2-reduced-motion.png`
- `iter2-reduced-motion-extrusion.png`

Known minor visual disclosures:
- At `1440x900` scrolled cleanly to `#services`, the bottom ~20% of `Add AI Automation to brief` extends just past the fold.
- On `390x844` mobile hero, faint background monolith port outlines remain visible through the `76-84%` scrim behind body copy (readable, subtle texture).
- Live Formspree POST not fired (avoids test email spam to `mark@craftai.solutions`).
- Reduced-transparency and increased-contrast media queries are implemented in CSS but were not separately screenshotted.

Jev receipt: `route_id: a04f5d7339224e1fa453c481f9ae6f7d` (shadow mode `allow_subagent`, `needs_subagent: 0.87`, `complexity_0_1: 0.97`). Outcome logged after Iteration 2.
Deterministic gate result: PASS (build ok, static checks ok, zero console/page errors, zero horizontal overflow across 5 widths, all interactive states verified).

## Screen approval

Current rendered revision, fidelity, and screenshot set: Iteration 2 renders in `/Users/mn/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/a2542038-8610-4df8-8aa7-d9d7acaea342/renders/iter2-*.png`
User decision and date: pending
Approved to expand to: single-page site complete in scope; VPS production deploy held for Mark's visual sign-off and host port mapping.
