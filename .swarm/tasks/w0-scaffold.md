# w0-scaffold

Set up the project skeleton so 8 parallel workers can start right after you finish. Be fast and minimal.

Own: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `index.html` (replace the old prototype: first `mkdir -p reference && mv index.html behavior-reference.html engine.c reference/`), `.gitignore`, `scripts/build-wasm.sh`, `src/types.ts`, `src/main.ts` (stub), `src/styles/tokens.css`, `src/styles/base.css`, empty `index.ts` barrels in every dir below.

Do:
1. Vite + TypeScript (strict), no framework. devDependencies: vite, typescript, vitest. Scripts: `dev`, `build` (= build:wasm then `tsc --noEmit && vite build`), `build:wasm`, `test` (vitest run), `preview`.
2. `engine/` Rust crate skeleton: `Cargo.toml` (cdylib, no deps, `[profile.release] opt-level="s", lto=true, panic="abort", codegen-units=1`), `src/lib.rs` with `#![no_std]`, a panic handler and one dummy export. `scripts/build-wasm.sh`: prepend `/opt/homebrew/opt/rustup/bin` to PATH if it exists, `RUSTFLAGS="-C target-feature=+simd128" cargo build --release --target wasm32-unknown-unknown`, copy to `src/engine/engine.wasm` (gitignored). Vite should import it with `?url`.
3. Create `src/types.ts` exactly as in BRIEF.md "Contracts".
4. Create dirs with `index.ts` barrels: `src/engine`, `src/render`, `src/sample`, `src/sections/diagrams`, `src/illustrations`, `src/content`, `src/pointer`, `src/transitions`, `src/nav`.
   - `src/content/index.ts` exports `export const sections: Section[] = []` and `export const owner = { name: 'Maanav Damaraju', email: 'maanavdamaraju@gmail.com', linkedin: 'https://linkedin.com/in/maanavdamaraju', github: null as string|null }`.
   - `src/sections/diagrams/index.ts` exports `export const diagrams: Record<string, DiagramFn> = {}`.
   - `src/illustrations/index.ts` exports `export const illustrations: Record<string, IllustrationFn> = {}`.
5. `tokens.css`: colour tokens from DESIGN.md §3 and font-family vars. `base.css`: reset, body on `--ground`, focus ring (2px flare, 3px offset). Google Fonts link in `index.html` for Geist 400/500/800, Instrument Serif italic, IBM Plex Mono 400.
6. Verify `npm install && npm run build` succeeds.
