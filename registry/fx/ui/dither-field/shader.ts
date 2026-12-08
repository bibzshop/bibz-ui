/**
 * GLSL ES 3.00 shaders (WebGL2). One full-frame triangle; each fragment computes
 * its cell's value, quantises it with Bayer 8×8 and draws a mark (dot, square
 * or cross) whose size and colour follow the level.
 */
import { BAYER8_RANKS } from "@/registry/fx/lib/dither-kit/core";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : String(n));
const DOT_SCALE = f(T.dotScale);
const DOT_MIN = f(T.dotMin);
const SOFT = f(T.edgeSoftness);
const GLOW_SOFT = f(T.glowSoftness);
const DEEP = f(T.deepFactor);
const ALPHA_BASE = f(T.alphaBase);
const ALPHA_RANGE = f(T.alphaRange);
const CROSS_SCALE = f(T.pattern.crossScale);
const CROSS_THICK = f(T.pattern.crossThickness);

export const VERTEX_SOURCE = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const BAYER_LITERAL = BAYER8_RANKS.map((v) => `${v}.0`).join(", ");

export const FRAGMENT_SOURCE = `#version 300 es
precision highp float;
precision highp int;

uniform vec4 uA;     // width, height (CSS px), time, dpr
uniform vec4 uB;     // cell, gain, activity, field
uniform vec4 uC;     // levels, pattern (0 dots, 1 squares, 2 crosses), glow, work
uniform vec4 uD;     // attention, pulse (rad/s), zone floor, unused
uniform vec4 uZone;  // x0, y0, x1, y1; x1 <= x0: no zone
uniform vec4 uInk;
uniform vec4 uHot;
out vec4 outColor;

const float BAYER8[64] = float[64](${BAYER_LITERAL});

float fxHash(int x, int y, int z) {
  uint h = uint(x) * 374761393u + uint(y) * 668265263u + uint(z) * 2147483647u;
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  return float(h & 0xFFFFu) / 65535.0;
}

float fxNoise(vec3 p) {
  vec3 f = floor(p);
  ivec3 i = ivec3(f);
  vec3 r = p - f;
  vec3 s = r * r * (3.0 - 2.0 * r);
  float c000 = fxHash(i.x, i.y, i.z),         c100 = fxHash(i.x + 1, i.y, i.z);
  float c010 = fxHash(i.x, i.y + 1, i.z),     c110 = fxHash(i.x + 1, i.y + 1, i.z);
  float c001 = fxHash(i.x, i.y, i.z + 1),     c101 = fxHash(i.x + 1, i.y, i.z + 1);
  float c011 = fxHash(i.x, i.y + 1, i.z + 1), c111 = fxHash(i.x + 1, i.y + 1, i.z + 1);
  float a = mix(mix(c000, c100, s.x), mix(c010, c110, s.x), s.y);
  float b = mix(mix(c001, c101, s.x), mix(c011, c111, s.x), s.y);
  return mix(a, b, s.z);
}

float fxFbm(vec3 p) {
  float sum = 0.0, amp = 0.5, freq = 1.0, norm = 0.0;
  for (int k = 0; k < 3; k++) {
    sum += amp * fxNoise(p * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

float fxAmbient(vec2 p, ivec2 ci) {
  float W = uA.x, H = uA.y, t = uA.z;
  float act = uB.z;
  float work = uC.w;
  float attn = uD.x;
  float idle = max(0.0, 1.0 - work - attn);
  vec4 z = uZone;
  bool hasZone = z.z > z.x;

  float reach = H * (0.12 + 0.10 * act + 0.05 * work);
  float bottom = exp(-(H - p.y) / reach);
  float dSide = min(p.x, W - p.x);
  float side = exp(-dSide / 44.0) * 0.5;
  float top = exp(-p.y / 30.0) * 0.14;
  float edge = 1.0 - (1.0 - bottom) * (1.0 - side) * (1.0 - top);

  float zm = 1.0;
  if (hasZone) {
    float qx = max(z.x - p.x, p.x - z.z);
    float qy = max(z.y - p.y, p.y - z.w);
    float sd = (qx > 0.0 || qy > 0.0) ? length(max(vec2(qx, qy), 0.0)) : max(qx, qy);
    zm = uD.z + (1.0 - uD.z) * smoothstep(0.0, 22.0, sd);
  }
  if (edge * zm < 0.004) return 0.0;

  float rise = 0.05 + 0.32 * work + 0.18 * act;
  float n = fxFbm(vec3(p.x / 110.0, p.y / 80.0 + t * rise, t * 0.05));
  float emb = smoothstep(0.40, 0.80, n);
  float v = edge * (0.12 + 0.78 * emb);

  float breath = 0.80 + 0.20 * sin(t * 0.9);
  float pulse = 0.5 + 0.5 * sin(t * uD.y);
  v *= (idle * breath + work + attn * (0.75 + 0.5 * pulse)) * (1.0 + 0.6 * act);

  float rate = 0.002 + 0.03 * act + 0.01 * work;
  float stepT = floor(t * (5.0 + 9.0 * work + 6.0 * act));
  if (fxHash(ci.x, ci.y + int(stepT), 7) > 1.0 - rate) v += (0.45 + 0.4 * act) * sqrt(edge);

  float dEdge = min(min(p.x, W - p.x), min(p.y, H - p.y));
  v += attn * pulse * exp(-dEdge / 18.0) * 0.4;
  return max(0.0, v * zm - 0.02);
}

float fxEmbers(vec2 uv, float aspect, ivec2 ci, float t) {
  float n = fxFbm(vec3(uv.x * aspect * 3.2, uv.y * 3.2 + t * 0.32, t * 0.07));
  float bottom = pow(uv.y, 1.4);
  float v = bottom * (0.15 + 0.95 * smoothstep(0.4, 0.8, n));
  if (fxHash(ci.x, ci.y + int(t * 9.0), 11) > 0.992) v += 0.55 * (0.3 + bottom);
  return v;
}

float fxScan(vec2 uv, ivec2 ci, float t) {
  float phase = mod(t * 0.32, 1.5) - 0.25;
  float d = uv.x - phase;
  float band = d < 0.0 ? exp(d * 5.5) : exp(-d * 38.0);
  float m = 0.55 + 0.45 * sin(uv.y * 12.0 + t * 2.0);
  float grain = fxHash(ci.x, ci.y, int(t * 6.0)) > 0.985 ? 0.3 : 0.0;
  return band * m + grain + 0.05;
}

float fxNoiseField(vec2 uv, float aspect, ivec2 ci, float t) {
  float n = fxFbm(vec3(uv.x * aspect * 4.0, uv.y * 4.0, t * 0.15));
  float tw = fxHash(ci.x, ci.y, int(t * 10.0)) > 0.99 ? 0.35 : 0.0;
  return smoothstep(0.38, 0.85, n) * 0.9 + tw;
}

void main() {
  vec2 res = uA.xy;
  float t = uA.z;
  float scale = uA.w;
  float cell = uB.x;
  int mode = int(uB.w + 0.5);
  vec2 pt = vec2(gl_FragCoord.x, res.y * scale - gl_FragCoord.y) / scale;
  vec2 cid = floor(pt / cell);
  ivec2 ci = ivec2(cid);
  vec2 center = (cid + 0.5) * cell;
  vec2 uv = center / res;
  float aspect = res.x / max(res.y, 1.0);

  float v;
  if (mode == 0) v = fxAmbient(center, ci);
  else if (mode == 1) v = fxEmbers(uv, aspect, ci, t);
  else if (mode == 2) v = fxScan(uv, ci, t);
  else v = fxNoiseField(uv, aspect, ci, t);
  v *= uB.y;
  if (v <= 0.0005) { outColor = vec4(0.0); return; }

  float levels = uC.x;
  float q = min(v, 1.0) * levels;
  float base = floor(q);
  float thr = (BAYER8[(ci.y & 7) * 8 + (ci.x & 7)] + 0.5) / 64.0;
  float level = min(base + ((q - base) > thr ? 1.0 : 0.0), levels);
  if (level < 1.0) { outColor = vec4(0.0); return; }

  float f = level / levels;
  float radius = cell * ${DOT_SCALE} * (${DOT_MIN} + (1.0 - ${DOT_MIN}) * f) * scale;
  vec2 d2 = (pt - center) * scale;
  float pat = uC.y;
  float d;
  if (pat < 0.5) {
    d = length(d2);
  } else if (pat < 1.5) {
    d = max(abs(d2.x), abs(d2.y));
  } else {
    // Cross: inside the arm's square AND near an axis; distance = max(arm, offset from the axis).
    radius *= ${CROSS_SCALE};
    vec2 a = abs(d2);
    d = max(max(a.x, a.y), min(a.x, a.y) + radius * (1.0 - ${CROSS_THICK}));
  }
  float soft = ${SOFT} + uC.z * cell * ${GLOW_SOFT} * scale;
  float cov = clamp((radius - d) / soft + 0.5, 0.0, 1.0);
  if (cov <= 0.0) { outColor = vec4(0.0); return; }

  vec3 c = uInk.rgb;
  vec3 deep = c * ${DEEP};
  vec3 rgb = f <= 0.5 ? mix(deep, c, f * 2.0) : mix(c, uHot.rgb, (f - 0.5) * 2.0);
  float a = (${ALPHA_BASE} + ${ALPHA_RANGE} * f) * cov;
  outColor = vec4(rgb * a, a);
}`;
