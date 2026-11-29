# f2-ui — fix round (layout + styles)
Read `.swarm/reviews/r1.md` and `r2.md`. Own: `src/ui/**`, `src/styles/**`, `index.html`, `vite.config.ts`. A parallel worker (f3-content) is shortening card text to ≤ ~170 chars each, so design for that.
Fix:
- r1 #1 (most important): every section must fit its viewport with no inner scrolling at 1280×720 and up, and the pill button must be visible in the first view at 390×844. Desktop: compact cards — illustration 64–72 px on the left, stat + label + text on the right; 2×2 grid; tighter subtitle spacing; scale headline with `clamp()` down to 56 px for short viewports. Phone (<700 px): diagram band ~28svh at top, headline 52 px as specified (r1 #6), then cards in a horizontal scroll-snap row (one card ≈ 82vw, peeking the next), then the pill. Keep the text column overflow as a last resort only.
- r1 #6: phone top bar = name + `menu` button opening a full-screen nav sheet (work, about, contact, list of sections), Esc and close button, focus trap, focus returns to opener.
- r1 #7: illustration `.flare` accents in `--ink-2` at rest; flare only on card `:hover`/`:focus-within`.
- r2 #8: give work-index links and section `links` a `data-group="7"` wrapper (or the right group) so they get a particle copy during dissolves.
- r1 #5: keep the `● on call` line but change text to `● SRE · St. Louis` (owner to confirm) — TODO(owner) comment.
Verify with Playwright screenshots of every section at 1440×900, 1280×720, 390×844 (save in `.swarm/shots/f2/`) and assert programmatically that no `.sec` content element has scrollHeight > clientHeight and the pill is within the viewport. Kill the dev server.
