import { dot, hash, lerp, seg, smooth, span, type Prim, type Scene, type Tone } from './prims';

/**
 * Bottom-up merge sort of sixteen bars. Each pass merges neighbouring runs of width 1, 2,
 * 4, 8: the two runs being merged glow gold, the next-smallest element hops into place
 * while the rest of the runs slide over, and a bracket underlines the active range. Once
 * sorted, a gold sweep runs across the bars and they scatter into the next shuffle. The
 * steps for a few seeded shuffles are precomputed at load and replayed.
 */
const N = 16;
const PERMS = 4;
const SORT = 9.8;
const HOLD = 2.0;
const SHUFFLE = 2.2;
const CYCLE = SORT + HOLD + SHUFFLE;

const XL = 40;
const XR = 360;
const BASE = 318;
const slotX = (i: number) => XL + (i * (XR - XL)) / (N - 1);
const height = (v: number) => 18 + (v + 1) * 14; // v ∈ 0..15 → 32..242

interface Step {
  /** Slot of each value before / after this step. */
  from: number[];
  to: number[];
  /** Active merge range [lo, hi), placed prefix length, start of the remaining right run. */
  lo: number;
  hi: number;
  placed: number;
  split: number;
  splitAfter: number;
  /** Value placed this step (it hops over the left run if it comes from the right). */
  moving: number;
}

/** Seeded Fisher–Yates shuffle of 0..N-1. */
function shuffle(seed: number): number[] {
  const a = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(hash(seed * 17.3 + 1.7, i * 3.1) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const slotsOf = (arr: number[]) => {
  const s = new Array<number>(N);
  arr.forEach((v, i) => (s[v] = i));
  return s;
};

/** Merge steps for one shuffle: one step per placement, until one run is exhausted. */
function plan(start: number[]): Step[] {
  const arr = start.slice();
  const steps: Step[] = [];
  for (let w = 1; w < N; w *= 2) {
    for (let lo = 0; lo < N; lo += 2 * w) {
      const hi = Math.min(N, lo + 2 * w);
      let i = lo; // next slot to fill = head of the left run
      let j = Math.min(N, lo + w); // head of the right run
      while (i < j && j < hi) {
        const before = slotsOf(arr);
        const split = j;
        let moving: number;
        if (arr[j] < arr[i]) {
          // Rotate the right head into slot i; the left remainder slides over by one.
          const v = arr[j];
          arr.splice(j, 1);
          arr.splice(i, 0, v);
          moving = v;
          j++;
        } else {
          moving = arr[i];
        }
        steps.push({ from: before, to: slotsOf(arr), lo, hi, placed: i - lo, split, splitAfter: j, moving });
        i++;
      }
    }
  }
  return steps;
}

const ORDERS = Array.from({ length: PERMS }, (_, c) => shuffle(c + 3));
const PLANS = ORDERS.map(plan);

function bar(out: Prim[], x: number, v: number, lift: number, tone: Tone) {
  const top = BASE - height(v) - lift;
  const bottom = BASE - lift;
  out.push(seg(x - 1.4, bottom, x - 1.4, top, tone));
  out.push(seg(x + 1.4, bottom, x + 1.4, top, tone));
  out.push(dot(x, top - 2, 2.2, tone === 'gold' ? 'node' : tone));
}

export const mergesort: Scene = {
  still: 5.2,
  prims(t) {
    const out: Prim[] = [];
    const tt = ((t % (CYCLE * PERMS)) + CYCLE * PERMS) % (CYCLE * PERMS);
    const c = Math.floor(tt / CYCLE);
    const p = tt - c * CYCLE;
    const steps = PLANS[c];

    out.push(seg(XL - 14, BASE + 4, XR + 14, BASE + 4, 'faint'));

    const xs = new Array<number>(N);
    const lifts = new Array<number>(N).fill(0);
    const tones = new Array<Tone>(N);

    if (p < SORT) {
      const sx = (p / SORT) * steps.length;
      const si = Math.min(steps.length - 1, Math.floor(sx));
      const f = sx - si;
      const st = steps[si];
      const e = smooth(f / 0.8);
      for (let v = 0; v < N; v++) {
        xs[v] = slotX(lerp(st.from[v], st.to[v], e));
        const slot = st.from[v];
        if (v === st.moving) tones[v] = 'node';
        else if (slot < st.lo) tones[v] = 'line';
        else if (slot >= st.hi) tones[v] = 'faint';
        else tones[v] = slot < st.lo + st.placed ? 'line' : 'gold';
      }
      if (st.from[st.moving] !== st.to[st.moving]) lifts[st.moving] = Math.sin(Math.PI * Math.min(1, e)) * 22;

      // Bracket glides to the next merge on the last step of this one.
      const nx = steps[si + 1];
      const g = nx && (nx.lo !== st.lo || nx.hi !== st.hi) ? e : 0;
      const lo = lerp(st.lo, nx ? nx.lo : st.lo, g);
      const hi = lerp(st.hi, nx ? nx.hi : st.hi, g);
      const split = lerp(st.split, st.splitAfter, e);
      const fade = Math.min(span(p, 0, 0.3), 1 - span(p, SORT - 0.4, SORT));
      bracket(out, lo, hi, g > 0 ? -1 : split, fade);
    } else {
      const q = p - SORT;
      const next = slotsOf(ORDERS[(c + 1) % PERMS]);
      for (let v = 0; v < N; v++) {
        if (q < HOLD) {
          xs[v] = slotX(v);
          const sweep = lerp(-0.15, 1.15, span(q, 0.25, 1.15));
          const d = Math.abs(v / (N - 1) - sweep);
          tones[v] = d < 0.04 ? 'node' : d < 0.12 ? 'gold' : 'line';
        } else {
          const r = q - HOLD;
          const d0 = hash(v * 5.7 + c, 9.1) * 0.7;
          const g = span(r, d0, d0 + 1.3);
          xs[v] = slotX(lerp(v, next[v], g));
          lifts[v] = Math.sin(Math.PI * g) * (10 + hash(v, c * 2.3) * 22);
          tones[v] = g > 0 && g < 1 ? 'gold' : r < d0 ? 'line' : 'faint';
        }
      }
      bracket(out, 0, N, -1, 0);
    }

    for (let v = 0; v < N; v++) bar(out, xs[v], v, lifts[v], tones[v]);
    return out;
  },
};

/** Bracket under a fractional slot range [lo, hi). */
function bracket(out: Prim[], lo: number, hi: number, split: number, a: number) {
  const y = BASE + 14;
  const x0 = lerp(XL, XR, lo / (N - 1)) - 9;
  const x1 = lerp(XL, XR, (hi - 1) / (N - 1)) + 9;
  const xm = lerp(XL, XR, (Math.min(hi - 1, Math.max(lo + 1, split)) - 0.5) / (N - 1));
  const showMid = split > lo + 0.01 && split < hi - 0.01 ? a : 0;
  out.push(seg(x0, y, x1, y, 'faint', { n: 70, a }));
  out.push(seg(x0, y - 6, x0, y, 'faint', { n: 4, a }));
  out.push(seg(x1, y - 6, x1, y, 'faint', { n: 4, a }));
  out.push(seg(xm, y, xm, y + 6, 'line', { n: 4, a: showMid }));
}
