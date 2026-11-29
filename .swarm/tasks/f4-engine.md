# f4-engine — fix round (engine/render/sample)
Read `.swarm/reviews/r2.md`. Own: `engine/**`, `src/engine/**`, `src/render/**`, `src/sample/**`.
Fix r2 #10 (hole test uses target position: pass targets/dist as needed), #11 (Gaussian RNG domain: clamp u into (0,1] identically in Rust and JS), #12 (parity tests: assert finite values, verify cloud distribution stats σ≈105×1.7/0.85), #13 (no per-frame allocations; upload only n active particles with bufferSubData), #14 (cold sampling: reduce full-viewport getImageData — read only bounding boxes of groups; target < 25 ms at 1440×900).
Renderer: handle `webglcontextlost`/`restored` (r2 #1 renderer side) — expose `onLost`/`onRestored` callbacks for main.ts (f1-runtime owns main.ts; describe the API in your status).
Sample: export a `sampleSection` option `{ scrollContainer?: HTMLElement }` that accounts for internal scroll offsets (supports f1's resample-on-scroll).
Also sanity-check the benchmark: 60k at 0.1 ms/step is suspicious — confirm all particles are actually stepped every frame (no skipping) and report honest numbers.
Verify: build:wasm, tsc, tests.
