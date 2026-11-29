/**
 * DOM → star targets (DESIGN.md §6.1). Each section's heading, body and button are
 * redrawn into an offscreen canvas, one group per red value
 * (`rgb((g+1)*20, 0, 0)`), and the inked pixels are read back as target points
 * relative to the section's top.
 */

export const G_HEAD = 3;
export const G_BODY = 4;
export const G_BUTTON = 5;
/** Diagram stars (placed by animated scenes, not sampled). */
export const G_DIAGRAM = 6;
export const GROUPS = [G_HEAD, G_BODY, G_BUTTON] as const;

export interface SectionSample {
  /** Width and height the sample was taken at. */
  w: number;
  h: number;
  /** Per group: flat [x, y, x, y, …] in CSS px (x viewport, y from section top). */
  groups: Map<number, Int32Array>;
  /** Total inked pixels. */
  total: number;
}

const colour = (g: number) => `rgb(${(g + 1) * 20},0,0)`;

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;

function context(w: number, h: number): CanvasRenderingContext2D {
  if (!canvas) {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx) throw new Error('2D canvas unavailable');
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  } else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }
  return ctx;
}

function applyFont(c: CanvasRenderingContext2D, cs: CSSStyleDeclaration): void {
  c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ('letterSpacing' in c) {
    (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
  }
}

/** Draw every word of `el` exactly where the browser laid it out. Returns [minY, maxY] drawn. */
function drawText(c: CanvasRenderingContext2D, el: Element, top: number, range: Range, bounds: number[]): void {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let lastParent: Element | null = null;
  let upper = false;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent) continue;
    if (parent !== lastParent) {
      const cs = getComputedStyle(parent);
      applyFont(c, cs);
      upper = cs.textTransform === 'uppercase';
      lastParent = parent;
    }
    const data = node.data;
    const re = /\S+/g;
    for (let m = re.exec(data); m; m = re.exec(data)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const rects = range.getClientRects();
      if (!rects.length) continue;
      const r = rects[0];
      if (r.width === 0) continue;
      const word = upper ? m[0].toUpperCase() : m[0];
      const fm = c.measureText(word);
      const y = r.top - top + fm.fontBoundingBoxAscent;
      c.fillText(word, r.left, y);
      bounds[0] = Math.min(bounds[0], r.top - top);
      bounds[1] = Math.max(bounds[1], r.bottom - top);
    }
  }
}

export function sampleSection(section: HTMLElement): SectionSample {
  const rect = section.getBoundingClientRect();
  const top = rect.top;
  const w = Math.max(1, document.documentElement.clientWidth);
  const h = Math.max(1, Math.ceil(rect.height));
  const c = context(w, h);
  const range = document.createRange();
  const bounds = [Infinity, -Infinity];

  for (const el of section.querySelectorAll<HTMLElement>('[data-g]')) {
    const g = Number(el.dataset.g);
    if (!el.getClientRects().length) continue; // inside a closed <details>
    c.fillStyle = colour(g);
    if (g === G_BUTTON) {
      const r = el.getBoundingClientRect();
      c.strokeStyle = colour(g);
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(r.left + 1, r.top - top + 1, r.width - 2, r.height - 2, (r.height - 2) / 2);
      c.stroke();
      bounds[0] = Math.min(bounds[0], r.top - top);
      bounds[1] = Math.max(bounds[1], r.bottom - top);
    }
    drawText(c, el, top, range, bounds);
  }

  const groups = new Map<number, Int32Array>();
  if (!(bounds[1] > bounds[0])) return { w, h, groups, total: 0 };

  const y0 = Math.max(0, Math.floor(bounds[0]) - 2);
  const y1 = Math.min(h, Math.ceil(bounds[1]) + 2);
  const data = c.getImageData(0, y0, w, y1 - y0).data;
  const lists = new Map<number, number[]>(GROUPS.map((g) => [g, []]));
  for (let y = 0; y < y1 - y0; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      const q = row + x * 4;
      if (data[q + 3] > 140) {
        const g = Math.round(data[q] / 20) - 1;
        const list = lists.get(g);
        if (list) list.push(x, y + y0);
      }
    }
  }
  let total = 0;
  for (const [g, list] of lists) {
    if (!list.length) continue;
    groups.set(g, Int32Array.from(list));
    total += list.length / 2;
  }
  return { w, h, groups, total };
}
