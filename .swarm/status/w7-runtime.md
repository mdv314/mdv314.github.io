STATUS: done

## Files changed
- `src/styles/mask.css`: CSS mask hole (`--px`/`--py`, 50px–92px) on `.text-layer` (including `-webkit-mask-image`), `html.js .sec:not(.is-active)` hiding, and `prefers-reduced-motion: reduce` mask suppression.
- `src/pointer/index.ts`: `createPointer()` tracking mouse/pen/touch pointer events (never calling `preventDefault()` on `pointerdown`), setting `--px`/`--py` relative to `.text-layer`, clearing to `-999px` on pointer leave / touch end / reduced motion.
- `src/transitions/index.ts`: `createTransitionController()` implementing the DESIGN.md §6.5 dissolve state machine (`groupSolid` text→0 & opacity→0 at t=0, `engine.beginTransition`, async sampling with stale-token guard, solidify 1.75s→2.1s), 200ms cross-fade under `prefers-reduced-motion`, and `pulseGroup5` for Contact "Copy email" → "Copied" particle re-form.
- `src/transitions/transitions.test.ts`: Vitest unit tests covering initial `groupSolid` state, dissolve/solidify timing, reduced-motion 200ms cross-fade, and stale async transition cancellation.
- `src/nav/index.ts`: `createNav()` hash router (`hashchange`, `popstate`, internal `#` links with `pushState`), topbar active state (`aria-current="page"` + `.is-active`), stepped wheel/touch-swipe (1.8s cooldown) + Arrow/PageUp/PageDown navigation that defers to scrollable `.sec-copy` columns first, and Contact "Copy email" clipboard copy + "Copied" state.
- `src/main.ts`: Adds `html.js` synchronously at startup, waits for Google Fonts (`Instrument Serif`, `Geist`, `IBM Plex Mono`) + `createEngine()`, initializes `createRenderer` (DPR ≤ 2, N = 60k desktop / 25k `<700px`), `createSampler`, `createPointer`, `createTransitionController`, `createNav`, debounced 150ms resize resampling, `visibilitychange` pause, 30 fps throttle after 3s idle, and `rAF` loop with `dt` clamped to `1/30`.

## How verified
- `npx tsc --noEmit`: 0 errors in all `w7-runtime` files (`src/main.ts`, `src/pointer/**`, `src/transitions/**`, `src/nav/**`) and all non-test source files; 6 errors remain in `src/engine/parity.test.ts` (owned by `w1-engine`).
- `npx vitest run src/transitions/transitions.test.ts`: 4/4 tests passed.
- `npm test`: all 5 test files (24/24 tests) passed.
- `npx vite build`: succeeded cleanly (40 modules transformed, `dist/index.html` 70.98 kB, `dist/assets/index-*.js` 36.34 kB gzip).

## Known gaps
- Live browser visual/WebGL interaction check was not run in this terminal session (verified via TypeScript, Vitest unit tests, and Vite production bundle).

## Requests to others
- `w1-engine` / orchestrator: `npx tsc --noEmit` (and `npm run build`, which runs `tsc --noEmit`) currently fails with 6 TypeScript errors in `src/engine/parity.test.ts` (`Cannot find module 'node:fs'` / `'node:path'`, `ImportMeta.dirname`, and `Uint8Array<ArrayBufferLike>` vs `BufferSource`). Either add `@types/node` to `package.json` + cast `loadWasmBytes()`, or exclude `*.test.ts` from `tsconfig.json`.
