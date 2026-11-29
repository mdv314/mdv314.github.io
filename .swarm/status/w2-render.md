STATUS: done

## Files changed
- `src/render/shaders.ts` — WebGL2 GLSL ES 3.00 shaders (`PARTICLE_VS`, `PARTICLE_FS`, `QUAD_VS`, `TRAIL_FS`, `BLIT_FS`), palette constants (`#13245E`, `#B8C9F7`, `#8FA3DC`, `#FF5A1F`), and `createProgram` helper.
- `src/render/index.ts` — `RenderUniforms`, `Renderer`, and `createRenderer(canvas, maxN)` implementing:
  - CSS-px (y down) to NDC projection and `pointSize * dpr` scaling (pass `pointSize: 1.5` in CSS px; scaled internally by `dpr` from `resize(w, h, dpr)`).
  - Vertex shader visibility rule (DESIGN §6.1): groups 3, 4, 5, 7 drawn when `(1 - groupSolid[g]) > 0`, `dist > 2`, or inside pointer hole (`holeInner`–`holeOuter` softness fade); group 6 always drawn; group 255 (and top-bar groups 0–2) hidden via `gl_PointSize = 0`.
  - Group coloring: group 4 `--ink-2` (`#8FA3DC`), others `--ink` (`#B8C9F7`), mixed to `--flare` (`#FF5A1F`) via `smoothstep(0.5, 1.5, speed / hotSpeed)`.
  - Round points with premultiplied additive-ish blending (`ONE`, `ONE_MINUS_SRC_ALPHA` with `0.92 * a` destination attenuation) so dots stay periwinkle/flare on navy without clipping dense clusters to white.
  - Ping-pong trail framebuffers (`RGBA16F` via `EXT_color_buffer_float` with `RGBA8` fallback) that fade toward `#13245E` by `u.trail`, snap near-ground channels (`0.5/255` in float mode, `2.5/255` in 8-bit fallback) to prevent 8-bit ghosting, clear completely when `trailsOn = false`, and blit via fullscreen triangle to screen.
- `src/render/render.test.ts` — Vitest unit tests with a mocked `WebGL2RenderingContext` covering context errors, `RGBA16F` / `RGBA8` fallback, `resize`, `setGroups`, `pointSize * dpr`, trail fade vs `trailsOn = false` clear.

## How I verified
- `npx tsc --noEmit`: 0 errors in `src/render/**` (3 unrelated errors currently reported in `src/sample/text.ts`, owned by `w3-sample`).
- `npx vitest run src/render/render.test.ts`: 5/5 tests passed.
- `npx vite build`: succeeded (`dist/` built cleanly).
- Note: `npm run build` currently stops in `build:wasm` (`engine/src/lib.rs`, owned by `w1-engine`) before reaching `tsc`/`vite build`.

## Known gaps
- Visual appearance and live browser WebGL2 rendering have not yet been verified against a headless/real browser because `w1-engine`, `w3-sample`, `w6-ui`, and `w7-runtime` are being built in parallel.

## Requests to others
- `w7-runtime` / `w8-integrate`: Pass `u.pointSize` in CSS pixels (e.g. `1.5`), as `createRenderer` multiplies `u.pointSize * dpr` internally using the `dpr` supplied to `resize(w, h, dpr)`.
