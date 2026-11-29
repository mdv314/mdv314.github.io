import { arc, dot, hash, lerp, seg, span, TAU, type Prim, type Scene } from './prims';

/** Hero: a small four-star constellation that breathes, crossed now and then by a shooting star. */
const HOME: [number, number, number][] = [[80, 96, 6], [232, 214, 4], [342, 128, 5], [176, 352, 4]];
const HOME_E: [number, number][] = [[0, 1], [1, 2], [1, 3]];

export const home: Scene = {
  still: 0,
  prims(t) {
    const out: Prim[] = [];
    const pos = HOME.map(([x, y], i) => [x + 4 * Math.sin(t * 0.45 + i * 1.7), y + 4 * Math.cos(t * 0.38 + i * 2.3)]);
    for (const [a, b] of HOME_E) out.push(seg(pos[a][0], pos[a][1], pos[b][0], pos[b][1], 'line'));
    HOME.forEach(([, , r], i) => out.push(dot(pos[i][0], pos[i][1], r * (1 + 0.1 * Math.sin(t * 1.9 + i)), 'node')));

    // Shooting star every 8 s.
    const p = t % 8;
    const cyc = Math.floor(t / 8);
    const f = span(p, 4, 4.9);
    const sx = lerp(20, 160, hash(cyc, 1)), sy = lerp(10, 60, hash(cyc, 2));
    const ex = sx + 230, ey = sy + 150;
    const hx = lerp(sx, ex, f), hy = lerp(sy, ey, f);
    const tail = 0.28 * Math.sin(f * Math.PI);
    out.push(seg(lerp(sx, ex, Math.max(0, f - tail)), lerp(sy, ey, Math.max(0, f - tail)), hx, hy, 'gold', { a: p > 4 && f < 1 ? 1 : 0, n: 30 }));
    return out;
  },
};

/** More projects: a field of nine projects with signals travelling between them. */
const PROJ: [number, number, number][] = [
  [60, 60, 7], [200, 80, 5], [340, 50, 4],
  [80, 200, 6], [210, 210, 4], [330, 190, 4],
  [60, 340, 3], [200, 330, 3], [350, 350, 3],
];
const PROJ_E: [number, number][] = [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [4, 5], [2, 5], [4, 7], [6, 7], [7, 8], [5, 8]];

export const projects: Scene = {
  still: 0.6,
  prims(t) {
    const out: Prim[] = [];
    const pos = PROJ.map(([x, y], i) => [x + 3 * Math.sin(t * 0.5 + i), y + 3 * Math.cos(t * 0.42 + i * 1.3)]);
    PROJ_E.forEach(([a, b]) => out.push(seg(pos[a][0], pos[a][1], pos[b][0], pos[b][1], 'faint')));
    PROJ_E.forEach(([a, b], i) => {
      const f = (t * 0.4 + hash(i, 3)) % 1.6;
      const dir = i % 2 ? [a, b] : [b, a];
      out.push(dot(lerp(pos[dir[0]][0], pos[dir[1]][0], f), lerp(pos[dir[0]][1], pos[dir[1]][1], f), 2.4, 'gold', { a: f < 1 ? 1 : 0, n: 5 }));
    });
    PROJ.forEach(([, , r], i) => {
      // The node a signal just reached glows a little brighter.
      out.push(dot(pos[i][0], pos[i][1], r * (1 + 0.15 * Math.sin(t * 1.4 + i * 0.9)), i < 4 ? 'node' : 'line'));
    });
    return out;
  },
};

/** Contact: a five-star shape broadcasting rings outward, like a message going out. */
const CON: [number, number, number][] = [[70, 70, 6], [190, 150, 4], [320, 96, 5], [276, 268, 4], [120, 330, 7]];
const CON_E: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4]];

export const contact: Scene = {
  still: 0.8,
  prims(t) {
    const out: Prim[] = [];
    const src = CON[4];
    for (let k = 0; k < 3; k++) {
      const f = ((t * 0.32 + k / 3) % 1);
      out.push(arc(src[0], src[1], 12 + f * 150, 0, TAU, 'faint', { a: 1 - f, n: 90 }));
    }
    const pos = CON.map(([x, y], i) => [x + 3 * Math.sin(t * 0.5 + i * 1.1), y + 3 * Math.cos(t * 0.4 + i)]);
    for (const [a, b] of CON_E) out.push(seg(pos[a][0], pos[a][1], pos[b][0], pos[b][1], 'line'));
    CON.forEach(([, , r], i) => out.push(dot(pos[i][0], pos[i][1], r, 'node')));
    return out;
  },
};
