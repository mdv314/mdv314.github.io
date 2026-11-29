export interface PointerState {
  x: number;
  y: number;
  on: boolean;
  lastMoveTime: number;
}

export interface PointerOptions {
  textLayer: HTMLElement | null;
  reducedMotion?: boolean;
  onActivity?: () => void;
}

export interface PointerController {
  readonly state: PointerState;
  setReducedMotion(reduced: boolean): void;
  setMaskSuspended(suspended: boolean): void;
  setMaskTarget(el: HTMLElement | null): void;
  syncMask(): void;
  destroy(): void;
}

const OFF_SCREEN = -999;

/**
 * Tracks mouse and touch pointer coordinates for the particle magnet and
 * updates `--px`/`--py` on `.text-layer` for the CSS mask hole.
 * Never calls `preventDefault()` on `pointerdown` so taps activate links immediately.
 */
export function createPointer(options: PointerOptions): PointerController {
  let maskTarget = options.textLayer;
  let reducedMotion = Boolean(options.reducedMotion);
  let maskSuspended = false;

  const state: PointerState = {
    x: OFF_SCREEN,
    y: OFF_SCREEN,
    on: false,
    lastMoveTime: performance.now(),
  };

  function writeMaskVars(): void {
    if (!maskTarget) return;
    if (reducedMotion || maskSuspended || !state.on) {
      maskTarget.style.setProperty('--px', `${OFF_SCREEN}px`);
      maskTarget.style.setProperty('--py', `${OFF_SCREEN}px`);
      return;
    }
    const rect = maskTarget.getBoundingClientRect();
    maskTarget.style.setProperty('--px', `${state.x - rect.left}px`);
    maskTarget.style.setProperty('--py', `${state.y - rect.top}px`);
  }

  function setOff(): void {
    state.on = false;
    state.x = OFF_SCREEN;
    state.y = OFF_SCREEN;
    writeMaskVars();
  }

  function setAt(x: number, y: number): void {
    state.x = x;
    state.y = y;
    state.on = true;
    state.lastMoveTime = performance.now();
    options.onActivity?.();
    writeMaskVars();
  }

  function onPointerMove(e: PointerEvent): void {
    setAt(e.clientX, e.clientY);
  }

  function onPointerDown(e: PointerEvent): void {
    // Only engage touch pointer on touch down; never preventDefault so taps still click.
    if (e.pointerType === 'touch') {
      setAt(e.clientX, e.clientY);
    } else {
      state.lastMoveTime = performance.now();
      options.onActivity?.();
    }
  }

  function onPointerUpOrCancel(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      setOff();
    }
  }

  function onPointerLeave(): void {
    setOff();
  }

  function onPointerOut(e: PointerEvent): void {
    if (!e.relatedTarget) {
      setOff();
    }
  }

  function onWindowBlur(): void {
    setOff();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUpOrCancel, { passive: true });
  window.addEventListener('pointercancel', onPointerUpOrCancel, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('pointerout', onPointerOut, { passive: true });
  window.addEventListener('blur', onWindowBlur);

  writeMaskVars();

  return {
    state,
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
      writeMaskVars();
    },
    setMaskSuspended(suspended: boolean) {
      maskSuspended = suspended;
      writeMaskVars();
    },
    setMaskTarget(el: HTMLElement | null) {
      maskTarget = el;
      writeMaskVars();
    },
    syncMask: writeMaskVars,
    destroy() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUpOrCancel);
      window.removeEventListener('pointercancel', onPointerUpOrCancel);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('blur', onWindowBlur);
      setOff();
    },
  };
}
