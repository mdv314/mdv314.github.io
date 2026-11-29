import { arc, dot, poly, seg, type Prim, type Scene } from './prims';

/**
 * The four golden signals as a live 2×2 dashboard:
 * latency (a jittery trace), traffic (breathing bars), errors (a flat line that
 * occasionally spikes gold) and saturation (a gauge that fills and drains).
 */
const PANELS = [
  { x: 14, y: 20 },
  { x: 210, y: 20 },
  { x: 14, y: 214 },
  { x: 210, y: 214 },
];
const W = 176;
const H = 166;

function brackets(x: number, y: number, out: Prim[]): void {
  const L = 16;
  out.push(poly([x, y + L, x, y, x + L, y], 'faint'));
  out.push(poly([x + W - L, y, x + W, y, x + W, y + L], 'faint'));
  out.push(poly([x, y + H - L, x, y + H, x + L, y + H], 'faint'));
  out.push(poly([x + W - L, y + H, x + W, y + H, x + W, y + H - L], 'faint'));
}

export const signals: Scene = {
  still: 2.2,
  prims(t) {
    const out: Prim[] = [];
    for (const p of PANELS) brackets(p.x, p.y, out);

    // 1. Latency: a scrolling trace with a slow-request bump travelling through it.
    {
      const { x, y } = PANELS[0];
      const pts: number[] = [];
      const N = 36;
      const bump = ((t * 0.35) % 1.6) - 0.3;
      let last = 0;
      for (let i = 0; i <= N; i++) {
        const f = i / N;
        const k = f * 22 - t * 3;
        let v = Math.sin(k) * 0.35 + Math.sin(k * 2.7 + 1) * 0.18 + Math.sin(k * 6.1) * 0.07;
        v += Math.exp(-((f - bump) ** 2) / 0.004) * 1.6;
        last = y + H * 0.62 - v * 32;
        pts.push(x + 16 + f * (W - 32), last);
      }
      out.push(poly(pts, 'line'));
      out.push(seg(x + 16, y + H * 0.62 - 64, x + W - 16, y + H * 0.62 - 64, 'faint', { n: 10 })); // p99 threshold
      out.push(dot(x + W - 16, last, 3.2, 'node'));
    }

    // 2. Traffic: bars rising and falling with load.
    {
      const { x, y } = PANELS[1];
      const base = y + H - 24;
      for (let i = 0; i < 7; i++) {
        const h = 22 + 82 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.85)) * (0.6 + 0.4 * Math.sin(t * 0.4 + i));
        const bx = x + 22 + i * 20;
        out.push(poly([bx, base, bx, base - h, bx + 10, base - h, bx + 10, base], 'line', false, { n: 30 }));
      }
      out.push(seg(x + 14, base, x + W - 14, base, 'faint'));
    }

    // 3. Errors: a quiet baseline; every few seconds a spike scrolls through in gold.
    {
      const { x, y } = PANELS[2];
      const base = y + H * 0.68;
      const cycle = t / 3.2;
      const sx = 1.15 - (cycle % 1) * 1.4; // spike position, right → left
      const pts: number[] = [];
      const N = 36;
      let peakY = base;
      let peakX = x;
      for (let i = 0; i <= N; i++) {
        const f = i / N;
        const sp = Math.exp(-((f - sx) ** 2) / 0.0012) * 70;
        const yy = base - sp - Math.sin(f * 40 + t) * 1.5;
        if (base - yy > base - peakY) {
          peakY = yy;
          peakX = x + 16 + f * (W - 32);
        }
        pts.push(x + 16 + f * (W - 32), yy);
      }
      out.push(poly(pts, 'line'));
      const visible = sx > -0.05 && sx < 1.05 ? 1 : 0;
      out.push(dot(peakX, peakY, 4, 'node', { a: visible }));
      out.push(arc(peakX, peakY, 10 + ((t * 30) % 12), 0, Math.PI * 2, 'gold', { a: visible * 0.6, n: 14 }));
    }

    // 4. Saturation: a 270° gauge that fills toward the red line and drains.
    {
      const { x, y } = PANELS[3];
      const cx = x + W / 2;
      const cy = y + H / 2 + 8;
      const r = 54;
      const a0 = Math.PI * 0.75;
      const sweep = Math.PI * 1.5;
      const f = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.7));
      out.push(arc(cx, cy, r, a0, a0 + sweep, 'faint'));
      out.push(arc(cx, cy, r - 9, a0, a0 + sweep * f, 'line', { n: 70 }));
      const na = a0 + sweep * f;
      out.push(seg(cx, cy, cx + Math.cos(na) * (r - 18), cy + Math.sin(na) * (r - 18), 'gold'));
      out.push(dot(cx, cy, 4, 'node'));
      // limit tick at 90%
      const la = a0 + sweep * 0.9;
      out.push(seg(cx + Math.cos(la) * (r + 4), cy + Math.sin(la) * (r + 4), cx + Math.cos(la) * (r + 14), cy + Math.sin(la) * (r + 14), 'gold'));
    }
    return out;
  },
};
