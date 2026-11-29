import { along, arc, dot, hash, lerp, poly, rect, seg, span, TAU, type Prim, type Scene } from './prims';

/**
 * Retrieval-augmented generation, on a loop:
 * documents are chunked and embedded into a vector space; a query lands in that space;
 * its nearest neighbours light up and are carried to the model; the answer is written out.
 */
const T = 9;
const DOC = { x: 18, y: 46 };
const SPACE = { x: 190, y: 214, r: 84 };
const LLM = { x: 330, y: 92, r: 30 };
const ANSWER = { x: 290, y: 168 };
const K = 3;

const EMB: [number, number][] = Array.from({ length: 24 }, (_, i) => {
  const a = hash(i, 1) * TAU;
  const r = Math.sqrt(hash(i, 2)) * (SPACE.r - 12);
  return [Math.cos(a) * r, Math.sin(a) * r];
});
/** Where the three new chunks land in the space. */
const CHUNKS: [number, number][] = [[-38, -22], [24, -40], [-6, 30]];

function embPos(i: number, t: number): [number, number] {
  const rot = t * 0.07;
  const [x, y] = EMB[i];
  const c = Math.cos(rot), s = Math.sin(rot);
  return [SPACE.x + x * c - y * s, SPACE.y + x * s + y * c];
}

function hexagon(cx: number, cy: number, r: number, rot: number): number[] {
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = rot + (i / 6) * TAU;
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  return pts;
}

export const rag: Scene = {
  still: 5.2,
  prims(t) {
    const p = t % T;
    const cyc = Math.floor(t / T);
    const out: Prim[] = [];

    // Source documents.
    for (let d = 2; d >= 0; d--) {
      const ox = DOC.x + d * 9;
      const oy = DOC.y + d * 9;
      out.push(poly(rect(ox, oy, 66, 86), d === 0 ? 'line' : 'faint', true));
    }
    for (let l = 0; l < 4; l++) {
      out.push(seg(DOC.x + 10, DOC.y + 18 + l * 15, DOC.x + 10 + (l === 3 ? 26 : 46), DOC.y + 18 + l * 15, 'faint'));
    }

    // Vector space boundary and axes.
    out.push(arc(SPACE.x, SPACE.y, SPACE.r, 0, TAU, 'faint'));
    out.push(seg(SPACE.x - SPACE.r * 0.7, SPACE.y + SPACE.r + 18, SPACE.x + SPACE.r * 0.7, SPACE.y + SPACE.r + 18, 'faint', { n: 12 }));

    // Embedded chunks.
    const pos = EMB.map((_, i) => embPos(i, t));
    for (const [x, y] of pos) out.push(dot(x, y, 2.6, 'line', { n: 6 }));

    // 1. Chunk + embed: three chunks fly from the docs into the space (0–2 s).
    CHUNKS.forEach(([cx, cy], i) => {
      const f = span(p, 0.2 + i * 0.35, 1.4 + i * 0.35);
      const [x, y] = along([[DOC.x + 50, DOC.y + 60], [SPACE.x - SPACE.r - 10, SPACE.y - 30], [SPACE.x + cx, SPACE.y + cy]], f);
      out.push(dot(x, y, 3, f > 0.98 ? 'line' : 'gold', { n: 9 }));
    });

    // 2. Query arrives (2.2–3.2 s).
    const qx = SPACE.x + 18 + hash(cyc, 7) * 14 - 7;
    const qy = SPACE.y - 6 + hash(cyc, 9) * 14 - 7;
    const qf = span(p, 2.2, 3.2);
    const qVis = p > 2.2 && p < 7.4 ? 1 : 0;
    const [qX, qY] = along([[qx, 6], [qx, qy]], qf);
    out.push(dot(qX, qY, 4.4, 'node', { a: qVis }));
    out.push(arc(qX, qY, 9 + 3 * Math.sin(t * 4), 0, TAU, 'gold', { a: qVis * 0.7, n: 16 }));

    // 3. Nearest neighbours light up (3.2–4.2 s).
    const near = pos
      .map(([x, y], i) => ({ i, d: (x - qx) ** 2 + (y - qy) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, K);
    const lf = span(p, 3.2, 4.1);
    const lVis = p > 3.2 && p < 6.6 ? 1 : 0;
    near.forEach(({ i }) => {
      const [x, y] = pos[i];
      out.push(seg(qx, qy, x, y, 'gold', { to: lf, a: lVis, n: 12 }));
      out.push(arc(x, y, 7, 0, TAU, 'gold', { a: lVis * span(p, 3.8, 4.2), n: 12 }));
    });

    // 4. Retrieved context travels to the model (4.4–5.8 s).
    near.forEach(({ i }, k) => {
      const f = span(p, 4.4 + k * 0.15, 5.6 + k * 0.15);
      const [x, y] = pos[i];
      const [px, py] = along([[x, y], [lerp(x, LLM.x, 0.5), LLM.y + 60], [LLM.x, LLM.y]], f);
      out.push(dot(px, py, 2.8, 'gold', { a: p > 4.4 && f < 0.98 ? 1 : 0, n: 8 }));
    });

    // Model.
    const pulse = span(p, 5.4, 5.8) * (1 - span(p, 6.2, 7));
    out.push(poly(hexagon(LLM.x, LLM.y, LLM.r, t * 0.2), 'line', true));
    out.push(poly(hexagon(LLM.x, LLM.y, LLM.r * 0.55, -t * 0.3), 'faint', true));
    out.push(dot(LLM.x, LLM.y, 4 + pulse * 3, 'node'));

    // 5. The answer is written out (5.8–8 s).
    for (let l = 0; l < 4; l++) {
      const len = [92, 78, 88, 50][l];
      const f = span(p, 5.9 + l * 0.45, 6.5 + l * 0.45) * (1 - span(p, 8.4, 8.9));
      out.push(seg(ANSWER.x, ANSWER.y + l * 14, ANSWER.x + len, ANSWER.y + l * 14, 'line', { to: Math.max(0.001, f), a: f > 0.01 ? 1 : 0, n: Math.round(len * 0.32) }));
    }
    out.push(seg(LLM.x, LLM.y + LLM.r + 6, LLM.x, ANSWER.y - 10, 'faint', { n: 8 }));
    return out;
  },
};
