# h1-motion — transition: faster, no bounce

Owner feedback (verbatim): "The transition is too slow, it disperses, then when it reforms it bounces out and then comes back into shape. I think it should go straight into shape."

Own: `engine/src/lib.rs`, `src/engine/fallback.ts`, `src/engine/*.test.ts`, `src/engine/engine.wasm` (regenerate via `npm run build:wasm`), `src/transitions/*`, `src/main.ts` (timing glue only), `src/render/*` only if needed. Do NOT touch content/ui/diagram/illustration files (other workers own them, running in parallel).

Do:
1. Reform must approach targets monotonically: no overshoot past the glyph and spring-back. During the condense/settle phase use a critically- or over-damped approach (e.g. damping derived from stiffness, c ≥ 2·sqrt(k), or exponential ease toward target with velocity limited by remaining distance). Remove/shrink any outward release kick that reads as "bouncing out". The at-rest pointer magnet/swirl behaviour must stay as it is now.
2. Faster: whole dissolve→solid ≈ 0.8–0.9 s (brief disperse ≈ 0.2 s, then straight in; text solid by ≤ 0.9 s, hard cap 1.0 s). Keep the nav cooldown in sync with the cap.
3. WASM and JS fallback must stay identical math; keep the parity test passing.
4. Add a test that measures overshoot: after condense starts, per-particle distance-to-target should be (near-)monotone decreasing; max overshoot past target < 1.5 px for ≥ 99% of particles.
5. Verify visually: Playwright (Chromium) recording or a frame sequence of a Home→Equifax SRE transition into `.swarm/shots/h1/`. Report measured time-to-solid.
6. `npm run build && npm test` green. Stop any dev servers. Write `.swarm/status/h1-motion.md`.
