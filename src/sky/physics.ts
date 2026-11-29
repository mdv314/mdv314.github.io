/**
 * Star physics (DESIGN.md §6.3–6.5). `JsEngine.step` is the line-for-line twin of
 * `engine/src/lib.rs::step`; the WASM build is preferred and this is the fallback.
 */

export const TUNE = {
  /** Spring stiffness toward an assembling target / toward the sky home. */
  kAssemble: 34,
  kIdle: 17,
  /** Velocity damping per 60 fps frame. */
  damping: 0.88,
  /** Magnet radius (px) and force. */
  radius: 130,
  force: 4200,
  /** Sky parallax: homeY − scrollY × parallax. */
  parallax: 0.04,
  /** Visibility: 1 within `inner` × viewport-height/800 of centre, 0 beyond inner + ramp. */
  inner: 200,
  ramp: 300,
  /** Section text turns solid above this visibility; solid opacity rises at `solidRate`/s. */
  solidAt: 0.97,
  solidRate: 2.5,
} as const;

export interface StarBuffers {
  /** Sky home, normalised 0..1 of the viewport. */
  homeX: Float32Array;
  homeY: Float32Array;
  /** Commit threshold s ∈ [0, 1). */
  seedS: Float32Array;
  /** Section index, or −1 for a free sky star. */
  sec: Int32Array;
  /** Target in CSS px: x in viewport coords, y relative to the section top. */
  tx: Float32Array;
  ty: Float32Array;
  posX: Float32Array;
  posY: Float32Array;
  velX: Float32Array;
  velY: Float32Array;
  /** Assembly amount e written by step(). */
  ease: Float32Array;
  /** Per section: sectionTop − scrollY, and visibility v. */
  secOff: Float32Array;
  secVis: Float32Array;
}

export interface StepArgs {
  n: number;
  dt: number;
  w: number;
  h: number;
  par: number;
  px: number;
  py: number;
  mag: boolean;
  r: number;
  f: number;
  kAsm: number;
  kIdle: number;
  damp: number;
  /** Page scroll since the last step (px) and the sky parallax rate. */
  dsy: number;
  parRate: number;
}

export interface Engine extends StarBuffers {
  readonly kind: 'wasm' | 'js';
  readonly max: number;
  readonly maxSec: number;
  step(a: StepArgs): void;
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Visibility of a section (DESIGN.md §6.4), generalised for sections taller than the
 * viewport: the "centre" may sit anywhere in the span where the section fills the screen.
 * For a section no taller than the viewport this is exactly
 * `clamp(1 − (|centre − vh/2| − 200) / 300)` (scaled by vh/800).
 */
export function visibility(top: number, height: number, vh: number): number {
  const half = Math.min(height, vh) / 2;
  const a = top + half;
  const b = top + height - half;
  const c = vh / 2;
  const d = c < a ? a - c : c > b ? c - b : 0;
  const s = vh / 800;
  return clamp01(1 - (d - TUNE.inner * s) / (TUNE.ramp * s));
}

/** Assembly amount for a star with threshold `s` in a section with visibility `v`. */
export function assembly(v: number, s: number): number {
  const t = clamp01((v - s * 0.85) / 0.15);
  return t * t * (3 - 2 * t);
}

export function wrap(v: number, h: number): number {
  const r = v - Math.trunc(v / h) * h;
  return r < 0 ? r + h : r;
}

export class JsEngine implements Engine {
  readonly kind = 'js' as const;
  readonly homeX: Float32Array;
  readonly homeY: Float32Array;
  readonly seedS: Float32Array;
  readonly sec: Int32Array;
  readonly tx: Float32Array;
  readonly ty: Float32Array;
  readonly posX: Float32Array;
  readonly posY: Float32Array;
  readonly velX: Float32Array;
  readonly velY: Float32Array;
  readonly ease: Float32Array;
  readonly secOff: Float32Array;
  readonly secVis: Float32Array;

  constructor(readonly max = 100_000, readonly maxSec = 64) {
    const f = () => new Float32Array(max);
    this.homeX = f(); this.homeY = f(); this.seedS = f();
    this.sec = new Int32Array(max);
    this.tx = f(); this.ty = f();
    this.posX = f(); this.posY = f(); this.velX = f(); this.velY = f(); this.ease = f();
    this.secOff = new Float32Array(maxSec);
    this.secVis = new Float32Array(maxSec);
  }

  step({ n, dt, w, h, par, px, py, mag, r, f, kAsm, kIdle, damp, dsy, parRate }: StepArgs): void {
    const { homeX, homeY, seedS, sec, tx, ty, posX, posY, velX, velY, ease, secOff, secVis, maxSec } = this;
    const r2 = r * r;
    n = Math.max(0, Math.min(n, this.max));
    for (let i = 0; i < n; i++) {
      let hx = homeX[i] * w;
      let hy = wrap(homeY[i] * h - par, h);
      let k = kIdle;
      let e = 0;
      const si = sec[i];
      if (si >= 0 && si < maxSec) {
        const t = clamp01((secVis[si] - seedS[i] * 0.85) / 0.15);
        e = t * t * (3 - 2 * t);
        if (e > 0) {
          hx += (tx[i] - hx) * e;
          hy += (ty[i] + secOff[si] - hy) * e;
          k = kAsm;
        }
      }
      const x = posX[i];
      // Carry stars with the scroll in proportion to how assembled they were.
      const pe = ease[i];
      let y = posY[i] - dsy * (pe + (1 - pe) * parRate);
      // A resting star whose home wrapped past the viewport edge follows it round
      // instead of flying across the screen.
      if (e === 0) {
        const gap = hy - y;
        if (gap > h * 0.5) y += h;
        else if (gap < -h * 0.5) y -= h;
      }
      let ax = (hx - x) * k;
      let ay = (hy - y) * k;
      if (mag) {
        const dx = x - px;
        const dy = y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const q = 1 - d / r;
          const ux = dx / d;
          const uy = dy / d;
          if (d < 16) {
            ax += ux * f * 0.6;
            ay += uy * f * 0.6;
          } else {
            ax -= ux * f * 0.5 * q;
            ay -= uy * f * 0.5 * q;
          }
          ax += -uy * f * 0.34 * q;
          ay += ux * f * 0.34 * q;
        }
      }
      const vx = (velX[i] + ax * dt) * damp;
      const vy = (velY[i] + ay * dt) * damp;
      velX[i] = vx;
      velY[i] = vy;
      posX[i] = x + vx * dt;
      posY[i] = y + vy * dt;
      ease[i] = e;
    }
  }
}

interface WasmExports {
  memory: WebAssembly.Memory;
  max_n(): number;
  max_sec(): number;
  home_x_ptr(): number;
  home_y_ptr(): number;
  seed_s_ptr(): number;
  sec_ptr(): number;
  tx_ptr(): number;
  ty_ptr(): number;
  pos_x_ptr(): number;
  pos_y_ptr(): number;
  vel_x_ptr(): number;
  vel_y_ptr(): number;
  ease_ptr(): number;
  sec_off_ptr(): number;
  sec_vis_ptr(): number;
  step(n: number, dt: number, w: number, h: number, par: number, px: number, py: number, mag: number, r: number, f: number, kAsm: number, kIdle: number, damp: number, dsy: number, parRate: number): void;
}

/** Wrap an instantiated engine.wasm. The module allocates nothing, so its memory never grows and the views stay valid. */
export function wasmEngine(instance: WebAssembly.Instance): Engine {
  const ex = instance.exports as unknown as WasmExports;
  const buf = ex.memory.buffer;
  const max = ex.max_n();
  const maxSec = ex.max_sec();
  const f = (ptr: number, len = max) => new Float32Array(buf, ptr, len);
  return {
    kind: 'wasm',
    max,
    maxSec,
    homeX: f(ex.home_x_ptr()),
    homeY: f(ex.home_y_ptr()),
    seedS: f(ex.seed_s_ptr()),
    sec: new Int32Array(buf, ex.sec_ptr(), max),
    tx: f(ex.tx_ptr()),
    ty: f(ex.ty_ptr()),
    posX: f(ex.pos_x_ptr()),
    posY: f(ex.pos_y_ptr()),
    velX: f(ex.vel_x_ptr()),
    velY: f(ex.vel_y_ptr()),
    ease: f(ex.ease_ptr()),
    secOff: f(ex.sec_off_ptr(), maxSec),
    secVis: f(ex.sec_vis_ptr(), maxSec),
    step: (a) => ex.step(a.n, a.dt, a.w, a.h, a.par, a.px, a.py, a.mag ? 1 : 0, a.r, a.f, a.kAsm, a.kIdle, a.damp, a.dsy, a.parRate),
  };
}
