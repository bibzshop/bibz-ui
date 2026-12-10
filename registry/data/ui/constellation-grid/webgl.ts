/**
 * Zero-dependency WebGL2 instanced renderer for ConstellationGrid.
 *
 * Renders subdivided quads (8x10) so every tile conforms smoothly to the
 * configurable optical lens (from flat rigid grid to pronounced dome) or wraps
 * onto a pole-free 3D Fibonacci sphere (using a shortest-arc tangent frame so
 * tiles never twist or bunch at any pole). Supports exact anti-aliased SDF tile
 * shapes (rounded, square, circle, hexagon, squircle, organic, morph).
 */

export type TileShape = "rounded" | "square" | "circle" | "hexagon" | "squircle" | "organic" | "morph";

export const TILE_SHAPE_INDEX: Readonly<Record<TileShape, number>> = {
  rounded: 0,
  square: 1,
  circle: 2,
  hexagon: 3,
  squircle: 4,
  organic: 5,
  morph: 6,
};

export interface InstancePayload {
  /** Sheet grid offset (dx, dy) relative to lens center, in CSS px. */
  sheetX: number;
  sheetY: number;
  /** Fibonacci sphere unit point (sx, sy, sz), already rotated by the trackball quaternion. */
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
  /** Deterministic per-tile phase seed for organic/morph shapes. */
  seed: number;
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
  elasticity: number;
  edgeCurl: number;
  dispersion: number;
  lighting: number;
  cornerRadius: number;
  shapeMode: number;
  time: number;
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

// Per-instance attributes (12 floats packed across 3 vec4s)
layout(location = 2) in vec4 iSheetSphereA; // (sheetX, sheetY, sphereX, sphereY)
layout(location = 3) in vec4 iSphereUv;     // (sphereZ, uvX, uvY, dim)
layout(location = 4) in vec4 iFlags;        // (selected, focused, hover, seed)

uniform vec2 uViewport;
uniform vec3 uLens;         // (a, s, b)
uniform vec2 uCellSize;
uniform float uMorph;       // 0 = constellation sheet, 1 = pole-free Fibonacci sphere
uniform float uSphereR;
uniform vec2 uSphereTile;
uniform vec2 uVelocity;     // pre-smoothed velocity (CSS px / s)
uniform float uFocusBlend;
uniform float uElasticity;  // 0 = rigid, 1 = liquid stretch
uniform float uEdgeCurl;    // 0 = flat edges, 1 = barrel curve

out vec2 vUv;
out vec2 vAtlasUv;
out float vDim;
out float vSelected;
out float vFocused;
out float vHover;
out float vSeed;
out float vHeight;
out float vEdgeBend;
out vec2 vBendDir;
out vec3 vNormal;
out float vVisibility;
out float vTileAspect;

float lensRadius(float r) {
  if (uLens.x <= 1e-5) return uLens.z * r;
  float x = r / uLens.y;
  return uLens.x * sqrt(1.0 - exp(-x * x)) + uLens.z * r;
}

void main() {
  // ── 1. Constellation sheet pose ──────────────────────────────────────────
  float hoverBoost = 1.0 + iFlags.z * 0.04 + iFlags.y * 0.06;
  vec2 g = iSheetSphereA.xy + vec2(aPos.x, -aPos.y) * (uCellSize * hoverBoost);
  float r = length(g);
  vec2 dir = r > 1e-4 ? g / r : vec2(0.0);

  // Focus parting: neighbors gently slide outward when a tile is expanded.
  float partBoost = uFocusBlend * (1.0 - iFlags.y) * 26.0 * smoothstep(20.0, 180.0, r);
  float dispR = lensRadius(r) + partBoost;
  vec2 sheetDisp = dir * dispR;

  // Continuous, jitter-free velocity shear & stretch (0 when uElasticity == 0).
  vec2 vScaled = uVelocity / 1400.0;
  float vMag = length(vScaled);
  vec2 vSoft = vMag > 1e-4 ? vScaled * (tanh(vMag) / vMag) : vec2(0.0);
  float speed = length(vSoft);

  if (uElasticity > 1e-4) {
    float eff = uElasticity * (1.0 - uFocusBlend * 0.75);
    float radialFactor = smoothstep(0.0, 1.15, length(sheetDisp / (uViewport * 0.5)));
    sheetDisp += vSoft * (radialFactor * 16.0 * eff);
    sheetDisp += vec2(aPos.y * vSoft.x, -aPos.x * vSoft.y) * (10.0 * eff);
  }

  // Configurable barrel edge curl near viewport perimeter.
  vec2 ndcSheetPre = sheetDisp / (uViewport * 0.5);
  float edgeDist = length(ndcSheetPre);
  float sheetCurl = smoothstep(0.48, 1.38, edgeDist) * (1.0 - uFocusBlend * 0.65) * uEdgeCurl;
  sheetDisp *= 1.0 - clamp(sheetCurl * 0.055, 0.0, 0.14);

  float hasDome = step(1e-4, uLens.x);
  float x = r / max(1.0, uLens.y);
  float h = mix(1.0, exp(-x * x), hasDome);
  float steep = -2.0 * x * exp(-x * x) * 1.15 * hasDome;
  vec3 sheetNormal = normalize(vec3(-dir.x * steep, dir.y * steep, 1.0));
  vec3 sheetPos = vec3(sheetDisp.x, -sheetDisp.y, h * 0.35 + iFlags.y * 0.18 + iFlags.z * 0.05);

  // ── 2. Pole-free 3D Fibonacci sphere pose ────────────────────────────────
  vec3 sNorm = normalize(vec3(iSheetSphereA.zw, iSphereUv.x));

  // Focus parting on the sphere: neighbors gently open around the front (+Z) focused tile.
  float frontProx = smoothstep(0.35, 0.98, sNorm.z);
  vec2 xyDir = length(sNorm.xy) > 1e-4 ? normalize(sNorm.xy) : vec2(1.0, 0.0);
  float spherePart = uFocusBlend * (1.0 - iFlags.y) * 0.14 * frontProx;
  vec3 partedNorm = normalize(vec3(sNorm.xy + xyDir * spherePart, sNorm.z));

  // Mathematically pole-free shortest-arc tangent frame rotating +Z -> partedNorm.
  // Singularity sits strictly at (0, 0, -1) on the culled back side — zero twist anywhere visible!
  float k = 1.0 / (1.0 + max(-0.96, partedNorm.z));
  vec3 tangent   = vec3(1.0 - partedNorm.x * partedNorm.x * k, -partedNorm.x * partedNorm.y * k, -partedNorm.x);
  vec3 bitangent = vec3(-partedNorm.x * partedNorm.y * k, 1.0 - partedNorm.y * partedNorm.y * k, -partedNorm.y);

  // Subtle velocity drag lean in sphere mode when elasticity > 0
  float focusScale = 1.0 + iFlags.y * 0.22 + iFlags.z * 0.08;
  float radialLift = iFlags.y * 28.0 + iFlags.z * 11.0;

  // Subdivided vertices curve smoothly onto the sphere shell
  vec3 worldOnSphere = partedNorm * uSphereR
    + tangent * (aPos.x * uSphereTile.x * focusScale)
    + bitangent * (aPos.y * uSphereTile.y * focusScale);
  worldOnSphere = normalize(worldOnSphere) * (uSphereR + radialLift);

  // Sculpted perspective camera at +Z looking at origin
  float camZ = uSphereR * 3.1;
  float focal = uSphereR * 2.55;
  float denom = max(40.0, camZ - worldOnSphere.z);
  float persp = focal / denom;
  vec2 sphereScreen = worldOnSphere.xy * persp;
  float sphereDepth = clamp(worldOnSphere.z / max(1.0, uSphereR + 30.0), -1.0, 1.0);
  vec3 spherePos = vec3(sphereScreen.x, sphereScreen.y, sphereDepth * 0.45 + iFlags.y * 0.14 + iFlags.z * 0.04);

  // ── 3. Continuous morph ──────────────────────────────────────────────────
  float m = clamp(uMorph, 0.0, 1.0);
  vec3 pos = mix(sheetPos, spherePos, m);
  vec3 sphereNormal = normalize(worldOnSphere);
  vNormal = normalize(mix(sheetNormal, sphereNormal, m));
  vHeight = mix(h, clamp(sphereDepth * 0.62 + 0.52, 0.0, 1.0), m);

  // Smooth hemisphere visibility: crisp front, gentle grazing wrap, clean back fade.
  float sphereVis = smoothstep(-0.34, 0.2, partedNorm.z);
  vVisibility = mix(1.0, sphereVis, m);

  vec2 ndc = vec2(pos.x / (uViewport.x * 0.5), pos.y / (uViewport.y * 0.5));
  float edgeMetric = mix(
    sheetCurl + speed * 0.25 * uElasticity,
    smoothstep(0.45, 1.05, length(ndc)) * (1.0 - max(0.0, partedNorm.z) * 0.65),
    m
  );
  vEdgeBend = clamp(edgeMetric * (1.0 - iFlags.y * 0.85), 0.0, 1.0);
  vBendDir = length(ndc) > 1e-4 ? normalize(ndc) : vec2(1.0, 0.0);

  vUv = aUv;
  vAtlasUv = iSphereUv.yz;
  vDim = iSphereUv.w;
  vSelected = max(iFlags.x, iFlags.y);
  vFocused = iFlags.y;
  vHover = iFlags.z;
  vSeed = iFlags.w;
  float sheetAspect = uCellSize.x / max(1.0, uCellSize.y);
  float sphereAspect = uSphereTile.x / max(1.0, uSphereTile.y);
  vTileAspect = mix(sheetAspect, sphereAspect, m);

  gl_Position = vec4(ndc, -pos.z, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uAtlas;
uniform vec2 uUvCell;
uniform vec3 uBackground;
uniform vec3 uAccent;
uniform float uDispersion;
uniform float uLighting;
uniform float uCornerRadius;
uniform float uShapeMode;
uniform float uTime;
uniform float uDitherMode;
uniform float uGlassMode;

in vec2 vUv;
in vec2 vAtlasUv;
in float vDim;
in float vSelected;
in float vFocused;
in float vHover;
in float vSeed;
in float vHeight;
in float vEdgeBend;
in vec2 vBendDir;
in vec3 vNormal;
in float vVisibility;
in float vTileAspect;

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

// Signed distance functions (negative inside, 0 on boundary, positive outside)
float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdCircle(vec2 p, float r) {
  return length(p) - r;
}

// Regular pointy-top hexagon (Inigo Quilez) with slight corner softening
float sdHexagon(vec2 p, float r) {
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  vec2 q = abs(p);
  q -= 2.0 * min(dot(k.xy, q), 0.0) * k.xy;
  q -= vec2(clamp(q.x, -k.z * r, k.z * r), r);
  return length(q) * sign(q.y) - 0.045;
}

// L4 superellipse (squircle)
float sdSquircle(vec2 p, vec2 b) {
  vec2 q = abs(p) / max(b, vec2(0.01));
  float m = pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25);
  return (m - 1.0) * min(b.x, b.y);
}

// Organic pebble / living blob contour unique per tile
float sdOrganic(vec2 p, float r, float seed, float t) {
  float a = atan(p.y, p.x);
  float phase = seed * 6.2831853;
  float wobble =
    0.085 * sin(3.0 * a + phase + t * 0.55) +
    0.055 * cos(5.0 * a - phase * 1.37 - t * 0.42) +
    0.040 * sin(2.0 * a + phase * 0.71 + t * 0.31);
  return length(p) - r * (0.90 + wobble);
}

float tileSdf(vec2 uv) {
  float aspect = clamp(vTileAspect, 0.45, 2.2);
  // Half-extents in isotropic coordinates so circles & hexagons are geometrically true
  vec2 bounds = aspect >= 1.0 ? vec2(aspect, 1.0) : vec2(1.0, 1.0 / aspect);
  vec2 p = (uv - 0.5) * 2.0 * bounds;
  float minHalf = min(bounds.x, bounds.y);
  float r = clamp(uCornerRadius, 0.01, 0.48) * minHalf * 2.0;

  int mode = int(uShapeMode + 0.5);
  if (mode == 0) {
    // Rounded card
    return sdRoundedBox(p, bounds * 0.985, r);
  }
  if (mode == 1) {
    // Crisp square / rectangle
    return sdRoundedBox(p, bounds * 0.985, 0.025);
  }
  if (mode == 2) {
    // True circle
    return sdCircle(p, minHalf * 0.96);
  }
  if (mode == 3) {
    // Regular hexagon
    return sdHexagon(p, minHalf * 0.87);
  }
  if (mode == 4) {
    // Squircle
    return sdSquircle(p, bounds * 0.97);
  }
  if (mode == 5) {
    // Organic pebble
    return sdOrganic(p, minHalf * 0.96, vSeed, uTime);
  }
  // Mode 6: Morph — continuously cycles smoothly between organic, hexagon, circle, and squircle,
  // and gently clarifies toward squircle on focus/hover.
  float cyc = fract(uTime * 0.14 + vSeed);
  float seg = cyc * 4.0;
  float f = smoothstep(0.15, 0.85, fract(seg));
  float d0 = sdOrganic(p, minHalf * 0.96, vSeed, uTime);
  float d1 = sdHexagon(p, minHalf * 0.87);
  float d2 = sdCircle(p, minHalf * 0.96);
  float d3 = sdSquircle(p, bounds * 0.96);
  float dMorph = d0;
  if (seg < 1.0) dMorph = mix(d0, d1, f);
  else if (seg < 2.0) dMorph = mix(d1, d2, f);
  else if (seg < 3.0) dMorph = mix(d2, d3, f);
  else dMorph = mix(d3, d0, f);
  float clarify = clamp(vFocused * 0.85 + vHover * 0.45, 0.0, 1.0);
  return mix(dMorph, d3, clarify);
}

void main() {
  if (vVisibility < 0.02) discard;

  float d = tileSdf(vUv);
  float aa = max(fwidth(d) * 1.25, 0.008);
  float shape = 1.0 - smoothstep(-aa, aa, d);
  if (shape < 0.01) discard;

  vec2 uvFlipped = vec2(vUv.x, 1.0 - vUv.y);
  vec2 dispOffset = vBendDir * vEdgeBend * uDispersion * 0.014;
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

  // Controllable directional studio lighting & depth shading.
  vec3 n = normalize(vNormal);
  vec3 L = normalize(vec3(-0.32, 0.52, 0.78));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);
  float depthShade = mix(1.0 - 0.34 * uLighting, 1.0, smoothstep(0.05, 0.78, vHeight));
  float shadeMix = mix(1.0, (0.58 + 0.52 * diff) * depthShade, clamp(uLighting, 0.0, 1.2));
  color = color * shadeMix + vec3(spec * (0.24 * uLighting + uGlassMode * 0.22) * smoothstep(0.15, 0.82, vHeight));

  // Shape-accurate SDF rim highlight (follows circle, hexagon, organic, morph edges perfectly).
  float rim = 1.0 - smoothstep(0.0, 0.075, -d);
  color += mix(vec3(1.0), uAccent, 0.3) * rim * (0.07 + vEdgeBend * 0.16 + vHover * 0.14 + uGlassMode * 0.14);

  // Selected / focused accent contour ring.
  if (vSelected > 0.5) {
    float ring = 1.0 - smoothstep(0.0, 0.068, -d);
    color = mix(color, uAccent, ring * 0.92);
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
    uElasticity: gl.getUniformLocation(prog, "uElasticity"),
    uEdgeCurl: gl.getUniformLocation(prog, "uEdgeCurl"),
    uDispersion: gl.getUniformLocation(prog, "uDispersion"),
    uLighting: gl.getUniformLocation(prog, "uLighting"),
    uCornerRadius: gl.getUniformLocation(prog, "uCornerRadius"),
    uShapeMode: gl.getUniformLocation(prog, "uShapeMode"),
    uTime: gl.getUniformLocation(prog, "uTime"),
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
        instanceData[o + 11] = it.seed;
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
      ctx.uniform1f(uLoc.uElasticity, u.elasticity);
      ctx.uniform1f(uLoc.uEdgeCurl, u.edgeCurl);
      ctx.uniform1f(uLoc.uDispersion, u.dispersion);
      ctx.uniform1f(uLoc.uLighting, u.lighting);
      ctx.uniform1f(uLoc.uCornerRadius, u.cornerRadius);
      ctx.uniform1f(uLoc.uShapeMode, u.shapeMode);
      ctx.uniform1f(uLoc.uTime, u.time);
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
