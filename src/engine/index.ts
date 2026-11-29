import type { Engine } from '../types.ts';
import { createJsEngine } from './fallback.ts';
import { createWasmEngine } from './wasm.ts';

export { createJsEngine } from './fallback.ts';
export { createWasmEngine } from './wasm.ts';

/**
 * Creates the particle engine, preferring the WASM implementation and falling
 * back to the pure JS engine if WASM instantiation fails.
 */
export async function createEngine(): Promise<Engine> {
  try {
    return await createWasmEngine();
  } catch {
    return createJsEngine();
  }
}
