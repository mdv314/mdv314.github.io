/**
 * Animated diagrams are scenes: functions of time that return a fixed list of shapes in a
 * 400×400 box. Every diagram star is pinned to one shape at a fixed parameter, so the
 * stars carry the animation without re-rasterising anything per frame.
 *
 * Rules for a scene: `prims(t)` must return the same number of shapes, in the same order
 * and of the same kinds, for every `t`. Hide a shape with `a: 0` rather than omitting it.
 */

/** Star colour of a shape: bright line, faint line, gold accent, or a gold node (bigger stars). */
export type Tone = 'line' | 'faint' | 'gold' | 'node';

interface Common {
  tone: Tone;
  /** Fraction of the shape's stars that are visible (0 hides it). Default 1. */
  a?: number;
  /** Fixed star count, for shapes whose size at t=0 isn't representative. */
  n?: number;
}

export type Prim =
  | (Common & { k: 'seg'; x1: number; y1: number; x2: number; y2: number; from?: number; to?: number })
  | (Common & { k: 'poly'; pts: number[]; closed?: boolean })
  | (Common & { k: 'arc'; cx: number; cy: number; r: number; a0: number; a1: number })
  | (Common & { k: 'dot'; x: number; y: number; r: number });

export interface Scene {
  prims(t: number): Prim[];
  /** Time used for the static SVG (no JS / reduced motion). Default 0. */
  still?: number;
}

export const BOX = 400;

/** Stars per screen px of line, and per screen px² of dot. */
const LINE_DENSITY = 0.32;
const DOT_DENSITY = 0.5;

export function primLength(p: Prim): number {
  switch (p.k) {
    case 'seg':
      return Math.hypot(p.x2 - p.x1, p.y2 - p.y1) * Math.abs((p.to ?? 1) - (p.from ?? 0));
    case 'poly': {
      let L = 0;
      const n = p.pts.length / 2;
      const m = p.closed ? n : n - 1;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % n;
        L += Math.hypot(p.pts[j * 2] - p.pts[i * 2], p.pts[j * 2 + 1] - p.pts[i * 2 + 1]);
      }
      return L;
    }
    case 'arc':
      return Math.abs(p.a1 - p.a0) * p.r;
    case 'dot':
      return 0;
  }
}

/** How many stars a shape gets at a given screen scale. */
export function primStars(p: Prim, scale: number): number {
  if (p.n !== undefined) return Math.max(1, Math.round(p.n * Math.min(1, Math.max(0.5, scale))));
  if (p.k === 'dot') return Math.max(3, Math.round(Math.PI * p.r * p.r * scale * scale * DOT_DENSITY));
  return Math.max(2, Math.round(primLength(p) * scale * LINE_DENSITY));
}

/** Per-frame helper data for a shape (cumulative lengths of a polyline). */
export type PrimCache = Float32Array | null;

export function primCache(p: Prim): PrimCache {
  if (p.k !== 'poly') return null;
  const n = p.pts.length / 2;
  const m = p.closed ? n : n - 1;
  const cum = new Float32Array(m + 1);
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % n;
    cum[i + 1] = cum[i] + Math.hypot(p.pts[j * 2] - p.pts[i * 2], p.pts[j * 2 + 1] - p.pts[i * 2 + 1]);
  }
  return cum;
}

/**
 * Point on a shape for a star with parameter u ∈ [0,1) and jitter v ∈ [0,1).
 * Lines get a hair of sideways jitter so they read as a thin stroke of stars.
 */
export function primPoint(p: Prim, cache: PrimCache, u: number, v: number, out: { x: number; y: number }): void {
  const j = (v - 0.5) * 1.1;
  switch (p.k) {
    case 'seg': {
      const f = (p.from ?? 0) + ((p.to ?? 1) - (p.from ?? 0)) * u;
      const dx = p.x2 - p.x1;
      const dy = p.y2 - p.y1;
      const L = Math.hypot(dx, dy) || 1;
      out.x = p.x1 + dx * f - (dy / L) * j;
      out.y = p.y1 + dy * f + (dx / L) * j;
      return;
    }
    case 'poly': {
      const cum = cache!;
      const m = cum.length - 1;
      const target = u * cum[m];
      let lo = 0;
      let hi = m - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (cum[mid] <= target) lo = mid;
        else hi = mid - 1;
      }
      const n = p.pts.length / 2;
      const i = lo;
      const k = (i + 1) % n;
      const seg = cum[i + 1] - cum[i] || 1;
      const f = (target - cum[i]) / seg;
      const x0 = p.pts[i * 2], y0 = p.pts[i * 2 + 1];
      const dx = p.pts[k * 2] - x0, dy = p.pts[k * 2 + 1] - y0;
      const L = Math.hypot(dx, dy) || 1;
      out.x = x0 + dx * f - (dy / L) * j;
      out.y = y0 + dy * f + (dx / L) * j;
      return;
    }
    case 'arc': {
      const ang = p.a0 + (p.a1 - p.a0) * u;
      const r = p.r + j;
      out.x = p.cx + Math.cos(ang) * r;
      out.y = p.cy + Math.sin(ang) * r;
      return;
    }
    case 'dot': {
      const ang = u * Math.PI * 2 * 7.13;
      const r = Math.sqrt(v) * p.r;
      out.x = p.x + Math.cos(ang) * r;
      out.y = p.y + Math.sin(ang) * r;
      return;
    }
  }
}

// ---------- small helpers for scenes ----------

export const TAU = Math.PI * 2;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
/** 0→1 over [a, b]. */
export const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const fract = (v: number) => v - Math.floor(v);
/** Deterministic hash → [0,1). */
export const hash = (a: number, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

export function rect(x: number, y: number, w: number, h: number): number[] {
  return [x, y, x + w, y, x + w, y + h, x, y + h];
}

export function roundRect(x: number, y: number, w: number, h: number, r: number, steps = 3): number[] {
  const pts: number[] = [];
  const c = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a] of c) {
    for (let s = 0; s <= steps; s++) {
      const ang = a + (s / steps) * (Math.PI / 2);
      pts.push(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    }
  }
  return pts;
}

export function seg(x1: number, y1: number, x2: number, y2: number, tone: Tone, extra: Partial<Prim> = {}): Prim {
  return { k: 'seg', x1, y1, x2, y2, tone, ...extra } as Prim;
}

export function dot(x: number, y: number, r: number, tone: Tone, extra: Partial<Prim> = {}): Prim {
  return { k: 'dot', x, y, r, tone, ...extra } as Prim;
}

export function poly(pts: number[], tone: Tone, closed = false, extra: Partial<Prim> = {}): Prim {
  return { k: 'poly', pts, closed, tone, ...extra } as Prim;
}

export function arc(cx: number, cy: number, r: number, a0: number, a1: number, tone: Tone, extra: Partial<Prim> = {}): Prim {
  return { k: 'arc', cx, cy, r, a0, a1, tone, ...extra } as Prim;
}

/** Point along a path of [x,y] waypoints at fraction f. */
export function along(pts: [number, number][], f: number): [number, number] {
  const n = pts.length - 1;
  const x = clamp01(f) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const g = x - i;
  return [lerp(pts[i][0], pts[i + 1][0], g), lerp(pts[i][1], pts[i + 1][1], g)];
}
