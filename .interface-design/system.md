# Design System — craftai.solutions ("The Optical Patch Monolith")

## Direction and feel
Precision-machined optical switching hardware meets direct principal engineering. Dark anodized obsidian canvas (`#06080d`) by default with crisp 1px architectural hairline grids, square `[ ]` port sockets, solid inverted status plates (`#eef2f8`), and sweeping live WebGL fiber-optic light bundles carrying subtle cyan/blue/amber chromatic dispersion. Light mode (`Optical Lab Light`, `#f3f5f9`) translates the scene into technical silver-wireframe drafting plates.

## Depth strategy and spacing base unit
- Depth: Hairline architectural structure (`1px solid var(--line-grid)` / `var(--line-strong)`) paired with translucent floating top chrome (`backdrop-filter: blur(18px) saturate(140%)`) and live WebGL 3D depth with exponential fog (`FogExp2`). No drop-shadow soup, no nested rounded card stacks.
- Spacing base unit: `0.25rem` (`4px`). Component rhythms in multiples of `4px`/`8px`; section padding uses fluid `clamp(4.5rem, 9vw, 8.5rem)`.
- Radius scale: sharp precision hardware (`2px` port cells and badges, `4px` buttons and inputs, `6px` major panels and operator plate).

## Typography
- Display and body: `Geist` (`400`, `500`, `600`, `700`), tight optical tracking on display (`-0.04em` hero, `-0.03em` h2, `-0.02em` h3), unitless line-height (`1.02` hero, `1.12` h2, `1.6` body), body measure capped at `62ch` to `68ch`.
- Telemetry, specs, codes, counters: `Geist Mono` (`400`, `500`, `600`), `font-variant-numeric: tabular-nums` on every counter, coordinate, and port index.
- Form controls: `1rem` (`16px`) minimum font size on all inputs/textareas to prevent iOS Safari auto-zoom.

## Key component patterns
- Topbar chrome: `64px` min-height, translucent `--bg-chrome`, 1px `--line-grid` bottom rule, live `Z-DEPTH` coordinate indicator, `DARK / LIGHT` toggle button, `1px` optical scroll progress bar.
- Port button (`StackPatchbay`): `60px` min-height, full-surface hit target, square `[■]` / `[ ]` port glyph, monospace code + discipline title + explicit `ACTIVE` / `READY` text badge, `:active` `scale(0.96)` (`150ms ease-out`).
- Draggable fiber patch plug (`StackPatchbay`): `setPointerCapture` 1:1 vertical tracking respecting grab offset, rubber-band edge resistance, momentum projection + critically damped spring settle (`bounce: 0`), full click and roving-tabindex keyboard parity.
- Scope check-pill (`#contact`): `44px` min-height toggle button with `aria-pressed`, synced bidirectionally with `StackPatchbay` and paired with an explicit `Clear scope` reset button.
- Operator plate (`#about`): hairline-framed hardware spec card with `MARK // FOUNDER & PRINCIPAL ENGINEER` and verified operating guarantees.

## Reference and bans
- Positive reference: Michael Rigley (`@michaelrigley` / `@datalandmuseum`), `https://www.instagram.com/reel/DdUSHEUu_Iv/`.
- Zero pure `#000`/`#000000`/`#fff`/`#ffffff` in source CSS.
- Zero em dashes or `--` in rendered copy.
- Zero gradient text, zero colored side-stripe borders, zero identical 3-column SaaS card grids.
