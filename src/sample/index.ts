import type { DiagramFn, Targets } from '../types';
import {
  allocateTargets,
  collectCandidatesFromRgba,
  finalizeTargets,
  mergeSampleBoxes,
  resetCandidatePool,
  type PixelBounds,
} from './allocate';
import { drawDebugOverlay, isDebugSampleEnabled } from './debug';
import { drawSectionDom, prepareSvgDraws } from './text';
import { applyClip, createVisibility, rectIntersectsClip } from './visibility';

export {
  allocateTargets,
  collectCandidatesFromRgba,
  computeGroupWeights,
  finalizeTargets,
  mergeSampleBoxes,
  resetCandidatePool,
  type PixelBounds,
} from './allocate';
export {
  clearDebugOverlay,
  drawDebugOverlay,
  isDebugSampleEnabled,
  type DebugOverlayOptions,
} from './debug';

export interface ViewportSize {
  w: number;
  h: number;
}

export interface SampleOptions {
  scrollContainer?: HTMLElement;
}

export interface Sampler {
  get(
    sectionId: string,
    sectionEl: HTMLElement,
    diagram: DiagramFn | undefined,
    n: number,
    viewport: ViewportSize,
    options?: SampleOptions,
  ): Promise<Targets>;
  invalidate(sectionId?: string): void;
}

let offscreenDoc: Document | null = null;
let offscreenCanvas: HTMLCanvasElement | null = null;
let offscreenCtx: CanvasRenderingContext2D | null = null;

function getOffscreenContext(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!offscreenCanvas || offscreenDoc !== document) {
    offscreenDoc = document;
    offscreenCanvas = document.createElement('canvas');
    offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!offscreenCanvas || !offscreenCtx) return null;
  if (offscreenCanvas.width !== w) offscreenCanvas.width = w;
  if (offscreenCanvas.height !== h) offscreenCanvas.height = h;
  return offscreenCtx;
}

/**
 * Sample a section's visible DOM elements (`[data-group]` 3, 4, 5, 7) and its
 * `.diagram-slot` diagram into `n` particle targets aligned in viewport CSS px.
 * Reads only the disjoint bounding boxes of painted groups via `getImageData`.
 */
export async function sampleSection(
  sectionEl: HTMLElement,
  diagram: DiagramFn | undefined,
  n: number,
  viewport: ViewportSize,
  options?: SampleOptions,
): Promise<Targets> {
  const w = Math.max(0, Math.round(viewport.w));
  const h = Math.max(0, Math.round(viewport.h));

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font loading rejections and sample with fallback metrics.
    }
  }

  const svgDraws = await prepareSvgDraws(sectionEl, { scrollContainer: options?.scrollContainer });

  const ctx = getOffscreenContext(Math.max(1, w), Math.max(1, h));
  if (!ctx || w <= 0 || h <= 0 || n <= 0) {
    return allocateTargets(new Uint8ClampedArray(0), w, h, n);
  }

  // Synchronous atomic canvas pass after all async work (fonts + SVG decode).
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const bounds: PixelBounds = { minX: w, minY: h, maxX: 0, maxY: 0 };
  const boxes: PixelBounds[] = [];

  drawSectionDom(ctx, sectionEl, svgDraws, bounds, {
    scrollContainer: options?.scrollContainer,
    boxes,
  });

  if (diagram) {
    const slotEl = sectionEl.querySelector('.diagram-slot');
    if (slotEl) {
      const sr = slotEl.getBoundingClientRect();
      const { visible, clip } = createVisibility(options?.scrollContainer)(slotEl);
      if (visible && rectIntersectsClip(sr, clip)) {
        ctx.save();
        applyClip(ctx, clip);
        ctx.fillStyle = 'rgb(140,0,0)';
        ctx.strokeStyle = 'rgb(140,0,0)';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        diagram(ctx, { x: sr.left, y: sr.top, w: sr.width, h: sr.height });
        ctx.restore();

        const pad = 24;
        boxes.push({
          minX: sr.left - pad,
          minY: sr.top - pad,
          maxX: sr.right + pad,
          maxY: sr.bottom + pad,
        });
      }
    }
  }

  const regions = mergeSampleBoxes(boxes, w, h);
  if (regions.length === 0) {
    const empty = allocateTargets(new Uint8ClampedArray(0), w, h, n);
    if (isDebugSampleEnabled()) {
      drawDebugOverlay(empty, { viewport: { w, h } });
    }
    return empty;
  }

  let scanArea = 0;
  for (const r of regions) {
    scanArea += (r.maxX - r.minX) * (r.maxY - r.minY);
  }
  const stride = scanArea > 1_800_000 ? 2 : 1;

  resetCandidatePool();
  for (const r of regions) {
    const bw = r.maxX - r.minX;
    const bh = r.maxY - r.minY;
    const imageData = ctx.getImageData(r.minX, r.minY, bw, bh);
    collectCandidatesFromRgba(imageData.data, bw, bh, r.minX, r.minY, 0, 0, bw, bh, stride);
  }
  const targets = finalizeTargets(w, h, n, stride);

  if (isDebugSampleEnabled()) {
    drawDebugOverlay(targets, { viewport: { w, h } });
  }

  return targets;
}

interface CacheEntry {
  w: number;
  h: number;
  n: number;
  scrollTop: number;
  scrollLeft: number;
  epoch: number;
  promise: Promise<Targets>;
}

function getScrollOffset(sectionEl: HTMLElement, options?: SampleOptions): { top: number; left: number } {
  const sc = options?.scrollContainer ?? sectionEl.querySelector?.<HTMLElement>('.sec-copy') ?? null;
  if (!sc) return { top: 0, left: 0 };
  return {
    top: Math.round(sc.scrollTop || 0),
    left: Math.round(sc.scrollLeft || 0),
  };
}

/**
 * Create a section-target sampler cache keyed by `sectionId` and `(w, h, n, scrollTop, scrollLeft)`.
 */
export function createSampler(): Sampler {
  const cache = new Map<string, CacheEntry>();
  let epoch = 0;

  return {
    get(sectionId, sectionEl, diagram, n, viewport, options) {
      const w = Math.max(0, Math.round(viewport.w));
      const h = Math.max(0, Math.round(viewport.h));
      const { top: scrollTop, left: scrollLeft } = getScrollOffset(sectionEl, options);
      const existing = cache.get(sectionId);
      if (
        existing &&
        existing.w === w &&
        existing.h === h &&
        existing.n === n &&
        existing.scrollTop === scrollTop &&
        existing.scrollLeft === scrollLeft
      ) {
        if (isDebugSampleEnabled()) {
          return existing.promise.then((targets) => {
            if (cache.get(sectionId) === existing) {
              drawDebugOverlay(targets, { viewport: { w, h } });
            }
            return targets;
          });
        }
        return existing.promise;
      }

      const entryEpoch = epoch;
      const promise = sampleSection(sectionEl, diagram, n, { w, h }, options).catch((err) => {
        if (cache.get(sectionId)?.promise === promise) {
          cache.delete(sectionId);
        }
        throw err;
      });

      // Only retain in cache if invalidate() was not called synchronously.
      if (entryEpoch === epoch) {
        cache.set(sectionId, {
          w,
          h,
          n,
          scrollTop,
          scrollLeft,
          epoch: entryEpoch,
          promise,
        });
      }
      return promise;
    },

    invalidate(sectionId) {
      if (sectionId !== undefined) {
        cache.delete(sectionId);
      } else {
        epoch++;
        cache.clear();
      }
    },
  };
}
