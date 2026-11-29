STATUS: done

## Files changed
- `engine/src/lib.rs`: `#![no_std]` Rust WASM particle engine (`MAX = 120000`) with zero-initialized static SoA buffers in `.bss`, xorshift32 RNG, `core::arch::wasm32` `simd128` hot loop (plus scalar path that compiles cleanly without `+simd128`), packed `[x, y, speed, distToTarget]` render buffer, magnet eye/pull/swirl (`DESIGN.md` §6.3–6.4), and dissolve state machine (`DESIGN.md` §6.5, group `255` spare handling).
- `src/engine/engine.wasm`: Compiled SIMD128 WASM binary (`4,964` bytes / `4.96 kB`, `2.71 kB` gzipped).
- `src/engine/wasm.ts`: `createWasmEngine()` using `WebAssembly.instantiateStreaming` on `engine.wasm?url` (with `ArrayBuffer` fallback and optional bytes parameter for Node tests).
- `src/engine/fallback.ts`: `createJsEngine()` pure JS fallback with matching math, dissolve phases, and xorshift32 RNG.
- `src/engine/index.ts`: `createEngine()` (tries WASM, falls back to JS) plus `createWasmEngine` / `createJsEngine` re-exports.
- `src/engine/parity.test.ts`: Vitest parity, physics, and 60k benchmark suite.

## How verified
- `cargo check --manifest-path engine/Cargo.toml --target wasm32-unknown-unknown`: passed (scalar path compiles without warnings).
- `npm run build`: passed (`npm run build:wasm && tsc --noEmit && vite build`, `dist/assets/engine-Dq-MGP3V.wasm` `4.96 kB` / `2.71 kB` gzip).
- `npm test -- src/engine/parity.test.ts`: 3/3 tests passed:
  - 300-step parity (`N = 10,003` including transition + sweeping pointer + spare group `255`): `max |Δpos| = 2.563e-3` (< `0.05`), `max |Δspeed| = 8.789e-3`, `max |Δdist| = 1.804e-3`.
  - Magnet eye, pull/swirl, cloud dissolve, and spare group `255` checks passed.
  - 60k benchmark: `WASM: 0.092 ms/step | JS: 0.360 ms/step | speedup: 3.91x`.

## Known gaps
- None.

## Requests to others
- None.
