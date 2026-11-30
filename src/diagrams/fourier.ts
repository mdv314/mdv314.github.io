import { arc, clamp01, dot, lerp, poly, seg, span, TAU, type Prim, type Scene } from './prims';

/**
 * The Fourier transform as winding. A raised signal of three cosines (2, 3 and 5 cycles per
 * unit) is wrapped around the origin at a scanning frequency f: r = g(t), angle = -2πft.
 * Its centre of mass (gold, magnified 3×, with a gently tapered Hann weighting so the
 * peaks come out clean) only swings away from the origin when f matches a component, and
 * its distance traces out |ĝ(f)| below, one spike per frequency in the signal.
 */
const T = 3;
const N = 300;
const COMPS: [number, number][] = [[2, 0.7], [3, 0.45], [5, 0.55]];
const F_MAX = 6;
const SWEEP = 17.5;
const START = 0.6;
const CYCLE = 20;
const RATE = F_MAX / SWEEP;
const MAG = 3;

const TS = new Float64Array(N);
const G = new Float64Array(N);
const W = new Float64Array(N);
let lo = Infinity;
for (let i = 0; i < N; i++) {
  const t = (i / (N - 1)) * T;
  let v = 0;
  for (const [f, a] of COMPS) v += a * Math.cos(TAU * f * t);
  TS[i] = t;
  G[i] = v;
  W[i] = 0.5 - 0.5 * Math.cos((TAU * i) / (N - 1));
  lo = Math.min(lo, v);
}
const OFFSET = -lo + 0.05;
let G_MAX = 0;
for (let i = 0; i < N; i++) G_MAX = Math.max(G_MAX, (G[i] += OFFSET));
let W_SUM = 0;
for (let i = 0; i < N; i++) W_SUM += W[i];

/** Weighted centre of mass of the wound signal at frequency f. */
function com(f: number): [number, number] {
  let x = 0, y = 0;
  for (let i = 0; i < N; i++) {
    const ang = -TAU * f * TS[i];
    x += W[i] * G[i] * Math.cos(ang);
    y += W[i] * G[i] * Math.sin(ang);
  }
  return [x / W_SUM, y / W_SUM];
}

// Spectrum, precomputed once.
const SN = 241;
const SPEC = new Float64Array(SN);
for (let i = 0; i < SN; i++) SPEC[i] = Math.hypot(...com((i / (SN - 1)) * F_MAX));

// Layout: signal strip on top, winding in the middle, spectrum strip at the bottom.
const X0 = 30, X1 = 370;
const SIG_TOP = 30, SIG_BASE = 94;
const CX = 200, CY = 197, R = 82;
const SP_BASE = 364, SP_H = 60;

const sx = (t: number) => lerp(X0, X1, t / T);
const sy = (g: number) => SIG_BASE - (g / G_MAX) * (SIG_BASE - SIG_TOP);
const fx = (f: number) => lerp(X0, X1, f / F_MAX);
// Soft clip so the DC spike at f = 0 doesn't flatten the component peaks.
const PEAK = Math.max(...COMPS.map(([, a]) => a / 2));
const fy = (m: number) => SP_BASE - SP_H * Math.tanh((m / PEAK) * 0.9);
const comX = (x: number) => CX + (x / G_MAX) * R * MAG;
const comY = (y: number) => CY + (y / G_MAX) * R * MAG;

const SIGNAL = (() => {
  const pts: number[] = [];
  for (let i = 0; i < N; i++) pts.push(sx(TS[i]), sy(G[i]));
  return pts;
})();

function specAt(f: number): number {
  const x = clamp01(f / F_MAX) * (SN - 1);
  const i = Math.min(SN - 2, Math.floor(x));
  return lerp(SPEC[i], SPEC[i + 1], x - i);
}

const phase = (t: number) => {
  const p = ((t % CYCLE) + CYCLE) % CYCLE;
  return {
    f: clamp01((p - START) / SWEEP) * F_MAX,
    fade: span(p, 0, 0.8) * (1 - span(p, START + SWEEP + 0.6, CYCLE)),
  };
};

export const fourier: Scene = {
  still: 15.4,
  prims(t) {
    const out: Prim[] = [];
    const { f, fade } = phase(t);

    // Signal g(t) and its baseline.
    out.push(seg(X0, SIG_BASE, X1, SIG_BASE, 'faint', { a: 0.7 }));
    out.push(poly(SIGNAL, 'line', false, { n: 420, a: fade }));

    // Winding: axes, mean-radius circle, the wound curve.
    out.push(seg(CX - R - 6, CY, CX + R + 6, CY, 'faint', { a: 0.6 }));
    out.push(seg(CX, CY - R - 6, CX, CY + R + 6, 'faint', { a: 0.6 }));
    out.push(arc(CX, CY, (OFFSET / G_MAX) * R, 0, TAU, 'faint', { a: 0.5 }));
    const wound: number[] = [];
    for (let i = 0; i < N; i++) {
      const ang = -TAU * f * TS[i];
      const r = (G[i] / G_MAX) * R;
      wound.push(CX + Math.cos(ang) * r, CY + Math.sin(ang) * r);
    }
    out.push(poly(wound, 'line', false, { n: 620, a: fade }));

    // Centre of mass and its arm from the origin.
    const [mx, my] = com(f);
    const px = comX(mx), py = comY(my);
    out.push(seg(CX, CY, px, py, 'gold', { n: 16, a: fade * 0.8 }));
    out.push(dot(px, py, 5, 'node', { a: fade, n: 40 }));

    // Spectrum strip: axis, component ticks, curve revealed up to f, cursor.
    out.push(seg(X0, SP_BASE, X1, SP_BASE, 'faint', { a: 0.8 }));
    for (const [c] of COMPS) {
      out.push(dot(fx(c), SP_BASE + 7, 2.5, 'faint', { a: 0.4 }));
      out.push(dot(fx(c), SP_BASE + 7, 2.5, 'node', { a: f >= c ? fade : 0 }));
    }
    const cur = specAt(f);
    const spec: number[] = [];
    for (let i = 0; i < SN; i++) {
      const fi = (i / (SN - 1)) * F_MAX;
      if (fi <= f) spec.push(fx(fi), fy(SPEC[i]));
      else spec.push(fx(f), fy(cur));
    }
    out.push(poly(spec, 'line', false, { n: 380, a: fade * clamp01(f / 0.15) }));
    out.push(seg(fx(f), SP_BASE - SP_H - 4, fx(f), SP_BASE + 4, 'faint', { n: 24, a: fade * 0.6 }));
    out.push(dot(fx(f), fy(cur), 3.5, 'node', { a: fade, n: 18 }));

    // Flash at the most recent component crossing: ring on the peak and on the centre of mass.
    let since = Infinity;
    let hit = COMPS[0][0];
    for (const [c] of COMPS) if (f >= c) { since = (f - c) / RATE; hit = c; }
    const k = since / 1.4;
    const on = k < 1;
    const rr = on ? lerp(4, 30, Math.sqrt(k)) : 4;
    const ra = on ? fade * (1 - k) : 0;
    out.push(arc(fx(hit), fy(specAt(hit)), rr, 0, TAU, 'gold', { n: 80, a: ra }));
    const [hx, hy] = com(hit);
    out.push(arc(comX(hx), comY(hy), rr * 0.8, 0, TAU, 'gold', { n: 70, a: ra }));
    return out;
  },
};
