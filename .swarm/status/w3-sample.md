STATUS: done

## Files changed
- `src/sample/index.ts` — Exported `sampleSection(sectionEl, diagram, n, viewport): Promise<Targets>` and `createSampler()` (`get(sectionId, sectionEl, diagram, n, viewport)`, `invalidate(sectionId?)`), plus re-exports for `allocateTargets`, `computeGroupWeights`, `drawDebugOverlay`, `clearDebugOverlay`, and `isDebugSampleEnabled`. Awaits `document.fonts.ready` and async SVG decodes before running an atomic synchronous offscreen 2D canvas pass and `getImageData` extraction.
- `src/sample/text.ts` — Implemented DOM text/button/SVG rasterizer for `[data-group]` elements (`3, 4, 5, 7`): walks text nodes, measures per-word `Range.getClientRects()` (with code-point fallback for multi-rect wrapped words), computes baseline from `measureText('Hg')` `fontBoundingBoxAscent`/`fontBoundingBoxDescent` vs line box `rect`, preserves computed font and `letterSpacing`, respects scroll-container clipping, strokes `a.pill` rounded outlines (`2.5px` default), and serializes/decodes/tints inline `<svg>` card illustrations with an image cache.
- `src/sample/allocate.ts` — Implemented `allocateTargets` and `computeGroupWeights`: decodes `rgb((g+1)*20, 0, 0)` red-channel pixels via `Uint32Array` fast path (with endianness/stride guard), enforces minimum shares via water-filling (subtitle ≥16%, button ≥12%, cards ≥10% when present), samples without replacement (wrapping cleanly if min share exceeds pixel count), parks leftover particles as group `255` at `(random x, viewport.h + 40)`, and Fisher-Yates shuffles all `n` particle indices.
- `src/sample/debug.ts` — Implemented `drawDebugOverlay`, `clearDebugOverlay`, and `isDebugSampleEnabled` rendering target points (colour-coded by group, skipping group `255`) onto a 50%-opacity fixed `#sample-debug-overlay` 2D canvas toggled by `?debug=sample`.
- `src/sample/sample.test.ts` — Added 9 Vitest unit tests covering group weight water-filling, red-channel decoding, minimum shares, spare particle parking, assignment shuffling, 60k-particle `1440×900` allocation performance, `createSampler()` caching/invalidation, and mocked DOM/Canvas text + pill + debug overlay behaviour.

## How verified
- `npx tsc --noEmit` reported 0 errors in `src/sample/**` (6 pre-existing errors exist in `src/engine/parity.test.ts` outside our ownership).
- `npx vitest run src/sample/sample.test.ts` passed all 9 tests (including 60k-particle `1440×900` `allocateTargets` running in 10 ms).
- `npx vite build` succeeded (`dist/` bundled cleanly in 273 ms).

## Known gaps
- Live browser visual verification against real Google Fonts (`Instrument Serif`, `Geist`, `IBM Plex Mono`) and `?debug=sample` overlay was not run in a browser session; DOM text/SVG rasterization was tested in Node via mocked DOM/Canvas primitives.

## Requests to others
- For `w7-runtime`: `createSampler().get` signature is `get(sectionId, sectionEl, diagram, n, viewport): Promise<Targets>` and automatically triggers `drawDebugOverlay` when `?debug=sample` is in the URL.
- For `w1-engine`: `npx tsc --noEmit` currently flags `node:fs`/`node:path`/`import.meta.dirname` and `BufferSource` in `src/engine/parity.test.ts`.
