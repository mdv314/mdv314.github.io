/**
 * WebGL2 GLSL ES 3.00 shaders and program compilation helpers for the Night Shift
 * particle renderer.
 */

/** Design palette normalized RGB tuples (DESIGN.md §3). */
export const PALETTE = {
  ground: [19 / 255, 36 / 255, 94 / 255] as const, // #13245E
  ink: [184 / 255, 201 / 255, 247 / 255] as const, // #B8C9F7
  ink2: [143 / 255, 163 / 255, 220 / 255] as const, // #8FA3DC
  flare: [255 / 255, 90 / 255, 31 / 255] as const, // #FF5A1F
};

export const PARTICLE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec4 a_particle; // x, y (CSS px), speed (px/s), distToTarget (px)
layout(location = 1) in uint a_group;    // 0..7 active groups, 255 spare
layout(location = 2) in vec2 a_target;   // target x, y (CSS px)

uniform vec2 u_resolution;  // CSS px (w, h)
uniform vec2 u_pointer;     // CSS px
uniform float u_pointerOn;  // 0.0 or 1.0
uniform float u_holeInner;  // 50.0
uniform float u_holeOuter;  // 92.0
uniform float u_groupSolid[8];
uniform float u_hotSpeed;   // ~150.0
uniform float u_pointSize;  // physical px (pointSize * dpr)
uniform float u_hasTargets; // 1.0 when target coordinates are uploaded, 0.0 fallback

out float v_alpha;
out float v_hot;
flat out uint v_group;

float getGroupSolid(uint g) {
  if (g == 0u) return u_groupSolid[0];
  if (g == 1u) return u_groupSolid[1];
  if (g == 2u) return u_groupSolid[2];
  if (g == 3u) return u_groupSolid[3];
  if (g == 4u) return u_groupSolid[4];
  if (g == 5u) return u_groupSolid[5];
  if (g == 6u) return u_groupSolid[6];
  if (g == 7u) return u_groupSolid[7];
  return 1.0;
}

void main() {
  // Spare particles (255) and fixed top-bar groups (0..2) are never drawn as particles.
  if (a_group < 3u || a_group > 7u) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    v_alpha = 0.0;
    v_hot = 0.0;
    v_group = a_group;
    return;
  }

  vec2 pos = a_particle.xy;
  float speed = a_particle.z;
  float dist = a_particle.w;

  float vis = 1.0;
  if (a_group != 6u) {
    // Text & card groups (3, 4, 5, 7): DESIGN §6.1 visibility rule.
    float dissolveAlpha = clamp(1.0 - getGroupSolid(a_group), 0.0, 1.0);
    float moveAlpha = dist > 2.0 ? clamp(0.25 + 0.75 * smoothstep(2.0, 4.0, dist), 0.0, 1.0) : 0.0;
    float holeAlpha = 0.0;
    if (u_pointerOn > 0.5) {
      vec2 holePos = u_hasTargets > 0.5 ? a_target : pos;
      float dPtr = length(holePos - u_pointer);
      float outer = max(u_holeOuter, u_holeInner + 0.001);
      holeAlpha = 1.0 - smoothstep(u_holeInner, outer, dPtr);
    }
    vis = max(dissolveAlpha, max(moveAlpha, holeAlpha));
    if (vis <= 0.002) {
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      gl_PointSize = 0.0;
      v_alpha = 0.0;
      v_hot = 0.0;
      v_group = a_group;
      return;
    }
  }

  vec2 ndc = vec2(
    (pos.x / u_resolution.x) * 2.0 - 1.0,
    1.0 - (pos.y / u_resolution.y) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = max(0.0, u_pointSize);
  v_alpha = vis;
  v_hot = smoothstep(0.5, 1.5, speed / max(u_hotSpeed, 1.0));
  v_group = a_group;
}
`;

export const PARTICLE_FS = `#version 300 es
precision highp float;

in float v_alpha;
in float v_hot;
flat in uint v_group;

out vec4 fragColor;

const vec3 INK   = vec3(${PALETTE.ink[0].toFixed(6)}, ${PALETTE.ink[1].toFixed(6)}, ${PALETTE.ink[2].toFixed(6)});
const vec3 INK2  = vec3(${PALETTE.ink2[0].toFixed(6)}, ${PALETTE.ink2[1].toFixed(6)}, ${PALETTE.ink2[2].toFixed(6)});
const vec3 FLARE = vec3(${PALETTE.flare[0].toFixed(6)}, ${PALETTE.flare[1].toFixed(6)}, ${PALETTE.flare[2].toFixed(6)});

void main() {
  if (v_alpha <= 0.002) discard;

  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;

  float r = sqrt(r2) * 2.0;
  float shape = 1.0 - smoothstep(0.6, 1.0, r);

  vec3 baseCol = (v_group == 4u) ? INK2 : INK;
  vec3 col = mix(baseCol, FLARE, v_hot);

  float a = v_alpha * shape * mix(0.84, 0.96, v_hot);
  // Premultiplied output with slightly reduced destination attenuation for an
  // additive-ish luminous feel without clipping dense clusters to pure white.
  fragColor = vec4(col * a, a * 0.92);
}
`;

export const QUAD_VS = `#version 300 es
precision highp float;

out vec2 v_uv;

void main() {
  float x = float((gl_VertexID & 1) << 2) - 1.0;
  float y = float((gl_VertexID & 2) << 1) - 1.0;
  v_uv = vec2(x, y) * 0.5 + 0.5;
  gl_Position = vec4(x, y, 0.0, 1.0);
}
`;

export const TRAIL_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
uniform sampler2D u_prevTex;
uniform float u_trail;
uniform float u_snapThreshold;
out vec4 fragColor;

const vec3 GROUND = vec3(${PALETTE.ground[0].toFixed(6)}, ${PALETTE.ground[1].toFixed(6)}, ${PALETTE.ground[2].toFixed(6)});

void main() {
  vec3 prev = texture(u_prevTex, v_uv).rgb;
  vec3 next = mix(prev, GROUND, clamp(u_trail, 0.0, 1.0));
  bvec3 nearGround = lessThan(abs(next - GROUND), vec3(u_snapThreshold));
  next = mix(next, GROUND, vec3(nearGround));
  fragColor = vec4(next, 1.0);
}
`;

export const BLIT_FS = `#version 300 es
precision highp float;

in vec2 v_uv;
uniform sampler2D u_tex;
out vec4 fragColor;

void main() {
  fragColor = vec4(texture(u_tex, v_uv).rgb, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to create WebGL2 shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'unknown error';
    gl.deleteShader(shader);
    throw new Error(`WebGL2 shader compile failed: ${log}`);
  }
  return shader;
}

/**
 * Compiles and links a WebGL2 shader program from vertex and fragment GLSL sources.
 */
export function createProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string,
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('Failed to create WebGL2 program');
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? 'unknown error';
    gl.deleteProgram(program);
    throw new Error(`WebGL2 program link failed: ${log}`);
  }
  return program;
}
