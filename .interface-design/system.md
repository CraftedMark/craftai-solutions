# Design System — craftai.solutions (`CAI-0360` Volumetric Morph -> Laser-Pierced Orb)

## Direction and feel
Multi-discipline Los Angeles systems engineering practice (4 specialist pods: Network & RF, AI & Workflow, Software & Data, Infrastructure & Reliability) framed over a live 60,000-point volumetric Three.js GPU morph: commercial building with core conduit, full uncropped 42U data center rack, macro 10G SFP+ transceiver port, and laser-pierced Chiaroscuro particle orb with curl-noise plume. Obsidian Dark (`#06080d`) by default with ivory/silver/charcoal particles and molten ember (`#fb923c` / `#ea580c`) accent; Optical Lab Light (`#f3f5f9`) inverts cleanly with deep copper (`#c2410c`).

## Typography & Spacing
- Display & body: `Geist` (`400-700`), tight optical tracking (`-0.04em` hero, `-0.03em` h2), zero synthetic italics.
- Telemetry: `Geist Mono` (`400-600`), `tabular-nums`.
- Base unit: `4px` (`0.25rem`); precision hardware radii `2px / 4px / 6px`; `10px` `L`-corner optical plate registration ticks on `.patch-frame`, `.extrusion__hud`, `.operator-plate`, and `.uplink-form`.

## Key components
- `src/scripts/point-cloud-scene.ts`: 60,000-point (32,000 mobile) Gaussian splat GPU morph (`01 Building -> 02 42U Rack -> 03 10G SFP+ Port -> 04 Particle Orb & Plume`), 5.2s wall-clock `?flight=1` auto-landing sequence, 4.2s boot sequence, and scroll-scrubbed ring morph.
- `src/components/TacticalHud.astro`: Minimal Notch instrument HUD (`CAI-0360`, hairline perimeter brackets, bottom-left `L`-baseline with 4 hollow `1px` square stage nodes, 4-segment `RX` bar).
- `src/components/StackPatchbay.astro`: Direct-manipulation 4-bay + `TRUNK` patch matrix synced live with `#contact` scope pills.
- `src/pages/index.astro` (`#about` Practice plate): Integrated Systems Team overview with 2×2 hairline specialist-pod grid collapsing to `1fr` below `520px`.
