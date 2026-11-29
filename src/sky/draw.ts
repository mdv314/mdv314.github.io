/** Point renderers: WebGL `gl.POINTS` (DESIGN.md §6.1) with a Canvas 2D fallback. */

/** Star palette (DESIGN.md §3), as straight RGBA 0..1. Indices are used by the frame loop. */
export const PALETTE: [number, number, number, number][] = [
  [232, 230, 223, 0.16], // 0 idle sky star
  [170, 186, 240, 0.14], // 1 cool-tinted sky star
  [232, 230, 223, 0.34], // 2 twinkle peak
  [158, 163, 181, 0.9], //  3 assembled body (--star-2)
  [232, 230, 223, 0.95], // 4 assembled heading/button/lines (--star)
  [233, 196, 106, 1], //    5 gold: constellation nodes, fast stars
  [232, 230, 223, 0.55], // 6 travelling
  [201, 206, 224, 0.42], // 7 faint diagram line
].map(([r, g, b, a]) => [r / 255, g / 255, b / 255, a]);

export const C_IDLE = 0;
export const C_COOL = 1;
export const C_PEAK = 2;
export const C_BODY = 3;
export const C_STAR = 4;
export const C_GOLD = 5;
export const C_TRAVEL = 6;
export const C_FAINT = 7;

/** Points are packed as [x, y, size, colourIndex] in CSS px. */
export interface PointRenderer {
  resize(w: number, h: number, dpr: number): void;
  draw(points: Float32Array, count: number): void;
}

const VS = `
attribute vec4 a;
uniform vec2 u_res;
uniform float u_dpr;
uniform vec4 u_pal[8];
varying vec4 v_col;
void main() {
  vec2 p = a.xy / u_res * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
  gl_PointSize = max(1.0, a.z * u_dpr);
  int idx = int(a.w + 0.5);
  vec4 c = u_pal[0];
  for (int i = 1; i < 8; i++) { if (i == idx) c = u_pal[i]; }
  v_col = vec4(c.rgb * c.a, c.a);
}`;

const FS = `
precision mediump float;
varying vec4 v_col;
void main() { gl_FragColor = v_col; }`;

class GlRenderer implements PointRenderer {
  private gl: WebGLRenderingContext;
  private buf: WebGLBuffer;
  private uRes: WebGLUniformLocation | null;
  private uDpr: WebGLUniformLocation | null;

  constructor(private canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
    gl.useProgram(prog);
    this.buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 16, 0);
    this.uRes = gl.getUniformLocation(prog, 'u_res');
    this.uDpr = gl.getUniformLocation(prog, 'u_dpr');
    gl.uniform4fv(gl.getUniformLocation(prog, 'u_pal'), PALETTE.flat());
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  resize(w: number, h: number, dpr: number): void {
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.uRes, w, h);
    this.gl.uniform1f(this.uDpr, dpr);
  }

  draw(points: Float32Array, count: number): void {
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!count) return;
    gl.bufferData(gl.ARRAY_BUFFER, points.subarray(0, count * 4), gl.STREAM_DRAW);
    gl.drawArrays(gl.POINTS, 0, count);
  }
}

class CanvasRenderer implements PointRenderer {
  private c: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private fills = PALETTE.map(([r, g, b, a]) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`);

  constructor(private canvas: HTMLCanvasElement, c: CanvasRenderingContext2D) {
    this.c = c;
  }

  resize(w: number, h: number, dpr: number): void {
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(points: Float32Array, count: number): void {
    const c = this.c;
    c.clearRect(0, 0, this.w, this.h);
    for (let colour = 0; colour < this.fills.length; colour++) {
      c.fillStyle = this.fills[colour];
      for (let i = 0; i < count; i++) {
        const o = i * 4;
        if (points[o + 3] !== colour) continue;
        const z = points[o + 2];
        c.fillRect(points[o] - z / 2, points[o + 1] - z / 2, z, z);
      }
    }
  }
}

export function createRenderer(canvas: HTMLCanvasElement): PointRenderer | null {
  try {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (gl) return new GlRenderer(canvas, gl);
  } catch {
    /* fall through to 2D */
  }
  const c = canvas.getContext('2d');
  return c ? new CanvasRenderer(canvas, c) : null;
}
