# h3-diagrams — make the right-side particle diagrams relevant

Owner feedback (verbatim): "The side diagrams are also not super relevant?"

Own: `src/sections/diagrams/*` only. Do not edit any other file (others work in parallel on content, ui and engine).

Section ids (= diagram keys): home, equifax-sre, equifax-intern, wwt, research, resume-studio, codesnap, projects, about, contact. Read `docs/resume-source.md` and current `src/content/*.ts` to know what each one is about. Note: the Equifax SRE section will lead with these headliners, in order: Barnacle (version drift across production / internal registries / upstream for nine repos), ASM upgrade automation (3 h → 15 min, zero downtime), agent tools (FastMCP Jenkins server, PR review pipeline, jira-distill), cloud savings ($5K–$15K/month from 48 firewall rules).

Do:
1. Redraw each diagram so it depicts the concrete headline work of its section, recognisable at a glance as particles, e.g. equifax-sre: Barnacle drift (three columns prod / registry / upstream with version markers, one row out of sync); equifax-intern: four golden signals across many clusters; wwt: client controls → vector search → framework mapping; research: a PDE solution wave / network; resume-studio: bullet bank → resume page; codesnap: 3D repo graph seen through AR glasses; projects: small grid of distinct project glyphs. Your call on home/about/contact, keep them simple.
2. Constraints from `.swarm/BRIEF.md`: draw only with the current fillStyle/strokeStyle, bold 3–6 px strokes in a ~450×450 box, no fine text under ~40 px (a few big labels/numbers are OK), must read well as particles.
3. Verify visually: run the dev server, screenshot each section at 1280×720 into `.swarm/shots/h3/`, look at them and iterate until each diagram clearly reads. `npx tsc --noEmit` + `npm run build` + `npm test` green. Stop dev servers. Write `.swarm/status/h3-diagrams.md`.

## CONTINUATION (codex)
The previous agy worker hit quota after only reading files; check `git diff src/sections/diagrams` and continue from there.
