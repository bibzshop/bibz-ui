/**
 * GLSL ES 3.00 for the Signal field. Two passes, one triangle each:
 *
 *   FIELD  runs once per CELL (a ~150×90 target): the regimes (noise,
 *          scanlines, a ray-marched solid, a ray-marched terrain), the pointer
 *          magnet, the calm zones and the headline mask. It writes the cell's
 *          level (r), the flow angle (g) and the headline share (b).
 *   MARKS  runs once per PIXEL and only draws: it fetches its cell and paints
 *          the mark of the active style (halftone, vector line, frosted pane,
 *          embossed dot, 5×7 glyph, LED dot, registration tick, pencil hatch,
 *          tone block, offset block, 1-bit pixel).
 *
 * The expensive work (ray marching, fbm) therefore costs cells, not pixels.
 */
import { BAYER8_RANKS } from "@/registry/fx/lib/dither-kit/core";
import { glyphPoints } from "@/registry/fx/lib/dither-kit/font";

export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const COMMON = `
uint fxMix(uint h) { h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
float hash(ivec2 c, int z) {
  uint h = uint(c.x) * 374761393u + uint(c.y) * 668265263u + uint(z) * 2147483647u;
  return float(fxMix(h) & 0xFFFFu) / 65535.0;
}
float hash3(ivec3 i) { return hash(i.xy, i.z); }
float noise(vec3 p) {
  vec3 f = floor(p);
  ivec3 i = ivec3(f);
  vec3 r = p - f;
  vec3 s = r * r * (3.0 - 2.0 * r);
  float a = mix(mix(hash3(i), hash3(i + ivec3(1, 0, 0)), s.x),
                mix(hash3(i + ivec3(0, 1, 0)), hash3(i + ivec3(1, 1, 0)), s.x), s.y);
  float b = mix(mix(hash3(i + ivec3(0, 0, 1)), hash3(i + ivec3(1, 0, 1)), s.x),
                mix(hash3(i + ivec3(0, 1, 1)), hash3(i + ivec3(1, 1, 1)), s.x), s.y);
  return mix(a, b, s.z);
}
float fbm(vec3 p) {
  return (noise(p) * 0.5714 + noise(p * 2.03) * 0.2857 + noise(p * 4.11) * 0.1429);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

export const FIELD = `#version 300 es
precision highp float;
precision highp int;

uniform vec4 uView;     // width, height (CSS px), cell (CSS px), time (s)
uniform float uRegime;  // 0 noise, 1 scanlines, 2 solid, 3 terrain (fractional = crossfade)
uniform vec4 uPointer;  // x, y (CSS px), strength 0..1, unused
uniform vec4 uHead;     // headline box in page px: x, y, w, h
uniform vec3 uHeadMix;  // assembly 0..1, mask present 0/1, scroll y
uniform vec4 uSolid;    // centre x, y, radius (CSS px), shape id
uniform float uGain;    // the theme's texture dial, floored (looks.ts)
uniform vec4 uCalm[4];  // viewport rects (x0, y0, x1, y1) where the field goes quiet
uniform sampler2D uMask;
out vec4 outColor;

${COMMON}

mat3 gRot;
// The flow a regime asks the vector marks to follow: direction (xy) and how strongly (z).
vec3 gFlow;

float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdFrame(vec3 p, vec3 b, float e) {
  p = abs(p) - b;
  vec3 q = abs(p + e) - e;
  return min(min(
    length(max(vec3(p.x, q.y, q.z), 0.0)) + min(max(p.x, max(q.y, q.z)), 0.0),
    length(max(vec3(q.x, p.y, q.z), 0.0)) + min(max(q.x, max(p.y, q.z)), 0.0)),
    length(max(vec3(q.x, q.y, p.z), 0.0)) + min(max(q.x, max(q.y, p.z)), 0.0));
}
float sdTorus(vec3 p, vec2 t) { return length(vec2(length(p.xz) - t.x, p.y)) - t.y; }
float sdOcta(vec3 p, float s) { p = abs(p); return (p.x + p.y + p.z - s) * 0.57735027; }
float sdRound(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float sdDisc(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }

float sdf(vec3 p) {
  p = gRot * p;
  int s = int(uSolid.w + 0.5);
  float t = uView.w;
  if (s == 0) return sdFrame(p, vec3(0.62), 0.1);
  if (s == 1) return sdOcta(p, 0.98);
  if (s == 2) return sdTorus(p, vec2(0.62, 0.27));
  if (s == 3) {
    float a = length(p - vec3(sin(t) * 0.34, 0.18, cos(t) * 0.34)) - 0.46;
    float b = length(p + vec3(sin(t * 1.3) * 0.32, 0.24, 0.08)) - 0.4;
    float c = length(p - vec3(0.0, -0.32, sin(t * 0.7) * 0.38)) - 0.36;
    return smin(smin(a, b, 0.32), c, 0.32);
  }
  if (s == 4) return sdBox(p, vec3(0.56));
  if (s == 6) return sdRound(p, vec3(0.7, 0.46, 0.3), 0.14);
  if (s == 7) {
    float a = sdBox(p - vec3(0.0, -0.3, 0.0), vec3(0.7, 0.035, 0.5));
    float b = sdBox(p - vec3(0.07, 0.0, 0.05), vec3(0.7, 0.035, 0.5));
    float c = sdBox(p - vec3(-0.05, 0.3, -0.04), vec3(0.7, 0.035, 0.5));
    return min(a, min(b, c));
  }
  if (s == 8) {
    float a = sdDisc(p - vec3(0.0, -0.36, 0.0), 0.78, 0.14);
    float b = sdDisc(p, 0.54, 0.2);
    float c = sdDisc(p - vec3(0.0, 0.38, 0.0), 0.3, 0.16);
    return min(a, min(b, c));
  }
  if (s == 9) return smin(sdRound(p, vec3(0.66, 0.34, 0.46), 0.33), length(p - vec3(0.3, 0.34, 0.0)) - 0.34, 0.3);
  if (s == 10) return min(sdBox(p, vec3(0.78, 0.26, 0.26)), min(sdBox(p, vec3(0.26, 0.78, 0.26)), sdBox(p, vec3(0.26, 0.26, 0.78))));
  return min(length(p) - 0.46, sdTorus(vec3(p.x, p.y * 1.0, p.z), vec2(0.84, 0.045)));
}

float rNoise(vec2 p, float t, ivec2 ci) {
  vec2 q = p / uView.y;
  vec2 w = vec2(fbm(vec3(q * 2.1, t * 0.06)), fbm(vec3(q * 2.1 + 5.2, t * 0.06)));
  float n = fbm(vec3(q * 3.2 + w * 1.7 + vec2(t * 0.025, -t * 0.04), t * 0.045));
  float v = smoothstep(0.4, 0.76, n) * 0.92;
  gFlow = vec3(0.0);
  if (hash(ci, int(t * 7.0)) > 0.995) v += 0.55;
  return v;
}

float rScan(vec2 p, float t) {
  float H = uView.y;
  gFlow = vec3(1.0, 0.0, 0.92);
  float y = p.y / H;
  float warp = sin(p.x / uView.x * 9.42 + t * 0.7) * 0.012 + (fbm(vec3(p.x / H * 2.0, t * 0.25, 3.0)) - 0.5) * 0.06;
  float bands = smoothstep(0.35, 1.0, 0.5 + 0.5 * sin((y + warp) * 52.0 - t * 2.2));
  float sweep = fract(t * 0.09) * 1.3 - 0.15;
  float d = y - sweep;
  float beam = d < 0.0 ? exp(d * 9.0) * 0.55 : exp(-d * 60.0);
  float n = fbm(vec3(p / H * 3.5, t * 0.18));
  return clamp(bands * (0.12 + 0.6 * n) + beam * (0.4 + 0.6 * n), 0.0, 1.0);
}

float rSolid(vec2 p) {
  vec2 uv = (p - uSolid.xy) / uSolid.z;
  uv.y = -uv.y;
  float r = length(uv);
  float halo = 0.14 * smoothstep(1.7, 0.95, r) * (0.5 + 0.5 * sin(r * 24.0 - uView.w * 2.0));
  gFlow = vec3(normalize(vec2(-uv.y, uv.x) + 1e-5), 0.8 * smoothstep(1.8, 1.0, r));
  if (r > 1.3) return halo;
  vec3 ro = vec3(0.0, 0.0, 3.1);
  vec3 rd = normalize(vec3(uv, -2.05));
  float tt = 1.4;
  for (int i = 0; i < 56; i++) {
    float d = sdf(ro + rd * tt);
    if (d < 0.0015) {
      vec3 pos = ro + rd * tt;
      const vec2 k = vec2(1.0, -1.0);
      vec3 n = normalize(k.xyy * sdf(pos + k.xyy * 0.002) + k.yyx * sdf(pos + k.yyx * 0.002) +
                         k.yxy * sdf(pos + k.yxy * 0.002) + k.xxx * sdf(pos + k.xxx * 0.002));
      float diff = max(dot(n, normalize(vec3(-0.55, 0.7, 0.55))), 0.0);
      float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.4);
      // Hatching: strokes run along the surface, across the normal.
      gFlow = vec3(normalize(vec2(n.y, n.x) + 1e-5), 1.0);
      return clamp(0.16 + 0.78 * diff + 0.4 * rim, 0.0, 1.0);
    }
    tt += d;
    if (tt > 4.8) break;
  }
  return halo;
}

float height(vec2 xz) {
  float n = fbm(vec3(xz * 0.45, 1.7));
  float ridge = 1.0 - abs(n * 2.0 - 1.0);
  return ridge * ridge * 1.4;
}

// Terrain as ridge lines: slices of a heightfield, nearest first, each hiding what lies behind it.
float rTerrain(vec2 p, float t) {
  float H = uView.y;
  float horizon = H * 0.4;
  float x = (p.x - uView.x * 0.5) / H;
  float travel = t * 1.2;
  float lead = fract(travel);
  float base = floor(travel);
  float th = uView.z * 0.55;
  gFlow = vec3(1.0, 0.0, 0.9);
  for (int k = 0; k < 52; k++) {
    float depth = 0.55 + (float(k) - lead) * 0.22;
    if (depth < 0.4) continue;
    float wz = (base + float(k)) * 0.22;
    float hx = height(vec2(x * depth * 1.3, wz));
    float y = horizon + (1.25 - hx) / depth * H * 0.42;
    float d = p.y - y;
    if (abs(d) < th) {
      float hx2 = height(vec2((x + 0.01) * depth * 1.3, wz));
      float slope = (hx - hx2) / depth * 42.0;
      gFlow = vec3(normalize(vec2(1.0, slope)), 1.0);
      float fog = exp(-depth * 0.16);
      return clamp((0.45 + 0.55 * clamp(hx, 0.0, 1.0)) * fog * 1.1, 0.0, 1.0);
    }
    if (d > 0.0) return 0.0;
  }
  return 0.0;
}

float regime(int i, vec2 p, float t, ivec2 ci) {
  if (i <= 0) return rNoise(p, t, ci);
  if (i == 1) return rScan(p, t);
  if (i == 2) return rSolid(p);
  return rTerrain(p, t);
}

void main() {
  vec2 cid = floor(gl_FragCoord.xy);
  ivec2 ci = ivec2(cid);
  float cell = uView.z;
  float t = uView.w;
  vec2 p = (cid + 0.5) * cell;

  float ay = t * 0.37 + (uPointer.x / max(uView.x, 1.0) - 0.5) * 0.9;
  float ax = t * 0.23 + 0.45 + (uPointer.y / max(uView.y, 1.0) - 0.5) * 0.6;
  mat3 ry = mat3(cos(ay), 0.0, -sin(ay), 0.0, 1.0, 0.0, sin(ay), 0.0, cos(ay));
  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(ax), sin(ax), 0.0, -sin(ax), cos(ax));
  gRot = rx * ry;

  // The pointer is a magnet: it gathers the field toward itself and rings it.
  vec2 P = uPointer.xy;
  vec2 dv = p - P;
  float dist = length(dv);
  float infl = uPointer.z * exp(-dist * dist / (2.0 * 150.0 * 150.0));
  vec2 pw = p - dv * infl * 0.4;

  float R = clamp(uRegime, 0.0, 3.0);
  int i0 = int(floor(R));
  float f = smoothstep(0.0, 1.0, fract(R));
  float v = regime(i0, pw, t, ci);
  vec3 flow = gFlow;
  if (f > 0.001 && i0 < 3) {
    v = mix(v, regime(i0 + 1, pw, t, ci), f);
    flow = mix(flow, gFlow, f);
  }
  v += infl * 0.4 * (0.5 + 0.5 * sin(dist * 0.085 - t * 5.0));

  float calm = 1.0;
  for (int k = 0; k < 4; k++) {
    vec4 z = uCalm[k];
    if (z.z <= z.x) continue;
    vec2 qd = max(vec2(z.x - p.x, z.y - p.y), vec2(p.x - z.z, p.y - z.w));
    float sd = (qd.x > 0.0 || qd.y > 0.0) ? length(max(qd, 0.0)) : max(qd.x, qd.y);
    calm = min(calm, mix(0.1, 1.0, smoothstep(0.0, 56.0, sd)));
  }
  v *= calm * uGain;

  // The headline: each cell flies in from a scattered position and lights when its turn comes.
  float m = 0.0;
  float headVis = uHeadMix.y * (1.0 - smoothstep(0.0, 0.85, R));
  if (headVis > 0.0) {
    float a = uHeadMix.x;
    vec2 jitter = vec2(hash(ci, 1), hash(ci, 2)) - 0.5;
    float spread = (1.0 - a) * (1.0 - a);
    vec2 q = p + vec2(0.0, uHeadMix.z) + jitter * spread * 900.0;
    vec2 uv = (q - uHead.xy) / uHead.zw;
    vec2 own = (p + vec2(0.0, uHeadMix.z) - uHead.xy) / uHead.zw;
    if (all(greaterThanEqual(own, vec2(-0.02))) && all(lessThanEqual(own, vec2(1.02)))) v *= 0.12;
    if (all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)))) m = texture(uMask, uv).r;
    float lit = step(hash(ci, 3), a * 1.3);
    float shimmer = 0.9 + 0.1 * sin(t * 1.6 + p.x * 0.012 - p.y * 0.02);
    m *= lit * headVis * min(1.0, uGain * 2.0) * shimmer;
  }
  v = max(v * (1.0 - m), m);

  // Flow direction: a slow curl of noise, bent into dipole field lines around the pointer.
  float fa = fbm(vec3(p / uView.y * 1.4, t * 0.05)) * 12.566;
  vec2 dir = vec2(cos(fa), sin(fa));
  if (flow.z > 0.0) dir = normalize(mix(dir, flow.xy, flow.z) + vec2(1e-6));
  vec2 off = vec2(30.0, 0.0);
  vec2 r1 = p - (P - off);
  vec2 r2 = p - (P + off);
  vec2 B = r1 / pow(max(dot(r1, r1), 60.0), 1.5) - r2 / pow(max(dot(r2, r2), 60.0), 1.5);
  float w = clamp(uPointer.z * exp(-dist / 260.0) * 1.6, 0.0, 1.0) * (1.0 - 0.75 * flow.z);
  dir = normalize(mix(dir, normalize(B + vec2(1e-7)), w) + vec2(1e-6));
  float ang = atan(dir.y, dir.x) / 6.2831853 + 0.5;

  outColor = vec4(clamp(v, 0.0, 1.0), ang, clamp(m, 0.0, 1.0), 1.0);
}`;

const BAYER = BAYER8_RANKS.map((v) => `${v}.0`).join(", ");

// " -.:+=%#" in the library's 5×7 dot-matrix font, sparsest to densest: one int per row, 5 bits.
const RAMP = ["-", ".", ":", "+", "=", "%", "#"];
const GLYPHS = RAMP.flatMap((ch) => {
  const rows = [0, 0, 0, 0, 0, 0, 0];
  for (const [c, r] of glyphPoints(ch).on) rows[r] = (rows[r] ?? 0) | (1 << (4 - c));
  return rows;
});

export const MARKS = `#version 300 es
precision highp float;
precision highp int;

uniform vec4 uView;    // width, height (CSS px), cell (CSS px), device pixel ratio
uniform vec2 uSize;    // field size in cells
uniform int uMark;     // 0 halftone, 1 vector, 2 glass, 3 emboss, 4 glyphs, 5 led, 6 ticks, 7 hatch, 8 tone, 9 blocks, 10 pixels
uniform vec3 uFg;
uniform vec3 uAccent;
uniform vec3 uBg;
uniform sampler2D uField;
out vec4 outColor;

const float BAYER8[64] = float[64](${BAYER});
const int GLYPH[${GLYPHS.length}] = int[${GLYPHS.length}](${GLYPHS.join(", ")});

${COMMON}

float quant(float v, float levels, ivec2 c) {
  float q = clamp(v, 0.0, 1.0) * levels;
  float b = floor(q);
  float thr = (BAYER8[(c.y & 7) * 8 + (c.x & 7)] + 0.5) / 64.0;
  return min(b + ((q - b) > thr ? 1.0 : 0.0), levels) / levels;
}

vec4 fetchCell(ivec2 c) { return texelFetch(uField, clamp(c, ivec2(0), ivec2(uSize) - 1), 0); }

float cover(float d, float dpr) { return clamp(d * dpr + 0.5, 0.0, 1.0); }

void main() {
  float dpr = uView.w;
  vec2 pt = vec2(gl_FragCoord.x, uView.y * dpr - gl_FragCoord.y) / dpr;
  float cell = uView.z;
  vec3 rgb = uFg;
  float a = 0.0;

  if (uMark == 0) {
    // Halftone: an amplitude screen at 45°, dot area proportional to the level.
    const float c45 = 0.70710678;
    vec2 r = mat2(c45, -c45, c45, c45) * pt;
    vec2 rc = (floor(r / cell) + 0.5) * cell;
    vec2 back = mat2(c45, c45, -c45, c45) * rc;
    vec4 F = fetchCell(ivec2(floor(back / cell)));
    float radius = cell * 0.7 * min(1.0, F.r * 1.1);
    a = cover(radius - length(r - rc), dpr) * step(0.04, F.r);
    rgb = mix(mix(uFg, uAccent, 0.7), uAccent, max(F.b, step(0.85, F.r)));
    a *= F.b > 0.35 ? 0.95 : 0.5 + 0.4 * F.r;
  } else if (uMark == 2) {
    // Glass: the field seen through frosted panes, each pane refracting it a little differently.
    vec2 pane = floor(pt / (cell * 7.0));
    vec2 shift = (vec2(hash(ivec2(pane), 5), hash(ivec2(pane), 6)) - 0.5) * cell * 1.6;
    vec2 uv = (pt + shift) / cell / uSize;
    vec2 o = vec2(0.8) / uSize;
    float v = (texture(uField, uv).r * 2.0 + texture(uField, uv + o).r + texture(uField, uv - o).r +
               texture(uField, uv + vec2(o.x, -o.y)).r + texture(uField, uv + vec2(-o.x, o.y)).r) / 6.0;
    float hx = texture(uField, uv - o * 0.6).r - texture(uField, uv + o * 0.6).r;
    float head = texture(uField, pt / cell / uSize).b;
    vec2 inPane = mod(pt, cell * 7.0);
    float edge = (inPane.x < 1.0 || inPane.y < 1.0) ? 1.0 : 0.0;
    float sheen = smoothstep(cell * 7.0, 0.0, inPane.x + inPane.y) * 0.12;
    vec3 lit = mix(uBg, vec3(1.0), 0.85);
    a = smoothstep(0.02, 0.85, v) * 0.62;
    rgb = mix(uAccent, lit, clamp(hx * 3.0, 0.0, 0.7));
    float h = smoothstep(0.25, 0.6, head);
    rgb = mix(rgb, uAccent, h);
    a = max(a, h * 0.95);
    a = max(a, edge * 0.09 + sheen * smoothstep(0.0, 0.4, v));
  } else {
    vec2 cid = floor(pt / cell);
    ivec2 ci = ivec2(cid);
    vec4 F = fetchCell(ci);
    vec2 local = pt - (cid + 0.5) * cell;
    bool head = F.b > 0.35;

    if (uMark == 1) {
      // Vector: one stroke per cell, along the flow; the pointer bends them like filings.
      float f = quant(F.r, 3.0, ci);
      float ang = (F.g - 0.5) * 6.2831853;
      vec2 dir = vec2(cos(ang), sin(ang));
      float half_ = cell * (0.16 + 0.3 * f);
      float along = clamp(dot(local, dir), -half_, half_);
      float th = 0.55 + 0.45 * f + (head ? 0.6 : 0.0);
      a = cover(th - length(local - dir * along), dpr) * step(0.01, f);
      rgb = head || F.r > 0.97 ? uAccent : uFg;
      a *= head ? 1.0 : 0.45 + 0.5 * f;
    } else if (uMark == 3) {
      // Emboss: dots pushed up out of the page, lit from the top left.
      float f = quant(F.r, 4.0, ci);
      float radius = cell * 0.42 * (0.4 + 0.6 * f);
      vec2 n = local / max(radius, 0.001);
      float r2 = dot(n, n);
      vec3 hi = mix(uBg, uFg, 0.08) + 0.12;
      vec3 lo = mix(uBg, vec3(0.0), 0.32);
      float sh = cover(radius - length(local - vec2(1.6)), dpr) * 0.35;
      if (r2 < 1.0) {
        vec3 N = vec3(n, sqrt(1.0 - r2));
        float l = dot(N, normalize(vec3(-0.8, -0.8, 1.1)));
        rgb = mix(lo, hi, clamp(l, 0.0, 1.0));
        if (head || f > 0.99) rgb = mix(rgb, uAccent, 0.75);
        a = cover(radius - length(local), dpr);
      } else {
        rgb = lo;
        a = sh;
      }
      a *= step(0.01, f);
    } else if (uMark == 4) {
      // Glyphs: the level picks a character of the 5×7 dot-matrix font, one bit per pixel block.
      float f = quant(max(0.0, F.r - 0.1) / 0.9, 7.0, ci);
      int g = int(f * 7.0 + 0.5);
      vec2 lp = (pt - cid * cell) / cell;
      int gx = int(floor(lp.x * 6.0 - 0.5));
      int gy = int(floor(lp.y * 8.0 - 0.5));
      if (g > 0 && gx >= 0 && gx < 5 && gy >= 0 && gy < 7) {
        int bits = GLYPH[(g - 1) * 7 + gy];
        a = float((bits >> (4 - gx)) & 1);
      }
      rgb = head ? uAccent : uFg;
    } else if (uMark == 6) {
      // Ticks: a registration cross per cell, its arms growing with the level; hairlines only.
      float f = quant(F.r, 4.0, ci);
      float arm = cell * (0.1 + 0.34 * f);
      vec2 q = abs(local);
      float w = head ? 1.1 : 0.4 + 0.35 * f;
      float d = max(min(q.x, q.y) - w, max(q.x, q.y) - arm);
      a = cover(-d, dpr) * step(0.01, f);
      rgb = head || F.r > 0.96 ? uAccent : uFg;
      a *= head ? 1.0 : 0.42 + 0.58 * f;
    } else if (uMark == 7) {
      // Hatch: pencil strokes at 45 degrees, one to three per cell, each a little off its line.
      float f = quant(F.r, 3.0, ci);
      float n = floor(f * 3.0 + 0.5);
      float wob = (hash(ci, 11) - 0.5) * cell * 0.16;
      float u = (local.x + local.y) * 0.70710678 + wob;
      float v = (local.x - local.y) * 0.70710678;
      float pitch = cell * 0.3;
      float k = clamp(floor(u / pitch + (n - 1.0) * 0.5 + 0.5), 0.0, max(n - 1.0, 0.0)) - (n - 1.0) * 0.5;
      float len = cell * (0.34 + 0.2 * hash(ci, 12));
      float d = max(abs(u - k * pitch) - (head ? 0.95 : 0.5), abs(v) - len);
      a = cover(-d, dpr) * step(0.5, n);
      rgb = head ? uAccent : uFg;
      a *= head ? 1.0 : 0.34 + 0.3 * f + 0.14 * hash(ci, 13);
    } else if (uMark == 8) {
      // Tone: every cell a flat tile, its tone stepping with the level; the top step is the accent.
      float f = quant(F.r, 3.0, ci);
      vec2 q = abs(local);
      float d = max(q.x, q.y) - (cell * 0.5 - 1.0);
      a = cover(-d, dpr) * step(0.01, f);
      bool top = head || f > 0.99;
      rgb = top ? uAccent : uFg;
      a *= top ? (head ? 1.0 : 0.85) : 0.07 + 0.2 * f;
    } else if (uMark == 9) {
      // Blocks: 1-bit squares with an ink outline and a hard shadow thrown down and right.
      // Two steps, ordered: an outlined block, then an inked one.
      float f = head ? 1.0 : quant(F.r, 2.0, ci);
      float on = step(0.25, f);
      float half_ = cell * 0.3;
      vec2 q = abs(local + vec2(1.5));
      float box = max(q.x, q.y) - half_;
      vec2 qs = abs(local - vec2(1.5));
      float sh = max(qs.x, qs.y) - half_;
      float face = cover(-box - 1.6, dpr);
      float edge = cover(-box, dpr);
      float shadow = cover(-sh, dpr);
      vec3 fill = f > 0.75 ? uAccent : uBg;
      rgb = mix(uFg, fill, face);
      a = max(edge, shadow) * on;
    } else if (uMark == 10) {
      // Pixels: the level thresholded on an ordered matrix, three fat pixels to the cell.
      vec2 px = floor(pt / (cell / 3.0));
      ivec2 pi = ivec2(px);
      float thr = (BAYER8[(pi.y & 7) * 8 + (pi.x & 7)] + 0.5) / 64.0;
      a = step(thr, head ? 1.0 : F.r * 0.9) * step(0.02, F.r + (head ? 1.0 : 0.0));
      rgb = uFg;
    } else {
      // LED: a fixed grid of dots, every one visible, the lit ones bright.
      float f = quant(F.r, 2.0, ci);
      float on = head ? 1.0 : f > 0.0 ? (f < 1.0 ? 0.45 : 1.0) : 0.09;
      a = cover(cell * 0.3 - length(local), dpr) * on;
      rgb = (F.r > 0.94 && !head) ? uAccent : uFg;
    }
  }
  outColor = vec4(rgb * a, a);
}`;
