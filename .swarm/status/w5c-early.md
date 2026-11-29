STATUS: done

## Files changed
- `src/content/early.ts` — Exported `sections: Section[]` for `sre-intern`, `wwt`, `research`, and `about` using only facts from `docs/resume-source.md` and `DESIGN.md`.
- `src/illustrations/early.ts` — Exported `illustrations: Record<string, IllustrationFn>` with 15 original 120×80 `currentColor` inline SVG line-art illustrations (`early/<card-id>`), each using `stroke-width="1.8"` and `class="flare"` on at most 1 accent element.
- `src/sections/diagrams/early.ts` — Exported `diagrams: Record<string, DiagramFn>` for `'sre-intern'` (four golden-signals gauges), `'wwt'` (documents → vector space → framework controls), `'research'` (Burgers' equation shock-wave curve family + graph mesh), and `'about'` (candlestick chart with moving-average line), drawing strictly with the current `fillStyle`/`strokeStyle` inside `box`.

## How I verified
- Ran `npx tsc --noEmit` — exited with code 0, no errors.
- Ran `npm run build` — exited with code 0 (`build:wasm`, `tsc --noEmit`, and `vite build` all succeeded).
- Ran a Node verification check (`node --experimental-strip-types`) confirming:
  - All 4 sections (`sre-intern`, `wwt`, `research`, `about`) match their diagram keys and have headlines ≤ 5 words.
  - All 15 cards map to existing `early/<card-id>` SVG functions with `viewBox="0 0 120 80"`, `stroke="currentColor"`, and ≤ 1 `class="flare"` element.
  - All 4 diagram functions render within `box` bounds (`450×450` and `260×200`) without setting `fillStyle` or `strokeStyle`.

## Known gaps
- None in the `early` domain trio; the files await registration in `src/content/index.ts`, `src/illustrations/index.ts`, and `src/sections/diagrams/index.ts` by the UI aggregator worker.

## Requests to others
- UI / aggregator worker: import and include `sections` from `./early`, `illustrations` from `./early`, and `diagrams` from `./early` in the respective index registries in section order (`sre-intern` → `wwt` → `research` → `#codesnap`, and `about` → `#contact`).
