# r1-review-visual (codex) — visual + content QA. Do NOT edit source files.
Only write `.swarm/reviews/r1.md` and screenshots under `.swarm/shots/r1/`, then the status file.
- Start `npm run dev` (background), use Playwright (already a devDependency; chromium installed) to visit every section hash at 1440×900 and 390×844. Screenshot each. Kill the server afterwards.
- Check against DESIGN.md: colours/tokens, fonts actually loaded, layout (text left / diagram right; phone stacking), pill button, nav underline, cards readable, nothing overflowing or clipped, every diagram recognizable as particles, mask hole works (move mouse over headline, screenshot), dissolve runs (screenshot mid-transition at ~0.4 s), text solid again by ~2.1 s.
- Content audit: every claim vs `docs/resume-source.md`. Flag invented facts, wrong numbers, missing bullets (all 19 Equifax SRE bullets must appear exactly once), phone number anywhere, typos, tone issues.
- Findings: numbered list, each with severity (blocker/major/minor), file:line if known, screenshot path, concrete fix.
