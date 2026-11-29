# j2-tight — sections much closer, particle hand-off by screen band

Owner feedback (verbatim): "The gaps between the sections is too far. Should be a LOT closer and the particle animation should be adjusted as such."
Context: j1-scroll (see `.swarm/status/j1-scroll.md`) made the page natively scrolling with `min-height:100vh` sections and a section-pair hand-off (A=section k, B=section k+1, scroll progress p, per-particle stagger `lag`). With tight spacing, 2–3 sections are on screen at once, so the pair model no longer fits.

You own the same files as j1 (`engine/src/lib.rs`, `src/engine/*`, `src/render/*`, `src/sample/*`, `src/nav/*`, `src/transitions/*`, `src/pointer/*`, `src/main.ts`, `src/ui/*`, `src/styles/*`, `index.html`, tests). Don't touch `src/content/*`, `src/illustrations/*`, `src/sections/diagrams/*`. No git mutations. Rust: `export PATH="/opt/homebrew/opt/rustup/bin:$PATH"`.

## Spec
1. **Spacing:** drop `min-height:100vh`. Sections take natural height with ~120px between the end of one and the start of the next on desktop, ~64px on phone (tune by eye, but "a LOT closer"). Home still reads as a hero (it may keep extra top room). Rail, anchors (scroll-margin under the topbar), and aria-current keep working.
2. **Band model instead of section pairs.** Content forms as it enters the bottom of the viewport, is solid in the middle, and dissolves as it leaves under the topbar. Define a bottom band (e.g. the lowest ~25% of the viewport) and a top band (e.g. from the topbar down ~20%). Tune by eye.
   - **DOM:** apply a viewport-fixed vertical gradient mask to the text layer (combined with the existing pointer-hole mask), opaque in the middle and transparent in the bands. Real text is never half-visible over particles. Keep the topbar unmasked.
   - **Particles:** visible only where the DOM is masked out (the bands, plus the pointer hole), matching the gradient so the two hand off seamlessly.
   - **Recycling, downward travel (owner's explicit ask):** particles freed from content leaving the top must travel *down* the screen to build content entering at the bottom. Scrolling up reverses it.
     - Recommended way: sample the whole document once (cached; re-sample on resize, fonts, tile toggle) into page-coord targets, and give each particle a "column" of targets spaced about one viewport-span apart in page y.
     - At any scroll position, the particle heads to whichever of its targets is in or near the viewport window. Blend between consecutive targets by that target's screen position, so the particle crosses the screen from the top band to the bottom band.
     - Add mid-way scatter (the dispersal look) so it reads as particles flowing, not a rigid slide.
     - You may use another scheme if it gives the same look. Keep it deterministic in scroll position (reversible, holds when you stop).
   - Particles may sit under solid DOM in the middle band, hidden by the renderer, so they are ready to go.
3. **Engine** (Rust + JS identical math, parity test): adapt the A/B + per-particle progress API as needed, e.g. per-particle progress computed from the target's screen y with a scrollY param. Keep the non-overshooting follow, the pointer magnet at rest, SIMD, MAX, buffer layout, and no per-frame allocation.
4. **Renderer:** scroll offset as now, no trail smear, visibility rule = band mask + pointer hole.
5. **Reduced motion:** no masking, DOM solid. **No-JS:** readable.
6. Remove leftovers of the pair model that no longer apply, and update tests (mapping, reversibility, continuity when a particle switches target, no overshoot, parity).

## Verify
Playwright Chromium + WebKit at 1280×720 and 390×844. Scroll top→bottom in steps and back, saving frames to `.swarm/shots/j2/`, including at least 3 frames while the Equifax SRE section leaves and the Intern section enters. LOOK at them:
- sections are close
- text solid in the middle
- particles forming at the bottom and dissolving at the top, flowing downward
- no ghosting, no console errors

`npm run build && npm test` green. Stop servers. Write `.swarm/status/j2-tight.md`.
