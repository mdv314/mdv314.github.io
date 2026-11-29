STATUS: done

Files changed

- `.swarm/reviews/r1.md`
- `.swarm/shots/r1/` (46 PNGs)
- `.swarm/status/r1-review-visual.md`

Verification

- Visited all 21 section hashes with Playwright Chromium at 1440×900 and 390×844. Captured baseline, headline mask, mid-dissolve, nominal settle and inner-scroll mask evidence. Checked platform fonts, layout geometry and JavaScript-disabled rendering.
- Reconciled site claims with the resume source and mapped all 19 current Equifax bullets one-to-one.
- `npx tsc --noEmit` passed. `npm run build` passed in a temporary source copy because the build regenerates the shared WASM file.
- Stopped the review Vite server.

Known gaps

- Software WebGL and touch emulation were used. Real-device frame rates, native touch behavior and exact reduced-motion settle timing were not certified.

Requests

- UI owner: address initial copy clipping/navigation reachability, phone header and typography, and static flare usage.
- Sampling and transition owners: refresh targets after inner scroll, check spare-particle reassignment during dissolve, and eliminate doubled strokes by solidify.
- Content owners: remove the unsupported Work duration, resolve the status label, and apply the source-alignment edits in the review.
