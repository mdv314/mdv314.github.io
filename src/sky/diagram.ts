/**
 * Diagram stars: each is pinned to one shape of an animated scene at a fixed parameter.
 * Every frame the scene is evaluated and each star's target follows its shape; stars that
 * are already assembled are carried along exactly (no spring lag), so motion reads crisply.
 */
import { primCache, primPoint, primStars, type Prim, type Scene } from '../diagrams/prims';
import { mulberry32 } from './allocate';
import { C_FAINT, C_GOLD, C_STAR } from './draw';

/** Max diagram stars per section. */
export const DIAGRAM_MAX = 2600;

const TONE_COLOUR: Record<Prim['tone'], number> = { line: C_STAR, faint: C_FAINT, gold: C_GOLD, node: C_GOLD };

export interface DiagramBuffers {
  prim: Uint16Array;
  u: Float32Array;
  v: Float32Array;
  rank: Float32Array;
  colour: Uint8Array;
  hide: Uint8Array;
  big: Uint8Array;
}

export function diagramBuffers(max: number): DiagramBuffers {
  return {
    prim: new Uint16Array(max),
    u: new Float32Array(max),
    v: new Float32Array(max),
    rank: new Float32Array(max),
    colour: new Uint8Array(max),
    hide: new Uint8Array(max),
    big: new Uint8Array(max),
  };
}

/** Assign stars [start, start+count) to the scene's shapes. Returns how many were used. */
export function planDiagram(scene: Scene, scale: number, seed: number, b: DiagramBuffers, start: number, room: number): number {
  const prims = scene.prims(0);
  const counts = prims.map((p) => primStars(p, scale));
  let total = counts.reduce((a, c) => a + c, 0);
  const cap = Math.min(room, DIAGRAM_MAX);
  const k = total > cap ? cap / total : 1;
  const rnd = mulberry32(seed);
  let i = start;
  prims.forEach((_, pi) => {
    const cnt = Math.max(1, Math.floor(counts[pi] * k));
    for (let q = 0; q < cnt && i - start < cap; q++, i++) {
      b.prim[i] = pi;
      // Stratified along the shape so lines read as even strings of stars.
      b.u[i] = (q + rnd()) / cnt;
      b.v[i] = rnd();
      b.rank[i] = rnd();
    }
  });
  total = i - start;
  return total;
}

const pt = { x: 0, y: 0 };

/**
 * Evaluate the scene at time t and update targets (section-relative CSS px).
 * With `carry`, positions move with their targets in proportion to assembly `ease`.
 */
export function updateDiagram(
  scene: Scene,
  t: number,
  box: { x: number; y: number; scale: number },
  b: DiagramBuffers,
  start: number,
  count: number,
  tx: Float32Array,
  ty: Float32Array,
  posX: Float32Array,
  posY: Float32Array,
  ease: Float32Array,
  carry: boolean,
): void {
  const prims = scene.prims(t);
  const caches = prims.map(primCache);
  for (let i = start; i < start + count; i++) {
    const pi = b.prim[i];
    const p = prims[pi];
    if (!p) continue;
    primPoint(p, caches[pi], b.u[i], b.v[i], pt);
    const nx = box.x + pt.x * box.scale;
    const ny = box.y + pt.y * box.scale;
    if (carry) {
      const a = ease[i];
      posX[i] += (nx - tx[i]) * a;
      posY[i] += (ny - ty[i]) * a;
    }
    tx[i] = nx;
    ty[i] = ny;
    b.colour[i] = TONE_COLOUR[p.tone];
    b.big[i] = p.tone === 'node' ? 1 : 0;
    b.hide[i] = b.rank[i] >= (p.a ?? 1) ? 1 : 0;
  }
}
