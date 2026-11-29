STATUS: done

## Files changed

- `src/sample/visibility.ts` tracks ancestor visibility, closed disclosures, and overflow clipping per sampling pass.
- `src/sample/text.ts` applies those checks to text, pill outlines, and SVGs. It rechecks SVG visibility and geometry after image decoding and draws pill borders only when the DOM has one.
- `src/sample/index.ts` applies visibility and clipping to diagram slots.
- `src/sample/sample.test.ts` covers closed and reopened details, first-summary selection, hidden content, and ancestor clipping.
- `.swarm/shots/i1/` contains Home → Equifax SRE transition frames and an opened-tile sampler overlay.

## Verification

- Passed `npx tsc --noEmit`, `npm run build`, `npm test` (41 tests), and `git diff --check -- src/sample`.
- In Playwright Chromium at 1280×720, collapsed tile and Also details contributed zero targets. Both contributed targets when opened. The browser check also confirmed hidden content contributed zero targets and partially clipped text contributed targets only inside the clip.
- The live site updated the sampler overlay over a tile's detail text after clicking its summary. The 650 ms transition capture shows the summary content reforming without overlapping detail text.
- On a fresh Equifax SRE load, the settled Next pill and its surrounding margin matched pixel-for-pixel with the particle canvas visible and hidden. The earlier dashes did not reproduce.
- Closed Chromium and stopped the verification server on port 5188.

## Known gaps

- Browser verification used Chromium.

## Requests

- None.
