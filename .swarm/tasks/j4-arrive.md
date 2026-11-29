# j4-arrive — normal scroll, each section plays the particle reform on arrival

Owner rejected the scroll-scrubbed versions (band flow, then seams: "the particle lines between the sections look ugly"). Chosen direction: **reform on arrival**. Context: `.swarm/status/j1-scroll.md`, `j2-tight.md`, `j3-seams.md` describe what exists now. The owner liked the original time-based reform: brief disperse into a cloud, then particles condense straight into the text with no bounce, then the DOM goes solid. Tuned timing they approved: cloud phase 0.40 s, reform done by 1.40 s, cloud spread σ≈170 px (×1.7 horizontal, ×0.85 vertical), DOM fades solid at 1.35–1.55 s, exponential non-overshooting approach.

Own: `engine/src/lib.rs`, `src/engine/*`, `src/render/*`, `src/sample/*`, `src/transitions/*`, `src/nav/*`, `src/pointer/*`, `src/main.ts`, `src/styles/*`, `src/types.ts`, `index.html`, tests. Don't touch content/illustrations/diagram drawing. No git mutations. Rust: `export PATH="/opt/homebrew/opt/rustup/bin:$PATH"`.

## Spec
1. **Keep:** native scrolling, stacked sections (220 px desktop / 120 px phone gaps), rail/anchors/aria-current, phone menu, pointer hole + magnet on solid text, reduced motion, no-JS.
2. **Remove completely:** seams (no particles between sections at rest, ever), the scroll-scrubbed band mask, particle columns/recycling paths and their tests. At rest the page is solid DOM text plus particle diagrams. Particles under solid text are visible only in the pointer hole, as originally.
3. **Arrival:**
   - A section plays the reform when it scrolls into view. Trigger once it is meaningfully visible, e.g. ≥ ~25% of it or ≥ 200 px in the viewport (tune).
   - The particles start in a cloud around the section's visible centre, condense into its text, cards, button and diagram with the approved timing, and then its DOM fades solid.
   - It is time-based, not scrubbed. Once started it completes even if you keep scrolling.
   - Particles live in page coordinates, so a playing section scrolls naturally with the page.
   - Several sections may be on screen at once; each one is independent.
   - Home plays on initial load.
4. **Leaving:**
   - When a section leaves the viewport, it quietly dissolves: a short particle fade/scatter, no big cloud. Its DOM goes back to unformed.
   - Re-arm it once it is fully offscreen, so it replays the next time it enters, from either direction.
   - Fast flicks past a section must not leave ghosts or stuck half-states.
   - If a section re-enters mid-dissolve, it reforms smoothly from wherever the particles are.
5. **Particle budget:** allocate particles to sections in or near the viewport (60k desktop / 25k phone total). Formed sections keep enough particles for the pointer-hole effect and diagrams. Re-sample/cache targets in page coords on resize, fonts, and tile toggle (a tile toggle in a formed section just updates targets, with no replay).
6. **Engine** (Rust + JS identical math, parity test): per-particle phase clock with a per-section start time and the approved cloud/reform math (bring back the h1 no-bounce reform: cloud 0.40 s, exponential reform), plus the quiet-leave behaviour. Keep MAX/buffer layout, SIMD, and no per-frame allocation.

## Verify
- Playwright Chromium + WebKit at 1280×720 and 390×844. Load (home reforms), scroll slowly down through every section, flick quickly, then scroll back up. Save frames to `.swarm/shots/j4/`: Intern section arriving at ~0.2 s, 0.7 s and 1.6 s after trigger, a rest frame with two sections visible, a leave frame, and a fast-flick frame. LOOK at them:
  - nothing between sections at rest
  - the arrival reform looks like the approved one
  - no ghost text
  - no console errors
- Tests for trigger/re-arm logic, timing, parity and no overshoot. `npm run build && npm test` green. Stop servers. Write `.swarm/status/j4-arrive.md`.
