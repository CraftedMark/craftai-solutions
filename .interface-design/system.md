# Design System — craftai.solutions (`CAI-0360` Wireframe Metropolis)

## Direction and feel
Procedural CAD hidden-line wireframe city representing CraftAI Solutions' Los Angeles stack: aerial downtown skyline, banking street canyon, overhead intersection radar sweep, sub-surface infrastructure vault, and low-angle HQ tower lock. Obsidian Dark (`#06080d`) by default with crisp silver-white wireframes (`#eef2f8`), tactical orange focus/reticle (`#fb923c`), and optical cyan secondary (`#38bdf8`); Optical Lab Light (`#f3f5f9`) inverts cleanly to crisp architectural drafting lines (`#0b0f17` / `#c2410c`).

## Typography & Spacing
- Display & body: `Geist` (`400-700`), tight optical tracking (`-0.04em` hero, `-0.03em` h2), zero synthetic italics.
- Telemetry: `Geist Mono` (`400-600`), `tabular-nums`.
- Base unit: `4px` (`0.25rem`); precision hardware radii `2px / 4px / 6px`.

## Key components
- `src/scripts/city-flight-scene.ts`: Batched Three.js metropolis + spline packets + radar GLSL shader + sub-surface vault + 20s 5-shot cinema director timeline.
- `src/components/TacticalHud.astro`: Perimeter viewfinder brackets, `CAI-0360`, compass, `ALT/DEPTH` ruler, `SECTORS` table, `FOV/ROLL/HDG`, 3D projected target reticle, aerial dive boot bar, and `RX` cinema subtitle capsule.
- `src/components/StackPatchbay.astro`: Direct-manipulation 4-bay + `TRUNK` patch matrix synced live with the 3D radar target and `#contact` scope pills.
