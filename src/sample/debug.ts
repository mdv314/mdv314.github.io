import type { Targets } from '../types';

const OVERLAY_ID = 'sample-debug-overlay';

const GROUP_COLORS: Record<number, string> = {
  3: '#FF5A1F',
  4: '#00E5FF',
  5: '#FFE600',
  6: '#7CFF6B',
  7: '#FF77E9',
};

export function isDebugSampleEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('debug') === 'sample';
  } catch {
    return false;
  }
}

export function clearDebugOverlay(): void {
  if (typeof document === 'undefined') return;
  document.getElementById(OVERLAY_ID)?.remove();
}

export interface DebugOverlayOptions {
  force?: boolean;
  viewport?: { w: number; h: number };
}

/**
 * Draw sampled particle target positions on a 50%-opacity 2D overlay canvas
 * when `?debug=sample` is active (or `opts.force` is true) to verify DOM alignment.
 */
export function drawDebugOverlay(targets: Targets, opts?: DebugOverlayOptions): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (!opts?.force && !isDebugSampleEnabled()) {
    clearDebugOverlay();
    return;
  }

  const w = opts?.viewport?.w ?? window.innerWidth;
  const h = opts?.viewport?.h ?? window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let canvas = document.getElementById(OVERLAY_ID) as HTMLCanvasElement | null;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = OVERLAY_ID;
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '9999',
      opacity: '0.5',
    });
    document.body.appendChild(canvas);
  }

  const targetW = Math.max(1, Math.round(w * dpr));
  const targetH = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const { n, x, y, group } = targets;
  for (const gKey of [3, 4, 5, 6, 7] as const) {
    ctx.fillStyle = GROUP_COLORS[gKey];
    for (let i = 0; i < n; i++) {
      if (group[i] === gKey) {
        ctx.fillRect(x[i] - 0.75, y[i] - 0.75, 1.5, 1.5);
      }
    }
  }
}
