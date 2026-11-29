import { describe, expect, it, vi } from 'vitest';
import { createRenderer, type RenderUniforms } from './index.ts';
import { PARTICLE_VS } from './shaders.ts';

interface MockGlState {
  extFloat: boolean;
  floatFboComplete: boolean;
  contextLost: boolean;
  texFormats: number[];
  uniform1fCalls: Array<{ name: string; value: number }>;
  uniform2fCalls: Array<{ name: string; x: number; y: number }>;
  clearCount: number;
  drawArraysCalls: Array<{ mode: number; count: number }>;
  bufferSubDataCalls: Array<{ bytes: number; srcOffset: number; length?: number }>;
  bufferSubDataBytes: number[];
  programCount: number;
  bufferCount: number;
  vaoCount: number;
}

function createMockCanvas(opts: { extFloat?: boolean; floatFboComplete?: boolean } = {}) {
  const state: MockGlState = {
    extFloat: opts.extFloat ?? true,
    floatFboComplete: opts.floatFboComplete ?? true,
    contextLost: false,
    texFormats: [],
    uniform1fCalls: [],
    uniform2fCalls: [],
    clearCount: 0,
    drawArraysCalls: [],
    bufferSubDataCalls: [],
    bufferSubDataBytes: [],
    programCount: 0,
    bufferCount: 0,
    vaoCount: 0,
  };

  let lastInternalFormat = 0;
  let uniformId = 0;
  const uniformNames = new Map<object, string>();
  const listeners = new Map<string, Set<(e: Event) => void>>();

  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    DEPTH_TEST: 0x0b71,
    CULL_FACE: 0x0b44,
    ARRAY_BUFFER: 0x8892,
    DYNAMIC_DRAW: 0x88e8,
    FLOAT: 0x1406,
    UNSIGNED_BYTE: 0x1401,
    HALF_FLOAT: 0x140b,
    TEXTURE_2D: 0x0de1,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    NEAREST: 0x2600,
    CLAMP_TO_EDGE: 0x812f,
    RGBA: 0x1908,
    RGBA8: 0x8058,
    RGBA16F: 0x881a,
    FRAMEBUFFER: 0x8d40,
    COLOR_ATTACHMENT0: 0x8ce0,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    FRAMEBUFFER_INCOMPLETE_ATTACHMENT: 0x8cd6,
    COLOR_BUFFER_BIT: 0x4000,
    BLEND: 0x0be2,
    ONE: 1,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    TEXTURE0: 0x84c0,
    TRIANGLES: 0x0004,
    POINTS: 0x0000,

    isContextLost: () => state.contextLost,
    disable: () => {},
    enable: () => {},
    blendFunc: () => {},
    viewport: () => {},
    clearColor: () => {},
    clear: () => {
      state.clearCount++;
    },
    getExtension: (name: string) =>
      name === 'EXT_color_buffer_float' && state.extFloat ? {} : null,
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    deleteShader: () => {},
    createProgram: () => {
      state.programCount++;
      return {};
    },
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    deleteProgram: () => {},
    useProgram: () => {},
    getUniformLocation: (_p: unknown, name: string) => {
      const loc = { id: ++uniformId };
      uniformNames.set(loc, name);
      return loc;
    },
    uniform1i: () => {},
    uniform1f: (loc: object | null, value: number) => {
      if (loc) state.uniform1fCalls.push({ name: uniformNames.get(loc) ?? '', value });
    },
    uniform2f: (loc: object | null, x: number, y: number) => {
      if (loc) state.uniform2fCalls.push({ name: uniformNames.get(loc) ?? '', x, y });
    },
    uniform1fv: () => {},
    createVertexArray: () => {
      state.vaoCount++;
      return {};
    },
    bindVertexArray: () => {},
    deleteVertexArray: () => {},
    createBuffer: () => {
      state.bufferCount++;
      return {};
    },
    bindBuffer: () => {},
    deleteBuffer: () => {},
    bufferData: () => {},
    bufferSubData: (
      _target: number,
      _offset: number,
      data: ArrayBufferView & { BYTES_PER_ELEMENT?: number },
      srcOffset = 0,
      length?: number,
    ) => {
      const bpe = data.BYTES_PER_ELEMENT ?? 1;
      const bytes = length !== undefined ? length * bpe : data.byteLength - srcOffset * bpe;
      state.bufferSubDataBytes.push(bytes);
      state.bufferSubDataCalls.push({ bytes, srcOffset, length });
    },
    enableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    vertexAttribIPointer: () => {},
    createTexture: () => ({}),
    bindTexture: () => {},
    deleteTexture: () => {},
    texParameteri: () => {},
    texImage2D: (_t: number, _lvl: number, internalFormat: number) => {
      lastInternalFormat = internalFormat;
      state.texFormats.push(internalFormat);
    },
    createFramebuffer: () => ({}),
    bindFramebuffer: () => {},
    deleteFramebuffer: () => {},
    framebufferTexture2D: () => {},
    checkFramebufferStatus: () =>
      lastInternalFormat === 0x881a && !state.floatFboComplete
        ? 0x8cd6
        : 0x8cd5,
    activeTexture: () => {},
    drawArrays: (mode: number, _first: number, count: number) => {
      state.drawArraysCalls.push({ mode, count });
    },
  };

  const canvas = {
    width: 800,
    height: 600,
    clientWidth: 800,
    clientHeight: 600,
    getContext: (kind: string) => (kind === 'webgl2' ? gl : null),
    addEventListener: (type: string, fn: (e: Event) => void) => {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(fn);
    },
    removeEventListener: (type: string, fn: (e: Event) => void) => {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent: (ev: Event) => {
      for (const fn of listeners.get(ev.type) ?? []) fn(ev);
      return true;
    },
  } as unknown as HTMLCanvasElement;

  return { canvas, state, gl, listeners };
}

function makeUniforms(overrides: Partial<RenderUniforms> = {}): RenderUniforms {
  return {
    pointer: [100, 200],
    pointerOn: true,
    holeInner: 50,
    holeOuter: 92,
    groupSolid: new Float32Array([1, 1, 1, 1, 1, 1, 0, 1]),
    hotSpeed: 150,
    pointSize: 1.5,
    trail: 0.42,
    trailsOn: true,
    ...overrides,
  };
}

describe('createRenderer', () => {
  it('throws if WebGL2 context is unavailable', () => {
    const canvas = { getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => createRenderer(canvas, 100)).toThrow(/WebGL2/);
  });

  it('uses RGBA16F when EXT_color_buffer_float is available', () => {
    const { canvas, state, gl } = createMockCanvas({ extFloat: true, floatFboComplete: true });
    const renderer = createRenderer(canvas, 100);
    expect(state.texFormats.every((f) => f === gl.RGBA16F)).toBe(true);

    renderer.draw(new Float32Array([10, 20, 50, 0]), 1, makeUniforms({ trailsOn: true }));
    const snap = state.uniform1fCalls.find((c) => c.name === 'u_snapThreshold');
    expect(snap?.value).toBeCloseTo(0.5 / 255);
  });

  it('falls back to RGBA8 when EXT_color_buffer_float is missing or incomplete', () => {
    const noExt = createMockCanvas({ extFloat: false });
    const r1 = createRenderer(noExt.canvas, 100);
    expect(noExt.state.texFormats.every((f) => f === noExt.gl.RGBA8)).toBe(true);
    r1.draw(new Float32Array([10, 20, 50, 0]), 1, makeUniforms({ trailsOn: true }));
    expect(
      noExt.state.uniform1fCalls.find((c) => c.name === 'u_snapThreshold')?.value,
    ).toBeCloseTo(2.5 / 255);

    const incomplete = createMockCanvas({ extFloat: true, floatFboComplete: false });
    createRenderer(incomplete.canvas, 100);
    expect(incomplete.state.texFormats.slice(-2).every((f) => f === incomplete.gl.RGBA8)).toBe(
      true,
    );
  });

  it('resizes backing store and scales pointSize by dpr', () => {
    const { canvas, state, gl } = createMockCanvas();
    const renderer = createRenderer(canvas, 10);
    renderer.resize(400, 300, 2);
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);

    renderer.setGroups(new Uint8Array([3, 6, 255]), 3);
    expect(state.bufferSubDataBytes.at(-1)).toBe(3);

    state.drawArraysCalls.length = 0;
    state.clearCount = 0;
    renderer.draw(new Float32Array(3 * 4), 3, makeUniforms({ trailsOn: true, pointSize: 1.5 }));

    expect(state.uniform1fCalls.find((c) => c.name === 'u_pointSize')?.value).toBe(3);
    expect(state.uniform2fCalls.find((c) => c.name === 'u_resolution')).toEqual({
      name: 'u_resolution',
      x: 400,
      y: 300,
    });
    expect(state.drawArraysCalls).toEqual([
      { mode: gl.TRIANGLES, count: 3 }, // trail fade
      { mode: gl.POINTS, count: 3 }, // particles
      { mode: gl.TRIANGLES, count: 3 }, // blit to screen
    ]);
    expect(state.clearCount).toBe(0);
  });

  it('clears completely when trailsOn is false', () => {
    const { canvas, state, gl } = createMockCanvas();
    const renderer = createRenderer(canvas, 10);
    state.drawArraysCalls.length = 0;
    state.clearCount = 0;

    renderer.draw(new Float32Array(2 * 4), 2, makeUniforms({ trailsOn: false }));
    expect(state.clearCount).toBe(1);
    expect(state.drawArraysCalls).toEqual([
      { mode: gl.POINTS, count: 2 },
      { mode: gl.TRIANGLES, count: 3 },
    ]);
  });

  it('uploads only n active particles via WebGL2 bufferSubData and sets target attribute for hole test', () => {
    expect(PARTICLE_VS).toContain('in vec2 a_target;');
    expect(PARTICLE_VS).toContain('vec2 holePos = u_hasTargets > 0.5 ? a_target : pos;');

    const { canvas, state } = createMockCanvas();
    const renderer = createRenderer(canvas, 100);

    renderer.setTargets({
      n: 3,
      x: new Float32Array([100, 200, 300]),
      y: new Float32Array([150, 250, 350]),
      group: new Uint8Array([3, 6, 255]),
    });
    // groupBuf (3 bytes) + targetBuf (3 * 2 * 4 = 24 bytes)
    expect(state.bufferSubDataBytes.slice(-2)).toEqual([3, 24]);

    // Pass an oversized buffer (100 particles = 400 floats) with active n = 3
    const bigBuf = new Float32Array(100 * 4);
    renderer.draw(bigBuf, 3, makeUniforms());
    expect(state.bufferSubDataCalls.at(-1)).toEqual({
      bytes: 3 * 4 * 4,
      srcOffset: 0,
      length: 12,
    });
    expect(state.uniform1fCalls.filter((c) => c.name === 'u_hasTargets').at(-1)?.value).toBe(1);
  });

  it('handles webglcontextlost and webglcontextrestored, rebuilding GL resources and re-uploading targets', () => {
    const onLost = vi.fn();
    const onRestored = vi.fn();
    const { canvas, state } = createMockCanvas();
    const renderer = createRenderer(canvas, 20, { onLost, onRestored });

    renderer.setTargets({
      n: 4,
      x: new Float32Array([10, 20, 30, 40]),
      y: new Float32Array([50, 60, 70, 80]),
      group: new Uint8Array([3, 4, 5, 6]),
    });

    const initialPrograms = state.programCount;
    const initialBuffers = state.bufferCount;
    state.drawArraysCalls.length = 0;

    // Trigger context loss
    state.contextLost = true;
    const lostEvent = { type: 'webglcontextlost', preventDefault: vi.fn() } as unknown as Event;
    canvas.dispatchEvent(lostEvent);

    expect((lostEvent as unknown as { preventDefault: ReturnType<typeof vi.fn> }).preventDefault).toHaveBeenCalledTimes(1);
    expect(renderer.isLost).toBe(true);
    expect(onLost).toHaveBeenCalledTimes(1);

    // Draws and resizes skip GL while lost, while resize tracks new viewport size
    renderer.resize(1000, 700, 1);
    renderer.draw(new Float32Array(4 * 4), 4, makeUniforms());
    expect(state.drawArraysCalls).toEqual([]);

    // Trigger context restoration
    state.contextLost = false;
    state.bufferSubDataBytes.length = 0;
    canvas.dispatchEvent({ type: 'webglcontextrestored' } as unknown as Event);

    expect(renderer.isLost).toBe(false);
    expect(onRestored).toHaveBeenCalledTimes(1);
    expect(state.programCount).toBeGreaterThan(initialPrograms);
    expect(state.bufferCount).toBeGreaterThan(initialBuffers);
    expect(canvas.width).toBe(1000);
    expect(canvas.height).toBe(700);
    // Cached group (4 bytes) and target coordinates (4 * 2 * 4 = 32 bytes) re-uploaded
    expect(state.bufferSubDataBytes).toEqual([4, 32]);

    // Subsequent draw succeeds
    renderer.draw(new Float32Array(4 * 4), 4, makeUniforms());
    expect(state.drawArraysCalls.length).toBeGreaterThan(0);

    renderer.destroy();
  });
});
