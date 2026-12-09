/**
 * Zero-dependency WebGL2 instanced renderer for ConstellationGrid.
 *
 * Renders subdivided quads (8x10) so every tile physically bends over the
 * liquid lens bulge, morphs continuously onto a Fibonacci 3D sphere, stretches
 * subtly with drag velocity, and refracts with liquid-glass chromatic
 * dispersion near viewport edges (melting away on focus).
 */

export interface InstancePayload {
  /** Sheet grid offset (dx, dy) relative to lens center, in CSS px. */
  sheetX: number;
  sheetY: number;
  /** Fibonacci sphere unit point (sx, sy, sz), already orbited into view space. */
  sphereX: number;
  sphereY: number;
  sphereZ: number;
  /** Atlas cell (u0, v0). */
  uvX: number;
  uvY: number;
  /** Visual state flags. */
  dim: number;
  selected: number;
  focused: number;
  hover: number;
}

export interface FrameUniforms {
  width: number;
  height: number;
  a: number;
  s: number;
  b: number;
  cellW: number;
  cellH: number;
  morph: number;
  sphereRadius: number;
  sphereTileW: number;
  sphereTileH: number;
  velX: number;
  velY: number;
  focusBlend: number;
  ditherMode: number;
  glassMode: number;
  uvCellW: number;
  uvCellH: number;
  bg: readonly [number, number, number];
  accent: readonly [number, number, number];
}

const VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;

// Per-instance attributes (11 floats packed across 3 vec4s)
layout(location = 2) in vec4 iSheetSphereA; // (sheetX, sheetY, sphereX, sphereY)
layout(location = 3) in vec4 iSphereUv;     // (sphereZ, uvX, uvY, dim)
layout(location = 4) in vec4 iFlags;        // (selected, focused, hover, unused)

uniform vec2 uViewport;
uniform vec3 uLens;         // (a, s, b)
uniform vec2 uCellSize;
uniform float uMorph;       // 0 = constellation liquid sheet, 1 = Fibonacci sphere
uniform float uSphereR;
uniform vec2 uSphereTile;
uniform vec2 uVelocity;
uniform float uFocusBlend;

out vec2 vUv;
out vec2 vAtlasUv;
out float vDim;
out float vSelected;
out float vHeight;
out float vEdgeBend;
out vec2 vBendDir;
out vec3 vNormal;
out float vVisibility;

float lensRadius(float r) {
  float x = r / uLens.y;
  return uLens.x * sqrt(1.0 - exp(-x * x)) + uLens.z * r;
}

void main() {
  // ── 1. Constellation liquid sheet pose ───────────────────────────────────
  vec2 g = iSheetSphereA.xy + vec2(aPos.x, -aPos.y) * uCellSize;
  float r = length(g);
  vec2 dir = r > 1e-4 ? g / r : vec2(0.0);

  // Focus parting: neighbors gently slide outward when a tile is expanded.
  float partBoost = uFocusBlend * (1.0 - iFlags.y) * 28.0 * smoothstep(20.0, 180.0, r);
  float dispR = lensRadius(r) + partBoost;
  vec2 sheetDisp = dir * dispR;

  // Flex-carousel inspired liquid velocity stretch & edge curl.
  float speed = clamp(length(uVelocity) / 900.0, 0.0, 1.0);
  vec2 vDir = speed > 1e-3 ? normalize(uVelocity) : vec2(1.0, 0.0);
  float along = dot(sheetDisp, vDir);
  sheetDisp += vDir * along * speed * 0.085 * (1.0 - uFocusBlend * 0.7);
  // Subtle barrel edge curl near viewport perimeter.
  vec2 ndcSheetPre = sheetDisp / (uViewport * 0.5);
  float edgeDist = length(ndcSheetPre);
  float sheetCurl = smoothstep(0.42, 1.35, edgeDist) * (1.0 - uFocusBlend * 0.65);
  sheetDisp *= 1.0 - sheetCurl * 0.065;

  float x = r / uLens.y;
  float h = exp(-x * x);
  float steep = -2.0 * x * h * 1.65;
  vec3 sheetNormal = normalize(vec3(-dir.x * steep, dir.y * steep, 1.0));
  vec3 sheetPos = vec3(sheetDisp.x, -sheetDisp.y, h * 0.4 + iFlags.y * 0.15);

  // ── 2. Fibonacci 3D sphere pose ──────────────────────────────────────────
  vec3 sCenter = vec3(iSheetSphereA.zw, iSphereUv.x);
  vec3 sNorm = normalize(sCenter);
  vec3 upRef = abs(sNorm.y) > 0.94 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 tangent = normalize(cross(upRef, sNorm));
  vec3 bitangent = normalize(cross(sNorm, tangent));

  float focusScale = 1.0 + iFlags.y * 0.16 + iFlags.z * 0.06;
  // Slightly bend the subdivided tile onto the sphere shell.
  vec3 worldOnSphere = sNorm * uSphereR
    + tangent * (aPos.x * uSphereTile.x * focusScale)
    + bitangent * (aPos.y * uSphereTile.y * focusScale);
  worldOnSphere = normalize(worldOnSphere) * (uSphereR + iFlags.y * 22.0 + iFlags.z * 8.0);

  // Perspective camera at +Z looking at origin
  float camZ = uSphereR * 2.75;
  float focal = uSphereR * 2.25;
  float denom = max(40.0, camZ - worldOnSphere.z);
  float persp = focal / denom;
  vec2 sphereScreen = worldOnSphere.xy * persp;
  float sphereDepth = (worldOnSphere.z / uSphereR); // -1..1
  vec3 spherePos = vec3(sphereScreen.x, sphereScreen.y, sphereDepth * 0.45);

  // ── 3. Continuous morph ──────────────────────────────────────────────────
  float m = clamp(uMorph, 0.0, 1.0);
  vec3 pos = mix(sheetPos, spherePos, m);
  vNormal = normalize(mix(sheetNormal, normalize(worldOnSphere), m));
  vHeight = mix(h, clamp(sphereDepth * 0.55 + 0.5, 0.0, 1.0), m);

  // Fade back hemisphere cleanly in sphere mode, full visibility in sheet mode.
  float sphereVis = smoothstep(-0.28, 0.18, sNorm.z);
  vVisibility = mix(1.0, sphereVis, m);

  vec2 ndc = vec2(pos.x / (uViewport.x * 0.5), pos.y / (uViewport.y * 0.5));
  float edgeMetric = mix(sheetCurl + speed * 0.35, smoothstep(0.35, 1.05, length(ndc)) * (1.0 - max(0.0, sNorm.z) * 0.5), m);
  vEdgeBend = clamp(edgeMetric * (1.0 - iFlags.y * 0.85), 0.0, 1.0);
  vBendDir = length(ndc) > 1e-4 ? normalize(ndc) : vec2(1.0, 0.0);

  vUv = aUv;
  vAtlasUv = iSphereUv.yz;
  vDim = iSphereUv.w;
  vSelected = max(iFlags.x, iFlags.y);

  // Depth in [-0.95, 0.95] so front tiles occlude back tiles cleanly.
  gl_Position = vec4(ndc, -pos.z, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uAtlas;
uniform vec2 uUvCell;
uniform vec3 uBackground;
uniform vec3 uAccent;
uniform float uDitherMode;
uniform float uGlassMode;

in vec2 vUv;
in vec2 vAtlasUv;
in float vDim;
in float vSelected;
in float vHeight;
in float vEdgeBend;
in vec2 vBendDir;
in vec3 vNormal;
in float vVisibility;

out vec4 fragColor;

float bayer8(vec2 p) {
  vec2 a = mod(floor(p), 2.0);
  vec2 b = mod(floor(p / 2.0), 2.0);
  vec2 c = mod(floor(p / 4.0), 2.0);
  float m1 = 2.0 * a.x + 3.0 * a.y - 4.0 * a.x * a.y;
  float m2 = 2.0 * b.x + 3.0 * b.y - 4.0 * b.x * b.y;
  float m3 = 2.0 * c.x + 3.0 * c.y - 4.0 * c.x * c.y;
  return (m1 * 16.0 + m2 * 4.0 + m3) / 64.0;
}

float roundedMask(vec2 uv) {
  vec2 p = abs(uv - 0.5) * 2.0;
  vec2 rad = vec2(0.16, 0.12);
  float d = length(max(p - (1.0 - rad), 0.0) / rad);
  float aa = fwidth(d) * 1.4 + 0.02;
  return 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
}

void main() {
  if (vVisibility < 0.02) discard;

  float shape = roundedMask(vUv);
  if (shape < 0.01) discard;

  // Liquid-glass chromatic refraction & dispersion near viewport edges / speed.
  vec2 uvFlipped = vec2(vUv.x, 1.0 - vUv.y);
  vec2 dispOffset = vBendDir * vEdgeBend * 0.018;
  vec2 uvR = clamp(uvFlipped + dispOffset, 0.01, 0.99);
  vec2 uvG = clamp(uvFlipped, 0.01, 0.99);
  vec2 uvB = clamp(uvFlipped - dispOffset, 0.01, 0.99);

  float r = texture(uAtlas, vAtlasUv + uvR * uUvCell).r;
  float g = texture(uAtlas, vAtlasUv + uvG * uUvCell).g;
  float b = texture(uAtlas, vAtlasUv + uvB * uUvCell).b;
  vec3 color = vec3(r, g, b);

  // Optional Bibz dither effect on peripheral tiles (blooms to full color on crest).
  if (uDitherMode > 0.5) {
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    float q = floor(luma * 4.0 + bayer8(gl_FragCoord.xy / 2.5)) / 4.0;
    vec3 mono = mix(uBackground * 1.15, mix(vec3(0.94), uAccent, 0.25), clamp(q, 0.0, 1.0));
    float reveal = max(vSelected, smoothstep(0.38, 0.82, vHeight));
    color = mix(mono, color, reveal);
  }

  // Directional studio lighting + liquid glass rim sheen.
  vec3 n = normalize(vNormal);
  vec3 L = normalize(vec3(-0.32, 0.52, 0.78));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);
  float depthShade = mix(0.62, 1.0, smoothstep(0.05, 0.75, vHeight));
  color = color * (0.52 + 0.58 * diff) * depthShade + vec3(spec * (0.28 + uGlassMode * 0.22) * smoothstep(0.15, 0.8, vHeight));

  // Edge glass rim highlight during bend.
  vec2 edgeDist = min(vUv, 1.0 - vUv);
  float rim = 1.0 - smoothstep(0.0, 0.06, min(edgeDist.x, edgeDist.y));
  color += mix(vec3(1.0), uAccent, 0.35) * rim * (0.09 + vEdgeBend * 0.2 + uGlassMode * 0.14);

  // Selected / focused accent ring.
  if (vSelected > 0.5) {
    float ring = 1.0 - smoothstep(0.0, 0.045, min(edgeDist.x, edgeDist.y));
    color = mix(color, uAccent, ring * 0.9);
  }

  // Filter dimming (filterMode = dim).
  color = mix(color, uBackground, vDim * 0.8);

  fragColor = vec4(color, shape * vVisibility);
}
`;

const MAX_INSTANCES = 1400;
const FLOATS_PER_INSTANCE = 12;

function buildSubdividedQuad(segX: number, segY: number) {
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iy = 0; iy <= segY; iy += 1) {
    const v = iy / segY;
    for (let ix = 0; ix <= segX; ix += 1) {
      const u = ix / segX;
      verts.push(u - 0.5, v - 0.5);
      uvs.push(u, v);
    }
  }
  const stride = segX + 1;
  for (let iy = 0; iy < segY; iy += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  return {
    verts: new Float32Array(verts),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export interface ConstellationWebgl {
  uploadAtlas: (canvas: HTMLCanvasElement) => void;
  render: (instances: readonly InstancePayload[], u: FrameUniforms) => void;
  dispose: () => void;
}

export function createConstellationWebgl(canvas: HTMLCanvasElement): ConstellationWebgl | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }

  const quad = buildSubdividedQuad(8, 10);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, quad.verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, quad.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, quad.indices, gl.STATIC_DRAW);

  const instanceData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
  const instBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, instanceData.byteLength, gl.DYNAMIC_DRAW);

  const strideBytes = FLOATS_PER_INSTANCE * 4;
  for (let loc = 0; loc < 3; loc += 1) {
    const attrLoc = 2 + loc;
    gl.enableVertexAttribArray(attrLoc);
    gl.vertexAttribPointer(attrLoc, 4, gl.FLOAT, false, strideBytes, loc * 16);
    gl.vertexAttribDivisor(attrLoc, 1);
  }
  gl.bindVertexArray(null);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uLoc = {
    uViewport: gl.getUniformLocation(prog, "uViewport"),
    uLens: gl.getUniformLocation(prog, "uLens"),
    uCellSize: gl.getUniformLocation(prog, "uCellSize"),
    uMorph: gl.getUniformLocation(prog, "uMorph"),
    uSphereR: gl.getUniformLocation(prog, "uSphereR"),
    uSphereTile: gl.getUniformLocation(prog, "uSphereTile"),
    uVelocity: gl.getUniformLocation(prog, "uVelocity"),
    uFocusBlend: gl.getUniformLocation(prog, "uFocusBlend"),
    uAtlas: gl.getUniformLocation(prog, "uAtlas"),
    uUvCell: gl.getUniformLocation(prog, "uUvCell"),
    uBackground: gl.getUniformLocation(prog, "uBackground"),
    uAccent: gl.getUniformLocation(prog, "uAccent"),
    uDitherMode: gl.getUniformLocation(prog, "uDitherMode"),
    uGlassMode: gl.getUniformLocation(prog, "uGlassMode"),
  };

  const ctx = gl;

  return {
    uploadAtlas(atlasCanvas) {
      ctx.bindTexture(ctx.TEXTURE_2D, texture);
      ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, atlasCanvas);
    },
    render(instances, u) {
      const count = Math.min(instances.length, MAX_INSTANCES);
      for (let i = 0; i < count; i += 1) {
        const it = instances[i]!;
        const o = i * FLOATS_PER_INSTANCE;
        instanceData[o + 0] = it.sheetX;
        instanceData[o + 1] = it.sheetY;
        instanceData[o + 2] = it.sphereX;
        instanceData[o + 3] = it.sphereY;
        instanceData[o + 4] = it.sphereZ;
        instanceData[o + 5] = it.uvX;
        instanceData[o + 6] = it.uvY;
        instanceData[o + 7] = it.dim;
        instanceData[o + 8] = it.selected;
        instanceData[o + 9] = it.focused;
        instanceData[o + 10] = it.hover;
        instanceData[o + 11] = 0;
      }

      ctx.viewport(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT);
      ctx.enable(ctx.DEPTH_TEST);
      ctx.depthFunc(ctx.LEQUAL);
      ctx.enable(ctx.BLEND);
      ctx.blendFunc(ctx.SRC_ALPHA, ctx.ONE_MINUS_SRC_ALPHA);

      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2RenderingContext.useProgram is not a React hook
      ctx.useProgram(prog);
      ctx.uniform2f(uLoc.uViewport, u.width, u.height);
      ctx.uniform3f(uLoc.uLens, u.a, u.s, u.b);
      ctx.uniform2f(uLoc.uCellSize, u.cellW, u.cellH);
      ctx.uniform1f(uLoc.uMorph, u.morph);
      ctx.uniform1f(uLoc.uSphereR, u.sphereRadius);
      ctx.uniform2f(uLoc.uSphereTile, u.sphereTileW, u.sphereTileH);
      ctx.uniform2f(uLoc.uVelocity, u.velX, u.velY);
      ctx.uniform1f(uLoc.uFocusBlend, u.focusBlend);
      ctx.uniform2f(uLoc.uUvCell, u.uvCellW, u.uvCellH);
      ctx.uniform3f(uLoc.uBackground, u.bg[0], u.bg[1], u.bg[2]);
      ctx.uniform3f(uLoc.uAccent, u.accent[0], u.accent[1], u.accent[2]);
      ctx.uniform1f(uLoc.uDitherMode, u.ditherMode);
      ctx.uniform1f(uLoc.uGlassMode, u.glassMode);

      ctx.activeTexture(ctx.TEXTURE0);
      ctx.bindTexture(ctx.TEXTURE_2D, texture);
      ctx.uniform1i(uLoc.uAtlas, 0);

      ctx.bindVertexArray(vao);
      ctx.bindBuffer(ctx.ARRAY_BUFFER, instBuf);
      ctx.bufferSubData(ctx.ARRAY_BUFFER, 0, instanceData.subarray(0, count * FLOATS_PER_INSTANCE));
      ctx.drawElementsInstanced(ctx.TRIANGLES, quad.indices.length, ctx.UNSIGNED_SHORT, 0, count);
      ctx.bindVertexArray(null);
    },
    dispose() {
      ctx.deleteTexture(texture);
      ctx.deleteBuffer(posBuf);
      ctx.deleteBuffer(uvBuf);
      ctx.deleteBuffer(idxBuf);
      ctx.deleteBuffer(instBuf);
      ctx.deleteVertexArray(vao);
      ctx.deleteProgram(prog);
    },
  };
}
