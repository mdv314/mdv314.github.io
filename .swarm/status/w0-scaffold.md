STATUS: done

## Files changed
- Moved prototype files (`index.html`, `behavior-reference.html`, `engine.c`) into `reference/`
- Created `.gitignore`
- Created `package.json` and `package-lock.json` (`vite`, `typescript`, `vitest` devDependencies; `dev`, `build:wasm`, `build`, `test`, `preview` scripts)
- Created `vite.config.ts` and `tsconfig.json` (strict TS with `vite/client` types for `?url` imports)
- Created `engine/Cargo.toml` (`cdylib`, release size/LTO/panic-abort profile) and `engine/src/lib.rs` (`#![no_std]` skeleton with panic handler and dummy `ping` export)
- Created `scripts/build-wasm.sh` (executable; builds `wasm32-unknown-unknown` with `+simd128` and copies to `src/engine/engine.wasm`)
- Created `index.html` (Google Fonts for Geist 400/500/800, Instrument Serif italic, IBM Plex Mono 400; `#app` container; `/src/main.ts` module entry)
- Created `src/types.ts` verbatim from `.swarm/BRIEF.md`
- Created `src/styles/tokens.css` and `src/styles/base.css`
- Created `src/main.ts` stub importing `tokens.css` and `base.css`
- Created barrel `index.ts` files in `src/engine/`, `src/render/`, `src/sample/`, `src/sections/diagrams/`, `src/illustrations/`, `src/content/`, `src/pointer/`, `src/transitions/`, `src/nav/`

## How verified
- `npm install` completed (51 packages installed, `package-lock.json` generated)
- `npm run build` passed (`scripts/build-wasm.sh` compiled `engine` to `src/engine/engine.wasm` (321 B), `tsc --noEmit` passed with 0 errors, `vite build` bundled `dist/` cleanly)
- `npx tsc --noEmit` passed with 0 errors
- `git status -s` verified `node_modules/`, `dist/`, `engine/target/`, and `src/engine/engine.wasm` are gitignored

## Known gaps
- `vitest` has no test files yet (`npm test` was not run since no `*.test.ts` files exist in the scaffold)
- `src/main.ts`, `src/engine/`, `src/render/`, `src/sample/`, `src/sections/diagrams/`, `src/illustrations/`, `src/content/`, `src/pointer/`, `src/transitions/`, and `src/nav/` are stubs/barrels awaiting downstream workers

## Requests to others
- None
