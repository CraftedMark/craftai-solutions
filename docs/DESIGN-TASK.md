# Design task: craftai.solutions ("CAI-0360 Volumetric Morph -> Laser-Pierced Orb")

Status: SHIPPED_FOR_REVISION (Mark: "Ship it we will revise", 2027-01-01)
Owner: Antigravity execution agent  |  Reviewer: visual verification in Chrome 159
Source revision: branch `feat/rigley-optical-monolith` -> `main` (from `343a6c7`, prior commits `7c652b2`, `bd2fbdb`, `f62c5db`)  |  Updated: 2027-01-01

## Reference contract

- **Volumetric density & vertical core conduit:** `sur.render` (`https://www.instagram.com/reel/DehgxUQg9Xe/`)
- **Laser-pierced sculpted orb, billowing curl-noise cloud plume, drifting `1px` tracking squares, & minimal `L`-baseline HUD:** `pasha.plaha_av` `@notchvfx` (`https://www.instagram.com/reel/Dd6M4e_sfJv/`)
- **Duration:** `5.2s` wall-clock `?flight=1` sequence (`4 x 1.3s`, auto-lands onto Hero Orb); `4.2s` `/` boot sequence (`?boot=hold` frozen at `074%`).

## Feature and workflow preservation

| Feature / action | File | Required behavior | Check | Result |
| --- | --- | --- | --- | --- |
| 60K Volumetric 4-Stage GPU Morph | `src/scripts/point-cloud-scene.ts` | 60,000 (32,000 mobile) Gaussian micro-points morphing Building -> full uncropped 42U Rack -> Macro SFP+ Port (no blocky squares) -> Notch laser-pierced sculpted sphere + billowing curl-noise plume + seamless vertical ember laser spine + 14 `1px` tracking squares | Chrome 159 `pc3-*.png` | PASS |
| Wall-clock 5.2s Auto-Land & 4.2s Boot | `src/scripts/point-cloud-scene.ts`, `src/pages/index.astro` | `?flight=1` auto-exits at `5.2s` wall-clock into Hero (`[data-hero]` opacity `1`); `/` boot cycles 01..04 in `4.2s` | Chrome 159 `autoLand` check | PASS |
| Minimal Notch Instrument HUD | `src/components/TacticalHud.astro` | Corner brackets, `CAI-0360`, `STAGE X/4`, bottom-left `L`-baseline with 4 hollow `1px` square nodes, 4-segment `RX` bar, topbar `BLDG/RACK/PORT/ORB` rail, plate registration corners | Chrome 159 `pc3-*.png` | PASS |
| Interactive StackPatchbay | `src/components/StackPatchbay.astro` | Click, arrow-key roving tabindex, 1:1 pointer drag, Reset, brief router, fits inside `1440x900` | Chrome 159 `pc3-desktop-patchbay.png` | PASS |
| Static checks & responsive safety | `dist/` | Zero `#000`/`#fff`, zero em dashes/`--` in visible text, zero overflow `320..1440`, zero console/page errors | Python gate + Chrome 159 sweep | PASS |

## Iteration log

- `pc1` (18k points): Revealed blocky `PointsMaterial` squares in Stage 3 Port, cropped 42U Rack top/bottom, hollow blue atom Orb, busy cockpit HUD, and `dt`-clamped timing missing `auto-land` at `6.8s`.
- `pc2`: Rebuilt to 60k silky Gaussian splats inspired by `DehgxUQg9Xe` and `Dd6M4e_sfJv`, monochrome ivory/silver/charcoal + molten ember laser spine, uncropped 42U Rack, minimal Notch `L`-baseline HUD, topbar `BLDG/RACK/PORT/ORB` square rail, optical plate registration corners, and real wall-clock `5.2s` auto-land timer (`flightModeActive: false`, `heroActionsOpacity: "1"`, `consoleErrors: []`, `pageErrors: []`, zero overflow at `320..1440`).
- `pc3`: Feathered `laserGeo` (`width = 6.0`, `smoothstep` edge fade) and `atmosGeo` to remove faint plane boundary edges in both dark and light modes, and pulled portrait mobile `stage4-orb` camera back (`1.62x`).
- `team1`: Reframed entire site from solo principal framing to an integrated 4-pod Los Angeles engineering practice (`Network & RF Architects`, `AI & Workflow Engineers`, `Software & Data Systems`, `Infrastructure & Reliability`), removed visible personal/founder/raw-email references from UI copy and JSON-LD, while preserving live Formspree and `mailto:` routing under the hood.

## Screen approval

Current rendered revision: `pc3-*.png` in `/Users/mn/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/a2542038-8610-4df8-8aa7-d9d7acaea342/renders/`
User decision and date: approved for live production deploy and revision ("Ship it we will revise", 2027-01-01) -> `https://craftai.solutions`
