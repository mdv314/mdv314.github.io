STATUS: done

## Files changed
- `src/content/projects.ts` — Exported `sections: Section[]` covering all 8 project sections in order (`codesnap`, `connect`, `aria`, `foodsafe`, `shadow-scrim`, `resume-studio`, `claritas`, `more-projects`), chained via `button.href` ending at `#about`, with `links` (`href: null`, `TODO(owner)`) and 24 `BulletCard` entries strictly sourced from `docs/resume-source.md`.
- `src/illustrations/projects.ts` — Exported `illustrations: Record<string, IllustrationFn>` with 24 original 120×80 SVG line-art illustrations (`stroke="currentColor"`, `fill="none"`, `stroke-width="1.8"`, `class="flare"` on at most 1 element per SVG), keyed as `projects/<card-id>`.
- `src/sections/diagrams/projects.ts` — Exported `diagrams: Record<string, DiagramFn>` with 8 bold particle-friendly Canvas 2D diagrams (`codesnap`, `connect`, `aria`, `foodsafe`, `shadow-scrim`, `resume-studio`, `claritas`, `more-projects`) drawing solely with the active `strokeStyle`/`fillStyle` within `box`.

## How verified
- Ran `npx tsc --noEmit` — passed with 0 errors.
- Ran `export PATH="/opt/homebrew/opt/rustup/bin:$PATH" && npm run build` (`build:wasm`, `tsc --noEmit`, `vite build`) — passed with 0 errors.
- Executed a verification script against the three files confirming:
  - Exact section ID order and `button.href` chaining (`#connect` → … → `#more-projects` → `#about`).
  - All 8 `diagram` keys and all 24 `projects/*` illustration keys resolve.
  - All 24 SVGs include `viewBox="0 0 120 80"`, `stroke="currentColor"`, `fill="none"`, and ≤ 1 `class="flare"` element.
  - All 8 diagram functions execute with finite coordinates inside `box` and never assign `strokeStyle` or `fillStyle`.

## Known gaps
- `links` entries for `Devpost` and `GitHub` across `codesnap`, `connect`, `aria`, `foodsafe`, `shadow-scrim`, `resume-studio`, and `claritas` use `href: null` (`TODO(owner)`), as project URLs are not yet in `docs/resume-source.md`.

## Requests to others
- `ui` worker: please aggregate `sections`, `illustrations`, and `diagrams` from `src/content/projects.ts`, `src/illustrations/projects.ts`, and `src/sections/diagrams/projects.ts` in `src/content/index.ts`, `src/illustrations/index.ts`, and `src/sections/diagrams/index.ts` (note: `src/main.ts` does not yet import those registries, so `vite build` currently bundles only `src/main.ts` until `ui` wires them).
