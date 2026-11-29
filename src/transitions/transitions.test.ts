import { describe, expect, it, vi } from 'vitest';
import type { Engine, Targets } from '../types';
import { createTransitionController, type RendererLike, type SamplerLike } from './index';

function makeTargets(n = 8, groupFill = 6): Targets {
  return {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    group: new Uint8Array(n).fill(groupFill),
  };
}

function makeHarness(opts: { reducedMotion?: boolean; nullRenderer?: boolean } = {}) {
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);

  let posBuf: Float32Array = new Float32Array(0);

  const engine: Engine = {
    kind: 'js',
    max: 100,
    pos: () => posBuf,
    setTargets: vi.fn(),
    beginTransition: vi.fn(),
    step: vi.fn(),
    seed: vi.fn(),
  };

  const renderer: RendererLike = {
    resize: vi.fn(),
    setGroups: vi.fn(),
    draw: vi.fn(),
  };

  const sampler: SamplerLike = {
    get: vi.fn(async () => makeTargets()),
    invalidate: vi.fn(),
  };

  const textLayer = { style: { opacity: '1' } } as unknown as HTMLElement;
  const sectionEl = { id: 'work', dataset: { diagram: 'work' } } as unknown as HTMLElement;

  const controller = createTransitionController({
    engine: opts.nullRenderer ? null : engine,
    renderer: opts.nullRenderer ? null : renderer,
    sampler,
    diagrams: {},
    textLayer,
    reducedMotion: opts.reducedMotion,
    getViewport: () => ({ w: 1200, h: 800 }),
    getActiveN: () => 8,
    now: () => now,
  });

  return {
    controller,
    engine,
    renderer,
    sampler,
    textLayer,
    sectionEl,
    setNow(t: number) {
      now = t;
    },
    setPos(buf: Float32Array) {
      posBuf = buf;
    },
  };
}

describe('createTransitionController', () => {
  it('initializes with solid text groups and particle diagram group 6', () => {
    const { controller } = makeHarness();
    expect(Array.from(controller.groupSolid)).toEqual([1, 1, 1, 1, 1, 1, 0, 1]);
    expect(controller.isActive()).toBe(false);
    vi.restoreAllMocks();
  });

  it('dissolves at t=0, swaps DOM immediately, and solidifies from 0.9s to 1.2s when settled', async () => {
    const h = makeHarness();
    const swap = vi.fn();
    const complete = vi.fn();

    await h.controller.begin(h.sectionEl, swap, complete);

    expect(swap).toHaveBeenCalledTimes(1);
    expect(h.engine.beginTransition).toHaveBeenCalledWith(600, 400);
    expect(h.engine.setTargets).toHaveBeenCalledTimes(1);
    expect(h.renderer.setGroups).toHaveBeenCalledTimes(1);
    expect(h.textLayer.style.opacity).toBe('0');
    expect(h.controller.groupSolid[3]).toBe(0);
    expect(h.controller.groupSolid[4]).toBe(0);
    expect(h.controller.groupSolid[5]).toBe(0);
    expect(h.controller.groupSolid[7]).toBe(0);
    expect(h.controller.groupSolid[6]).toBe(0);
    expect(h.controller.isActive()).toBe(true);

    // At 0.8s: still dissolved
    h.controller.update(1800);
    expect(h.controller.groupSolid[3]).toBe(0);
    expect(h.textLayer.style.opacity).toBe('0');
    expect(complete).not.toHaveBeenCalled();

    // Mid-solidify at 1.05s (halfway between 0.9s and 1.2s)
    h.controller.update(2050);
    expect(h.controller.groupSolid[3]).toBeCloseTo(0.5, 4);
    expect(Number(h.textLayer.style.opacity)).toBeCloseTo(0.5, 4);
    expect(complete).not.toHaveBeenCalled();

    // Settled at 1.2s
    h.controller.update(2200);
    expect(h.controller.groupSolid[3]).toBe(1);
    expect(h.controller.groupSolid[6]).toBe(0);
    expect(h.textLayer.style.opacity).toBe('1');
    expect(h.controller.isActive()).toBe(false);
    expect(complete).toHaveBeenCalledTimes(1);

    vi.restoreAllMocks();
  });

  it('waits until mean dist < 1 px before solidifying, capped at 1.4s max', async () => {
    const h = makeHarness();
    // 4 particles in group 3 with dist = 5.0 px (not settled)
    const targets = makeTargets(4, 3);
    vi.mocked(h.sampler.get).mockResolvedValueOnce(targets);
    const pos = new Float32Array(4 * 4);
    for (let i = 0; i < 4; i++) pos[i * 4 + 3] = 5.0;
    h.setPos(pos);

    await h.controller.begin(h.sectionEl, vi.fn());

    // Past 0.9s (at 1.0s), meanDist = 5.0 >= 1.0 so group 3 remains dissolved.
    h.controller.update(2000);
    expect(h.controller.groupSolid[3]).toBe(0);
    expect(h.textLayer.style.opacity).toBe('0');

    // Particles settle below 1 px at t = 1.05s, so solidification finishes by 1.35s.
    for (let i = 0; i < 4; i++) pos[i * 4 + 3] = 0.4;
    h.controller.update(2050);
    expect(h.controller.groupSolid[3]).toBe(0);

    // Mid-solidify at 1.2s (0.15s into the 0.3s fade)
    h.controller.update(2200);
    expect(h.controller.groupSolid[3]).toBeCloseTo(0.5, 4);

    // Complete by 1.35s
    h.controller.update(2360);
    expect(h.controller.groupSolid[3]).toBe(1);
    expect(h.controller.isActive()).toBe(false);

    // Also test hard 1.4s cap when particles never reach < 1 px
    for (let i = 0; i < 4; i++) pos[i * 4 + 3] = 20.0;
    vi.mocked(h.sampler.get).mockResolvedValueOnce(targets);
    h.setNow(5000);
    await h.controller.begin(h.sectionEl, vi.fn());
    h.controller.update(6100); // 1.1s: forced start
    expect(h.controller.groupSolid[3]).toBeCloseTo(0);
    h.controller.update(6400); // 1.4s: hard deadline
    expect(h.controller.groupSolid[3]).toBe(1);
    expect(h.controller.isActive()).toBe(false);

    vi.restoreAllMocks();
  });

  it('performs a 200ms cross-fade without dissolve when reducedMotion is true', async () => {
    const h = makeHarness({ reducedMotion: true });
    const swap = vi.fn();
    const complete = vi.fn();

    await h.controller.begin(h.sectionEl, swap, complete);

    expect(h.engine.beginTransition).not.toHaveBeenCalled();
    expect(swap).not.toHaveBeenCalled();
    expect(h.controller.groupSolid[3]).toBe(1);

    // 50ms: fading out
    h.controller.update(1050);
    expect(Number(h.textLayer.style.opacity)).toBeCloseTo(0.5, 4);
    expect(swap).not.toHaveBeenCalled();

    // 100ms: swaps DOM at midpoint
    h.controller.update(1100);
    expect(swap).toHaveBeenCalledTimes(1);
    expect(h.textLayer.style.opacity).toBe('0');

    // 150ms: fading back in
    h.controller.update(1150);
    expect(Number(h.textLayer.style.opacity)).toBeCloseTo(0.5, 4);

    // 200ms+: complete
    h.controller.update(1220);
    expect(h.textLayer.style.opacity).toBe('1');
    expect(h.controller.isActive()).toBe(false);
    expect(complete).toHaveBeenCalledTimes(1);

    vi.restoreAllMocks();
  });

  it('falls back to 200ms DOM cross-fade without sampling when renderer is null', async () => {
    const h = makeHarness({ nullRenderer: true });
    const swap = vi.fn();
    const complete = vi.fn();

    expect(h.controller.isDomOnly()).toBe(true);
    await h.controller.begin(h.sectionEl, swap, complete);
    expect(h.sampler.get).not.toHaveBeenCalled();
    expect(swap).not.toHaveBeenCalled();

    h.controller.update(1100);
    expect(swap).toHaveBeenCalledTimes(1);

    h.controller.update(1220);
    expect(h.textLayer.style.opacity).toBe('1');
    expect(h.controller.isActive()).toBe(false);
    expect(complete).toHaveBeenCalledTimes(1);

    vi.restoreAllMocks();
  });

  it('drops stale async sampling results across begin() and resample()', async () => {
    const h = makeHarness();
    let resolveResample!: (t: Targets) => void;
    const resamplePromise = new Promise<Targets>((r) => {
      resolveResample = r;
    });
    const navTargets = makeTargets(12);

    vi.mocked(h.sampler.get)
      .mockReturnValueOnce(resamplePromise)
      .mockResolvedValueOnce(navTargets);

    const pendingResample = h.controller.resample(h.sectionEl, { invalidate: true });
    const navBegin = h.controller.begin(h.sectionEl, vi.fn());

    await navBegin;
    resolveResample(makeTargets(4));
    const staleResult = await pendingResample;

    expect(staleResult).toBeNull();
    expect(h.engine.setTargets).toHaveBeenCalledTimes(1);
    expect(h.engine.setTargets).toHaveBeenCalledWith(navTargets);

    vi.restoreAllMocks();
  });

  it('snaps to solid DOM immediately if backend is lost or reducedMotion enabled mid-dissolve', async () => {
    const h = makeHarness();
    const complete = vi.fn();

    await h.controller.begin(h.sectionEl, vi.fn(), complete);
    expect(h.textLayer.style.opacity).toBe('0');
    expect(h.controller.isActive()).toBe(true);

    h.controller.setBackend(h.engine, null);
    expect(h.textLayer.style.opacity).toBe('1');
    expect(h.controller.groupSolid[3]).toBe(1);
    expect(h.controller.isActive()).toBe(false);
    expect(complete).toHaveBeenCalledTimes(1);

    vi.restoreAllMocks();
  });
});
