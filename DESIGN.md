# DESIGN.md — Personal site: "Starry night"

> Hand-off spec for a coding agent. Values marked **`TUNE`** come from the prototype and are meant to be adjusted. Items marked **`TODO`** are content the owner still has to supply. Where this file and your instincts disagree, follow this file and flag the disagreement in your PR.

---

## 0. Files in this hand-off

| File | Use it for | Do **not** use it for |
|---|---|---|
| `DESIGN.md` | The source of truth. | — |
| `starry-reference.html` | How it should **look, move and feel**. Open it in a browser and compare your build side by side. Every number in §6 comes from it. | Architecture. It paints text on a canvas and fakes scrolling inside a fixed 1280×800 frame. The real site uses real DOM text and native page scroll (§6.1). Its slow auto-scroll after 7 s idle is preview-only. |
| `engine.c` | The shape of the WebAssembly engine: exported buffers, `step()`, build command. | The physics. Implement §6.3–6.5 (sky homes, assembly, magnet). |
| `index.html` (old prototype) | Wiring for the three **live demos** and the drawer they open in. | Colours, fonts, particle behaviour. Restyle the demos to §3–§4. |

Do not mention the owner's next employer anywhere on the site.

---

## 1. The idea

The site is a **night sky**. Every word, button and diagram on the page is made of stars. Sections you haven't reached are just part of the sky. As you scroll and a section nears the middle of the screen, its stars **leave the sky one by one and assemble** into its heading, text, button and a small **constellation** diagram. As you scroll on, they **drift back into the sky**. Once assembled, text turns **solid** so it reads like a normal page. Your pointer is a gentle **magnet**: wherever it goes, it breaks text back into stars and pulls on the sky around it.

It should feel calm, minimal and quietly alive: mostly dark, mostly empty, with light gathering where there's something to read.

## 2. Principles

1. **Readable first.** At rest, text is real, solid, selectable HTML. Stars are the transition, not the reading surface.
2. **Normal scroll.** Native, continuous scrolling. No snapping, no scroll-jacking, no slideshow. Sections form and dissolve as a function of where they are on screen.
3. **The sky is the page.** One set of stars for the whole visit. Stars come from the sky and return to it; nothing is created or destroyed.
4. **Quiet sky.** Unused stars are sparse and dim. Brightness means "there's content here".
5. **The pointer is a magnet**, never a shove. Everything near it responds: text, constellations and sky.
6. **Gold means attention.** Hover, the active nav link and constellation stars only.

## 3. Colour

| Token | Value | Use |
|---|---|---|
| `--sky-top` | `#0C1024` | Background gradient, top |
| `--sky-bottom` | `#080A16` | Background gradient, bottom (vertical linear gradient) |
| `--star` | `#E8E6DF` | Headings, primary text, assembled stars, button outline |
| `--star-2` | `#9EA3B5` | Body text, subtitle stars |
| `--nav-idle` | `#7D8296` | Inactive nav links |
| `--gold` | `#E9C46A` | Hover, active nav underline, constellation node stars, fast-moving stars |
| `--line` | `#C9CEE0` at 16% opacity | Constellation lines (opacity scales with how formed the section is) |

Sky star brightness (on `--sky-*`):

| Star state | Colour | Opacity |
|---|---|---|
| Idle sky star | `--star` | 0.16 |
| Idle sky star, twinkle peak | `--star` | 0.34 |
| Idle sky star, cool tint (20% of sky stars) | `#AABAF0` | 0.14 |
| Travelling (assembling or dispersing) | `--star` | 0.55 |
| Assembled | `--star` or `--star-2` | 0.9–0.95 |

No other colours. No Milky Way band, no glow halos, no random gold stars.

## 4. Type

| Use | Font | Size |
|---|---|---|
| Hero headline | Instrument Serif, italic 400 | 88 px (phone ~52 px) |
| Section headlines | Instrument Serif, italic 400 | 60–64 px (phone ~40 px) |
| Contact headline ("Say hi.") | Instrument Serif, italic 400 | 104 px (phone ~64 px) |
| Name in top bar | Instrument Serif, italic 400 | 26 px |
| Body / subtitles | Inter 400 | 20–21 px, line-height ~1.6, max ~60 characters per line |
| Nav | Inter 400 | 15 px |
| Buttons | Inter 500 | 19 px, in a 52 px tall pill with a 2 px `--star` outline |

Load fonts and wait for `document.fonts.ready` before sampling any text into star targets.

## 5. Layout

- Max content width ~1280 px. Text column on the left (x ≈ 96 px, max ~620 px wide); the constellation sits in the right half.
- **Top bar** (fixed, never made of stars): name top-left; `about`, `work`, `contact` top-right. The section most in view gets `--star` text and a 1.5 px gold underline.
- **Progress hairline:** a 1 px track on the right edge at 14% opacity, with a 30 px marker at 60% opacity.
- Each section is roughly one viewport tall (prototype: 800 px hero, 700 px others). **`TUNE`**
- Phone (< 700 px): the constellation sits above the text, smaller; the text column is full width.

## 6. The star system

### 6.1 Architecture (real build)

Layers, bottom to top:
1. **Star canvas.** Fixed, full viewport, WebGL `gl.POINTS`. Draws every star. Positions come from the WASM engine.
2. **Content.** Real DOM sections in normal document flow, so scrolling, find-in-page, selection and screen readers all work. Text colour is transparent until its section is assembled (§6.6), then fades to solid.
3. **Top bar.** Real DOM, fixed.

Sampling: for each section, read the on-screen rectangles and computed styles of its heading, body, button and constellation SVG. Draw them into an offscreen 2D canvas, encoding each element as its own group in the red channel (`rgb((g+1)*20, 0, 0)`), and read the pixels back as target points. Store targets **relative to the section's top**, so the screen target is `target + sectionTop − scrollY`. Re-sample on resize (debounced) and after fonts load.

### 6.2 Star budget

| Pool | Prototype | |
|---|---|---|
| Stars per section | 2,600 | **`TUNE`** |
| Free sky stars (never assemble) | 900 | **`TUNE`** |
| Total (6 sections) | ~16,500 | With WebGL this can go higher for crisper shapes; keep the sky sparse. |

Within a section, stars are shared between groups in proportion to pixel area, with minimum shares: body 14%, button 8%, constellation lines 10%, constellation nodes 6%. **`TUNE`**

### 6.3 Sky homes

Every star has a home in the sky: a random point in the viewport, scrolled with slight parallax (`homeY − scrollY × 0.04`, wrapped to the viewport). Free sky stars stay there. Section stars return there when their section is out of view. **`TUNE`** parallax.

Sky stars twinkle: opacity oscillates between the idle and twinkle-peak values (§3) at a random rate between 0.6 and 2.8 radians/second.

**Hidden until needed:** a section star sitting at home is drawn only if it belongs to the 12% "always visible" subset. The rest are invisible until their section starts assembling. This is what keeps the sky quiet. **`TUNE`** (12%).

### 6.4 Section visibility and assembly

For each section, every frame:

```
d = | (sectionTop + sectionHeight/2 − scrollY) − viewportHeight/2 |   // distance of section centre from screen centre
v = clamp(1 − (d − 200) / 300, 0, 1)                                    // 1 within ±200 px of centre, 0 beyond ±500 px
```

Each star has a fixed random `s` in [0, 1). Its assembly amount is:

```
e = smoothstep( clamp((v − s × 0.85) / 0.15, 0, 1) )
target = mix(skyHome, sectionTarget, e)
```

So stars commit one at a time as the section approaches; about 40% are in place when the section is halfway in. Scrolling back reverses it exactly. **`TUNE`** the 200, 300, 0.85 and 0.15.

### 6.5 Physics (per star, per frame)

```
k = assembling (e > 0) ? 34 : 17                 // spring stiffness toward target
a = (target − pos) × k
if pointer within R:                              // magnet
    q = 1 − d/R
    if d < 16:  a += away(pointer) × F × 0.6       // small empty eye
    else:       a += toward(pointer) × F × 0.5 × q
    a += perpendicular × F × 0.34 × q             // swirl
vel = (vel + a·dt) × 0.88^(dt×60)
pos += vel·dt
```

| Name | Value | |
|---|---|---|
| `k` assembling / idle | 34 / 17 | **`TUNE`** |
| damping | 0.88 per 60 fps frame | **`TUNE`** |
| magnet radius `R` | 130 px | **`TUNE`** |
| magnet force `F` | 4,200 | **`TUNE`** |
| gold speed threshold | ~170 px/s (speed² > 30,000) | **`TUNE`** |
| star size | 1.1 px (90%), 1.6 px (10%); constellation nodes 2.4 px | **`TUNE`** |

### 6.6 Solid text and the break-apart effect

- A section's text becomes **solid** once `v > 0.97`. Solid opacity then rises at 2.5/second to 1. When `v` drops below 0.97, solid opacity drops to 0 immediately and the stars take over.
- While solid, the text stars that are within 3 px of their targets are not drawn; the DOM text shows instead.
- **Break apart under the pointer:** mask the DOM text with a soft hole that follows the pointer (`mask-image: radial-gradient(circle at var(--px) var(--py), transparent 50px, #000 90px)`). Inside the hole you see the star copy of the same text, being pulled by the magnet.
- Constellation lines are DOM/SVG strokes at `16% × v` opacity. Constellation node stars are always drawn, in gold once assembled.

## 7. Navigation

- Native scroll. Wheel, trackpad, touch and keyboard all just work.
- Top-bar links and the hero button smooth-scroll to their section's centre (`scrollIntoView({ block: 'center', behavior: 'smooth' })`).
- Hash links (`#about`, `#work`, `#contact`) for sharing and the Back button.

## 8. Content

All copy is a draft. **`TODO`** owner to rewrite in their own voice.

| Section | Headline | Body | Button | Constellation |
|---|---|---|---|---|
| Hero | *I keep systems up.* | Site reliability engineer. I build small, careful tools, and when I'm not at a keyboard I'm usually on a court. | See the work → scrolls to Work | Small 4-star shape, top right |
| About | *Reliability, mostly.* | Site reliability engineer on the platform services team at Equifax Workforce Solutions. Studying computer science at Georgia Tech, currently Machine Learning for Trading. | — | Service cluster (7 stars, 9 lines) |
| Work: Shadow Scrim | *Shadow Scrim* | A counter-strat sandbox for Valorant, built with a friend for the Cloud9 × JetBrains hackathon. | Live demo | A generic map outline with two bright "site" stars (not a real Valorant map) |
| Work: Resume Studio | *Resume Studio* | An open-source resume builder: keep every bullet you have written, let a model pick the right ones, watch the page update live. | Live demo | A page outline with text-line strokes |
| Work: Particle engine | *Particle engine* | The WebAssembly simulation drawing every star on this page. Push them around; they always find their way home. | Poke it | Three wavy lines of stars |
| Contact | *Say hi.* | **`TODO`** email, plus GitHub / LinkedIn / Resume links | Copy email (copies, label becomes "Copied") | Small 5-star shape |

**`TODO`**: Devpost and GitHub URLs, email, resume PDF, domain. Real resume bullets for the Resume Studio demo.

## 9. Live demos

Open in a drawer: right side on desktop (≤ 480 px), bottom sheet on phones. Background `#0C1024` at 96% opacity, 1 px `#9EA3B5` border at 20% opacity, Esc and a 44 px close button, focus returns to the opener. While it's open, the sky keeps running at half magnet force.

1. **Engine:** WebAssembly/JavaScript toggle with a live ms-per-step readout, sliders for star count and magnet strength, and a "Scatter" button.
2. **Shadow Scrim (mini):** place attackers on a map, drag the defender, see the visibility area, "Find the best angle". **`TODO`** swap for the real project if it's hosted.
3. **Resume Studio (mini):** role presets and a job-description box; a sample bullet bank is scored and the top four shown on a paper preview. **`TODO`** real bullets.

Reuse the logic from `index.html`; restyle everything to §3–§4.

## 10. Accessibility

- Real DOM text everywhere; the star canvas is `aria-hidden="true"`. Constellations get short visually-hidden descriptions.
- `prefers-reduced-motion: reduce` → no assembly animation, no magnet, no twinkle. Sections render solid immediately and the sky is a static, sparse star field.
- Touch targets ≥ 44 px; visible focus ring (2 px gold, 3 px offset).
- Contrast: `--star` and `--star-2` on the sky both exceed 7:1.
- With JavaScript off, the page is a readable dark page with all content.

## 11. Performance

- 60 fps on a 2020 MacBook Air and an iPhone 12; ≥ 45 fps on a mid-range Android. Simulation step ≤ 2 ms.
- Skip drawing hidden home stars and solid text stars (§6.3, §6.6); most stars are skipped most of the time.
- Pause the loop when the tab is hidden; drop to 30 fps when nothing has moved for 3 s.
- First paint < 1.5 s: show the DOM text solid immediately on load, then hand off to the stars once fonts load and sampling finishes.
- JS (excluding fonts) < 150 KB gzipped; cap DPR at 2.

## 12. Suggested stack

Vite + TypeScript, no framework required. Rust → `wasm32-unknown-unknown` (or C via clang, as in `engine.c`) for the engine; raw WebGL for points. Static hosting (GitHub Pages, Vercel or Cloudflare Pages).

## 13. Acceptance checklist

- [ ] Scrolling is native and continuous; there is no snapping anywhere.
- [ ] At the top, the hero is fully formed and solid; the rest of the sky is sparse and dim.
- [ ] Scrolling slowly between two sections shows the next one visibly assembling star by star and the previous one dissolving.
- [ ] Scrolling back reverses the motion exactly.
- [ ] Once a section is centred, its text is crisp, selectable DOM text.
- [ ] Moving the pointer over text breaks only the part under it into stars, which swirl and re-form when it leaves.
- [ ] Nav links smooth-scroll to sections; the active link is underlined in gold.
- [ ] Reduced motion: nothing animates and everything is readable.
- [ ] All three demos open, work on a phone and close with Esc.
- [ ] Side-by-side with `starry-reference.html`, the motion and palette match.
- [ ] No `TODO` left in shipped copy, and no mention of the owner's next employer.
