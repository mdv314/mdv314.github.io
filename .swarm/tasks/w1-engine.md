# w1-engine — Rust WASM engine + JS fallback
Own: `engine/**`, `src/engine/**` (except nothing else). Read `reference/engine.c` for the old C shape (it moves there when the scaffold finishes).
- Rust `#![no_std]` cdylib, raw `#[no_mangle] extern "C"` exports, static SoA buffers for MAX=120000: pos x/y, vel x/y, tgt x/y, cloud x/y, delay, group, plus packed render buffer `[x,y,speed,dist]*n`. xorshift RNG. Use `core::arch::wasm32` simd128 for the hot loop where it helps; keep a scalar path that compiles too.
- Physics exactly DESIGN.md §6.3/6.4 (magnet: eye inside innerR, pull, swirl; damp^(dt*60)); dissolve phases §6.5 driven by internal clock since `begin_transition` (cloud 0–0.5s at 0.22k toward Gaussian cloud σ105 sx1.7 sy0.85; then per-particle delay 0–0.4s and squared ramp 0→k over 0.4s toward real target). Group 255 = spare, parked below the fold.
- `src/engine/wasm.ts`: `createWasmEngine(): Promise<Engine>` via `instantiateStreaming` of `engine.wasm?url`. `src/engine/fallback.ts`: `createJsEngine(): Engine` with identical math (same RNG). `src/engine/index.ts`: `createEngine()` tries wasm, falls back to js.
- `src/engine/parity.test.ts` (vitest, node): load the .wasm bytes from disk, run both engines 300 steps incl. a transition and pointer, assert max |Δpos| < 0.05.
- Benchmark in the test log: ms/step at 60k for both.
- Verify: `npm run build:wasm`, `npm test`. Report wasm size.
