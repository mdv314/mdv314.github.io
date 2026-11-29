import type { Targets } from '../types';

const SAMPLE_GROUPS = [3, 4, 5, 6, 7] as const;
const MIN_SHARE: Record<number, number> = {
  3: 0,
  4: 0.16,
  5: 0.12,
  6: 0,
  7: 0.10,
};

const IS_LITTLE_ENDIAN = (() => {
  const buf = new ArrayBuffer(4);
  new Uint32Array(buf)[0] = 0x01020304;
  return new Uint8Array(buf)[0] === 4;
})();

const ALPHA_THRESHOLD = 115;

export interface PixelBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

class CandidateBuffer {
  data: Int32Array;
  length = 0;

  constructor(initialCapacity = 4096) {
    this.data = new Int32Array(initialCapacity);
  }

  push(x: number, y: number): void {
    if (this.length === this.data.length) {
      const next = new Int32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    this.data[this.length++] = (y << 16) | x;
  }

  reset(): void {
    this.length = 0;
  }
}

const candidatePool: Record<number, CandidateBuffer> = {
  3: new CandidateBuffer(16384),
  4: new CandidateBuffer(8192),
  5: new CandidateBuffer(4096),
  6: new CandidateBuffer(32768),
  7: new CandidateBuffer(16384),
};

/**
 * Compute normalized target weights per present group while enforcing
 * minimum shares (water-filling so clamped groups receive at least their floor).
 */
export function computeGroupWeights(counts: Record<number, number>): Record<number, number> {
  const weights: Record<number, number> = {};
  const present: number[] = [];
  let total = 0;

  for (const g of SAMPLE_GROUPS) {
    const c = counts[g] ?? 0;
    if (c > 0) {
      present.push(g);
      total += c;
    }
  }

  if (present.length === 0 || total === 0) {
    return weights;
  }

  const fixed = new Set<number>();
  let fixedSum = 0;
  let freeCountSum = total;

  // Iteratively lock any group whose proportional share falls below its minimum share.
  let changed = true;
  while (changed) {
    changed = false;
    const remainingShare = Math.max(0, 1 - fixedSum);
    for (const g of present) {
      if (fixed.has(g)) continue;
      const min = MIN_SHARE[g] ?? 0;
      const prop = freeCountSum > 0 ? (counts[g] / freeCountSum) * remainingShare : 0;
      if (prop < min) {
        fixed.add(g);
        weights[g] = min;
        fixedSum += min;
        freeCountSum -= counts[g];
        changed = true;
      }
    }
  }

  const remainingShare = Math.max(0, 1 - fixedSum);
  for (const g of present) {
    if (!fixed.has(g)) {
      weights[g] = freeCountSum > 0 ? (counts[g] / freeCountSum) * remainingShare : 0;
    }
  }

  // Normalize defensively in case sum of min shares exceeded 1.
  let sum = 0;
  for (const g of present) sum += weights[g];
  if (sum > 0 && Math.abs(sum - 1) > 1e-6) {
    for (const g of present) weights[g] /= sum;
  }

  return weights;
}

/**
 * Reset internal candidate pixel pools before collecting pixels from one or more regions.
 */
export function resetCandidatePool(): void {
  for (const g of SAMPLE_GROUPS) {
    candidatePool[g].reset();
  }
}

/**
 * Clamp and merge overlapping bounding boxes into disjoint integer regions inside `[0, w] x [0, h]`.
 */
export function mergeSampleBoxes(boxes: PixelBounds[], w: number, h: number): PixelBounds[] {
  const clean: PixelBounds[] = [];
  for (const b of boxes) {
    const minX = Math.max(0, Math.floor(b.minX));
    const minY = Math.max(0, Math.floor(b.minY));
    const maxX = Math.min(w, Math.ceil(b.maxX));
    const maxY = Math.min(h, Math.ceil(b.maxY));
    if (maxX > minX && maxY > minY) {
      clean.push({ minX, minY, maxX, maxY });
    }
  }

  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < clean.length; i++) {
      for (let j = i + 1; j < clean.length; j++) {
        const a = clean[i];
        const b = clean[j];
        if (a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY) {
          a.minX = Math.min(a.minX, b.minX);
          a.minY = Math.min(a.minY, b.minY);
          a.maxX = Math.max(a.maxX, b.maxX);
          a.maxY = Math.max(a.maxY, b.maxY);
          clean.splice(j, 1);
          merged = true;
          break;
        }
      }
      if (merged) break;
    }
  }

  return clean;
}

/**
 * Scan a sub-rectangle `[startX..endX, startY..endY]` of `rgba` (of dimensions `bufW x bufH`)
 * and append decoded candidate pixels at `(offsetX + x, offsetY + y)` into the pool.
 */
export function collectCandidatesFromRgba(
  rgba: Uint8ClampedArray,
  bufW: number,
  bufH: number,
  offsetX: number,
  offsetY: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  stride: number,
): void {
  const sx = Math.max(0, startX | 0);
  const sy = Math.max(0, startY | 0);
  const ex = Math.min(bufW, endX | 0);
  const ey = Math.min(bufH, endY | 0);
  if (ex <= sx || ey <= sy || rgba.length < bufW * bufH * 4) return;

  const canUseU32 = IS_LITTLE_ENDIAN && rgba.byteOffset % 4 === 0;
  if (canUseU32) {
    const u32 = new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.byteLength >>> 2);
    for (let y = sy; y < ey; y += stride) {
      const rowOff = y * bufW;
      const xStart = stride === 2 ? sx + ((y + offsetY - sy) & 1) : sx;
      for (let x = xStart; x < ex; x += stride) {
        const px = u32[rowOff + x];
        if ((px >>> 24) > ALPHA_THRESHOLD) {
          const r = px & 0xff;
          const g = (((r + 10) / 20) | 0) - 1;
          if (g >= 3 && g <= 7) {
            candidatePool[g].push(offsetX + x, offsetY + y);
          }
        }
      }
    }
  } else {
    for (let y = sy; y < ey; y += stride) {
      const rowOff = y * bufW;
      const xStart = stride === 2 ? sx + ((y + offsetY - sy) & 1) : sx;
      for (let x = xStart; x < ex; x += stride) {
        const idx = (rowOff + x) * 4;
        if (rgba[idx + 3] > ALPHA_THRESHOLD) {
          const g = (((rgba[idx] + 10) / 20) | 0) - 1;
          if (g >= 3 && g <= 7) {
            candidatePool[g].push(offsetX + x, offsetY + y);
          }
        }
      }
    }
  }
}

/**
 * Distribute `n` particles across candidates collected in the pool, parking leftovers
 * as group 255 at `(random x, h + 40)`, and shuffle particle indices.
 */
export function finalizeTargets(w: number, h: number, n: number, stride = 1): Targets {
  const xOut = new Float32Array(n);
  const yOut = new Float32Array(n);
  const gOut = new Uint8Array(n);

  if (n <= 0 || w <= 0 || h <= 0) {
    return { n, x: xOut, y: yOut, group: gOut };
  }

  const counts: Record<number, number> = {};
  let totalPixels = 0;
  const present: number[] = [];
  for (const g of SAMPLE_GROUPS) {
    const len = candidatePool[g].length;
    counts[g] = len;
    if (len > 0) {
      present.push(g);
      totalPixels += len;
    }
  }

  if (present.length === 0 || totalPixels === 0) {
    for (let i = 0; i < n; i++) {
      xOut[i] = Math.random() * w;
      yOut[i] = h + 40;
      gOut[i] = 255;
    }
    return { n, x: xOut, y: yOut, group: gOut };
  }

  // Account for 2D stride when estimating covered area so stride=2 doesn't underfill.
  const effectivePixels = totalPixels * stride * stride;
  const activeN = Math.min(n, Math.round(effectivePixels * 0.75));
  const weights = computeGroupWeights(counts);

  let outIdx = 0;
  for (let gi = 0; gi < present.length; gi++) {
    const g = present[gi];
    const pool = candidatePool[g];
    const m = pool.length;
    const data = pool.data;
    const cnt =
      gi === present.length - 1
        ? Math.max(0, activeN - outIdx)
        : Math.min(activeN - outIdx, Math.round(weights[g] * activeN));

    if (cnt <= 0) continue;

    // Full passes if minimum share asks for more particles than candidate pixels.
    const fullPasses = (cnt / m) | 0;
    for (let pass = 0; pass < fullPasses; pass++) {
      for (let k = 0; k < m && outIdx < activeN; k++) {
        const packed = data[k];
        xOut[outIdx] = (packed & 0xffff) + Math.random();
        yOut[outIdx] = (packed >>> 16) + Math.random();
        gOut[outIdx] = g;
        outIdx++;
      }
    }

    // Remainder sampled without replacement via partial Fisher-Yates.
    const rem = cnt - fullPasses * m;
    for (let k = 0; k < rem && outIdx < activeN; k++) {
      const j = k + ((Math.random() * (m - k)) | 0);
      const picked = data[j];
      data[j] = data[k];
      data[k] = picked;
      xOut[outIdx] = (picked & 0xffff) + Math.random();
      yOut[outIdx] = (picked >>> 16) + Math.random();
      gOut[outIdx] = g;
      outIdx++;
    }
  }

  // Park leftover particles below the fold as spare (group 255).
  for (; outIdx < n; outIdx++) {
    xOut[outIdx] = Math.random() * w;
    yOut[outIdx] = h + 40;
    gOut[outIdx] = 255;
  }

  // Shuffle full particle assignment so section transitions dissolve organically.
  for (let i = n - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const tx = xOut[i];
    xOut[i] = xOut[j];
    xOut[j] = tx;
    const ty = yOut[i];
    yOut[i] = yOut[j];
    yOut[j] = ty;
    const tg = gOut[i];
    gOut[i] = gOut[j];
    gOut[j] = tg;
  }

  return { n, x: xOut, y: yOut, group: gOut };
}

/**
 * Extract red-channel group-encoded pixels and distribute `n` particles
 * across present groups with minimum shares, parking leftovers as group 255
 * at `(random x, h + 40)`, then shuffling particle indices.
 */
export function allocateTargets(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  n: number,
  bounds?: PixelBounds,
): Targets {
  if (n <= 0 || w <= 0 || h <= 0) {
    return { n, x: new Float32Array(n), y: new Float32Array(n), group: new Uint8Array(n) };
  }

  resetCandidatePool();

  const startX = bounds ? Math.max(0, Math.floor(bounds.minX)) : 0;
  const startY = bounds ? Math.max(0, Math.floor(bounds.minY)) : 0;
  const endX = bounds ? Math.min(w, Math.ceil(bounds.maxX)) : w;
  const endY = bounds ? Math.min(h, Math.ceil(bounds.maxY)) : h;

  // Stride-sample on ultra-high-res viewports; keep stride 1 up to ~1.8M px
  // so thin 16px text and 1.5px SVG strokes never miss pixels.
  const scanArea = Math.max(0, endX - startX) * Math.max(0, endY - startY);
  const stride = scanArea > 1_800_000 ? 2 : 1;

  collectCandidatesFromRgba(rgba, w, h, 0, 0, startX, startY, endX, endY, stride);
  return finalizeTargets(w, h, n, stride);
}
