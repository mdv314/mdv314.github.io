import { dot, lerp, poly, seg, smooth, span, type Prim, type Scene } from './prims';

/**
 * Viscous Burgers' equation u_t + u·u_x = ν·u_xx on a periodic domain, starting from a
 * sine wave. The crest overtakes the trough, the front steepens into a shock at x = π and
 * then viscosity wears it down. Solved once at load (finite volume, Rusanov flux) and
 * replayed; faint ghosts show where the wave was a moment ago.
 */
const NX = 96;
const NU = 0.025;
const T_END = 3.2;
const FRAMES = 80;
const PLAY = 6.5;
const HOLD = 1.2;
const RESET = 1.1;
const CYCLE = PLAY + HOLD + RESET;

function solve(): Float32Array[] {
  const dx = (2 * Math.PI) / NX;
  const dt = 0.004;
  let u: Float64Array = new Float64Array(NX).map((_, i) => Math.sin((i + 0.5) * dx));
  const frames: Float32Array[] = [Float32Array.from(u)];
  const steps = Math.round(T_END / dt);
  const every = steps / (FRAMES - 1);
  const flux = new Float64Array(NX);
  for (let s = 1; s <= steps; s++) {
    for (let i = 0; i < NX; i++) {
      const a = u[i];
      const b = u[(i + 1) % NX];
      const c = Math.max(Math.abs(a), Math.abs(b));
      flux[i] = 0.25 * (a * a + b * b) - 0.5 * c * (b - a) - (NU * (b - a)) / dx;
    }
    const next = new Float64Array(NX);
    for (let i = 0; i < NX; i++) next[i] = u[i] - (dt / dx) * (flux[i] - flux[(i - 1 + NX) % NX]);
    u = next;
    if (s % Math.round(every) === 0 && frames.length < FRAMES) frames.push(Float32Array.from(u));
  }
  while (frames.length < FRAMES) frames.push(Float32Array.from(u));
  return frames;
}

let FR: Float32Array[] | null = null;
const frames = () => (FR ??= solve());

/** Profile at simulation fraction f ∈ [0,1]. */
function profile(f: number): Float32Array {
  const F = frames();
  const x = Math.max(0, Math.min(1, f)) * (F.length - 1);
  const i = Math.min(F.length - 2, Math.floor(x));
  const g = x - i;
  const out = new Float32Array(NX);
  for (let k = 0; k < NX; k++) out[k] = lerp(F[i][k], F[i + 1][k], g);
  return out;
}

const X0 = 26;
const X1 = 374;
const MID = 214;
const AMP = 118;

function curve(u: Float32Array, mix?: { to: Float32Array; f: number }): number[] {
  const pts: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const k = i % NX;
    const v = mix ? lerp(u[k], mix.to[k], mix.f) : u[k];
    pts.push(X0 + (i / NX) * (X1 - X0), MID - v * AMP);
  }
  return pts;
}

/** Simulation fraction for scene time t (ease-in play, hold, then morph back). */
function phase(t: number): { f: number; reset: number } {
  const p = t % CYCLE;
  if (p < PLAY) return { f: smooth(p / PLAY) * 0.15 + (p / PLAY) * 0.85, reset: 0 };
  if (p < PLAY + HOLD) return { f: 1, reset: 0 };
  return { f: 1, reset: span(p, PLAY + HOLD, CYCLE) };
}

export const burgers: Scene = {
  still: 4.3,
  prims(t) {
    const out: Prim[] = [];
    const { f, reset } = phase(t);
    const u0 = profile(0);
    const now = profile(f);
    const mix = reset > 0 ? { to: u0, f: reset } : undefined;

    // Axes: u = 0 and the shock location x = π.
    out.push(seg(X0, MID, X1, MID, 'faint'));
    out.push(seg((X0 + X1) / 2, MID - AMP - 18, (X0 + X1) / 2, MID + AMP + 18, 'faint', { n: 24, a: 0.5 }));

    // Ghost profiles a little earlier in time.
    for (const lag of [0.36, 0.18]) {
      const g = profile(Math.max(0, f - lag));
      out.push(poly(curve(g, mix), 'faint', false, { n: 120, a: reset > 0 ? 1 - reset : 1 }));
    }
    out.push(poly(curve(now, mix), 'line', false, { n: 260 }));

    // Gold markers ride the crest and the trough as they collide.
    let hi = 0, lo = 0;
    for (let i = 1; i < NX; i++) {
      if (now[i] > now[hi]) hi = i;
      if (now[i] < now[lo]) lo = i;
    }
    for (const i of [hi, lo]) {
      const v = mix ? lerp(now[i], u0[i], mix.f) : now[i];
      out.push(dot(X0 + (i / NX) * (X1 - X0), MID - v * AMP, 4, 'node'));
    }
    return out;
  },
};
