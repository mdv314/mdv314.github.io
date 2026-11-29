import type { Targets } from '../types.ts';
import {
  BLIT_FS,
  PALETTE,
  PARTICLE_FS,
  PARTICLE_VS,
  QUAD_VS,
  TRAIL_FS,
  createProgram,
} from './shaders.ts';

/** Per-frame uniforms passed to {@link Renderer.draw}. All spatial values are in CSS pixels. */
export interface RenderUniforms {
  /** Pointer position in CSS pixels (origin top-left, y down). */
  pointer: [number, number];
  /** Whether the pointer is currently active inside the viewport. */
  pointerOn: boolean;
  /** Inner radius (CSS px) where DOM text mask is fully transparent (default 50). */
  holeInner: number;
  /** Outer radius (CSS px) where DOM text mask reaches full opacity (default 92). */
  holeOuter: number;
  /** Solidness per group [0..7], where 1 = DOM shows the group and 0 = particles show it. */
  groupSolid: Float32Array;
  /** Speed threshold (CSS px/s) around which particles shift toward flare orange (~150). */
  hotSpeed: number;
  /** Base particle diameter in CSS pixels (typically 1.5; multiplied internally by dpr). */
  pointSize: number;
  /** Frame-over-frame trail fade alpha toward ground [0..1] (typically 0.42). */
  trail: number;
  /** Whether motion trails are enabled; false clears completely each frame. */
  trailsOn: boolean;
}

/** Optional lifecycle callbacks for {@link createRenderer}. */
export interface RendererOptions {
  /** Called when the WebGL2 context is lost. */
  onLost?: () => void;
  /** Called after the WebGL2 context is restored and GPU resources are rebuilt. */
  onRestored?: () => void;
}

/** WebGL2 particle renderer handle returned by {@link createRenderer}. */
export interface Renderer {
  /** Whether the WebGL2 context is currently lost. */
  readonly isLost: boolean;
  /** Callback invoked on `webglcontextlost`. */
  onLost?: () => void;
  /** Callback invoked after `webglcontextrestored` finishes rebuilding resources. */
  onRestored?: () => void;
  /** Resize backing store and trail framebuffers for CSS size (w, h) and device pixel ratio. */
  resize(w: number, h: number, dpr: number): void;
  /** Upload group IDs (0..7 active, 255 spare) for the first `n` particles. */
  setGroups(group: Uint8Array, n: number): void;
  /** Upload group IDs and target coordinates `(x, y)` for pointer-hole visibility testing. */
  setTargets(targets: Targets): void;
  /** Upload particle states `[x, y, speed, distToTarget] * n` and render a frame. */
  draw(buf: Float32Array, n: number, u: RenderUniforms): void;
  /** Remove event listeners and release WebGL2 resources. */
  destroy(): void;
}

interface TrailTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
}

interface GlResources {
  particleProg: WebGLProgram;
  trailProg: WebGLProgram;
  blitProg: WebGLProgram;
  uResolution: WebGLUniformLocation | null;
  uPointer: WebGLUniformLocation | null;
  uPointerOn: WebGLUniformLocation | null;
  uHoleInner: WebGLUniformLocation | null;
  uHoleOuter: WebGLUniformLocation | null;
  uGroupSolid: WebGLUniformLocation | null;
  uHotSpeed: WebGLUniformLocation | null;
  uPointSize: WebGLUniformLocation | null;
  uHasTargets: WebGLUniformLocation | null;
  uTrailPrevTex: WebGLUniformLocation | null;
  uTrailAlpha: WebGLUniformLocation | null;
  uSnapThreshold: WebGLUniformLocation | null;
  uBlitTex: WebGLUniformLocation | null;
  particleVao: WebGLVertexArrayObject;
  particleBuf: WebGLBuffer;
  groupBuf: WebGLBuffer;
  targetBuf: WebGLBuffer;
  quadVao: WebGLVertexArrayObject;
  targets: [TrailTarget, TrailTarget];
}

/**
 * Creates a WebGL2 particle renderer backed by ping-pong trail framebuffers.
 *
 * Uses `RGBA16F` when `EXT_color_buffer_float` is supported and falls back to `RGBA8`
 * with near-ground channel snapping to prevent 8-bit trail ghosting.
 *
 * @param canvas Target HTML canvas element.
 * @param maxN Maximum number of particles that can be buffered and drawn.
 * @param opts Optional context loss/restoration callbacks.
 */
export function createRenderer(
  canvas: HTMLCanvasElement,
  maxN: number,
  opts?: RendererOptions,
): Renderer {
  const maybeGl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });
  if (!maybeGl) {
    throw new Error('WebGL2 is required for the particle renderer');
  }
  const gl: WebGL2RenderingContext = maybeGl;

  const capacity = Math.max(1, maxN | 0);
  const [groundR, groundG, groundB] = PALETTE.ground;

  let viewW = Math.max(1, canvas.clientWidth || canvas.width || 1);
  let viewH = Math.max(1, canvas.clientHeight || canvas.height || 1);
  let viewDpr = Math.min(Math.max(1, globalThis.devicePixelRatio || 1), 2);
  let pxW = Math.max(1, Math.round(viewW * viewDpr));
  let pxH = Math.max(1, Math.round(viewH * viewDpr));

  const solidScratch = new Float32Array(8);
  const groupScratch = new Uint8Array(capacity);
  const targetScratch = new Float32Array(capacity * 2);

  let lastGroupCount = 0;
  let lastTargetCount = 0;
  let hasTargets = false;
  let useFloatFbo = false;
  let trailIdx = 0;
  let contextLost = gl.isContextLost();
  let res: GlResources | null = null;

  function createTarget(): TrailTarget {
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) {
      throw new Error('Failed to allocate WebGL2 trail framebuffer');
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { fbo, tex };
  }

  function allocTargets(r: GlResources, wPx: number, hPx: number): void {
    const allocWithFormat = (floatMode: boolean): boolean => {
      const internalFormat = floatMode ? gl.RGBA16F : gl.RGBA8;
      const type = floatMode ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      for (const target of r.targets) {
        gl.bindTexture(gl.TEXTURE_2D, target.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, wPx, hPx, 0, gl.RGBA, type, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.tex, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
          return false;
        }
      }
      return true;
    };

    if (useFloatFbo && !allocWithFormat(true)) {
      useFloatFbo = false;
      if (!allocWithFormat(false)) {
        throw new Error('Trail framebuffer incomplete in both RGBA16F and RGBA8 modes');
      }
    } else if (!useFloatFbo && !allocWithFormat(false)) {
      throw new Error('Trail framebuffer incomplete in RGBA8 mode');
    }

    gl.bindTexture(gl.TEXTURE_2D, null);

    // Clear both ping-pong buffers to ground so initial frames never sample uninitialized memory.
    gl.clearColor(groundR, groundG, groundB, 1.0);
    for (const target of r.targets) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, wPx, hPx);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function uploadCachedAttributes(r: GlResources): void {
    if (lastGroupCount > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, r.groupBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, groupScratch, 0, lastGroupCount);
    }
    if (hasTargets && lastTargetCount > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, r.targetBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, targetScratch, 0, lastTargetCount * 2);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  function initResources(): void {
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    const particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
    const trailProg = createProgram(gl, QUAD_VS, TRAIL_FS);
    const blitProg = createProgram(gl, QUAD_VS, BLIT_FS);

    const uResolution = gl.getUniformLocation(particleProg, 'u_resolution');
    const uPointer = gl.getUniformLocation(particleProg, 'u_pointer');
    const uPointerOn = gl.getUniformLocation(particleProg, 'u_pointerOn');
    const uHoleInner = gl.getUniformLocation(particleProg, 'u_holeInner');
    const uHoleOuter = gl.getUniformLocation(particleProg, 'u_holeOuter');
    const uGroupSolid = gl.getUniformLocation(particleProg, 'u_groupSolid');
    const uHotSpeed = gl.getUniformLocation(particleProg, 'u_hotSpeed');
    const uPointSize = gl.getUniformLocation(particleProg, 'u_pointSize');
    const uHasTargets = gl.getUniformLocation(particleProg, 'u_hasTargets');

    const uTrailPrevTex = gl.getUniformLocation(trailProg, 'u_prevTex');
    const uTrailAlpha = gl.getUniformLocation(trailProg, 'u_trail');
    const uSnapThreshold = gl.getUniformLocation(trailProg, 'u_snapThreshold');
    const uBlitTex = gl.getUniformLocation(blitProg, 'u_tex');

    gl.useProgram(trailProg);
    gl.uniform1i(uTrailPrevTex, 0);
    gl.useProgram(blitProg);
    gl.uniform1i(uBlitTex, 0);
    gl.useProgram(null);

    const particleVao = gl.createVertexArray();
    const particleBuf = gl.createBuffer();
    const groupBuf = gl.createBuffer();
    const targetBuf = gl.createBuffer();
    const quadVao = gl.createVertexArray();
    if (!particleVao || !particleBuf || !groupBuf || !targetBuf || !quadVao) {
      throw new Error('Failed to allocate WebGL2 buffers');
    }

    gl.bindVertexArray(particleVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, particleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, capacity * 4 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, groupBuf);
    gl.bufferData(gl.ARRAY_BUFFER, capacity, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_BYTE, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
    gl.bufferData(gl.ARRAY_BUFFER, capacity * 2 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);

    useFloatFbo = Boolean(gl.getExtension('EXT_color_buffer_float'));
    trailIdx = 0;

    const nextRes: GlResources = {
      particleProg,
      trailProg,
      blitProg,
      uResolution,
      uPointer,
      uPointerOn,
      uHoleInner,
      uHoleOuter,
      uGroupSolid,
      uHotSpeed,
      uPointSize,
      uHasTargets,
      uTrailPrevTex,
      uTrailAlpha,
      uSnapThreshold,
      uBlitTex,
      particleVao,
      particleBuf,
      groupBuf,
      targetBuf,
      quadVao,
      targets: [createTarget(), createTarget()],
    };

    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
    allocTargets(nextRes, pxW, pxH);
    uploadCachedAttributes(nextRes);
    res = nextRes;
  }

  function resize(w: number, h: number, dpr: number): void {
    viewW = Math.max(1, w);
    viewH = Math.max(1, h);
    viewDpr = Math.max(0.5, dpr || 1);

    pxW = Math.max(1, Math.round(viewW * viewDpr));
    pxH = Math.max(1, Math.round(viewH * viewDpr));

    if (contextLost || gl.isContextLost() || !res) return;

    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;

    allocTargets(res, pxW, pxH);
  }

  function setGroups(group: Uint8Array, n: number): void {
    const count = Math.min(Math.max(0, n | 0), capacity, group.length);
    lastGroupCount = count;
    hasTargets = false;
    lastTargetCount = 0;

    for (let i = 0; i < count; i++) {
      groupScratch[i] = group[i];
    }

    if (contextLost || gl.isContextLost() || !res || count <= 0) return;

    gl.bindBuffer(gl.ARRAY_BUFFER, res.groupBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, groupScratch, 0, count);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  function setTargets(targets: Targets): void {
    const count = Math.min(
      Math.max(0, targets.n | 0),
      capacity,
      targets.x.length,
      targets.y.length,
      targets.group.length,
    );
    lastGroupCount = count;
    lastTargetCount = count;
    hasTargets = count > 0;

    const srcG = targets.group;
    const srcX = targets.x;
    const srcY = targets.y;
    for (let i = 0; i < count; i++) {
      groupScratch[i] = srcG[i];
      const b = i * 2;
      targetScratch[b] = srcX[i];
      targetScratch[b + 1] = srcY[i];
    }

    if (contextLost || gl.isContextLost() || !res || count <= 0) return;

    gl.bindBuffer(gl.ARRAY_BUFFER, res.groupBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, groupScratch, 0, count);
    gl.bindBuffer(gl.ARRAY_BUFFER, res.targetBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, targetScratch, 0, count * 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  function draw(buf: Float32Array, n: number, u: RenderUniforms): void {
    if (contextLost || gl.isContextLost() || !res) return;

    const r = res;
    const count = Math.min(Math.max(0, n | 0), capacity, Math.floor(buf.length / 4));
    const curr = r.targets[trailIdx];
    const prev = r.targets[1 - trailIdx];

    // 1. Prepare current trail buffer (clear or fade previous buffer toward ground)
    gl.bindFramebuffer(gl.FRAMEBUFFER, curr.fbo);
    gl.viewport(0, 0, pxW, pxH);

    if (!u.trailsOn) {
      gl.disable(gl.BLEND);
      gl.clearColor(groundR, groundG, groundB, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else {
      gl.disable(gl.BLEND);
      gl.useProgram(r.trailProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, prev.tex);
      gl.uniform1f(r.uTrailAlpha, u.trail);
      gl.uniform1f(r.uSnapThreshold, useFloatFbo ? 0.5 / 255 : 2.5 / 255);
      gl.bindVertexArray(r.quadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // 2. Draw visible particles onto current trail buffer
    if (count > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, r.particleBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, count * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);

      let solidVec: Float32Array;
      if (u.groupSolid.length === 8) {
        solidVec = u.groupSolid;
      } else {
        for (let i = 0; i < 8; i++) {
          solidScratch[i] = i < u.groupSolid.length ? u.groupSolid[i] : 1;
        }
        solidVec = solidScratch;
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(r.particleProg);
      gl.uniform2f(r.uResolution, viewW, viewH);
      gl.uniform2f(r.uPointer, u.pointer[0], u.pointer[1]);
      gl.uniform1f(r.uPointerOn, u.pointerOn ? 1.0 : 0.0);
      gl.uniform1f(r.uHoleInner, u.holeInner);
      gl.uniform1f(r.uHoleOuter, u.holeOuter);
      gl.uniform1fv(r.uGroupSolid, solidVec);
      gl.uniform1f(r.uHotSpeed, u.hotSpeed);
      gl.uniform1f(r.uPointSize, u.pointSize * viewDpr);
      gl.uniform1f(r.uHasTargets, hasTargets ? 1.0 : 0.0);

      gl.bindVertexArray(r.particleVao);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    // 3. Blit current trail buffer to the default screen framebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, pxW, pxH);
    gl.disable(gl.BLEND);
    gl.useProgram(r.blitProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, curr.tex);
    gl.bindVertexArray(r.quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.useProgram(null);

    trailIdx = 1 - trailIdx;
  }

  const renderer: Renderer = {
    get isLost(): boolean {
      return contextLost || gl.isContextLost();
    },
    onLost: opts?.onLost,
    onRestored: opts?.onRestored,
    resize,
    setGroups,
    setTargets,
    draw,
    destroy(): void {
      if (typeof canvas.removeEventListener === 'function') {
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      }
      if (!res || gl.isContextLost()) {
        res = null;
        return;
      }
      gl.deleteProgram?.(res.particleProg);
      gl.deleteProgram?.(res.trailProg);
      gl.deleteProgram?.(res.blitProg);
      gl.deleteVertexArray?.(res.particleVao);
      gl.deleteVertexArray?.(res.quadVao);
      gl.deleteBuffer?.(res.particleBuf);
      gl.deleteBuffer?.(res.groupBuf);
      gl.deleteBuffer?.(res.targetBuf);
      for (const t of res.targets) {
        gl.deleteFramebuffer?.(t.fbo);
        gl.deleteTexture?.(t.tex);
      }
      res = null;
    },
  };

  function handleContextLost(e: Event): void {
    e.preventDefault();
    contextLost = true;
    res = null;
    renderer.onLost?.();
  }

  function handleContextRestored(): void {
    if (gl.isContextLost()) return;
    initResources();
    contextLost = false;
    renderer.onRestored?.();
  }

  if (typeof canvas.addEventListener === 'function') {
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
  }

  if (!contextLost) {
    initResources();
  }

  return renderer;
}
