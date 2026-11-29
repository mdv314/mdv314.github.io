# f3-content — fix round (copy)
Read `.swarm/reviews/r1.md` (esp. #4, #8, #9 and "Content reconciliation") and `docs/resume-source.md`. Own: `src/content/*.ts` only.
- Shorten every BulletCard `text` to ≤ 170 characters (one or two plain sentences) so 4 cards fit on one screen; move numbers into `stat`/`statLabel`. Subtitles ≤ 120 chars. Keep every Equifax SRE bullet present exactly once (19 total).
- r1 #4: remove "36-hour" (and any other claim not in the resume). r1 #8: fix scope shifts exactly as described. r1 #9: About skills card lists the resume's full skills (compact, grouped).
- Re-audit every number against the resume; list each stat → source line in your status file.
- Verify: tsc, tests, and a script that counts card text lengths and prints any > 170.
