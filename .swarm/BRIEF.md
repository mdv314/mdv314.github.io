# Swarm brief — personal site "Night shift"

You are one worker in a swarm building this site in parallel. Read this file, then `DESIGN.md` (source of truth for look/feel/physics), then your own task file in `.swarm/tasks/`. Facts about the owner come ONLY from `docs/resume-source.md`.

## Hard rules
1. **Only edit files you own** (listed in your task). If you need a change elsewhere, write it under "Requests" in your status file instead of editing.
2. **Never** run `git commit`, `git push`, `git reset`, `git checkout`, `git stash` or `git clean`. The orchestrator handles git.
3. Never publish the owner's phone number. Never invent facts, numbers or URLs; use `TODO(owner)` for missing links.
4. Toolchain: Node 26 / npm are on PATH. Rust: run `export PATH="/opt/homebrew/opt/rustup/bin:$PATH"` before `cargo`. Target `wasm32-unknown-unknown` is installed. Don't install global tools; add npm devDependencies only if your task says you own `package.json`.
5. Before finishing: `npx tsc --noEmit` must pass for your files (and `npm run build` if it exists). Don't leave dev servers running.
6. **When done, write `.swarm/status/<your-worker-id>.md`** with: `STATUS: done` (or `blocked`), files changed, how you verified, known gaps, requests to others. This file is how the orchestrator knows you are finished — write it last.

## Product summary
One WebGL particle field behind the whole site. Text is real DOM, solid at rest. Under the pointer, a CSS mask hole reveals the particle copy of the text, which swirls toward the pointer like a magnet. Section changes dissolve everything below the fixed top bar into a cloud and re-form the next section. Royal navy ground `#13245E`, periwinkle ink `#B8C9F7`, ink-2 `#8FA3DC`, flare `#FF5A1F` only for motion/pressables. Fonts: Instrument Serif italic (headlines), Geist (UI/body), IBM Plex Mono (system details).

**Current focus (owner's request):** illustrate the resume, i.e. the bullet points and the work behind them, with illustrations. Screenshots and embedded live demos come later. The drawer/demo system is out of scope for now.

## Information architecture
Each "section" = one screen: headline + subtitle + button (left half), particle diagram (right half). Stepped scroll moves one section at a time. Long experiences are split into **chapters**: one section per chapter, holding 2–4 **bullet cards** in the left column under the subtitle. A card has a small inline-SVG illustration, an optional stat callout (big Instrument Serif number such as "137", "3h → 15m", "−4,900 lines") and 1–2 sentences.

Section order (hash in parentheses):
1. Home (`#home`)
2. Work index (`#work`): list of experiences + projects as links
3. Equifax SRE chapters (`#sre-govcloud`, `#sre-mesh`, `#sre-barnacle`, `#sre-agents`, `#sre-observability`, `#sre-platform`): group the 19 bullets thematically; every bullet appears exactly once
4. Equifax SRE intern (`#sre-intern`)
5. WWT data science (`#wwt`)
6. Research (`#research`)
7. Projects: one section each for CodeSnap, Connect, A.R.I.A., Foodsafe, Shadow Scrim, Resume Studio, Claritas (`#codesnap` …), then one `#more-projects` section listing the smaller ones compactly
8. About (`#about`): education, OMSCS, skills
9. Contact (`#contact`)

## Contracts (the scaffold worker creates these files verbatim; everyone else codes against them)

`src/types.ts`
```ts
export type GroupId = 0|1|2|3|4|5|6|7; // 0 name,1 work,2 contact,3 headline,4 subtitle,5 button,6 diagram,7 cards (bullet card text+illustrations); -2 spare is encoded as 255 in Uint8Array
export interface BulletCard { id: string; illustration: string /* key into illustrations registry */; stat?: string; statLabel?: string; text: string; }
export interface Section {
  id: string;            // hash without '#'
  navGroup: 'home'|'work'|'contact'|'about';
  eyebrow?: string;      // e.g. "Equifax · SRE · 2026–now" (IBM Plex Mono)
  headline: string;
  subtitle: string;
  button?: { label: string; href: string };
  cards?: BulletCard[];
  links?: { label: string; href: string | null /* null = TODO(owner) */ }[];
  diagram: string;       // key into diagrams registry
  diagramAlt: string;    // screen-reader description
}
// Diagram: draw strokes/fills with the CURRENT fillStyle/strokeStyle onto ctx inside box (CSS px). Do not set colours.
export type DiagramFn = (ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }) => void;
// Illustration: returns an SVG string, viewBox "0 0 120 80", stroke="currentColor", fill="none", stroke-width 1.5–2.5. Use class="flare" on ≤1 accent element.
export type IllustrationFn = () => string;
export interface Targets { n: number; x: Float32Array; y: Float32Array; group: Uint8Array; }
export interface EngineParams { k: number; damp: number; R: number; F: number; innerR: number; pull: number; swirl: number; px: number; py: number; pointerOn: boolean; }
export interface Engine {
  readonly kind: 'wasm'|'js';
  readonly max: number;
  pos(): Float32Array;       // render buffer view: [x, y, speed, distToTarget] * n, live view into memory
  setTargets(t: Targets): void;   // copies into engine target buffers; group to group buffer
  beginTransition(cloudCx: number, cloudCy: number): void; // release kick ±35px/s, cloud targets, random 0–0.4s delays
  step(dt: number, p: EngineParams): void;   // includes dissolve phase logic using internal clock since beginTransition
  seed(n: number, w: number, h: number): void;
}
```

Module ownership map: see each task file. Directory layout follows DESIGN.md §12 plus `src/content/` (sections data), `src/illustrations/` (bullet SVGs), `src/sections/diagrams/` (particle diagrams).

## DOM contract (between ui, sampler, transitions)
- Top bar: `<header class="topbar">` with `a[data-group="0"]` (name), `a[data-group="1"]` (work), `a[data-group="2"]` (contact). Never masked.
- `<main class="text-layer">` holds every `<section class="sec" id="<id>" data-diagram="<key>">`. Exactly one section has `.is-active`; the others are `hidden` once JS runs. Without JS, all are visible and stacked (plain readable page).
- Inside a section: `[data-group="3"]` h1/h2 headline, `[data-group="4"]` subtitle, `[data-group="5"]` button (`a.pill`), `[data-group="7"]` each bullet card (text + inline SVG), `.diagram-slot` = empty box in the right column whose rect is where the diagram is drawn (it also holds the visually hidden `diagramAlt`).
- `.text-layer` gets the mask from CSS vars `--px`/`--py` (set by pointer module).

## Content file layout (domain workers own their trio; ui worker owns aggregators)
| Domain | content | illustrations | diagrams |
|---|---|---|---|
| sre-a | `src/content/sre-a.ts` | `src/illustrations/sre-a.ts` | `src/sections/diagrams/sre-a.ts` |
| sre-b | `src/content/sre-b.ts` | `src/illustrations/sre-b.ts` | `src/sections/diagrams/sre-b.ts` |
| early | `src/content/early.ts` | `src/illustrations/early.ts` | `src/sections/diagrams/early.ts` |
| projects | `src/content/projects.ts` | `src/illustrations/projects.ts` | `src/sections/diagrams/projects.ts` |
| core (ui) | `src/content/core.ts` | `src/illustrations/core.ts` | `src/sections/diagrams/core.ts` |
Each content file: `export const sections: Section[]`. Each illustrations file: `export const illustrations: Record<string, IllustrationFn>`. Each diagrams file: `export const diagrams: Record<string, DiagramFn>`. **Diagram key = section id.** Illustration key = card id, prefixed by domain (e.g. `sre-a/govcloud-137`). Diagrams should look good drawn with 3–6 px strokes in a box ~450×450, readable as particles (bold outlines, no fine text below ~40px).
