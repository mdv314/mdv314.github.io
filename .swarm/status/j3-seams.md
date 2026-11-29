STATUS: done

# j3-seams

Scroll now forms and dissolves text and diagrams at their nearest section seam. The existing gaps remain 220 px on desktop and 120 px on phones. Each gap has a low-density ink band that subtly drifts at rest and thickens as content returns to it. The vertical DOM mask stays in sync with particle visibility. Diagram paths can remain visible beside the copy when they clear its bounds.

Particle slots cover the entire potentially visible span of each path, including its seam. Slots only recycle after the old path is offscreen above and before the next path can enter below. The scroll mapping writes into preallocated buffers and retraces the same paths in reverse. The pointer still affects formed particles. Loose particles stay on their seam paths. Reduced motion keeps the DOM solid and renders static seams and diagrams.

## Files changed

- `src/transitions/{index,transitions.test}.ts` and `src/main.ts` for seam geometry, path assignment, and scroll updates.
- `src/render/{index,shaders,render.test}.ts` for opacity, DOM-mask visibility, and seam shimmer.
- `engine/src/lib.rs` and `src/engine/{fallback,scroll,parity.test}.ts` for matching Rust/JS seam behavior and verification. Rebuilt the generated WASM.
- `src/types.ts` for the seam group and removal of unused pair-era engine declarations.
- `.swarm/shots/j3/*.png` for the browser captures.

## Verification

- `npm run build`, `npm test` (32 tests), `npx tsc --noEmit`, and `git diff --check` passed. Tests cover nearest seam assignment, bounded travel, offscreen slot reuse, deterministic reverse mapping, static reduced motion, WASM/JS parity, pointer isolation, and no overshoot.
- Playwright passed in Chromium and WebKit at 1280 × 720 and 390 × 844. Each run stepped through the full page and back, captured five Equifax SRE → Intern frames per direction and a centered seam at rest, and matched the forward and reverse midpoint images pixel-for-pixel before idle shimmer.
- Inspected the transition and rest captures after softening the band edges and widening diagram visibility in the clear space beside the copy. Text remained readable in the solid middle, with no cross-screen streaks or duplicate outlines there. Checked desktop pointer and rail, mobile menu, reduced motion, and all ten sections without JavaScript. No app console errors or page errors. The browser processes and temporary server exited.

## Known gaps

Captures use fallback fonts, and headless Chromium used SwiftShader. Physical-device frame rates and downloaded Google Fonts were outside verification.

## Requests

None.
