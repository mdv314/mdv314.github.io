STATUS: done

## Files changed
- `src/content/index.ts` — Reordered and assembled the 10-section structure: `home`, `equifax-sre`, `equifax-intern`, `wwt`, `research`, `resume-studio`, `codesnap`, `projects`, `about`, `contact`.
- `src/content/core.ts` — Removed the old `work` index section; chained `home` button to `#equifax-sre` and `contact` button to `#home` (keeping `label: 'Copy email'` so `nav` continues intercepting clicks on `#contact [data-group="5"]` / `[data-action="copy-email"]`).
- `src/content/sre-a.ts` — Consolidated Equifax SRE into one section (`equifax-sre`, headline `"Quiet clusters at scale."`, button → `#equifax-intern`) with 6 expandable tiles (`GovCloud from zero`, `Upgrades nobody noticed`, `Barnacle`, `Tools for the agents`, `Watching and saving`, `Paved roads`), each with `title`, `stat`, `statLabel`, ≤ 90-char `text`, reused illustrations, and `details` covering all 19 Equifax SRE bullets from `docs/resume-source.md` exactly once.
- `src/content/sre-b.ts` — Cleared to `export const sections: Section[] = []` since all 6 Equifax SRE tiles now live in `equifax-sre`.
- `src/content/early.ts` — Renamed `sre-intern` → `equifax-intern` (button → `#wwt`), updated `research` button → `#resume-studio`, tightened card copy across `equifax-intern`, `wwt`, `research`, and `about`.
- `src/content/projects.ts` — Kept tightened `resume-studio` (button → `#codesnap`) and `codesnap` (button → `#projects`); grouped `Connect`, `A.R.I.A.`, `Foodsafe`, `Shadow Scrim`, `Claritas Learning`, and `Smaller builds` (8 builds) into one `projects` section with 6 tiles (`text` ≤ 90 chars, `details`, `TODO(owner)` null links, button → `#about`).
- `src/illustrations/projects.ts` — Added `'projects/smaller-builds'` inline SVG (`viewBox="0 0 120 80"`, single `.flare` accent).
- `src/sections/diagrams/core.ts` — Removed unused `work` diagram (`drawWorkConstellation`).
- `src/sections/diagrams/sre-a.ts` — Added `'equifax-sre'` diagram merging the walled GovCloud VPC perimeter with an interconnected service-mesh graph.
- `src/sections/diagrams/early.ts` — Renamed `'sre-intern'` diagram key to `'equifax-intern'`.
- `src/sections/diagrams/projects.ts` — Replaced `'more-projects'` with `'projects'` 3×3 project icon grid.
- `src/content/content.test.ts` — Added Vitest verification for the 10 section IDs, sequential button chaining (`contact` → `#home`), `navGroup` values, all 19 Equifax SRE bullets covered once, all 6 `projects` tiles + 8 smaller builds, tile text ≤ 90 chars, and illustration/diagram contract compliance.

## How verified
- `npx tsc --noEmit`: passed (0 errors).
- `npx vitest run src/content/content.test.ts`: passed (1 file, 4/4 tests passed, including programmatic assertion that all 19 Equifax SRE bullets appear once across the 6 `equifax-sre` tiles).
- `export PATH="/opt/homebrew/opt/rustup/bin:$PATH" && npm run build`: passed (`build:wasm`, `tsc --noEmit`, `vite build` exited 0).
- `npm test`: 5 of 6 test files passed (36/38 tests passed); the 2 failures are in `src/ui/render.test.ts` (owned by `g2-ui`), which still asserts the old 21 section IDs and `.work-index`.

## Known gaps
- `contact` button uses `label: 'Copy email'` with `href: '#home'` to satisfy both sequential button chaining (`contact` → `#home`) and `data-action="copy-email"` click interception when JS is enabled.
- Missing GitHub, Devpost, and Resume PDF URLs remain `null` with `TODO(owner)` comments per `docs/resume-source.md`.

## Requests to others
- **To `g2-ui`**: Please update `src/ui/render.test.ts` (not edited here per file ownership rules) to assert the 10 new section IDs (`home`, `equifax-sre`, `equifax-intern`, `wwt`, `research`, `resume-studio`, `codesnap`, `projects`, `about`, `contact`) and remove the `.work-index` assertion.
