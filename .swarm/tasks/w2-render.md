# w2-render — WebGL2 points renderer
Own: `src/render/**`.
Export `createRenderer(canvas: HTMLCanvasElement, maxN: number)` returning `{ resize(w,h,dpr), setGroups(group: Uint8Array, n), draw(buf: Float32Array /*[x,y,speed,dist]*n*/, n, u: RenderUniforms) }` with
`RenderUniforms = { pointer:[x,y], pointerOn:boolean, holeInner:number /*50*/, holeOuter:number /*92*/, groupSolid: Float32Array /*8 values 0..1, 1 = DOM is showing it*/, hotSpeed:number, pointSize:number, trail:number /*0.42*/, trailsOn:boolean }`.
- CSS-px coordinates, y down. DPR capped at 2 by caller.
- Vertex shader visibility rule DESIGN §6.1: for text groups 3,4,5,7 draw if (1-groupSolid[g]) > 0 OR dist > 2px OR target inside hole (approximate with particle pos inside holeOuter); fade alpha by hole softness. Diagram group 6 always drawn; group 255 never. Hidden → gl_PointSize 0.
- Colour: group 4 base `--ink-2`, others `--ink`; mix to flare `#FF5A1F` by smoothstep(0.5,1.5, speed/hotSpeed).
- Trail: render into an RGBA16F (EXT_color_buffer_float; fall back to RGBA8) framebuffer; each frame draw a fullscreen quad of ground `#13245E` at alpha `trail`, then points, then blit to screen. Clear completely when trailsOn=false. Avoid 8-bit ghosting (e.g. snap to ground when within 2/255).
- Additive-ish blending that still reads as periwinkle dots on navy; point size 1.5×dpr, round points.
- Include a tiny `src/render/demo.html`-free self-check: export `renderSelfTest()` is NOT needed; just make sure `tsc` passes and write clear JSDoc.
