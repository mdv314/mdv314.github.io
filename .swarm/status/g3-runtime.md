STATUS: done

## Files changed

- `src/main.ts` and `src/styles/mask.css` activate the standard and prefixed pointer mask after render targets are ready. Route changes cancel pending scroll and tile work, so a stale scroll callback cannot suspend the new section’s mask. Active tile toggles invalidate and resample targets after 80 ms.
- `src/nav/index.ts` keeps one rail tick current through hash, click, and history navigation. Wheel and swipe stepping yield inside scrollable open tiles, including at their scroll limits. Routes are derived from the current section markup.
- `src/transitions/index.ts` and `src/transitions/transitions.test.ts` set the nominal dissolve to 1.2 s with a 1.4 s cap and share that cap with the navigation cooldown.
- `engine/src/lib.rs`, `src/engine/fallback.ts`, and the regenerated `src/engine/engine.wasm` use matching 0.3 s cloud, 0–0.2 s delay, and 0.3 s stiffness ramp. A 4 px blend at the magnet eye prevents tiny rounding differences from abruptly flipping the radial force and breaking parity.

## Verification

- `npm run build:wasm`, `npx tsc --noEmit`, and `npm run build` passed. All 39 Vitest tests passed. The 300-step engine parity test measured a maximum position difference of 0.001373 px against a 0.05 px limit.
- Playwright at 1280×720 with the canvas hidden compared pre-hover and hover screenshots. Inside 50 px, all 1,372 sampled headline pixels in Chromium and 1,348 in WebKit became ground color. Beyond 92 px, all 2,207 sampled pixels in Chromium and 2,168 in WebKit retained their original color. Moving away restored the baseline screenshot in both.
- Both browsers verified rail click and Back state, open and close tile target uploads, wheel and swipe protection in an overflowing tile, and ordinary wheel stepping outside the tile. Observed dissolve duration was 1.39 s in Chromium and 1.42 s in WebKit, including frame scheduling. The Vite server was stopped.

## Known gaps

- The inherited checkout already passed the initial headline screenshot check in both browsers. The original failure was unavailable here, so its exact cause could not be reproduced. The runtime now uses one CSS activation class and cancels stale scroll suspension on all route changes.
- Safari was covered by Playwright WebKit on macOS. Physical mobile-device performance was outside this verification.

## Requests

None.
