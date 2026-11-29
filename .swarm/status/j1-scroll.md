STATUS: done

# j1-scroll — native scroll with scroll-scrubbed particle hand-off

Codex did most of the work. A second worker finished it, fixed the visuals and ran the browser checks.

## Behaviour (spec point by point)
1. **Native scroll.** All 10 sections are in normal flow with `min-height: 100vh` (100svh on phones). There is no wheel/swipe hijacking and no `hidden` sections. The topbar and rail smooth-scroll to anchors, the rail's `aria-current` follows the section in view, and the phone menu sheet works.
2. **Scroll-scrubbed p.** `mapScroll` (src/transitions) is a pure function of scrollY and section tops. Tall sections get a reading interval before the last viewport of travel.
   - **Change:** the hand-off is now **staggered per particle**. Each particle has a lag in [0, STAGGER=0.5] from `fillLag` (src/engine/scroll.ts): 70% from its source y, so the top of the outgoing section leaves first, plus 30% fixed jitter.
   - Each particle's local progress is `u = clamp((p - lag) * 2)`. The goal is `A + (B - A)·smoothstep(u) + offset·scatter·4u(1-u)`, where 4u(1-u) is a cheap sin(πu).
   - Result: at p=.25 the outgoing section is partly intact and its top has dissolved, at p=.5 it is fully dispersed, and at p=.75 the next section is visibly half-built.
   - Endpoints are exact: u=0 for every particle at p=0, and u=1 at p=1. The motion is deterministic and reversible.
   - The plain `lerp(A, B, ease(p))` in the spec turned every frame between p=.25 and p=.75 into uniform mush, because the pairing is random, so the owner's "gradually build" never showed.
3. **Consistent assignment.** Each section is resampled to N with a per-section seeded shuffle and cached in document coordinates. It is re-sampled on resize, font load, and details/tile toggle.
   - **Change:** leftover spare points (group 255) are now spread at random over the section box, not parked on the `h + 40` line. The parked line showed up as a bright horizontal streak during the staggered hand-off.
4. **Engine.** Rust (scalar + SIMD) and the JS fallback use the same staggered math, with a new `lag` buffer and `lag_ptr` export. The at-rest pointer magnet is unchanged. MAX and the `[x, y, speed, dist]` layout are kept, with positions in document coordinates.
5. **Renderer.** Particles are drawn at `y - scrollY`. Trails are off while scrolling, so nothing smears. Context-loss handling is kept.
   - **Change:** a per-particle `a_lag` attribute, computed with the same `fillLag`, so the outgoing/incoming visibility mix uses each particle's own u, not global p. Without it, particles still sitting in the outgoing shape faded early, and spares appeared as a line.
6. **DOM solidity.**
   - **Change:** the outgoing DOM now fades over p ∈ [0.005, 0.12] instead of [0.045, 0.42]. Before, at p=.25 the DOM text was half visible over particles that had already dispersed, i.e. ghosting.
   - The incoming DOM appears only at p > 0.94 and once its particles have arrived (mean distance under 1px). In practice that means at rest.
   - The pointer mask applies only to the section that is solid at rest.
7. **Reduced motion** keeps the DOM always solid and shows no hand-off. **No-JS** shows a readable stacked page with all 10 sections visible.
8. **Performance.** The sim runs while scrolling or moving and is throttled to 30fps after 3s idle. N is 60k on desktop and 25k on phone. `fillLag` runs only when the pair changes, into a preallocated buffer.

## Files changed in this pass
- engine/src/lib.rs (lag buffer, `lag_ptr`, staggered goal in scalar and SIMD; rebuilt src/engine/engine.wasm)
- src/engine/scroll.ts (`STAGGER`, `fillLag`; removed the global `easeProgress`/`scatterAt`)
- src/engine/fallback.ts, src/engine/wasm.ts
- src/render/index.ts, src/render/shaders.ts (`a_lag` attribute, per-particle u)
- src/sample/allocate.ts (spares spread inside the section box)
- src/main.ts (outgoing DOM fade window; scatter `min(56, 0.1·w)`)
- Tests: src/engine/parity.test.ts (new stagger test), src/render/render.test.ts, src/sample/sample.test.ts

## Verification
- `npm run build` passes, including wasm and tsc. Vitest: 43 tests. See the final run in the report.
- Browser script /tmp/j1-browser.mjs serves dist/ with no dev server. It runs Chromium and WebKit at 1280×720 and 390×844 and checks:
  - all 10 sections in normal flow, each at least one viewport tall
  - the rail `aria-current` at every anchor, and DOM opacity 1 at rest
  - both DOM copies at opacity 0 at p=.5
  - frames at p 0/.25/.5/.75/1 plus reverse frames at .75/.5/.25/0, for Home→Equifax SRE and Equifax SRE→Equifax Intern
  - the reverse p=.5 particle field is byte-identical to the forward one
  - pointer hole (desktop), menu sheet (phone), reduced motion, no-JS
  - no page errors or console errors
- The script passes for all 4 browser × viewport combinations. Frames are in `.swarm/shots/j1/`.
- Chromium runs with `--use-angle=swiftshader`. Headless Chromium with GPU compositing painted a white 64px band at the bottom of the fixed WebGL canvas. That is a capture artifact only: it does not appear with SwiftShader, in WebKit, or in the earlier i1 shots.
- I looked at the frames:
  - p0: solid text, no ghost.
  - p.25: top of the outgoing section dissolving, rest intact.
  - p.5: dispersed cloud.
  - p.75: next section half-formed.
  - p1: solid DOM, correct rail tick.
  - Reverse frames match the forward ones.

## Known gaps
- The incoming DOM snaps solid only when scrolling lands exactly on a section top (p=1). If the user stops at p≈.97, the text stays as particles. That matches the spec ("hold half-formed"). CSS `scroll-snap-type: y proximity` would help but was not added (it is close to hijacking).
- The stagger order uses only the source y. The incoming section builds in random order, not top-down.
- The two sampler timing tests (<25ms) fail when the machine is heavily loaded by unrelated rustc builds (load average around 40). They pass at normal load.
