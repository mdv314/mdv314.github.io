import { describe, expect, it } from 'vitest';
import type { EngineParams, Targets } from '../types.ts';
import { createJsEngine, GAUSSIAN_U_MIN, unitToGaussianU } from './fallback.ts';
import { createWasmEngine } from './wasm.ts';

interface NodeFs {
  readFileSync(path: URL): Uint8Array;
}

function loadWasmBytes(): Uint8Array<ArrayBuffer> {
  const proc = (
    globalThis as unknown as {
      process?: { getBuiltinModule?(id: string): NodeFs | undefined };
    }
  ).process;
  const fs = proc?.getBuiltinModule?.('node:fs');
  if (!fs) {
    throw new Error('node:fs builtin module unavailable in this test environment');
  }
  const raw = fs.readFileSync(new URL('./engine.wasm', import.meta.url));
  const copy = new Uint8Array(new ArrayBuffer(raw.byteLength));
  copy.set(raw);
  return copy;
}

function makeTargets(n: number, w: number, h: number, offset = 0): Targets {
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const group = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const t = (i + offset) * 0.61803398875;
    if (i % 10 === 9) {
      x[i] = (i % w);
      y[i] = h + 40;
      group[i] = 255;
    } else {
      x[i] = 200 + ((t * 731) % (w - 400));
      y[i] = 120 + ((t * 419) % (h - 240));
      group[i] = (3 + (i % 5)) as Targets['group'][number];
    }
  }
  return { n, x, y, group };
}

describe('particle engine WASM vs JS parity', () => {
  it('matches within max |Δpos| < 0.05 across 300 steps with transition and pointer', async () => {
    const wasm = await createWasmEngine(loadWasmBytes());
    const js = createJsEngine();

    expect(wasm.kind).toBe('wasm');
    expect(js.kind).toBe('js');
    expect(wasm.max).toBe(120_000);
    expect(js.max).toBe(120_000);

    // Non-multiple of 4 to exercise both SIMD128 and scalar tail in WASM
    const N = 10_003;
    const W = 1280;
    const H = 720;

    wasm.seed(N, W, H);
    js.seed(N, W, H);

    const t1 = makeTargets(N, W, H, 0);
    const t2 = makeTargets(N, W, H, 137);
    wasm.setTargets(t1);
    js.setTargets(t1);

    expect(wasm.pos().length).toBe(N * 4);
    expect(js.pos().length).toBe(N * 4);

    const params: EngineParams = {
      k: 38,
      damp: 0.9,
      R: 126,
      F: 5200,
      innerR: 18,
      pull: 0.55,
      swirl: 0.35,
      px: 640,
      py: 360,
      pointerOn: false,
    };

    let maxPosDiff = 0;
    let maxSpdDiff = 0;
    let maxDistDiff = 0;
    let nonFiniteCount = 0;
    const dtSchedule = [1 / 60, 1 / 45, 1 / 120, 1 / 35, 1 / 60];

    for (let stepIdx = 0; stepIdx < 300; stepIdx++) {
      if (stepIdx === 40) {
        wasm.setTargets(t2);
        js.setTargets(t2);
        wasm.beginTransition(W / 2, H / 2);
        js.beginTransition(W / 2, H / 2);
      }

      if (stepIdx >= 60 && stepIdx < 240) {
        params.pointerOn = true;
        params.px = 640 + Math.sin(stepIdx * 0.07) * 220;
        params.py = 360 + Math.cos(stepIdx * 0.05) * 110;
      } else {
        params.pointerOn = false;
      }

      const dt = dtSchedule[stepIdx % dtSchedule.length];
      wasm.step(dt, params);
      js.step(dt, params);

      const wp = wasm.pos();
      const jp = js.pos();
      for (let i = 0; i < N; i++) {
        const b = i * 4;
        const wx = wp[b];
        const wy = wp[b + 1];
        const ws = wp[b + 2];
        const wd = wp[b + 3];
        const jx = jp[b];
        const jy = jp[b + 1];
        const js_ = jp[b + 2];
        const jd = jp[b + 3];
        if (
          !Number.isFinite(wx) ||
          !Number.isFinite(wy) ||
          !Number.isFinite(ws) ||
          !Number.isFinite(wd) ||
          !Number.isFinite(jx) ||
          !Number.isFinite(jy) ||
          !Number.isFinite(js_) ||
          !Number.isFinite(jd)
        ) {
          nonFiniteCount++;
        }
        const dx = Math.abs(wx - jx);
        const dy = Math.abs(wy - jy);
        const ds = Math.abs(ws - js_);
        const dd = Math.abs(wd - jd);
        if (dx > maxPosDiff) maxPosDiff = dx;
        if (dy > maxPosDiff) maxPosDiff = dy;
        if (ds > maxSpdDiff) maxSpdDiff = ds;
        if (dd > maxDistDiff) maxDistDiff = dd;
      }
    }

    console.log(
      `[parity] N=${N}, 300 variable-dt steps: max |Δpos|=${maxPosDiff.toExponential(3)}, max |Δspeed|=${maxSpdDiff.toExponential(3)}, max |Δdist|=${maxDistDiff.toExponential(3)}`,
    );

    expect(nonFiniteCount).toBe(0);
    expect(Number.isFinite(maxPosDiff)).toBe(true);
    expect(Number.isFinite(maxSpdDiff)).toBe(true);
    expect(Number.isFinite(maxDistDiff)).toBe(true);
    expect(maxPosDiff).toBeLessThan(0.05);
    expect(maxSpdDiff).toBeLessThan(0.1);
    expect(maxDistDiff).toBeLessThan(0.05);
  });

  it('clamps Gaussian RNG domain into (0, 1] identically at endpoints in Rust and JS', async () => {
    const { instance } = await WebAssembly.instantiate(loadWasmBytes());
    const wasmFn = (instance.exports as { unit_to_gaussian_u: (u: number) => number })
      .unit_to_gaussian_u;

    const endpoints = [0, 1e-12, 0.5, 1 - 1 / 16_777_216, 1 - 1e-7, 1, -0.25, 1.5];
    for (const raw of endpoints) {
      const uJs = unitToGaussianU(raw);
      const uWasm = wasmFn(raw);
      expect(uJs).toBeGreaterThan(0);
      expect(uJs).toBeLessThanOrEqual(1);
      expect(uWasm).toBeGreaterThan(0);
      expect(uWasm).toBeLessThanOrEqual(1);
      expect(uWasm).toBeCloseTo(uJs, 7);
      expect(Number.isFinite(Math.sqrt(-2 * Math.log(uJs)))).toBe(true);
      expect(Number.isFinite(Math.sqrt(-2 * Math.log(uWasm)))).toBe(true);
    }
    expect(unitToGaussianU(1)).toBe(GAUSSIAN_U_MIN);
    expect(unitToGaussianU(0)).toBe(1);
  });

  it('matches variable-dt damping and dissolve phase boundaries across engines', async () => {
    const targets: Targets = {
      n: 20,
      x: new Float32Array(20).fill(400),
      y: new Float32Array(20).fill(300),
      group: new Uint8Array(20).fill(3),
    };

    // Realistic variable frame dts that cross t=0.3 (cloud->condense) and t=0.8 (condense->settled)
    const dts = [
      0.032, 0.016, 0.025, 0.012, 0.033, 0.02, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033,
      0.033, 0.033, 0.033, 0.033, 0.033, 0.018, 0.021, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033,
      0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033, 0.033,
      0.033, 0.033, 0.033, 0.033, 0.033,
    ];

    for (const damp of [0.9, 1.0, 0.0]) {
      const wasm = await createWasmEngine(loadWasmBytes());
      const js = createJsEngine();
      wasm.seed(20, 800, 600);
      js.seed(20, 800, 600);
      wasm.setTargets(targets);
      js.setTargets(targets);
      wasm.beginTransition(400, 300);
      js.beginTransition(400, 300);

      const p: EngineParams = {
        k: 38,
        damp,
        R: 126,
        F: 5200,
        innerR: 18,
        pull: 0.55,
        swirl: 0.35,
        px: 0,
        py: 0,
        pointerOn: false,
      };
      for (const dt of dts) {
        wasm.step(dt, p);
        js.step(dt, p);
        const wp = wasm.pos();
        const jp = js.pos();
        for (let i = 0; i < 20; i++) {
          const b = i * 4;
          for (let k = 0; k < 4; k++) {
            expect(Number.isFinite(wp[b + k])).toBe(true);
            expect(Number.isFinite(jp[b + k])).toBe(true);
          }
          expect(Math.abs(wp[b] - jp[b])).toBeLessThan(0.05);
          expect(Math.abs(wp[b + 1] - jp[b + 1])).toBeLessThan(0.05);
          expect(Math.abs(wp[b + 2] - jp[b + 2])).toBeLessThan(0.1);
          expect(Math.abs(wp[b + 3] - jp[b + 3])).toBeLessThan(0.05);
        }
      }
    }
  });

  it('isolates magnet eye, pull/swirl, cloud dissolve, spare group 255, and snap()', async () => {
    for (const create of [
      () => createWasmEngine(loadWasmBytes()),
      () => Promise.resolve(createJsEngine()),
    ]) {
      // 1. Magnet behavior on clean initial state (no prior displacement)
      const magEngine = await create();
      magEngine.setTargets({
        n: 3,
        x: new Float32Array([510, 560, 800]),
        y: new Float32Array([500, 500, 500]),
        group: new Uint8Array([3, 3, 3]),
      });
      const baseParams: EngineParams = {
        k: 38,
        damp: 0.9,
        R: 126,
        F: 5200,
        innerR: 18,
        pull: 0.55,
        swirl: 0.35,
        px: 500,
        py: 500,
        pointerOn: true,
      };
      magEngine.step(1 / 60, baseParams);
      const mp = magEngine.pos();
      expect(mp[0]).toBeGreaterThan(510); // inner eye repulsion
      expect(mp[4]).toBeLessThan(560); // pull inward
      expect(mp[5]).toBeGreaterThan(500); // perpendicular swirl (+y)
      expect(mp[8]).toBe(800); // outside R: untouched
      expect(mp[9]).toBe(500);

      // 2. Isolated cloud vs spare group 255 behavior on clean engine
      const cloudEngine = await create();
      cloudEngine.setTargets({
        n: 2,
        x: new Float32Array([100, 100]),
        y: new Float32Array([100, 900]),
        group: new Uint8Array([3, 255]),
      });
      cloudEngine.beginTransition(700, 400);
      cloudEngine.step(1 / 60, { ...baseParams, pointerOn: false });
      const cp = cloudEngine.pos();
      // Active particle moves toward cloud (distToTarget > 0)
      expect(cp[3]).toBeGreaterThan(0);
      // Spare particle stays on target spring (only kicked by <=35 px/s * 1/60 <= 0.6 px)
      expect(Math.abs(cp[4] - 100)).toBeLessThan(1.0);
      expect(Math.abs(cp[5] - 900)).toBeLessThan(1.0);

      // 3. snap() resets velocities and positions immediately to targets
      cloudEngine.snap();
      const sp = cloudEngine.pos();
      expect(sp[0]).toBe(100);
      expect(sp[1]).toBe(100);
      expect(sp[2]).toBe(0);
      expect(sp[3]).toBe(0);
      expect(sp[4]).toBe(100);
      expect(sp[5]).toBe(900);
      expect(sp[6]).toBe(0);
      expect(sp[7]).toBe(0);
    }
  });

  it('reforms straight into place without overshoot and rests at the target', async () => {
    const n = 2001;
    const targets = makeTargets(n, 1440, 900);
    const params: EngineParams = { k: 38, damp: 0.9, R: 126, F: 5200, innerR: 18, pull: 0.55, swirl: 0.35, px: 0, py: 0, pointerOn: false };
    for (const engine of [await createWasmEngine(loadWasmBytes()), createJsEngine()]) {
      engine.seed(n, 1440, 900);
      engine.setTargets(targets);
      engine.beginTransition(720, 450);
      const dt = 1 / 60;
      let t = 0;
      for (; t < 0.4; t += dt) engine.step(dt, params);
      const pos = engine.pos();
      const last = new Float32Array(n);
      for (let i = 0; i < n; i++) last[i] = pos[i * 4 + 3];
      let maxIncrease = 0;
      for (let frame = 0; frame < 90; frame++) {
        engine.step(dt, params);
        for (let i = 0; i < n; i++) {
          const d = pos[i * 4 + 3];
          maxIncrease = Math.max(maxIncrease, d - last[i]);
          last[i] = d;
        }
      }
      expect(maxIncrease).toBeLessThan(0.01);
      expect(Math.max(...last)).toBeLessThan(0.01);
    }
  });

  it('produces Gaussian cloud distribution with σx ≈ 170×1.7 and σy ≈ 170×0.85', async () => {
    const N = 20_000;
    const cx = 700;
    const cy = 450;
    const targets: Targets = {
      n: N,
      x: new Float32Array(N).fill(cx),
      y: new Float32Array(N).fill(cy),
      group: new Uint8Array(N).fill(3),
    };

    for (const create of [
      () => createWasmEngine(loadWasmBytes()),
      () => Promise.resolve(createJsEngine()),
    ]) {
      const eng = await create();
      eng.setTargets(targets);
      eng.beginTransition(cx, cy);

      const dt = 0.40;
      const progress = 1 - Math.exp(-4.5 * dt);
      eng.step(dt, {
        k: 38,
        damp: 1,
        R: 126,
        F: 5200,
        innerR: 18,
        pull: 0.55,
        swirl: 0.35,
        px: 0,
        py: 0,
        pointerOn: false,
      });

      const pos = eng.pos();
      let sumX = 0;
      let sumY = 0;
      for (let i = 0; i < N; i++) {
        const x = pos[i * 4];
        const y = pos[i * 4 + 1];
        expect(Number.isFinite(x)).toBe(true);
        expect(Number.isFinite(y)).toBe(true);
        sumX += x;
        sumY += y;
      }
      const meanX = sumX / N;
      const meanY = sumY / N;
      let varX = 0;
      let varY = 0;
      for (let i = 0; i < N; i++) {
        const dx = pos[i * 4] - meanX;
        const dy = pos[i * 4 + 1] - meanY;
        varX += dx * dx;
        varY += dy * dy;
      }
      const stdX = Math.sqrt(varX / N);
      const stdY = Math.sqrt(varY / N);

      expect(Math.abs(meanX - cx)).toBeLessThan(6);
      expect(Math.abs(meanY - cy)).toBeLessThan(6);
      expect(stdX).toBeGreaterThan(progress * 170 * 1.7 * 0.94);
      expect(stdX).toBeLessThan(progress * 170 * 1.7 * 1.06);
      expect(stdY).toBeGreaterThan(progress * 170 * 0.85 * 0.94);
      expect(stdY).toBeLessThan(progress * 170 * 0.85 * 1.06);
      expect(stdX / stdY).toBeGreaterThan(1.88);
      expect(stdX / stdY).toBeLessThan(2.12);
    }
  });

  it('benchmarks 60k particles ms/step for WASM vs JS (no skipping, zero pos() allocations)', async () => {
    const wasm = await createWasmEngine(loadWasmBytes());
    const js = createJsEngine();

    const N = 60_000;
    const W = 1440;
    const H = 900;

    wasm.seed(N, W, H);
    js.seed(N, W, H);

    const targets = makeTargets(N, W, H);
    wasm.setTargets(targets);
    js.setTargets(targets);
    wasm.beginTransition(W / 2, H / 2);
    js.beginTransition(W / 2, H / 2);

    // Verify pos() reuses the same typed-array view across frames
    expect(wasm.pos()).toBe(wasm.pos());
    expect(js.pos()).toBe(js.pos());

    const params: EngineParams = {
      k: 38,
      damp: 0.9,
      R: 126,
      F: 5200,
      innerR: 18,
      pull: 0.55,
      swirl: 0.35,
      px: W / 2,
      py: H / 2,
      pointerOn: true,
    };

    const warmup = 20;
    const iters = 100;
    const dt = 1 / 60;

    for (let i = 0; i < warmup; i++) {
      wasm.step(dt, params);
      js.step(dt, params);
    }

    const probeIndices = [0, 15_000, 30_000, 45_000, 59_999];
    const wasmBefore = probeIndices.map((idx) => [wasm.pos()[idx * 4], wasm.pos()[idx * 4 + 1]]);
    const jsBefore = probeIndices.map((idx) => [js.pos()[idx * 4], js.pos()[idx * 4 + 1]]);

    const t0Wasm = performance.now();
    for (let i = 0; i < iters; i++) {
      wasm.step(dt, params);
    }
    const wasmMs = (performance.now() - t0Wasm) / iters;

    const t0Js = performance.now();
    for (let i = 0; i < iters; i++) {
      js.step(dt, params);
    }
    const jsMs = (performance.now() - t0Js) / iters;

    const wp = wasm.pos();
    const jp = js.pos();
    for (let pIdx = 0; pIdx < probeIndices.length; pIdx++) {
      const idx = probeIndices[pIdx];
      expect(Number.isFinite(wp[idx * 4])).toBe(true);
      expect(Number.isFinite(jp[idx * 4])).toBe(true);
      const wMoved = Math.hypot(wp[idx * 4] - wasmBefore[pIdx][0], wp[idx * 4 + 1] - wasmBefore[pIdx][1]);
      const jMoved = Math.hypot(jp[idx * 4] - jsBefore[pIdx][0], jp[idx * 4 + 1] - jsBefore[pIdx][1]);
      expect(wMoved).toBeGreaterThan(0.1);
      expect(jMoved).toBeGreaterThan(0.1);
    }

    console.log(
      `[bench 60k] WASM: ${wasmMs.toFixed(3)} ms/step | JS: ${jsMs.toFixed(3)} ms/step | speedup: ${(jsMs / wasmMs).toFixed(2)}x`,
    );

    expect(wasmMs).toBeGreaterThan(0);
    expect(jsMs).toBeGreaterThan(0);
    expect(wasmMs).toBeLessThan(2);
    expect(jsMs).toBeLessThan(2);
  });
});
