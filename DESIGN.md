# DESIGN.md — Personal site: "Night shift"

> Hand-off spec for a coding agent. Everything marked **`TUNE`** is a starting value taken from the prototypes, meant to be adjusted. Everything marked **`TODO`** is content the owner still has to supply. Where this file and your instincts disagree, follow this file and flag the disagreement in your PR.
>
> The interactive prototypes live on the design canvas ("Particle behavior" page → "Your combination"). Numbers below match that board.

## 0. Files in this hand-off, and what each is the reference for

| File | Use it for | Do **not** use it for |
|---|---|---|
| `DESIGN.md` | The source of truth for everything. | — |
| `behavior-reference.html` | How the particles should **move and feel**: dissolve timing, liquid spring, magnet, solid text breaking apart under the pointer, crisp top bar, colours. Open it in a browser and compare your build side by side. | Architecture. It is a 2D-canvas prototype that draws the "solid" text on a canvas; the real build uses DOM text with a CSS mask (§6.1) and WASM + WebGL. Its moving orange ghost circle is preview-only. |
| `index.html` (earlier prototype) | Wiring for the **live demos** (Engine panel, Shadow Scrim, Resume Studio), the drawer, and loading a WASM module from base64. | Colours, fonts or particle behaviour. Its black-and-orange palette, sweep-style morphs and repel pointer are **outdated**; follow §3, §4 and §6. |
| `engine.c` | The shape of the WASM engine: exported buffers, `step()`, `scatter()`, build command. | The physics. It only has the spring and a repel pointer; add the magnet (§6.3) and the dissolve phases (§6.5). |

---

## 1. The idea in one paragraph

The whole website sits on **one field of particles**. At rest, the page looks calm and readable: headlines, subtitles and buttons are **solid text**, and only the **diagrams** (the service cluster, the tactical map, the @ ring) are drawn in particles. The moment you touch something, it comes alive: wherever your pointer goes, the solid text **breaks into particles** that swirl toward the pointer like iron filings to a magnet, then settle back and turn solid again. When you move to another section, everything below the top bar **dissolves into a cloud** and **re-forms** as the next page. The mood is a **night shift**: a royal-blue sky, periwinkle light, and a single orange flare that only appears where something is moving or can be pressed. The owner is a site reliability engineer who keeps systems up at night; the site should feel like a quiet city at 3 a.m. with one signal light on.

## 2. Principles (use these to settle any open question)

1. **Solid when still, particles when touched.** Text is crisp and readable at rest. It becomes particles only where the pointer is and during section changes. Diagrams are always particles.
2. **Nothing is destroyed.** One particle set lives for the whole visit. Transitions rearrange it; they never clear it and spawn a new one.
3. **Dissolve between places.** A section change scatters the page into a cloud and condenses it into the next. It should feel like arriving somewhere new.
4. **The pointer is a magnet.** It gathers nearby particles into a slow swirl around itself. It never shoves things off the screen.
5. **The top bar never moves.** Name and navigation are always solid, always in the same place. It is the one fixed point you can trust.
6. **Colour means action.** The flare orange appears only on fast-moving particles and on things you can press. Never decoration.
7. **Soul over spectacle.** If a choice makes it more impressive but less personal or less readable, don't make it.

## 3. Colour

Formula: one main hue, a lighter tint of that hue for text and structure (dark-mode polarity), and an accent from the opposite side of the colour wheel. Roughly **70% ground / 25% structure / 5% attention**.

| Token | Hex | Role | Contrast on ground |
|---|---|---|---|
| `--ground` | `#13245E` | Royal navy. Page background and canvas clear colour. | — |
| `--ink` | `#B8C9F7` | Periwinkle. Headlines, primary text, particles at rest, outlines. | 8.8 : 1 |
| `--ink-2` | `#8FA3DC` | Subtitles, inactive nav, subtitle particles. | 5.9 : 1 |
| `--flare` | `#FF5A1F` | Road-flare orange. Fast particles, hover, active-nav underline, status light. | 4.7 : 1 |
| `--on-flare` | `#0A1438` | Text on a flare-filled button, if one is used. | 5.8 : 1 on flare |
| `--rule` | `#2A3C7A` | Hairlines, panel borders. | — |
| `--panel` | `#0F1E52` | Drawer and card fills. | — |

Rules:
- Flare is **never** used for body text or long labels. Hover states, glows, particles, the active-nav underline and the status dot only.
- No pure black, no pure white, no greys from outside this list.
- **`TUNE`** If the ground feels too bright on OLED phones, try `#0F1F55`.

## 4. Type

| Use | Font | Notes |
|---|---|---|
| Headlines | **Instrument Serif**, italic, 400, 80 px desktop / 52 px phone | The voice. |
| Name (top bar) | **Geist** 800, 22 px | |
| Nav, subtitles, buttons | **Geist** 500, 18–20 px | |
| Body copy (project pages) | **Geist** 400, 17–18 px, line-height 1.55, ≤ 68 characters a line | |
| System details | **IBM Plex Mono** 400 | Status line, engine readout. Sparingly. |

All from Google Fonts. Wait for `document.fonts.load()` on every face before sampling text into particles, or the particle copy will not line up with the solid text.

## 5. Layout

- Desktop: the canvas is fixed full-viewport behind everything. Words in the left ~half (columns 1–6), the section's diagram in the right half (columns 7–12).
- **Top bar** (always solid, never particles): name top-left; `work` and `contact` top-right. The current section's nav item is `--ink` with a 2 px flare underline; the others are `--ink-2`.
- Under the headline: subtitle, then one outlined pill button (2.5 px `--ink` outline, 54 px tall).
- Phone (< 700 px): diagram in the top ~40% of the screen, words below it, button last. Top bar stays: name + a `menu` item.
- Optional status line in IBM Plex Mono in a corner, e.g. `● on call` with a flare dot. **`TODO`** decide.

## 6. The particle system

### 6.1 Layers (bottom to top)

1. **Particle canvas** — WebGL, full viewport. Draws every particle. Keeps a faint motion trail.
2. **Text layer** — real DOM text (headline, subtitle, button), positioned over the canvas. This is the solid text people read, select and tab to.
3. **Top bar** — real DOM, never masked, never particles.

**The "break apart" effect.** The text layer has a CSS mask that cuts a soft hole around the pointer:

```css
.text-layer {
  mask-image: radial-gradient(circle at var(--px) var(--py), transparent 50px, #000 92px);
}
```

Inside that hole you see the canvas instead, where the particle copy of the same text is being pulled by the magnet. Outside the hole, the solid text covers its own particles exactly, because the particles were sampled from the same font, size and position.

**Particle visibility rule** for text particles (groups 3–5): draw a particle only if
- its group is not fully solid (during a transition or while fading back in), **or**
- it is more than 2 px from its target, **or**
- its target is inside the pointer hole.

Otherwise skip it; the DOM text is already showing that pixel. Diagram particles (group 6) are always drawn.

### 6.2 Engine

- **Simulation:** WebAssembly. The earlier prototype engine is ~60 lines of C compiled with `clang --target=wasm32 -nostdlib`; **Rust is preferred** if the toolchain is available. Expose position, velocity, target and group buffers plus `step(...)` and `scatter(...)`.
- **Rendering:** WebGL `gl.POINTS`, positions uploaded from WASM memory each frame.
- **Fallback:** a plain-JS engine with the identical step function (also used for the WebAssembly vs JavaScript comparison in the Engine demo).
- **Sampling:** for each section, read the actual on-screen rectangles and computed fonts of the DOM text elements, draw them to an offscreen 2D canvas at the same positions, and draw the section's diagram too. Each element is drawn in its own red-channel code (`rgb((g+1)*20, 0, 0)`) so every covered pixel knows its group. Cache per section per viewport size; rebuild on resize (debounced 150 ms) and after fonts load.

### 6.3 Physics (per particle, per frame)

```
// Target and stiffness depend on the transition phase (see 6.5)
a = (target - pos) * k

// Magnet pointer, within radius R
if d < R:
    q = 1 - d / R
    if d < innerR:  a += normalize(pos - pointer) * F * 0.6       // keep a small eye in the middle
    else:           a -= normalize(pos - pointer) * F * 0.55 * q  // pull in
    a += perpendicular(pos - pointer) * F * 0.35 * q              // swirl

vel = (vel + a * dt) * damp^(dt * 60)
pos += vel * dt
```

### 6.4 Tunable parameters ("Liquid" + "Magnet")

| Name | Value | Meaning | |
|---|---|---|---|
| `N` desktop | 15,000 in the 2D prototype | With WebGL + WASM, try 40k–80k. | **`TUNE`** |
| `N` phone | — | Start at 25k; drop if a mid-range Android stays under 50 fps. | **`TUNE`** |
| `k` | 38 | Spring stiffness ("Liquid"). Crisp was 70, Floaty 12. | **`TUNE`** |
| `damp` | 0.90 per 60 fps frame | Velocity damping ("Liquid"). | **`TUNE`** |
| `trail` | clear at 42% alpha | Motion trail length ("Liquid"). | **`TUNE`** |
| `R` magnet radius | 126 px | How far the magnet reaches. | **`TUNE`** |
| `F` force | 5200 | Overall pointer strength. | **`TUNE`** |
| pull / swirl | 0.55 F / 0.35 F | Ratio sets how much it gathers vs spins. | **`TUNE`** |
| `innerR` | 18 px | Small empty eye at the pointer. | **`TUNE`** |
| hole | soft from 50 px to 92 px | Size of the "break apart" window in the solid text. | **`TUNE`** |
| `hotSpeed` | ~150 px/s | Above this a particle turns flare. | **`TUNE`** |
| point size | 1.5 px × DPR | | **`TUNE`** |
| min share per group | subtitle 16%, button 12% | Ensures small text has enough particles to look like itself when it breaks. | **`TUNE`** |
| idle | no ghost pointer on the real site | The prototype's moving orange circle is only for the canvas preview. | |

### 6.5 Section transition: Dissolve

| Phase | Time | What happens |
|---|---|---|
| Release | 0 s | Text groups switch from solid to particles instantly. Every particle gets a small random kick (±35 px/s). New targets are set. |
| Cloud | 0 – 0.5 s | Particles are pulled at `0.22 k` toward a soft cloud in the centre of the screen (Gaussian, σ ≈ 105 px, stretched 1.7× horizontally and 0.85× vertically). |
| Condense | 0.5 – ~1.3 s | Each particle waits a random 0–0.4 s, then its stiffness ramps from 0 to `k` over 0.4 s (squared ease) toward its new target. |
| Solidify | 1.75 s → 2.1 s | Text groups fade back to solid over ~0.33 s, and their settled particles stop drawing. |

All of these times are **`TUNE`**. The top bar does not take part; only the active-nav underline moves instantly.

### 6.6 Groups

| Group | Element | At rest | Under pointer | During dissolve | Hover | Click |
|---|---|---|---|---|---|---|
| 0 | Name | solid DOM | solid | solid | flare | Home |
| 1 | `work` | solid DOM | solid | solid | flare | Work |
| 2 | `contact` | solid DOM | solid | solid | flare | Contact |
| 3 | Headline | solid DOM | breaks into particles | particles | — | — |
| 4 | Subtitle | solid DOM (`--ink-2`) | breaks into particles | particles | — | — |
| 5 | Button | solid DOM | breaks into particles | particles | flare + pointer cursor | its action (usually the next section) |
| 6 | Diagram | particles | magnet | particles | — | — |
| −2 | Spare particles | parked just below the fold | | | | |

> Owner's call, recorded: "everything except the top bar of my name and the button to jump to sections" was read as **the top bar (name + nav links) stays solid**. **`TUNE`** if the section button should also stay solid, move group 5 into the "never particles" set.

## 7. Navigation

- **Sections:** Home → Work (one sub-page per project) → About → Contact. **`TODO`** confirm the final list.
- **Triggers:** top-bar links, the section button, keyboard (Tab / Enter), and scroll. Scroll is **stepped**: one wheel gesture or swipe = one section, with a cooldown of at least the dissolve length (~1.8 s). **`TUNE`**
- **URL:** each section has a hash (`#work`, `#shadow-scrim`, `#contact`) so links are shareable and Back works (Back plays the same dissolve).
- **Between projects inside Work:** same dissolve for now. **`TUNE`** a shorter version (0.3 s cloud) may feel better for small hops.

## 8. Content (per section)

All copy is a draft. **`TODO`** owner to rewrite in their own voice.

### Home
- Headline: *I keep systems up.*
- Subtitle: SRE today. Software engineer at Capital One from 2027.
- Button: **See the work**
- Diagram: service cluster (nodes and edges).

### Work: Shadow Scrim
- Headline: *Shadow Scrim*
- Subtitle: A counter-strat sandbox, built with a friend for the Cloud9 × JetBrains hackathon.
- Button: **Live demo** → opens the Shadow Scrim demo.
- Diagram: a generic tactical map outline with sites A and B. **Do not** reproduce a real Valorant map.
- Link: Devpost. **`TODO`** project URL.

### Work: Resume Studio
- Headline: *Resume Studio*
- Subtitle: Open-source resume builder: a bullet bank, AI picks the right ones, live preview.
- Button: **Live demo**
- Diagram: resume page outline with text lines.
- Link: GitHub. **`TODO`** repo URL.

### Work: Platform reliability
- **`TODO`** what the owner can say publicly about their SRE work at Equifax Workforce Solutions.

### About
- Georgia Tech OMSCS (currently Machine Learning for Trading), moving toward AI systems. Diagram: candlestick chart.

### Contact
- Headline: *Say hi.*
- Subtitle: the email address.
- Button: **Copy email** → copies to clipboard; the button breaks into particles and re-forms as "Copied".
- Diagram: an @ inside two rings.
- Links: GitHub, LinkedIn, Resume PDF. **`TODO`** all URLs and email.

## 9. Live demos

Open in a **drawer**: right side on desktop (≤ 480 px wide), bottom sheet on phones (88% height). Panel uses `--panel` and a `--rule` border. Esc and a 44 px close button close it, and focus returns to the opener. The particle field keeps running behind it at half pointer force.

1. **Engine:** WebAssembly / JavaScript toggle, live ms-per-step readout and measured speed-up, sliders for particle count, magnet strength and stiffness, **Explode**, **Reset**.
2. **Shadow Scrim (mini):** 2D top-down map with walls. Tap to place attackers, tap one to remove it, drag the defender. Shaded visibility polygon from the defender. "Find the best angle" searches for the spot that sees the most attackers and animates there. **`TODO`** swap for an embed of the real project if it is hosted.
3. **Resume Studio (mini):** role presets plus an editable job description; a bullet bank scored by keyword overlap; top 4 on a paper preview with matched words highlighted. **`TODO`** replace the sample bullets with real ones before launch.

The earlier prototype (`index.html` + `engine.c`) has working versions of the engine, all three demos and the drawer. Reuse their logic, but restyle them to §3 and §4 (see §0).

## 10. Accessibility

- Because text is real DOM at rest, screen readers, search, selection, copy and keyboard focus work normally. The canvas is `aria-hidden="true"`.
- Each diagram gets a short text description (visually hidden) for screen readers.
- `prefers-reduced-motion: reduce` → no dissolve (cross-fade the text layer over 200 ms instead), no magnet, no trails. Diagrams render as static particles or as plain SVG lines. **`TUNE`** which.
- Touch targets ≥ 44 px. Visible focus ring: 2 px flare, 3 px offset.
- Contrast per §3. No information carried by colour alone.
- Touch: dragging a finger acts as the pointer, but a tap must still activate links and buttons immediately; don't let the magnet swallow the tap.

## 11. Performance budget

- 60 fps on a 2020 MacBook Air and an iPhone 12; ≥ 45 fps on a mid-range Android. Simulation step ≤ 2 ms at desktop N.
- Skip drawing settled text particles (§6.1); that is most of them most of the time.
- Pause the loop when the tab is hidden; drop to 30 fps when nothing has moved for 3 s.
- First meaningful paint < 1.5 s: the DOM text and top bar render immediately; diagram particles fade in once fonts load and the first section is sampled.
- Total JS (excluding fonts) < 150 KB gzipped. The WASM module is ~2 KB. Cap DPR at 2.

## 12. Tech stack (suggested, not mandatory)

- Vite + TypeScript, no framework required (Svelte or React only if the agent can justify it).
- Rust → `wasm32-unknown-unknown` (or C via clang) for the engine; raw WebGL for points.
- Deploy: static host (GitHub Pages, Vercel or Cloudflare Pages). **`TODO`** domain.

```
/src
  engine/        # Rust or C source, build script, JS fallback with identical step()
  render/        # WebGL setup, shaders
  sample/        # DOM-to-points sampler, diagram draw functions, group encoding
  sections/      # content and per-section diagrams
  pointer/       # magnet + text-layer mask hole
  transitions/   # dissolve state machine
  demos/         # engine, scrim, resume
  main.ts
/public          # resume.pdf, og image
DESIGN.md
```

## 13. Acceptance checklist

- [ ] At rest, every headline, subtitle and button is crisp, selectable DOM text; no particles visible over them.
- [ ] Moving the pointer over text breaks only the part under the pointer into particles, which swirl into the magnet and re-form when the pointer leaves.
- [ ] Clicking `work` dissolves everything below the top bar into a cloud and re-forms the Work page; the top bar never moves.
- [ ] Text turns solid again about 2 s after a section change.
- [ ] Hovering a nav link or button turns it flare; the active section has a flare underline.
- [ ] Tab moves through every interactive element in order with a visible focus ring.
- [ ] With reduced motion on, nothing animates and every section is readable.
- [ ] With JavaScript off, the whole site is readable as plain HTML.
- [ ] All three demos open, work on a phone, and close with Esc.
- [ ] Frame-rate budget in §11 met on the listed devices.
- [ ] No `TODO` left in shipped copy.

## 14. Out of scope (for now)

- Terminal grain (ASCII) mode — possible later toggle.
- Work map (pan/zoom canvas) — possible later view of the Work section.
- Sound.
