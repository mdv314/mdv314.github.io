export type GroupId = 0|1|2|3|4|5|6|7; // 0 name,1 work,2 contact,3 headline,4 subtitle,5 button,6 diagram,7 cards (bullet card text+illustrations); -2 spare is encoded as 255 in Uint8Array
export interface BulletCard { id: string; illustration: string /* key into illustrations registry */; stat?: string; statLabel?: string; text: string; title?: string /* tile heading */; details?: string[] /* full bullets, shown when the tile is expanded */; }
export interface Section {
  id: string;            // hash without '#'
  navGroup: 'home'|'work'|'contact'|'about';
  eyebrow?: string;      // e.g. "Equifax · SRE · 2026–now" (IBM Plex Mono)
  headline: string;
  context?: string;      // employer and dates, or project award and stack
  subtitle: string;
  button?: { label: string; href: string };
  cards?: BulletCard[];
  additionalWork?: string[]; // items in the collapsed “Also” list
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
  beginTransition(cloudCx: number, cloudCy: number): void; // start cloud phase
  step(dt: number, p: EngineParams): void;   // includes dissolve phase logic using internal clock since beginTransition
  seed(n: number, w: number, h: number): void;
}
