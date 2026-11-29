import type { Engine, EngineParams, Targets } from '../types.ts';
import wasmUrl from './engine.wasm?url';

interface WasmExports {
  memory: WebAssembly.Memory;
  max_n(): number;
  count(): number;
  pos_ptr(): number;
  tgt_x_ptr(): number;
  tgt_y_ptr(): number;
  group_ptr(): number;
  set_count(n: number): void;
  seed(n: number, w: number, h: number): void;
  begin_transition(cloudCx: number, cloudCy: number): void;
  snap(): void;
  step(
    dt: number,
    k: number,
    damp: number,
    r: number,
    f: number,
    innerR: number,
    pull: number,
    swirl: number,
    px: number,
    py: number,
    pointerOn: number,
  ): void;
}

export interface WasmEngine extends Engine {
  snap(): void;
}

function wrapWasmInstance(instance: WebAssembly.Instance): WasmEngine {
  const ex = instance.exports as unknown as WasmExports;
  const max = ex.max_n();
  const posPtr = ex.pos_ptr();
  const tgtXPtr = ex.tgt_x_ptr();
  const tgtYPtr = ex.tgt_y_ptr();
  const groupPtr = ex.group_ptr();

  let activeN = ex.count();
  let cachedBuf: ArrayBuffer | null = null;
  let cachedPos: Float32Array | null = null;
  let cachedView: Float32Array | null = null;
  let cachedViewN = -1;
  let cachedTgtX: Float32Array | null = null;
  let cachedTgtY: Float32Array | null = null;
  let cachedGroup: Uint8Array | null = null;

  function ensureViews(): ArrayBuffer {
    const buf = ex.memory.buffer;
    if (cachedBuf !== buf) {
      cachedBuf = buf;
      cachedPos = new Float32Array(buf, posPtr, max * 4);
      cachedTgtX = new Float32Array(buf, tgtXPtr, max);
      cachedTgtY = new Float32Array(buf, tgtYPtr, max);
      cachedGroup = new Uint8Array(buf, groupPtr, max);
      cachedView = null;
    }
    return buf;
  }

  return {
    kind: 'wasm',
    max,

    pos(): Float32Array {
      ensureViews();
      if (cachedView === null || cachedViewN !== activeN) {
        cachedViewN = activeN;
        cachedView = cachedPos!.subarray(0, activeN * 4);
      }
      return cachedView;
    },

    setTargets(t: Targets): void {
      const n = Math.min(Math.max(0, t.n | 0), max, t.x.length, t.y.length, t.group.length);
      ensureViews();
      const tx = cachedTgtX!;
      const ty = cachedTgtY!;
      const gp = cachedGroup!;
      const srcX = t.x;
      const srcY = t.y;
      const srcG = t.group;
      for (let i = 0; i < n; i++) {
        tx[i] = srcX[i];
        ty[i] = srcY[i];
        gp[i] = srcG[i];
      }
      ex.set_count(n);
      activeN = n;
    },

    beginTransition(cloudCx: number, cloudCy: number): void {
      ex.begin_transition(cloudCx, cloudCy);
    },

    snap(): void {
      ex.snap();
    },

    step(dt: number, p: EngineParams): void {
      ex.step(
        dt,
        p.k,
        p.damp,
        p.R,
        p.F,
        p.innerR,
        p.pull,
        p.swirl,
        p.px,
        p.py,
        p.pointerOn ? 1 : 0,
      );
    },

    seed(n: number, w: number, h: number): void {
      const clamped = Math.min(Math.max(0, n | 0), max);
      ex.seed(clamped, w, h);
      activeN = clamped;
    },
  };
}

/**
 * Loads and instantiates the Rust WASM particle engine via `instantiateStreaming`,
 * or from explicit bytes when provided (e.g. Node unit tests).
 */
export async function createWasmEngine(wasmBytes?: BufferSource): Promise<WasmEngine> {
  if (wasmBytes) {
    const { instance } = await WebAssembly.instantiate(wasmBytes);
    return wrapWasmInstance(instance);
  }

  if (typeof WebAssembly.instantiateStreaming === 'function') {
    try {
      const { instance } = await WebAssembly.instantiateStreaming(fetch(wasmUrl));
      return wrapWasmInstance(instance);
    } catch {
      // Fall back to ArrayBuffer instantiation if MIME type or streaming fails.
    }
  }

  const resp = await fetch(wasmUrl);
  if (!resp.ok) {
    throw new Error(`Failed to fetch engine.wasm: ${resp.status}`);
  }
  const bytes = await resp.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes);
  return wrapWasmInstance(instance);
}
