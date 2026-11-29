STATUS: done

## Files changed
- `index.html`: Added `<script type="module" src="/src/ui/menu.ts"></script>` to wire the phone navigation sheet without modifying `src/main.ts`.
- `src/ui/render.ts`:
  - Changed `.work-index` and `.sec-links` wrapper `data-group` from `"4"` to `"7"` (r2 #8) so link lists get their own group-7 particle copy during dissolves.
  - Added `.topbar-menu-btn` (`menu`) and `#mobile-nav-sheet` dialog containing `work`, `about`, `contact`, and the full list of 21 sections with active-section indicators (r1 #6).
  - Updated the status line text to `SRE · St. Louis` with a TypeScript `// TODO(owner)` comment for owner confirmation (r1 #5).
- `src/ui/menu.ts`: Implemented phone menu button and `#mobile-nav-sheet` controller (open/close, Escape handling, Shift+Tab/Tab focus trap, `inert`/`aria-hidden` background while open, focus restoration to `.topbar-menu-btn`, active-section sync via `MutationObserver`/`hashchange`/`popstate`, and automatic close when resizing to desktop ≥ 700 px).
- `src/ui/render.test.ts`: Updated assertions for `data-group="7"` on `.work-index` and `.sec-links`, `SRE · St. Louis` status line, `.topbar-menu-btn`, and `#mobile-nav-sheet`.
- `src/styles/layout.css`:
  - Added `.topbar-brand[aria-current='page']::after` / `.is-active::after` 2 px `--flare` underline to match nav links on `#home` (r1 #6).
  - Added `.topbar-menu-btn` and `.nav-sheet` styles; on `html.js` at `< 700 px`, swapped `.topbar-nav` for `.topbar-menu-btn`.
  - Tuned desktop `.sec` grid (`1.28fr` / `0.92fr`), fluid `clamp()` vertical padding/spacing, `clamp(56px, min(5.4vw, 7.8svh), 80px)` headline scaling down to 56 px at 720 px height, tighter subtitle/action spacing, and compact `.work-index` links (`min-height: 44px`).
  - Tuned phone (`< 700 px`) layout to `28svh` top diagram band, `52px` headline, horizontal scroll-snap `.work-list` pills, and kept `.pill` visible above the fold (r1 #1, #6).
- `src/styles/cards.css`:
  - Switched desktop `.card` to compact horizontal layout with `clamp(64px, 7.5svh, 72px)` (3:2) illustration on the left and stat + label + text on the right in a 2×2 grid (`cards--grid`), plus tighter `cards--compact` styling for `#more-projects` (r1 #1).
  - Converted `html.js` `< 700 px` `.cards` into a horizontal scroll-snap row (`82vw` per card, peeking the next) so every section fits vertically with `.pill` in the first view (r1 #1).
  - Changed `.card-illus svg .flare` resting stroke/color to `--ink-2` and applied `--flare` only on `.card:hover` and `.card:focus-within` (r1 #7).

## How verified
- `npx tsc --noEmit`: passed with 0 errors.
- `npm test`: passed (5 test files, 34 tests passed).
- `npm run build`: passed (`dist/assets/index-BZab7nLn.js` 41.71 kB gzipped, `dist/assets/index-CkFZX96u.css` 3.08 kB gzipped, `dist/assets/engine-D0eaivKV.wasm` 2.89 kB gzipped).
- Playwright Chromium verification against `vite` dev server (killed cleanly afterward) across all 21 sections at `1440×900`, `1280×720`, and `390×844` (64 screenshots saved in `.swarm/shots/f2/`, including `390x844-menu-open.png`):
  - Asserted `secCopy.scrollHeight <= secCopy.clientHeight` and `sec.scrollHeight <= sec.clientHeight` for all 21 sections × 3 viewports (63/63 passed, 0 overflow).
  - Asserted `.pill` bounding box lies completely within `[0, viewportHeight]` for all 21 sections × 3 viewports (63/63 passed).
  - Verified `#home` `.topbar-brand[aria-current="page"]` renders a 2 px `rgb(255, 90, 31)` underline (`::after`).
  - Verified `#sre-platform` `.card-illus svg .flare` computed stroke is `rgb(143, 163, 220)` (`--ink-2`) at rest and `rgb(255, 90, 31)` (`--flare`) on `:hover`.
  - Verified at `390×844` that `.topbar-menu-btn` is visible while `.topbar-nav` is hidden, clicking it opens `#mobile-nav-sheet`, `Shift+Tab` stays trapped inside the sheet, and `Escape` closes it and restores focus to `.topbar-menu-btn`.

## Known gaps
- None for UI/layout scope. Owner confirmation still needed on status line text (`SRE · St. Louis`).

## Requests to others
- None (no edits needed outside owned files; `src/ui/menu.ts` is loaded directly from `index.html` and exports `initMobileMenu()` if `src/main.ts` later prefers importing it).
