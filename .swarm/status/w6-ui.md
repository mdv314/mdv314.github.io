STATUS: done

## Files changed
- `index.html`: replaced `#app` mount div with `<canvas id="field" aria-hidden="true"></canvas>` and `<!--SITE-->` prerender placeholder while keeping the scaffold `<head>` intact.
- `vite.config.ts`: registered `prerenderPlugin()`.
- `src/ui/render.ts`: implemented `renderSite(sections, illustrations)` producing `.topbar`, `main.text-layer`, `.sec` sections (first section `.is-active`, `h1` on `#home`, `h2` on other sections, `[data-group]` attributes `0`–`5` and `7`, `.diagram-slot` with `.sr-only` `diagramAlt`, two-column `.work-index` for `#work`, `data-action="copy-email"` on `#contact` button, disabled placeholder spans for `href: null` links), and `.status-line` (`● on call`).
- `src/ui/prerender-plugin.ts`: Vite plugin replacing `<!--SITE-->` with `renderSite(...)` in dev (`ssrLoadModule`) and build, and injecting `/src/styles/layout.css` and `/src/styles/cards.css` links.
- `src/ui/render.test.ts`: Vitest unit tests verifying section ordering, `owner.email` preservation, absence of `TODO` in rendered copy, DOM contract attributes, and resolution of all 58 card illustrations and all 21 section diagrams.
- `src/styles/layout.css`: desktop 2-column grid + phone `<700px` top-diagram/bottom-text layout, fixed top bar with `--ink` + 2px `--flare` underline active state, 54px 2.5px `--ink` pill button, `.work-index` two-list layout, internal `.sec-copy` overflow scroll, `html.js` vs no-JS (`html:not(.js)`) visibility rules, `>=44px` touch targets, `prefers-reduced-motion` support, and `.status-line`.
- `src/styles/cards.css`: card grid (`.cards--grid` 2-col on desktop when `>=3` cards, `.cards--compact` for `more-projects`), `--panel` + `--rule` styling, 120×80 illustration container, 40px Instrument Serif italic stat callout, and 16px `--ink-2` card text.
- `src/content/core.ts`: `home`, `work` (Experience & Projects link lists), and `contact` sections per `DESIGN.md` §8 and `docs/resume-source.md` (using `href: null` with `/* TODO(owner) */` comments for GitHub and Resume PDF).
- `src/illustrations/core.ts`: core illustrations map (`{}`).
- `src/sections/diagrams/core.ts`: particle-ready `DiagramFn` drawings for `home` (service cluster), `work` (constellation of nodes), and `contact` (`@` inside two concentric rings).
- `src/content/index.ts`, `src/illustrations/index.ts`, `src/sections/diagrams/index.ts`: aggregators importing all 5 domains (`core`, `sre-a`, `sre-b`, `early`, `projects`) in the required section order (`home`, `work`, `sre-a`, `sre-b`, `early` experience, `projects`, `early` `about`, `contact`) and preserving `owner` in `src/content/index.ts`. (Initially created a minimal stub for `src/sections/diagrams/projects.ts` before `w5d-projects` wrote the full file.)

## How verified
- `npx vitest run src/ui/render.test.ts`: 1 test file, 3/3 tests passed (verified all 21 section IDs/order, all 58 card illustrations, and all 21 section diagrams).
- `npx vite build`: passed (`dist/index.html` 70.98 kB, `dist/assets/index-CeWhLTD3.css` 7.31 kB, `dist/assets/index-BecxHuZx.js` 0.71 kB); inspected `dist/index.html` to confirm `<!--SITE-->` replaced, `TODO` absent, all 21 sections present, `0` empty `.card-illus` containers, and stylesheets bundled.
- `npx tsc --noEmit`: 0 errors in any `w6-ui` or domain/aggregator files (exited 2 due to 3 pre-existing errors in `w3-sample`'s `src/sample/text.ts:338-342`).
- `npm test`: `src/ui/render.test.ts` passed (3/3); `src/render/render.test.ts` (owned by `w2-render`) had 4 failures (`window is not defined` in node test environment).

## Known gaps
- `npx tsc --noEmit` currently fails in `src/sample/text.ts` (owned by `w3-sample`), and `src/render/render.test.ts` (owned by `w2-render`) fails in Vitest's node environment.
- Live browser visual inspection of dev-server SSR reload (`http://localhost:5179/`) was blocked in the sandbox (`curl` loopback blocked); production `vite build` output in `dist/index.html` was verified directly.

## Requests to others
- `w3-sample`: fix the 3 TypeScript errors (`Property 'fillText'/'measureText' does not exist on type 'never'`) in `src/sample/text.ts` lines 338–342 so `npx tsc --noEmit` and `npm run build` pass cleanly.
- `w7-runtime`: `prerenderPlugin` already injects `/src/styles/layout.css` and `/src/styles/cards.css` into `index.html`, and `#contact`'s Copy email pill (`a.pill[data-action="copy-email"]`) is rendered with `href="mailto:maanavdamaraju@gmail.com"`.
- `w2-render`: `src/render/render.test.ts` references `window.devicePixelRatio` under Vitest's default `node` environment (`window is not defined`).
