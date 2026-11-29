# w8-integrate — make it all work together
Wave 2 workers built modules in parallel; read every `.swarm/status/*.md` (especially "Requests" and "Known gaps"). You now own ALL of `src/**`, `index.html`, `vite.config.ts`, `package.json` for integration fixes only (no rewrites of working modules).
1. Remove local stubs that duplicate real modules; fix signature mismatches against `src/types.ts`; satisfy every request in status files.
2. `npm run build` and `npm test` green. `npx tsc --noEmit` clean.
3. Run `npm run dev` in the background, load the page with a headless browser (`npx playwright` is fine to add as devDependency; install chromium with `npx playwright install chromium`) at 1440×900 and 390×844. Fix all console errors. Save screenshots to `.swarm/shots/` (home, sre-govcloud, codesnap, contact; desktop + phone; and `?debug=sample` on home) and confirm visually: particles visible, diagram drawn, DOM text crisp, no particles on top of settled text, sections switch on hash change.
4. Check with JS disabled (playwright `javaScriptEnabled:false`) that all content is readable.
5. Stop the dev server. Write status with what you fixed and screenshots list.
