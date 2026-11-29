import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { assembly, JsEngine, visibility, wasmEngine, type Engine, type StepArgs } from './physics';

const wasmPath = fileURLToPath(new URL('./engine.wasm', import.meta.url));

function seed(e: Engine, n: number): void {
  let s = 12345;
  const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    e.homeX[i] = r();
    e.homeY[i] = r();
    e.seedS[i] = r();
    e.sec[i] = i < 50 ? -1 : i % 3;
    e.tx[i] = r() * 1280;
    e.ty[i] = r() * 700;
    e.posX[i] = r() * 1280;
    e.posY[i] = r() * 800;
    e.velX[i] = 0;
    e.velY[i] = 0;
  }
  e.secOff.set([0, 700, -300]);
  e.secVis.set([1, 0.4, 0]);
}

describe('visibility', () => {
  it('matches the spec formula for a viewport-sized section', () => {
    // centre exactly at screen centre
    expect(visibility(0, 800, 800)).toBe(1);
    // ±200 px still fully visible, ±500 px gone
    expect(visibility(200, 700, 800)).toBeCloseTo(1, 5);
    expect(visibility(550, 700, 800)).toBe(0);
    expect(visibility(400, 700, 800)).toBeCloseTo(1 - (350 - 200) / 300, 5);
  });

  it('keeps a tall section fully visible while it fills the screen', () => {
    expect(visibility(0, 2400, 800)).toBe(1);
    expect(visibility(-1600, 2400, 800)).toBe(1);
    expect(visibility(-800, 2400, 800)).toBe(1);
    expect(visibility(600, 2400, 800)).toBe(0);
  });
});

describe('assembly', () => {
  it('commits stars one at a time and reverses exactly', () => {
    expect(assembly(0, 0)).toBe(0);
    expect(assembly(1, 0.99)).toBe(1);
    expect(assembly(0.5, 0.2)).toBe(1);
    expect(assembly(0.5, 0.8)).toBe(0);
    const a = assembly(0.6, 0.6);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(1);
  });
});

describe.skipIf(!existsSync(wasmPath))('wasm engine', () => {
  it('matches the JavaScript twin', async () => {
    const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
    const w = wasmEngine(instance);
    const j = new JsEngine(w.max, w.maxSec);
    const n = 2000;
    seed(w, n);
    seed(j, n);
    const args: StepArgs = { n, dt: 1 / 60, w: 1280, h: 800, par: 12, px: 640, py: 400, mag: true, r: 130, f: 4200, kAsm: 34, kIdle: 17, damp: 0.88, dsy: 2.5, parRate: 0.04 };
    for (let s = 0; s < 120; s++) {
      w.step(args);
      j.step(args);
    }
    let maxErr = 0;
    for (let i = 0; i < n; i++) {
      maxErr = Math.max(maxErr, Math.abs(w.posX[i] - j.posX[i]), Math.abs(w.posY[i] - j.posY[i]), Math.abs(w.ease[i] - j.ease[i]));
    }
    expect(maxErr).toBeLessThan(0.05);
  });

  it('settles stars on their targets once the section is visible', async () => {
    const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
    const e = wasmEngine(instance);
    seed(e, 300);
    const args: StepArgs = { n: 300, dt: 1 / 60, w: 1280, h: 800, par: 0, px: 0, py: 0, mag: false, r: 130, f: 4200, kAsm: 34, kIdle: 17, damp: 0.88, dsy: 0, parRate: 0.04 };
    for (let s = 0; s < 600; s++) e.step(args);
    for (let i = 50; i < 300; i++) {
      if (e.sec[i] !== 0) continue;
      expect(Math.abs(e.posX[i] - e.tx[i])).toBeLessThan(0.5);
      expect(Math.abs(e.posY[i] - (e.ty[i] + e.secOff[0]))).toBeLessThan(0.5);
    }
  });
});
