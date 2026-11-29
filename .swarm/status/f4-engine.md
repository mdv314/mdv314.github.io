STATUS: done

## Files changed
- `engine/src/lib.rs` — Added `unit_to_gaussian_u(unit)` clamping `(1 - unit)` into `[1/16777216, 1]` (fixes upper-edge > 1.0 bug, r2 #11) and exported `snap()` to zero velocities and snap particles directly to targets.
- `src/engine/engine.wasm` — Rebuilt via `npm run build:wasm` (5.39 kB raw, 2.89 kB gzipped).
- `src/engine/fallback.ts` — Added matching `unitToGaussianU(unit)` / `GAUSSIAN_U_MIN`, cached `pos()` subarray view (zero per-frame allocations, r2 #13), and added `snap()`.
- `src/engine/wasm.ts` — Cached `pos()` subarray view and target/group memory views (zero per-frame allocations, r2 #13), and exposed `snap()`.
- `src/engine/parity.test.ts` — Expanded parity suite (r2 #12) with finite-value checks across all outputs and tolerances (`|Δpos|`, `|Δspeed|`, `|Δdist|`), RNG endpoint parity (`unit_to_gaussian_u` vs `unitToGaussianU`), variable-dt damping and dissolve phase boundaries, isolated magnet/cloud/spare/snap checks on both engines, Gaussian cloud distribution checks (`σx ≈ 105×1.7`, `σy ≈ 105×0.85`), and 60k benchmark sanity-check verifying all particles step with no skipping and zero `pos()` allocations.
- `src/render/shaders.ts` — Added `a_target` (`location = 2`) and `u_hasTargets` to `PARTICLE_VS` so pointer-hole visibility tests target coordinates `(tx, ty)` rather than simulated particle position (r2 #10).
- `src/render/index.ts` — Added `setTargets(targets)` (uploads group IDs + target coords), WebGL2 5-arg `gl.bufferSubData(..., 0, count * 4)` to upload only `n` active particles without `.subarray()` allocation (r2 #13), non-allocating `groupSolid` fallback copy, `webglcontextlost`/`webglcontextrestored` handling with `onLost`/`onRestored` callbacks, `isLost`, `destroy()`, and automatic GL resource rebuild + cached group/target re-upload on restoration (r2 #1).
- `src/render/render.test.ts` — Added unit tests for `setTargets`, WebGL2 `bufferSubData` partial active upload, and `webglcontextlost`/`webglcontextrestored` lifecycle.
- `src/sample/allocate.ts` — Exported `resetCandidatePool`, `mergeSampleBoxes`, `collectCandidatesFromRgba`, and `finalizeTargets` so `sampleSection` scans disjoint group bounding boxes without changing `allocateTargets`.
- `src/sample/text.ts` — Added `{ scrollContainer?: HTMLElement; boxes?: PixelBounds[] }` support to `prepareSvgDraws` and `drawSectionDom`, clipping/culling scrolled-out elements and recording tight per-element painted boxes.
- `src/sample/index.ts` — Exported `SampleOptions` (`{ scrollContainer?: HTMLElement }`), updated `sampleSection` and `Sampler.get` to read only disjoint painted bounding boxes via `getImageData` (r2 #14) and key cache entries by `(w, h, n, scrollTop, scrollLeft)`.
- `src/sample/sample.test.ts` — Added tests for `mergeSampleBoxes`, bounded `getImageData` readbacks (`< 25 ms` at `1440×900`), and `scrollContainer` clipping + scroll-offset cache invalidation.

## Benchmark sanity check (60k particles, local Node/Apple Silicon)
- Verified `step_simd` iterates all `60,000` particles (`15,000` SIMD4 iterations, updating `pos_x/y`, `vel_x/y`, and writing `out[0..240_000]` every step; `v128_any_true` only gates the magnet force inside `R = 126 px`).
- Added probe assertions across `[0, 15_000, 30_000, 45_000, 59_999]` confirming all particles advance and stay finite during the timed loop, plus `pos()` reference reuse.
- Measured on this machine: **WASM 0.104 ms/step**, **JS 0.391 ms/step** (**3.76×** speedup), both well under the 2 ms simulation budget.

## How verified
- `npm run build:wasm` — succeeded (0.00s cached / 0.44s compile).
- `npx tsc --noEmit` — passed with 0 errors.
- `npm test` (`vitest run`) — 5 test files, 34/34 tests passed (including 6 in `parity.test.ts`, 7 in `render.test.ts`, 11 in `sample.test.ts`).
- `npm run build` — passed (`engine.wasm` 2.89 kB gzipped, JS 41.73 kB gzipped, CSS 3.08 kB gzipped).

## Known gaps
- `src/main.ts` and `src/transitions/index.ts` (owned by `f1-runtime`) still call `renderer.setGroups(...)` instead of `renderer.setTargets(targets)` and do not yet pass `onLost`/`onRestored` or `{ scrollContainer }` — listed under Requests below.
- Browser GPU frame time and real-device FPS on 2020 MacBook Air / iPhone 12 / mid-range Android were not measured in this Node/Vitest pass.

## Requests to others
- **`f1-runtime` (`src/main.ts`, `src/transitions/index.ts`)**:
  1. **Context loss/restore API on `src/render/index.ts`**:
     - `createRenderer(canvas, maxN, { onLost, onRestored })` accepts optional `RendererOptions`, and `renderer.onLost` / `renderer.onRestored` can also be set/updated on the returned `Renderer` handle (`renderer.isLost` reflects current loss state; `renderer.destroy()` cleans up listeners).
     - On `webglcontextlost`, the renderer calls `e.preventDefault()`, skips GL draws/uploads, and fires `onLost` (use this to suspend the `.text-layer` pointer mask and keep DOM text solid).
     - On `webglcontextrestored`, the renderer rebuilds all programs, VAOs, buffers, and trail FBOs at the latest `resize(...)` dimensions, automatically re-uploads the last `setTargets`/`setGroups` data, and fires `onRestored` (use this to resume masking/rendering).
  2. **Target coordinates for pointer-hole test (`r2 #10`)**:
     - Call `renderer.setTargets(targets)` (in `main.ts` and `transitions/index.ts`) instead of `renderer.setGroups(targets.group, targets.n)` so the vertex shader tests `(tx, ty)` against the pointer hole. (`setGroups` remains intact for `RendererLike` backward compatibility until `transitions/index.ts` updates.)
  3. **Scroll resampling (`r2 #3`)**:
     - `sampleSection(sectionEl, diagram, n, viewport, { scrollContainer })` and `sampler.get(id, sectionEl, diagram, n, viewport, { scrollContainer })` accept `SampleOptions` (`{ scrollContainer?: HTMLElement }`), clip/cull against the container's inner box, and include `scrollTop`/`scrollLeft` in the sampler cache key.
  4. **Reduced-motion snap (`r2 #2`, optional)**:
     - Both `WasmEngine` and `SnapEngine` (`fallback.ts`) now implement `snap(): void` to zero velocities, clear transition cloud state (`since = 10.0`), and place all particles at their targets immediately.
