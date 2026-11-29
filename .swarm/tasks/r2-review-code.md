# r2-review-code (codex) — engineering review. Do NOT edit source files.
Only write `.swarm/reviews/r2.md`, then the status file.
- Physics in `engine/src/lib.rs` and `src/engine/fallback.ts` vs DESIGN §6.3–6.5: magnet eye/pull/swirl, damping framerate-independence, dissolve phases, spare particles. Parity test meaningful? Run `npm test`, report ms/step at 60k (budget ≤ 2 ms).
- Renderer: visibility rule, trail ghosting, DPR cap, context-loss handling, per-frame allocations.
- Sampler: alignment approach, cost, cache invalidation on resize/fonts.
- Runtime: idle 30 fps, hidden-tab pause, reduced motion, stepped scroll cooldown, touch taps not swallowed, focus management on section change, Back button.
- A11y per DESIGN §10; bundle size (`npm run build`, total gzipped JS < 150 KB).
- Findings: numbered, severity, file:line, concrete fix.
