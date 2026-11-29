# j3-seams — section seams replace the cross-screen particle flow

Owner: "the transition of the particles from the top to the bottom isn't good". Chosen redesign: **seams**. Context: read `.swarm/status/j1-scroll.md` and `.swarm/status/j2-tight.md`. Currently, content forms in a bottom band and dissolves in a top band, and particles travel the full viewport height (through the reading area) to recycle. That long trip across the text is what looks bad.

Own: `engine/src/lib.rs`, `src/engine/*`, `src/render/*`, `src/sample/*`, `src/transitions/*`, `src/main.ts`, `src/styles/*`, `src/types.ts` (you may remove the stale pair-era Engine/EngineParams declarations), and tests. Don't touch content/illustrations/diagram drawing. No git mutations. Rust: `export PATH="/opt/homebrew/opt/rustup/bin:$PATH"`.

## Concept
Each gap between sections (currently 220px desktop / 120px phone, keep or tune) is a **seam**: a loose horizontal band of particles spanning the content width. Content is made of particles that live in the seams when unformed.
- **Seams are always visible** when on screen, as a soft drifting band (subtle idle shimmer/noise, ink colour, low density at rest). They look like an intentional divider, not leftover noise.
- **Home seam:** every particle's loose position is in the seam nearest to its target's page y, either the one above or the one below its section, with x ≈ its target x ± jitter and y spread across the seam band. Top lines of a section belong to the seam above it, bottom lines to the seam below.
- **Formation as before, driven by the target's screen y** (deterministic in scroll, reversible, holds when you stop).
  - Content entering at the bottom of the viewport condenses out of its home seam: lower lines rise up from the seam below, upper lines pour down from the seam above.
  - Content leaving under the topbar melts back into its home seam.
  - The seams visibly thicken as content melts into them and thin as content is drawn out.
- **Movement rules:**
  - Paths are short: a particle's travel is bounded by roughly half a section height plus the gap.
  - Particles must never fly across solid DOM text.
  - Add mild lateral scatter mid-path, so it reads like threads pulling out of a seam, not a rigid slide.
- **Recycling (if you keep particle columns for density):** a particle may only switch to its next target while it is invisible. That means its current home seam has scrolled out above the viewport and its next home seam is still below the viewport. Choose column spacing so this is always true. No particle ever visibly travels top→bottom across the screen.
- **DOM:** solid text in the middle of the viewport, as now (vertical gradient mask combined with the pointer hole). Particles are visible only where the DOM is masked, plus the seams and the pointer hole. Bands may be re-tuned so formation reads well with seams.
- **Diagrams** (always particles) follow the same rule: they condense out of and melt into their nearest seams.
- **Unchanged:** the pointer magnet at rest, reduced motion (DOM solid, static seams OK), no-JS, the Rust/JS parity test, the no-overshoot follow, MAX/buffer layout, and no per-frame allocation.

## Verify
Playwright Chromium + WebKit at 1280×720 and 390×844. Scroll top→bottom and back in steps and save frames to `.swarm/shots/j3/`, including ≥4 frames across the Equifax SRE → Intern boundary in each direction, plus a rest frame with a seam in the middle of the viewport. LOOK at them and iterate until:
- seams read as deliberate dividers
- content visibly unravels into / gathers out of the adjacent seam
- nothing streaks across the reading area
- no ghosting and no console errors

Add or update tests: home-seam assignment, path-length bound, invisible-only column switching, reversibility, parity, no overshoot. `npm run build && npm test` green. Stop servers. Write `.swarm/status/j3-seams.md`.
