STATUS: done

# j4-arrive

Native scroll now runs an independent, time-based arrival for each section, including Home on initial load. The trigger is 25% of the section or 200 visible CSS pixels, whichever is smaller. The cloud expands through 0.40 s, converges exponentially without overshoot by 1.40 s, and hands off to solid DOM from 1.35 to 1.55 s. A 280 ms fade and mild scatter re-arm fully departed sections. Re-entry during that fade resumes from the current particle positions.

The field uses cached page-coordinate targets and divides the 60,000 desktop or 25,000 phone budget across ranges for sections in or near the viewport. Tile updates resample formed sections without replaying them. The scroll bands, seam particles, and scroll-indexed column paths were removed. The existing section gaps, native anchors, rail, phone menu, pointer magnet, reduced-motion mode, and no-JS page remain available.

## Files changed

- `src/main.ts`, `src/transitions/index.ts`, and `src/styles/mask.css` for the lifecycle, sampling and particle budget, and DOM crossfade.
- `engine/src/lib.rs`, `src/engine/{fallback,wasm,types,motion}.ts` for fixed particle ranges and matching scalar, SIMD, and JS motion. Replaced `src/engine/scroll.ts` with `src/engine/motion.ts` and regenerated the gitignored WASM.
- `src/render/{index,shaders}.ts` and `src/types.ts` for per-section rendering and removal of seam groups and masks.
- `src/transitions/transitions.test.ts`, `src/engine/parity.test.ts`, and `src/render/render.test.ts`.
- 24 screenshots in `.swarm/shots/j4/`.

## Verification

- `npm run build`, `npm test` (33 tests), `npx tsc --noEmit`, and `git diff --check` passed.
- Playwright passed on Chromium and WebKit at 1280×720 and 390×844. Checked initial Home arrival, all sections down and back up, fast flicks, a quick reversal after leaving, native anchors and rail state, the desktop pointer mask, the phone menu, reduced motion, and no-JS reading. No console or page errors.
- Inspected the Intern frames around 0.2, 0.7, and 1.6 s plus the two-section rest, leave, and fast-flick captures in all four configurations. The gap was clear at rest and the captured departures and flicks showed no ghost text.
- Playwright intercepted requests for the build assets. The browsers exited and no dev server was left running.

## Known gaps

Browser captures use fallback fonts and Chromium SwiftShader. Physical-device performance and rendering with downloaded fonts were outside verification.

## Requests

None.
