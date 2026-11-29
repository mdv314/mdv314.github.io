import type { DiagramFn, Engine, Targets } from '../types';

export interface RenderUniforms {
  pointer: [number, number];
  pointerOn: boolean;
  holeInner: number;
  holeOuter: number;
  groupSolid: Float32Array;
  hotSpeed: number;
  pointSize: number;
  trail: number;
  trailsOn: boolean;
}

export interface RendererLike {
  resize(w: number, h: number, dpr: number): void;
  setGroups(group: Uint8Array, n: number): void;
  setTargets?(targets: Targets): void;
  draw(buf: Float32Array, n: number, u: RenderUniforms): void;
}

export interface SamplerLike {
  get(
    sectionId: string,
    sectionEl: HTMLElement,
    diagram: DiagramFn | undefined,
    n: number,
    viewport: { w: number; h: number }
  ): Promise<Targets>;
  invalidate(sectionId?: string): void;
}

export interface TransitionOptions {
  engine: Engine | null;
  renderer: RendererLike | null;
  sampler: SamplerLike;
  diagrams: Record<string, DiagramFn>;
  textLayer: HTMLElement;
  reducedMotion?: boolean;
  getViewport: () => { w: number; h: number };
  getActiveN: () => number;
  now?: () => number;
  onTargetsApplied?: (targets: Targets, meta: { reason: 'transition' | 'resample' | 'pulse'; sectionEl: HTMLElement }) => void;
  onActivity?: () => void;
}

export interface TransitionController {
  readonly groupSolid: Float32Array;
  isActive(): boolean;
  isDomOnly(): boolean;
  setReducedMotion(reduced: boolean): void;
  setBackend(engine: Engine | null, renderer: RendererLike | null): void;
  invalidateSampling(): void;
  resample(sectionEl: HTMLElement, opts?: { invalidate?: boolean }): Promise<Targets | null>;
  begin(targetSection: HTMLElement, onSwapDom: () => void, onComplete?: () => void): Promise<void>;
  pulseGroup5(sectionEl: HTMLElement, btnEl: HTMLElement): Promise<void>;
  update(now: number): void;
}

type Phase = 'idle' | 'dissolve' | 'solidify' | 'reduced-out' | 'reduced-in';

const SOLIDIFY_START = 1.35;
const SOLIDIFY_DUR = 0.2;
export const DISSOLVE_COOLDOWN_MS = 1550;

const REDUCED_HALF = 0.1;
const REDUCED_TOTAL = 0.2;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function setTextGroupSolid(gs: Float32Array, v: number): void {
  gs[3] = v;
  gs[4] = v;
  gs[5] = v;
  gs[7] = v;
}

function setInert(el: HTMLElement, inert: boolean): void {
  if ('inert' in el) {
    el.inert = inert;
  }
  if (el.style) {
    el.style.pointerEvents = inert ? 'none' : '';
  }
}

/**
 * Swap the active section at release, then fade its DOM in from 1.35s to 1.55s.
 * Reduced motion and WebGL fallback use a 200ms DOM cross-fade.
 */
export function createTransitionController(options: TransitionOptions): TransitionController {
  const { sampler, diagrams, textLayer, getViewport, getActiveN } = options;
  const getNow = options.now ?? (() => performance.now());

  let engine = options.engine;
  let renderer = options.renderer;

  // Groups 0..5, 7 start solid (1); diagram group 6 is always particles (0).
  const groupSolid = new Float32Array([1, 1, 1, 1, 1, 1, 0, 1]);

  let reducedMotion = Boolean(options.reducedMotion);
  let phase: Phase = 'idle';
  let startTime = 0;

  // Shared generation counter guarding every async sampler.get() call (begin, resample, pulse).
  let sampleGen = 0;


  let pendingSwap: (() => void) | null = null;
  let pendingSection: HTMLElement | null = null;
  let pendingComplete: (() => void) | null = null;

  let pulseStart = -1;
  let pulseBtn: HTMLElement | null = null;

  function isDomOnly(): boolean {
    return reducedMotion || !engine || !renderer;
  }

  function clearPulse(): void {
    if (pulseBtn) {
      pulseBtn.style.opacity = '';
      pulseBtn = null;
    }
    groupSolid[5] = phase === 'dissolve' || phase === 'solidify' ? groupSolid[5] : 1;
    pulseStart = -1;
  }

  function finishComplete(): void {
    const cb = pendingComplete;
    pendingComplete = null;
    cb?.();
  }

  async function sampleAndApply(
    sectionEl: HTMLElement,
    gen: number,
    reason: 'transition' | 'resample' | 'pulse'
  ): Promise<Targets | null> {
    if (!engine || !renderer) return null;
    const vp = getViewport();
    const n = getActiveN();
    const key = sectionEl.dataset.diagram || sectionEl.id;
    const diagram = diagrams[key];
    const targets = await sampler.get(sectionEl.id, sectionEl, diagram, n, vp);
    if (gen !== sampleGen) return null;
    if (!engine || !renderer) return null;

    engine.setTargets(targets);
    if (renderer.setTargets) {
      renderer.setTargets(targets);
    } else {
      renderer.setGroups(targets.group, targets.n);
    }
    options.onTargetsApplied?.(targets, { reason, sectionEl });
    return targets;
  }

  function snapToSolidDom(): void {
    phase = 'idle';
    setTextGroupSolid(groupSolid, 1);
    textLayer.style.opacity = '1';
    setInert(textLayer, false);
    pendingSwap = null;
    pendingSection = null;
    finishComplete();
  }

  return {
    groupSolid,

    isActive(): boolean {
      return phase !== 'idle' || pulseStart >= 0;
    },

    isDomOnly,

    setReducedMotion(reduced: boolean): void {
      reducedMotion = reduced;
      if (reduced && (phase === 'dissolve' || phase === 'solidify')) {
        clearPulse();
        snapToSolidDom();
      } else if (reduced && pulseStart >= 0) {
        clearPulse();
      }
    },

    setBackend(nextEngine: Engine | null, nextRenderer: RendererLike | null): void {
      engine = nextEngine;
      renderer = nextRenderer;
      if ((!engine || !renderer) && (phase === 'dissolve' || phase === 'solidify')) {
        clearPulse();
        snapToSolidDom();
      } else if ((!engine || !renderer) && pulseStart >= 0) {
        clearPulse();
      }
    },

    invalidateSampling(): void {
      sampleGen++;
    },

    async resample(sectionEl: HTMLElement, opts?: { invalidate?: boolean }): Promise<Targets | null> {
      if (!engine || !renderer) return null;
      if (phase === 'reduced-out') {
        // Mid-crossfade swap hasn't happened yet; midpoint will sample the destination section.
        return null;
      }
      if (opts?.invalidate) {
        sampler.invalidate(sectionEl.id);
      }
      const gen = ++sampleGen;
      return sampleAndApply(sectionEl, gen, 'resample');
    },

    async begin(
      targetSection: HTMLElement,
      onSwapDom: () => void,
      onComplete?: () => void
    ): Promise<void> {
      const gen = ++sampleGen;
      clearPulse();
      options.onActivity?.();
      startTime = getNow();
      pendingComplete = onComplete ?? null;

      if (isDomOnly()) {
        phase = 'reduced-out';
        setTextGroupSolid(groupSolid, 1);
        groupSolid[6] = 0;
        pendingSwap = onSwapDom;
        pendingSection = targetSection;
        setInert(textLayer, true);
        return;
      }

      // Release at t = 0: DOM text disappears instantly, groups switch to particles.
      phase = 'dissolve';
      setTextGroupSolid(groupSolid, 0);
      groupSolid[6] = 0;
      textLayer.style.opacity = '0';
      setInert(textLayer, true);

      onSwapDom();

      const vp = getViewport();
      engine!.beginTransition(vp.w / 2, vp.h / 2);

      await sampleAndApply(targetSection, gen, 'transition');
    },

    async pulseGroup5(sectionEl: HTMLElement, btnEl: HTMLElement): Promise<void> {
      options.onActivity?.();
      sampler.invalidate(sectionEl.id);
      const gen = ++sampleGen;
      if (isDomOnly() || phase !== 'idle') {
        await sampleAndApply(sectionEl, gen, 'pulse');
        return;
      }
      pulseStart = getNow();
      pulseBtn = btnEl;
      groupSolid[5] = 0;
      btnEl.style.opacity = '0';
      await sampleAndApply(sectionEl, gen, 'pulse');
    },

    update(now: number): void {
      if (phase === 'dissolve' || phase === 'solidify') {
        const elapsed = now - startTime;
        if (elapsed >= DISSOLVE_COOLDOWN_MS) {
          snapToSolidDom();
          return;
        }
        const solid = clamp01((elapsed / 1000 - SOLIDIFY_START) / SOLIDIFY_DUR);
        phase = solid > 0 ? 'solidify' : 'dissolve';
        setTextGroupSolid(groupSolid, solid);
        textLayer.style.opacity = String(solid);
        return;
      }

      if (phase === 'reduced-out' || phase === 'reduced-in') {
        const elapsed = (now - startTime) / 1000;
        if (elapsed < REDUCED_HALF) {
          textLayer.style.opacity = String(clamp01(1 - elapsed / REDUCED_HALF));
        } else if (phase === 'reduced-out') {
          textLayer.style.opacity = '0';
          phase = 'reduced-in';
          const swap = pendingSwap;
          const sec = pendingSection;
          pendingSwap = null;
          pendingSection = null;
          swap?.();
          if (sec && engine && renderer) {
            const gen = ++sampleGen;
            void sampleAndApply(sec, gen, 'transition');
          }
        } else if (elapsed < REDUCED_TOTAL) {
          textLayer.style.opacity = String(clamp01((elapsed - REDUCED_HALF) / REDUCED_HALF));
        } else {
          snapToSolidDom();
        }
        return;
      }

      if (pulseStart >= 0 && pulseBtn) {
        const elapsed = (now - pulseStart) / 1000;
        if (elapsed < 0.25) {
          groupSolid[5] = 0;
          pulseBtn.style.opacity = '0';
        } else if (elapsed < 0.45) {
          const p = clamp01((elapsed - 0.25) / 0.2);
          groupSolid[5] = p;
          pulseBtn.style.opacity = String(p);
        } else {
          groupSolid[5] = 1;
          pulseBtn.style.opacity = '';
          pulseBtn = null;
          pulseStart = -1;
        }
      }
    },
  };
}
