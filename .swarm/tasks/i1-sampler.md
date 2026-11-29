# i1-sampler — don't sample hidden text

Own: `src/sample/*` (and its tests). Don't edit other files (h3-diagrams is editing `src/sections/diagrams/*` in parallel).

Bug: during the section reform, the detail text inside collapsed `<details class="tile">` tiles (and the collapsed "Also" list) is sampled into particles, so ghost paragraphs overlap the cards and then fade (see `.swarm/shots/h1/frame-0651ms.jpg`). Also check the stray particle dashes above/below the "Next" pill at rest in `.swarm/shots/h2/1280x720-equifax-sre.png`.

Do: make the DOM sampler skip any text/element that is not actually rendered: inside a closed `<details>` (other than its `<summary>`), `hidden`, `display:none`, `visibility:hidden`, `content-visibility`, zero-size rects, or clipped by an `overflow:hidden` ancestor. Opening a tile must still resample and include its details. Add a unit/DOM test if feasible. Verify with Playwright frames of a Home→Equifax SRE transition into `.swarm/shots/i1/`. `npm run build && npm test` green. Stop servers. Write `.swarm/status/i1-sampler.md`.
