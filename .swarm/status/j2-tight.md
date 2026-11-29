STATUS: done

# j2-tight

Sections now size to their content with 120px desktop and 64px phone gaps. Home keeps extra top room. Native anchors land under the topbar, and the existing rail and menu follow the section in view.

The sampler feeds a cached, document-space field. Particle columns reuse samples roughly a viewport apart. As a sample leaves the top band, its particles disperse down the viewport and form a later sample at the bottom. Staggered departure and arrival soften the edges. Mapping depends on scroll position, so reversing scroll retraces the same field. The CSS mask and WebGL shader use the same vertical band stops and pointer-hole geometry. WebGL clears each frame. Reduced motion keeps DOM text solid and draws static diagrams.

## Files changed

- `engine/src/lib.rs`
- `src/engine/{index,types,scroll,fallback,wasm,parity.test}.ts`
- `src/main.ts`
- `src/render/{index,shaders,render.test}.ts`
- `src/styles/{layout,mask}.css`
- `src/transitions/{index,transitions.test}.ts`
- `.swarm/shots/j2/*.png`

## Verification

- `npm run build`, `npm test` (29 tests), `npx tsc --noEmit`, and `git diff --check` passed.
- Playwright passed on Chromium and WebKit at 1280×720 and 390×844. Checked section gaps, native anchors, rail state, the phone menu, the desktop pointer, reduced motion, all ten no-JS sections, and no app console or page errors.
- Scrolled from top to bottom and back in all four configurations. Captured five SRE-to-Intern frames in each direction and confirmed the midpoint field was pixel-identical in reverse. Inspected the forward frames and saw solid middle text and staggered particle hand-offs at both edges without trail smear or duplicate outlines.
- Final captures use local fallback fonts and Chromium SwiftShader. The Playwright HTTP server and browser processes exited.

## Known gaps

Frame rate on physical devices and rendering with downloaded Google Fonts were outside the browser verification.

## Requests

The owner of `src/types.ts` can remove its unused pair-era `Engine` and `EngineParams` declarations. Runtime modules now use the single-target interfaces in `src/engine/types.ts`.
