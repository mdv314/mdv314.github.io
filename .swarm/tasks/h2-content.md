# h2-content — experience prominence + headliners

Owner feedback (verbatim):
- "Need to indicate where the experience is more prominently, so the big stuff should be the title and the company and when. The headliner thing I want to show is Barnacle, the ASM upgrade automation, the agent tools, and then the savings in that order. Everything else is whatever."
- "Also no mention of capital one yet until I say so"

Own: `src/types.ts`, `src/content/*`, `src/illustrations/*`, `src/ui/*`, `src/styles/layout.css`, `src/styles/cards.css`, `index.html`, `docs/resume-source.md` (only to remove the Capital One status line). Do NOT touch `engine/`, `src/engine/`, `src/transitions/`, `src/sections/diagrams/` (other workers, in parallel). Keep section ids and the DOM/data-group contract unchanged so the sampler and diagrams keep working.

Do:
1. Remove every Capital One mention from site copy (home subtitle in `src/content/core.ts`, anywhere else). Grep to confirm zero hits in `src/` and `index.html`.
2. Header hierarchy for experience sections (equifax-sre, equifax-intern, wwt, research): the biggest text is the **role title** (Instrument Serif headline, e.g. "Site Reliability Engineer"), then **company + dates** as a large, clearly visible second line (Geist, e.g. "Equifax Workforce Solutions · Feb 2026–Present", location optional). Drop the clever taglines as headlines (a short subtitle under it is fine, or remove). Projects (resume-studio, codesnap, projects) get the same treatment: project name big, award/stack/date line second. Extend `Section` in types.ts if needed (e.g. `org`, `dates`); update renderer, prerender, rail labels and mobile nav sheet to match.
3. Equifax SRE section: exactly four headliner tiles in this order: (1) Barnacle (bullets 18, 3, 19), (2) ASM upgrade automation 3h→15m (bullets 14, 5), (3) agent tools (bullets 16 FastMCP Jenkins, 1 PR review pipeline, 7 jira-distill, 6 Copilot/OpenCode capture), (4) savings $5K–$15K/month (bullet 17). Everything else (GovCloud, IaC dedup, ArgoCD tenancy, Datadog/OTel, DR, certs, EBS/RBAC, Pod Identity, Karpenter) goes into one low-emphasis "Also" area (a compact collapsed `<details>` list or similar). Every one of the 19 bullets still appears exactly once (keep/adjust the content test). Facts only from `docs/resume-source.md`.
4. Same idea, lighter, for the other sections: lead with the strongest 2–4 items, de-emphasize the rest.
5. Must still fit 1280×720 and 1440×900 without overflow, and work at 390×844; rail hover labels show the role/project name. No-JS prerender still readable.
6. Screenshots of every section at 1280×720 + 390×844 into `.swarm/shots/h2/`. `npm run build && npm test` green. Stop dev servers. Write `.swarm/status/h2-content.md`.
