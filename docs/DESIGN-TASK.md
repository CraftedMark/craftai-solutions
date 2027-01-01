# Design task: craftai.solutions ("CAI-0360 City Flight")

Status: AWAITING_USER_APPROVAL
Owner: Antigravity execution agent  |  Reviewer: Independent Flight Reviewer (`research` subagent)
Source revision: branch `feat/rigley-optical-monolith` from `main` (`343a6c7`)  |  Updated: 2026-12-31

## Reference contract

Audience and job: Small business owners and enterprise decision-makers (IT directors, CTOs, ops managers) evaluating CraftAI Solutions for UniFi network integrations, AI workflow automation, custom software, and ongoing IT infrastructure management.
Register: brand (marketing site with procedural hidden-line CAD wireframe metropolis, live aerial boot dive, scroll-driven 5-stage flight, and 1-tap 20-second Cinema Flight mode)
One bounded surface and journey: Single-page site (`/`) from transparent aerial boot calibration dive (`?boot=hold`) through Hero, scroll-scrubbed street-canyon Extrusion, interactive `StackPatchbay`, sub-surface Signal Corridor process, Field Ledger & Principal story, Formspree Contact Uplink, and dedicated `?flight=1` theater mode.
Deliverable fidelity: Production Astro 6 + Three.js + Anime.js build served live on `http://127.0.0.1:4321` (with public mobile HTTPS preview tunnel).
Target devices and dimensions: `390x844` (mobile), `768x1024` (tablet), `1440x900` (desktop), plus overflow checks at `320px` and `1024px`.
Positive references:
- `mirudake.ai` Reel (`Claude Code x three.js x PLATEAU`): `https://www.instagram.com/reel/Dg2eA0HhuvD/`
- Local keyframes: `reel2-frames/t04.jpg`, `t08.jpg`, `t20.jpg`, `t30.jpg`, `t35.jpg` (stored in conversation scratch dir)
- Secondary visual reference (optical patchbay metaphor & dark/light drafting plate polarity): Michael Rigley `@datalandmuseum` Reel `https://www.instagram.com/reel/DdUSHEUu_Iv/`
Anti-references:
- Cluttered MSP/IT company sites with server stock photos and corporate buzzwords.
- Generic SaaS blue dot-cloud hero paired with three identical icon-heading-text cards.
Production components and tokens: Astro 6, Three.js `^0.183.2`, Anime.js `^4.5.0`, Google Fonts `Geist` (`400-700`) + `Geist Mono` (`400-600`), CSS custom properties in `src/layouts/BaseLayout.astro` (zero pure `#000`/`#fff`, obsidian dark default with optical-lab light plate mode, tactical orange accent `#fb923c` dark / `#c2410c` light).

## Feature and workflow preservation

| Feature / action | File | Required behavior | Check | Result |
| --- | --- | --- | --- | --- |
| Live procedural wireframe city + vault | `src/scripts/city-flight-scene.ts` | 500-building (320 mobile) hidden-line CAD wireframe metropolis, grounded multi-lane expressway arteries + 840 streaming packet streaks, elevated dashed optical transit arcs, 1,800 (900 mobile) intersection particles, GLSL radar shockwave, sub-surface columned vault (`y = -14`) with wall panel banding & LED strips, HQ crowned tower | Chrome 159 `flight4-*.png` renders | PASS |
| Tactical HUD & live aerial boot strip | `src/components/TacticalHud.astro` | 4 corner brackets, `CAI-0360`, compass tape, PST clock, vertical `ALT`/`DEPTH` ruler (ticks hide near pointer), `SECTORS` scan table with frosted scrim, `FOV`/`ROLL`/`HDG`, projected orange reticle + SVG leader line (`max-width: none`, shown only in `flight-mode` / `booting`), `?boot=hold` at `074%`, `Skip [ESC]` | Chrome 159 `flight4-boot-hold.png` + shot captures | PASS |
| 20s 5-shot Cinema Flight mode | `src/pages/index.astro`, `src/scripts/city-flight-scene.ts` | Triggered via **Watch 3D Flight**, topbar **FLIGHT**, drawer, footer, or `?flight=1`; `?t=<sec>` seek; `Exit Flight [ESC]` returns focus & normal scroll | Chrome 159 `flight4-shot{1..5}-*.png` + `mobile-shot*.png` | PASS |
| Interactive StackPatchbay | `src/components/StackPatchbay.astro` | Click, arrow-key roving tabindex, 1:1 pointer drag with spring settle, Reset button, brief router, orange `--signal-accent` polarity, frosted intro note scrim, fits inside `1440x900` | Chrome 159 `flight4-desktop-patchbay.png` | PASS |
| Contact form + validation | `src/pages/index.astro` | POST `https://formspree.io/f/mark@craftai.solutions`, `_gotcha` honeypot, scope check-pills synced from Patchbay, inline submit validation | Prior Iteration 2 verified; live POST intentionally skipped | PASS (live POST untested) |
| Static checks & responsive safety | `dist/` | Zero `#000`/`#fff` in `src/` & `public/favicon.svg`, zero em dashes/`--` in visible text, zero horizontal overflow across `320..1440`, zero console/page errors | Python static gate + Chrome 159 sweep | PASS |

## Iteration log

### Baseline (committed `7c652b2`)
Initial Rigley "Optical Patch Monolith" rebuild (`BootLoader.astro` + `monolith-scene.ts`) passed Iteration 2 review with 0 errors and was committed as `7c652b2`.

### City-Flight Iteration 1 (`flight1-*.png`)
Replaced `BootLoader.astro` and `monolith-scene.ts` with `TacticalHud.astro` and `city-flight-scene.ts`.
Issues caught by Chrome 159 verification:
1. 4x `pageErrors`: `"Cannot read properties of undefined (reading 'x')"` caused by negative first-frame `dt` making `m.t % 1.0 < 0` in `Curve.getPointAt(m.t)`.
2. Target reticle & `FOV/ROLL/HDG` overlapped foreground text outside `flight-mode`; `TGT-02` reticle hit the PST clock in Shot 2; double `//` printed in top-right target readout.
3. Mobile `flight-mode` had `EXIT FLIGHT [ESC]` overlapping the compass box and `SECTORS` overlapping `FOV/ROLL/HDG`.
4. City wireframes, expressway arteries, radar shockwave, sub-surface vault, and HQ tower framing were too dim/close compared to `mirudake.ai` keyframes (`t04`, `t08`, `t20`, `t30`, `t35`).
5. Shot 4 subsurface camera clipped near `subCage[0]` (`z = -6`).
6. Patchbay CTA clipped slightly at `1440x900`; mobile hero `LAX-03/04` peeked past `844px`.

### City-Flight Iteration 2 (`flight2-*.png`)
Fixed all 6 Iteration 1 issues across `city-flight-scene.ts`, `TacticalHud.astro`, `index.astro`, and `StackPatchbay.astro` (`consoleErrors: []`, `pageErrors: []`, zero overflows across `320..1440`). Independent Flight Reviewer (`beb746fe-1301-4f84-9422-d7a166e2f9e4`) flagged 5 remaining spatial/HUD issues: elevated cross-avenue ribbon clipping canyon walls, detached `[ ]` reticles and mis-anchored `TGT-02`, left-edge foreground tower occlusion on Shot 1, wireframe bleed-through / `ALT` tick collision / double focus ring on `EXIT FLIGHT`, and portrait radar clipping on mobile.

### City-Flight Iteration 3 & 4 (Independent Review Fixes -> `flight4-*.png`)
Resolved all 5 review items and polish defects:
- Grounded `arteryCurves[3]` onto street level (`y = 0.38`) with matching horizontal lane offsets so canyon sightlines stay clear; expanded grid density to 500 buildings (320 mobile) and added concrete wall banding + ceiling LED strips in `subsurfaceGroup`.
- Moved aerial (`TRACE` / `boot-hold` / hero) and `LOCK` (`shot5-tower`) cameras onto the open central canyon sightline for unobstructed framing of the intersection and HQ rooftop billboard.
- Re-anchored projected reticles (`HUB-01 // LAX CROSSING`, `NODE-04 // VAULT LOCK`, `TGT-02 // HQ CROWN`) and fixed invisible SVG leader lines (`max-width: none` in `TacticalHud.astro` overriding `img, svg { max-width: 100% }` inside a zero-width container).
- Added frosted subtle scrims behind `.hud-tl`, `.hud-tr`, `.hud-sectors`, and Patchbay `.section-head__note`; hid `ALT` ticks within 28px of moving pointer; removed double focus ring on `?flight=1` auto-load; pulled back portrait mobile `SWEEP` radar framing; trimmed `.hud-sub` and `[ESC]` hint on mobile `<=768px`; added `gap: 0.35rem;` to `.hud-exit-btn` so `EXIT FLIGHT [ESC]` spaces cleanly on desktop.
- Verified in Chrome 159: `flight4-*.png` (`consoleErrors: []`, `pageErrors: []`, zero overflow at `320/390/768/1024/1440`, `flightRemoved: true`).

## Screen approval

Current rendered revision: `flight4-*.png` in `/Users/mn/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/a2542038-8610-4df8-8aa7-d9d7acaea342/renders/`
User decision and date: pending
Approved to expand to: single-page site complete in scope; VPS production deploy held for Mark's visual sign-off.
