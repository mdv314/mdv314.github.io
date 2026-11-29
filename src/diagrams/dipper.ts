import { arc, dot, hash, seg, span, TAU, type Prim, type Scene } from './prims';

/**
 * The Big Dipper wheeling around Polaris. The seven stars of Ursa Major circle the North
 * Star leaving faint trails (a long-exposure night sky), and every few seconds the two
 * pointer stars, Merak and Dubhe, trace a guide line out to Polaris.
 */
// Rough shape of the Dipper (screen space, y down), brightness → radius.
const STARS = {
  alkaid: [0, 22, 3.6],
  mizar: [52, 2, 3.8],
  alioth: [100, 6, 4.2],
  megrez: [140, 22, 2.6],
  phecda: [150, 72, 3.4],
  merak: [210, 78, 3.6],
  dubhe: [205, 18, 4.2],
} as const;
type Name = keyof typeof STARS;
const EDGES: [Name, Name][] = [
  ['alkaid', 'mizar'], ['mizar', 'alioth'], ['alioth', 'megrez'],
  ['megrez', 'phecda'], ['phecda', 'merak'], ['merak', 'dubhe'], ['dubhe', 'megrez'],
];

// Polaris sits along Merak→Dubhe (the real distance is ~5×; shortened to fit).
const PX = STARS.dubhe[0] + (STARS.dubhe[0] - STARS.merak[0]) * 3.1;
const PY = STARS.dubhe[1] + (STARS.dubhe[1] - STARS.merak[1]) * 3.1;
const SCALE = 0.72;
const POLE = { x: 200, y: 200 };

/** Offsets of each Dipper star from Polaris, scaled. */
const REL = Object.fromEntries(
  Object.entries(STARS).map(([k, [x, y, r]]) => [k, [(x - PX) * SCALE, (y - PY) * SCALE, r]]),
) as Record<Name, [number, number, number]>;

const OMEGA = (Math.PI * 2) / 48; // one turn every 48 s

/** Background stars of the long exposure: radius, starting angle, trail length, brightness. */
const FIELD = Array.from({ length: 16 }, (_, i) => ({
  r: 34 + hash(i, 11) * 150,
  a: hash(i, 12) * TAU,
  len: 0.35 + hash(i, 13) * 0.6,
  bright: hash(i, 14) > 0.7,
}));
const TRAIL = 0.75; // radians of trail behind each star

export const dipper: Scene = {
  still: 0,
  prims(t) {
    const out: Prim[] = [];
    // Counter-clockwise on screen, as the northern sky turns. Start tilted so the Dipper sits below the pole.
    const rot = -OMEGA * t + 2.1;
    const c = Math.cos(rot), s = Math.sin(rot);
    const at = (n: Name): [number, number] => {
      const [x, y] = REL[n];
      return [POLE.x + x * c - y * s, POLE.y + x * s + y * c];
    };

    // Long-exposure trails of fainter background stars.
    for (const f of FIELD) {
      const a = f.a + rot;
      out.push(arc(POLE.x, POLE.y, f.r, a, a + f.len, 'faint', { n: Math.round(f.r * f.len * 0.3), a: f.bright ? 1 : 0.6 }));
      out.push(dot(POLE.x + Math.cos(a) * f.r, POLE.y + Math.sin(a) * f.r, f.bright ? 2 : 1.4, 'line', { n: f.bright ? 5 : 3 }));
    }

    // Dipper trails: arcs around the pole, behind each star's direction of travel.
    for (const n of Object.keys(STARS) as Name[]) {
      const [x, y] = REL[n];
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x) + rot;
      out.push(arc(POLE.x, POLE.y, r, a, a + TRAIL, 'faint', { n: Math.round(r * TRAIL * 0.32) }));
    }

    // Asterism lines.
    for (const [a, b] of EDGES) {
      const [x1, y1] = at(a);
      const [x2, y2] = at(b);
      out.push(seg(x1, y1, x2, y2, 'line'));
    }

    // The pointers: Merak → Dubhe → Polaris, drawn out every 7 s.
    const p = t % 7;
    const grow = span(p, 1, 3) * (1 - span(p, 5.5, 6.6));
    const [mx, my] = at('merak');
    const [dx, dy] = at('dubhe');
    out.push(seg(dx, dy, POLE.x, POLE.y, 'gold', { from: 0.06, to: Math.max(0.07, grow * 0.94), a: grow > 0.01 ? 0.8 : 0, n: 40 }));
    out.push(seg(mx, my, dx, dy, 'gold', { a: grow > 0.01 ? 0.8 : 0, n: 14 }));

    // Stars.
    for (const n of Object.keys(STARS) as Name[]) {
      const [x, y] = at(n);
      const tw = 1 + 0.12 * Math.sin(t * 2.3 + x * 0.1);
      out.push(dot(x, y, REL[n][2] * tw, 'node'));
    }

    // Polaris, steady at the pole, with a slow halo.
    out.push(dot(POLE.x, POLE.y, 5.2, 'node'));
    out.push(arc(POLE.x, POLE.y, 13 + 2 * Math.sin(t * 1.2), 0, Math.PI * 2, 'gold', { n: 18, a: 0.6 }));
    return out;
  },
};
