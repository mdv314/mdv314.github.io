import type { Engine, EngineParams, Targets } from '../types.ts';

const MAX = 120_000;

const CLOUD_END_S = Math.fround(0.40);
const REFORM_END_S = Math.fround(1.40);
const CLOUD_RATE = 4.5;
const REFORM_RATE = 8;
const EYE_BLEND_PX = 4;

export const GAUSSIAN_U_MIN = 1 / 16_777_216;

/**
 * Maps a uniform sample in `[0, 1)` into `(0, 1]` identically to the Rust engine,
 * preventing `log(u) > 0` (NaN in `sqrt(-2 * log(u))`) at the upper RNG edge.
 */
export function unitToGaussianU(unit: number): number {
  const flipped = Math.fround(1 - Math.fround(unit));
  if (!(flipped >= GAUSSIAN_U_MIN)) return GAUSSIAN_U_MIN;
  if (flipped > 1) return 1;
  return flipped;
}

export interface SnapEngine extends Engine {
  snap(): void;
}

/**
 * Pure JavaScript fallback particle engine matching the WASM engine's math and RNG.
 */
export function createJsEngine(): SnapEngine {
  const posX = new Float32Array(MAX);
  const posY = new Float32Array(MAX);
  const velX = new Float32Array(MAX);
  const velY = new Float32Array(MAX);
  const tgtX = new Float32Array(MAX);
  const tgtY = new Float32Array(MAX);
  const cloudX = new Float32Array(MAX);
  const cloudY = new Float32Array(MAX);
  const group = new Uint8Array(MAX);
  const out = new Float32Array(MAX * 4);

  let n = 0;
  let initN = 0;
  let since = 10.0;
  let rng = 2463534242;
  let cachedPos = out.subarray(0, 0);
  let cachedPosN = 0;

  function rnd(): number {
    let s = rng;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s = s >>> 0;
    rng = s;
    return (s >>> 8) * (1 / 16777216);
  }

  return {
    kind: 'js',
    max: MAX,

    pos(): Float32Array {
      if (cachedPosN !== n) {
        cachedPosN = n;
        cachedPos = out.subarray(0, n * 4);
      }
      return cachedPos;
    },

    setTargets(t: Targets): void {
      const clamped = Math.min(Math.max(0, t.n | 0), MAX, t.x.length, t.y.length, t.group.length);
      tgtX.set(t.x.subarray(0, clamped));
      tgtY.set(t.y.subarray(0, clamped));
      group.set(t.group.subarray(0, clamped));

      if (clamped > initN) {
        for (let i = initN; i < clamped; i++) {
          posX[i] = tgtX[i];
          posY[i] = tgtY[i];
          velX[i] = 0;
          velY[i] = 0;
        }
        initN = clamped;
      }
      n = clamped;

      for (let i = 0; i < clamped; i++) {
        const dx = posX[i] - tgtX[i];
        const dy = posY[i] - tgtY[i];
        const spd = Math.sqrt(velX[i] * velX[i] + velY[i] * velY[i]);
        const dist = Math.sqrt(dx * dx + dy * dy);
        const base = i * 4;
        out[base] = posX[i];
        out[base + 1] = posY[i];
        out[base + 2] = spd;
        out[base + 3] = dist;
      }
    },

    beginTransition(cloudCx: number, cloudCy: number): void {
      since = 0;
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.2831853;
        const u = unitToGaussianU(rnd());
        const r = Math.sqrt(-2 * Math.log(u)) * 170;
        cloudX[i] = cloudCx + Math.cos(a) * r * 1.7;
        cloudY[i] = cloudCy + Math.sin(a) * r * 0.85;
      }
    },

    snap(): void {
      since = 10.0;
      for (let i = 0; i < n; i++) {
        const tx = tgtX[i];
        const ty = tgtY[i];
        posX[i] = tx;
        posY[i] = ty;
        velX[i] = 0;
        velY[i] = 0;
        const base = i * 4;
        out[base] = tx;
        out[base + 1] = ty;
        out[base + 2] = 0;
        out[base + 3] = 0;
      }
    },

    step(dt: number, p: EngineParams): void {
      if (dt <= 0) return;
      const dt32 = Math.fround(dt);
      const previous = since;
      if (since < 100) since = Math.fround(since + dt32);
      if (n === 0) return;

      if (previous < REFORM_END_S) {
        const cloudDt = Math.max(0, Math.min(since, CLOUD_END_S) - previous);
        const reformDt = Math.max(0, since - Math.max(previous, CLOUD_END_S));
        const cloudRemaining = Math.exp(-CLOUD_RATE * cloudDt);
        const reformRemaining = since >= REFORM_END_S ? 0 : Math.exp(-REFORM_RATE * reformDt);
        for (let i = 0; i < n; i++) {
          const oldX = posX[i];
          const oldY = posY[i];
          const tx = tgtX[i];
          const ty = tgtY[i];
          const cx = group[i] === 255 ? tx : cloudX[i];
          const cy = group[i] === 255 ? ty : cloudY[i];
          const fromX = cloudDt > 0 ? cx + (oldX - cx) * cloudRemaining : oldX;
          const fromY = cloudDt > 0 ? cy + (oldY - cy) * cloudRemaining : oldY;
          const x = Math.fround(tx + (fromX - tx) * reformRemaining);
          const y = Math.fround(ty + (fromY - ty) * reformRemaining);
          posX[i] = x;
          posY[i] = y;
          velX[i] = 0;
          velY[i] = 0;
          const base = i * 4;
          out[base] = x;
          out[base + 1] = y;
          const mx = x - oldX;
          const my = y - oldY;
          const dx = x - tx;
          const dy = y - ty;
          out[base + 2] = reformRemaining === 0 ? 0 : Math.sqrt(mx * mx + my * my) / dt32;
          out[base + 3] = Math.sqrt(dx * dx + dy * dy);
        }
        return;
      }

      const dampDt = p.damp <= 0 ? 0 : p.damp >= 1 ? 1 : Math.pow(p.damp, dt * 60);
      const k = p.k;
      const r = p.R;
      const r2 = r * r;
      const invR = r > 0 ? 1 / r : 0;
      const ptrOn = p.pointerOn && r > 0;
      const px = p.px;
      const py = p.py;
      const innerR = p.innerR;
      const fInner = p.F * 0.6;
      const fPull = p.F * p.pull;
      const fSwirl = p.F * p.swirl;

      const kSpare = k * 0.3;

      for (let i = 0; i < n; i++) {
        const tx = tgtX[i];
        const ty = tgtY[i];
        const kEff = group[i] === 255 ? kSpare : k;
        let x = posX[i];
        let y = posY[i];
        let ax = (tx - x) * kEff;
        let ay = (ty - y) * kEff;

        if (ptrOn) {
          const dx = x - px;
          const dy = y - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const invD = 1 / d;
            const nx = dx * invD;
            const ny = dy * invD;
            const q = 1 - d * invR;
            const eye = Math.min(1, Math.max(0, (innerR + EYE_BLEND_PX / 2 - d) / EYE_BLEND_PX));
            const pullForce = -fPull * q;
            const radialForce = pullForce + eye * (fInner - pullForce);
            const swirlForce = fSwirl * q;
            ax += nx * radialForce - ny * swirlForce;
            ay += ny * radialForce + nx * swirlForce;
          }
        }

        const vx = (velX[i] + ax * dt) * dampDt;
        const vy = (velY[i] + ay * dt) * dampDt;
        x += vx * dt;
        y += vy * dt;

        velX[i] = vx;
        velY[i] = vy;
        posX[i] = x;
        posY[i] = y;

        const spd = Math.sqrt(vx * vx + vy * vy);
        const dxT = x - tx;
        const dyT = y - ty;
        const dist = Math.sqrt(dxT * dxT + dyT * dyT);
        const base = i * 4;
        out[base] = x;
        out[base + 1] = y;
        out[base + 2] = spd;
        out[base + 3] = dist;
      }
    },

    seed(count: number, w: number, h: number): void {
      const clamped = Math.min(Math.max(0, count | 0), MAX);
      const firstSeed = initN === 0;
      for (let i = 0; i < clamped; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        posX[i] = x;
        posY[i] = y;
        velX[i] = 0;
        velY[i] = 0;
        if (firstSeed || i >= initN) {
          tgtX[i] = x;
          tgtY[i] = y;
          group[i] = 255;
        }
        const dx = x - tgtX[i];
        const dy = y - tgtY[i];
        const base = i * 4;
        out[base] = x;
        out[base + 1] = y;
        out[base + 2] = 0;
        out[base + 3] = Math.sqrt(dx * dx + dy * dy);
      }
      n = clamped;
      if (clamped > initN) {
        initN = clamped;
      }
    },
  };
}
