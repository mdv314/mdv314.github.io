STATUS: done

## Files changed
- `src/content/core.ts` — Removed unsupported `"36-hour"` from the `#work` subtitle (r1 #4); updated Foodsafe's `#work` index label to `Foodsafe · 2nd Place, Patient Safety Track, HackKU 2025`.
- `src/content/sre-a.ts` — Shortened `#sre-govcloud` subtitle to 103 chars (≤ 120) and shortened all oversized `BulletCard` texts across `#sre-govcloud`, `#sre-mesh`, and `#sre-barnacle` to ≤ 170 chars; narrowed `sre-a/govcloud-137` to the two resolved Terraform failure types (removing `"so the full stack applies cleanly from code"`) and removed `"live"` from the `#sre-mesh` subtitle (r1 #8). Kept all 10 Equifax SRE bullets (#2, #9, #13, #12, #5, #14, #11, #18, #3, #19).
- `src/content/sre-b.ts` — Shortened oversized `BulletCard` texts (`sre-b/pr-review`, `sre-b/jenkins-mcp`, `sre-b/work-capture`, `sre-b/argocd-rbac`) to ≤ 170 chars; trimmed `"without noisy toil"` from the `#sre-observability` subtitle and made `"−4,900 diff lines"` explicit on `sre-b/iac-dedup` (r1 #8). Kept all 9 Equifax SRE bullets (#1, #7, #16, #6, #10, #17, #15, #8, #4).
- `src/content/early.ts` — Shortened `sre-intern-4gs` to 157 chars (≤ 170) and shortened `#research` subtitle to 110 chars (≤ 120); moved WWT `$300K+` and `200+ labor hours` onto `wwt-platform` (`10 weeks` / `$300K+ · 200+ labor hours saved`) and removed stats from `wwt-retrieval` and `wwt-workflow` (r1 #8); updated `#research` headline to `"Teaching networks to solve PDEs."` (r1 #8); updated `about-skills` to list all 27 resume skills grouped across `statLabel` and `text` (`165` chars ≤ 170, r1 #9); tightened `sre-intern-noise` and `sre-intern-chatbot` phrasing strictly to `docs/resume-source.md`.
- `src/content/projects.ts` — Updated `#foodsafe` eyebrow to include `"Patient Safety Track"` (r1 #8); verified all subtitles ≤ 120 chars and all card texts ≤ 170 chars.

## Stat → source audit (`docs/resume-source.md`)
- `sre-a/govcloud-137`: `137` / `Terraform resources · 11 isolated namespaces` → `docs/resume-source.md:20`
- `sre-a/mesh-rollout`: `90 nodes` / `25 namespaces · 347 HPAs` → `docs/resume-source.md:23`
- `sre-a/mesh-automation`: `3h → 15m` / `hands-on upgrade time` → `docs/resume-source.md:32`
- `sre-a/barnacle-suite`: `9 repos` / `prod · registry · upstream` → `docs/resume-source.md:36`
- `sre-a/barnacle-audit`: `~40 h/quarter` / `manual toil replaced` → `docs/resume-source.md:21`
- `sre-b/pr-review`: `< 3 s` / `PR review latency` → `docs/resume-source.md:19`
- `sre-b/gcp-firewall`: `$5K–$15K/mo` / `projected savings · 48 rules` (plus `five` in text) → `docs/resume-source.md:35`
- `sre-b/cert-automation`: `12×/day` / `certificate workflows` → `docs/resume-source.md:33`
- `sre-b/iac-dedup`: `−4,900 diff lines` / `across 12 clusters` → `docs/resume-source.md:22`
- `sre-intern-4gs`: `1,000+` / `clusters & instances · 100+ teams` → `docs/resume-source.md:40`
- `sre-intern-noise`: `−40%` / `alert noise` → `docs/resume-source.md:41`
- `wwt-platform`: `10 weeks` / `$300K+ · 200+ labor hours saved` → `docs/resume-source.md:47`
- `research-burgers-gcae`: `90%` / `energy retained` → `docs/resume-source.md:54`
- `about-omscs`: `May 2029` / `OMSCS expected` → `docs/resume-source.md:13`
- `about-mst`: `3.66` / `B.S. CS · Dec 2025` → `docs/resume-source.md:14`
- `about-skills`: `Skills` / `Go, Python, Java, C++, JS/TS, SQL, Bash, HTML/CSS` (+ remaining skills in `text`) → `docs/resume-source.md:75`
- `codesnap-graph`: `3D` / `Spectacles AR` (plus `1st Place · TigerVerse 2026` eyebrow) → `docs/resume-source.md:58`
- `connect-voice`: `0` / `human input` (plus `1st Place · E-Hacks 2026` eyebrow) → `docs/resume-source.md:59`
- `aria-catalog`: `1,138` / `courses` (plus `2nd Place · TruHacks 2026` eyebrow) → `docs/resume-source.md:60`
- `aria-agent`: `5` / `agent tools` → `docs/resume-source.md:60`
- `foodsafe-speech`: `50+` / `languages` (plus `2nd Place · Patient Safety Track, HackKU 2025` eyebrow) → `docs/resume-source.md:61`
- `foodsafe-vision`: `90%` / `accuracy` → `docs/resume-source.md:61`
- `more-megaminer`: `3rd` / `Multi-Agent AI` (`Team of four` in text) → `docs/resume-source.md:63`
- `more-echoplay`: `<30 ms` / `EchoPlay` → `docs/resume-source.md:64`
- Inline non-stat numbers/dates: `2027` (`#home`, `docs/resume-source.md:10`), `8 compact builds` (`#work`, `docs/resume-source.md:63-70`), `v3` (`sre-b/jira-distill`, `docs/resume-source.md:25`), `gp3` (`sre-a/govcloud-storage`, `docs/resume-source.md:30`), `20-page` (`more-weather`, `docs/resume-source.md:70`), eyebrows `2026–now` (`line 18`), `May–Aug 2025` (`line 39`), `May–Aug 2024` (`line 46`), `Nov 2023–Dec 2025` (`line 51`).

## How verified
- Length audit script via Node + TypeScript `transpileModule` across `core.ts`, `sre-a.ts`, `sre-b.ts`, `early.ts`, `projects.ts`: `{ totalCards: 58, overSub: 0, overCard: 0 }` (every subtitle ≤ 120 chars, every `BulletCard.text` ≤ 170 chars).
- `npx tsc --noEmit` — passed (exit code 0).
- `npm test` (`vitest run`) — 5 test files, 24/24 tests passed.
- `export PATH="/opt/homebrew/opt/rustup/bin:$PATH" && npm run build` — passed (`build:wasm`, `tsc --noEmit`, `vite build` exited 0).

## Known gaps
- None for `src/content/*.ts`; missing project URLs and resume PDF remain `null` (`TODO(owner)` comments in source).

## Requests to others
- None.
