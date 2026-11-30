import { arc, clamp01, dot, lerp, poly, seg, span, TAU, type Prim, type Scene } from './prims';

/**
 * The Riemann zeta function on the critical line, ζ(1/2 + iτ), traced in the complex plane
 * as τ climbs. The curve loops around and passes straight through the origin at every
 * nontrivial zero; each pass sends a gold ring outward. Values are precomputed at load with
 * Borwein's alternating-series method for the Dirichlet eta function.
 */
const T_MAX = 52;
const STEP = 0.01;
const SWEEP_TAU = 51;
const SWEEP = 18.5;
const CYCLE = 20;
const RATE = SWEEP_TAU / SWEEP;
const ZEROS = [14.1347, 21.022, 25.0109, 30.4249, 32.9351, 37.5862, 40.9187, 43.3271, 48.0052, 49.7738];

/** ζ(1/2 + iτ) via η(s) = -1/d_n Σ (-1)^k (d_k - d_n)/(k+1)^s and ζ = η / (1 - 2^{1-s}). */
function zetaTable(): Float64Array {
  const N = 80;
  const d = new Float64Array(N + 1);
  let term = 1;
  let acc = 0;
  for (let i = 0; i <= N; i++) {
    acc += term;
    d[i] = acc; // d_i = n Σ_{j≤i} (n+j-1)! 4^j / ((n-j)! (2j)!), term_0 = 1
    term *= (4 * (N + i) * (N - i)) / ((2 * i + 1) * (2 * i + 2));
  }
  const dn = d[N];
  const coef = new Float64Array(N);
  const lnk = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    coef[k] = ((k % 2 ? -1 : 1) * (d[k] - dn)) / dn / Math.sqrt(k + 1);
    lnk[k] = Math.log(k + 1);
  }
  const count = Math.round(T_MAX / STEP) + 1;
  const out = new Float64Array(count * 2);
  for (let j = 0; j < count; j++) {
    const tau = j * STEP;
    let er = 0, ei = 0;
    for (let k = 0; k < N; k++) {
      // (k+1)^{-s} = (k+1)^{-1/2} · e^{-iτ ln(k+1)}
      const ang = -tau * lnk[k];
      er -= coef[k] * Math.cos(ang);
      ei -= coef[k] * Math.sin(ang);
    }
    // 1 - 2^{1-s} = 1 - √2 · e^{-iτ ln 2}
    const ang = -tau * Math.LN2;
    const dr = 1 - Math.SQRT2 * Math.cos(ang);
    const di = -Math.SQRT2 * Math.sin(ang);
    const m = dr * dr + di * di;
    out[j * 2] = (er * dr + ei * di) / m;
    out[j * 2 + 1] = (ei * dr - er * di) / m;
  }
  return out;
}

const Z = zetaTable();
const LAST = Z.length / 2 - 1;

function zetaAt(tau: number): [number, number] {
  const x = Math.max(0, Math.min(LAST, tau / STEP));
  const i = Math.min(LAST - 1, Math.floor(x));
  const g = x - i;
  return [lerp(Z[i * 2], Z[i * 2 + 2], g), lerp(Z[i * 2 + 1], Z[i * 2 + 3], g)];
}

// Fit the swept part of the curve into the upper region, keeping its aspect ratio.
const FIT = (() => {
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  for (let j = 0; j * STEP <= SWEEP_TAU; j++) {
    const re = Z[j * 2], im = Z[j * 2 + 1];
    x0 = Math.min(x0, re); x1 = Math.max(x1, re);
    y0 = Math.min(y0, im); y1 = Math.max(y1, im);
  }
  const L = 30, R = 370, T = 25, B = 310;
  const s = Math.min((R - L) / (x1 - x0), (B - T) / (y1 - y0));
  const ox = (L + R) / 2 - ((x0 + x1) / 2) * s;
  const oy = (T + B) / 2 + ((y0 + y1) / 2) * s;
  return { s, ox, oy, L, R, T, B };
})();

const px = (re: number) => FIT.ox + re * FIT.s;
const py = (im: number) => FIT.oy - im * FIT.s;
const RING_MAX = Math.min(64, FIT.ox - 12, 388 - FIT.ox, FIT.oy - 12, 388 - FIT.oy);

/** Polyline of the curve for τ ∈ [lo, hi], clamped at τ = 0. */
function trail(lo: number, hi: number, count: number): number[] {
  const pts: number[] = [];
  for (let i = 0; i < count; i++) {
    const [re, im] = zetaAt(Math.max(0, lerp(lo, hi, i / (count - 1))));
    pts.push(px(re), py(im));
  }
  return pts;
}

const AX0 = 30;
const AX1 = 370;
const AY = 358;
const tx = (tau: number) => lerp(AX0, AX1, tau / T_MAX);

const phase = (t: number) => {
  const p = ((t % CYCLE) + CYCLE) % CYCLE;
  return { p, tau: Math.min(SWEEP_TAU, p * RATE), fade: span(p, 0, 1.2) * (1 - span(p, SWEEP + 0.5, CYCLE)) };
};

export const zeta: Scene = {
  still: 12,
  prims(t) {
    const out: Prim[] = [];
    const { tau, fade } = phase(t);

    // Axes through the origin.
    out.push(seg(FIT.L, FIT.oy, FIT.R, FIT.oy, 'faint', { a: 0.7 }));
    out.push(seg(FIT.ox, FIT.T, FIT.ox, FIT.B, 'faint', { a: 0.7 }));

    // Older trail, recent trail, head.
    out.push(poly(trail(tau - 22, tau - 6, 160), 'faint', false, { n: 600, a: fade * clamp01((tau - 6) / 16) }));
    out.push(poly(trail(tau - 6, tau, 120), 'line', false, { n: 700, a: fade * clamp01(tau / 6) }));
    const [hr, hi] = zetaAt(tau);
    out.push(dot(px(hr), py(hi), 5, 'node', { a: fade }));

    // Gold ring from the origin after the most recent zero.
    let since = Infinity;
    for (const z of ZEROS) if (tau >= z) since = (tau - z) / RATE;
    const f = since / 1.6;
    const on = f < 1;
    out.push(arc(FIT.ox, FIT.oy, on ? lerp(4, RING_MAX, Math.sqrt(f)) : 4, 0, TAU, 'gold', { n: 120, a: on ? fade * (1 - f) : 0 }));
    out.push(dot(FIT.ox, FIT.oy, 3, 'node'));

    // τ strip: axis, zero markers (dim until reached), cursor.
    out.push(seg(AX0, AY, AX1, AY, 'faint', { a: 0.8 }));
    for (const z of ZEROS) {
      out.push(dot(tx(z), AY, 3, 'faint', { a: 0.35 }));
      out.push(dot(tx(z), AY, 3, 'node', { a: tau >= z ? fade : 0 }));
    }
    out.push(seg(tx(tau), AY - 8, tx(tau), AY + 8, 'gold', { n: 10, a: Math.max(fade, 0.3) }));
    return out;
  },
};
