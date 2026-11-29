STATUS: done

## Files changed

- `docs/resume-source.md`
- `src/content/core.ts`, `src/content/early.ts`, `src/content/projects.ts`, `src/content/sre-a.ts`, `src/content/content.test.ts`
- `src/types.ts`, `src/ui/render.ts`, `src/ui/render.test.ts`, `src/ui/tiles.ts`
- `src/styles/layout.css`, `src/styles/cards.css`
- 20 section screenshots in `.swarm/shots/h2/`

## Verification

- Passed `npx tsc --noEmit`, `npm run build` and `npm test` (40 tests).
- Confirmed zero Capital One matches in `src/`, `index.html` and `docs/resume-source.md`.
- Verified the four ordered SRE headliners and the nine additional entries cover all 19 source bullets exactly once.
- In Chromium, all ten sections fit when collapsed at 1280×720, 1440×900 and 390×844. Verified the visible Next buttons, desktop rail hover labels, phone navigation sheet metadata, disclosure behavior and native no-JS readability.
- Captured all ten sections at 1280×720 and 390×844. Closed Chromium. No development server was started.

## Known gaps

- GitHub and Devpost links still await owner-provided URLs.

## Requests

- None.
