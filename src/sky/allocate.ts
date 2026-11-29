/** Star budget and per-section text target assignment (DESIGN.md §6.2). */
import { G_BODY, G_BUTTON, type SectionSample } from './sample';

export const BUDGET = {
  /** Free sky stars that never assemble. */
  sky: 900,
  /** Stars per inked pixel, clamped per section. The prototype's 2,600-star hero is ≈ 0.14/px. */
  density: 0.14,
  minPerSection: 1200,
  maxPerSection: 7000,
  /** Share of section stars visible while they sit at home. */
  alwaysVisible: 0.12,
} as const;

const MIN_SHARE: Record<number, number> = { [G_BODY]: 0.14, [G_BUTTON]: 0.08 };

export interface SectionPlan {
  count: number;
  tx: Float32Array;
  ty: Float32Array;
  group: Uint8Array;
}

/** Small deterministic PRNG so the same layout always yields the same picks. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sectionBudget(total: number): number {
  if (total <= 0) return 0;
  return Math.max(BUDGET.minPerSection, Math.min(BUDGET.maxPerSection, Math.round(total * BUDGET.density)));
}

/** Share a section's stars between its groups by pixel area, with minimum shares, and pick a pixel for each. */
export function planSection(sample: SectionSample, seed: number, budget = sectionBudget(sample.total)): SectionPlan {
  const rnd = mulberry32(seed);
  const gs = [...sample.groups.keys()].sort((a, b) => a - b);
  const tx = new Float32Array(budget);
  const ty = new Float32Array(budget);
  const group = new Uint8Array(budget);
  if (!gs.length || budget === 0) return { count: 0, tx, ty, group };

  let weights = gs.map((g) => Math.max(sample.groups.get(g)!.length / 2 / sample.total, MIN_SHARE[g] ?? 0));
  const sum = weights.reduce((a, b) => a + b, 0);
  weights = weights.map((w) => w / sum);

  let i = 0;
  gs.forEach((g, k) => {
    const px = sample.groups.get(g)!;
    const m = px.length / 2;
    const cnt = k === gs.length - 1 ? budget - i : Math.min(budget - i, Math.round(weights[k] * budget));
    for (let q = 0; q < cnt; q++, i++) {
      const j = Math.floor(rnd() * m) * 2;
      tx[i] = px[j] + rnd();
      ty[i] = px[j + 1] + rnd();
      group[i] = g;
    }
  });
  return { count: budget, tx, ty, group };
}
