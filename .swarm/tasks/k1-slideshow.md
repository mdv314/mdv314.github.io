# k1-slideshow — restore stepped slideshow navigation with the latest tuning

The owner rejected every native-scroll variant (scrubbed hand-off, bands, seams, per-section arrival). Go back to the **slideshow**: one section on screen at a time, stepped wheel/swipe/keys, hash routing, and the dissolve → cloud → reform transition between sections.

Git (read-only for you, no mutations): `3b97dbf` (main) has the original slideshow runtime: `src/nav/*`, `src/transitions/*`, `src/main.ts`, `engine/src/lib.rs`, `src/engine/*`, `src/render/*`, `src/sample/*`, `src/pointer/*`, `src/styles/*`. Use `git show 3b97dbf:<path>` as the base for the runtime. HEAD (`8bb395c`, working tree) has the content and features to KEEP.

Own: everything except `src/content/*`, `src/illustrations/*`, `src/sections/diagrams/*` (keep those exactly as in HEAD). Rust: `export PATH="/opt/homebrew/opt/rustup/bin:$PATH"`.

## Must keep from HEAD (later rounds the old runtime lacks)
- The 10 sections in the current content files: home, equifax-sre, equifax-intern, wwt, research, resume-studio, codesnap, projects, about, contact.
- Header hierarchy: role title big, then company + dates. The SRE tiles: four headliners plus the collapsed "Also" list, as `<details>` tiles that expand. Rendering is in `src/ui/*` + `src/styles/cards.css`/`layout.css`. Each section must fit 1280×720 and 1440×900 when collapsed and work at 390×844.
- Right-side **rail** (`nav.rail`, ticks `a[data-rail-for]`, hover labels, active tick in flare, `aria-current`, ≥44px targets, hidden on phone) and the phone menu sheet.
- **Hover:** under the pointer the DOM text must disappear (CSS mask hole on `.text-layer` via `--px/--py`) and the particle copy shows and swirls toward the pointer. This was a past bug: verify it in Chromium AND WebKit with pixel checks.
- Sampler fixes in `src/sample/*`: skip hidden/closed-details/clipped content, and resample on tile toggle without replaying the transition.
- Wheel/swipe must yield to a scrollable open tile.

## Transition tuning (owner-approved, apply exactly; Rust and JS identical, parity test)
- Cloud phase 0.40 s, cloud spread σ = 170 px (×1.7 horizontal, ×0.85 vertical). No outward release kick.
- Exponential non-overshooting reform: CLOUD_RATE 4.5, REFORM_RATE 8, reform ends at 1.40 s with zero velocity into the idle spring. No bounce.
- DOM solidify 1.35 s → 1.55 s (start 1.35, duration 0.2). Navigation cooldown 1550 ms.
- Keep an overshoot test (≥99% of particles overshoot < 1.5 px, distance monotone during reform).

## Verify
- `npm run build && npm test` green.
- Playwright Chromium + WebKit at 1280×720 and 390×844:
  - step through all 10 sections by wheel, keys, rail click and swipe (phone)
  - frames at ~0.2 s / 0.8 s / 1.6 s of the Home→Equifax SRE transition
  - hover-hole pixel check
  - expand a tile
  - the no-JS stacked page
  - no console errors
- Save frames to `.swarm/shots/k1/` and LOOK at them.
- Stop servers. Write `.swarm/status/k1-slideshow.md`.
