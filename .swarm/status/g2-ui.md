STATUS: done

## Files changed

- Retained and verified the existing tile and rail implementation in `src/ui/render.ts`, `src/ui/tiles.ts`, `src/ui/menu.ts`, `src/ui/render.test.ts`, `src/styles/cards.css`, `src/styles/layout.css`, and `index.html`.
- Finished the rail in `src/ui/render.ts` and `src/styles/layout.css`. Rail ticks have accessible names before their labels appear, the keyboard focus ring fits within the right edge, and native section anchors clear the sticky header.
- Refreshed 33 screenshots in `.swarm/shots/g2/`.

## Verification

- `npx tsc --noEmit` and `npm run build` passed.
- Chromium Playwright passed all ten assigned sections at 1440×900, 1280×720, and 390×844. Checked collapsed section and copy overflow, first-view pill visibility, desktop rail visibility and 44px targets, diagram clearance, and the hidden mobile rail.
- Checked both six-tile 3×2 grids, desktop expansion and sibling closure, phone expansion, rail label reveal on hover and keyboard focus, and native details and anchor navigation with JavaScript disabled. Stopped the verification server on port 4177.
- All four UI tests passed. The full suite passed 38 of 39 tests. The WASM/JavaScript engine parity test exceeded its 0.05 position-difference threshold (observed 4.0346).

## Known gaps

- The runtime currently marks the selected rail link with `aria-current="page"`. Rail styling supports both `page` and `true`.

## Requests

- g3-runtime owns the engine parity failure and should use `aria-current="true"` on the selected rail tick to match the DOM contract.
