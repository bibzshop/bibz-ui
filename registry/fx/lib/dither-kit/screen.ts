/**
 * The screens of the dither as one shader: what the picture is (a procedural
 * field, or an image) and how a cell draws its tone. `Dither` runs it, `Ascii`
 * borrows its fields, `DitherImage` holds one frame of it.
 */
import { type ShaderPicture, shaderPicture } from "@/registry/fx/lib/fx-core/shader";
import { type Levels, readLevels } from "./core";

/** How a cell draws its tone. */
export const SCREENS = ["block", "dot", "led", "halftone", "lines"] as const;
export type Screen = (typeof SCREENS)[number];

/** What is drawn when there is no picture. */
export const FIELDS = ["silk", "waves", "ripple", "swirl", "sphere"] as const;
export type Field = (typeof FIELDS)[number];

/** `tone(px, cell)`: 0 empty … 1 full, wherever the light comes from. */
export const TONE_GLSL = `
uniform float uField;
uniform float uWave;
uniform vec3 uPointer;
uniform float uPointerRadius;
uniform float uPictureOn;
uniform sampler2D uPicture;
uniform vec2 uPictureSize;
uniform vec3 uLevels;
uniform float uNegative;
uniform float uContrast;

float silk(vec2 p) {
  float t = uTime * 0.16;
  // Two rounds of warping fold the noise over itself, like cloth.
  vec2 q = vec2(flow(p * 0.75, t), flow(p * 0.75 + 9.2, t * 1.1));
  vec2 r = vec2(flow(p * 0.6 + q * 1.1 + 3.1, t * 0.8), flow(p * 0.6 + q * 1.1 + 17.7, t));
  float n = flow(p * 0.55 + r * 1.35, t * 0.7);
  float fold = 1.0 - abs(flow(p * 0.8 + r * 0.9 + 4.0, t * 0.6)) * 1.8;
  return 0.42 + n * 0.62 + max(fold, 0.0) * 0.3 - 0.12;
}
float waves(vec2 p) {
  float t = uTime * 0.5;
  float lift = flow(vec2(p.x * 0.7, p.y * 0.35), t * 0.3) * 0.55 + sin(p.x * 1.6 + t) * 0.12;
  float s = sin((p.y + lift) * 5.2 - t * 0.7);
  // A crest is sharp on one side and falls away on the other.
  return pow(0.5 + 0.5 * s, 1.7) * (0.72 + 0.4 * flow(p * 0.6 + 7.0, t * 0.4));
}
float ripple(vec2 p) {
  float d = length(p - vec2(0.12, -0.08));
  float a = sin(d * 11.0 - uTime * 1.5) + 0.35 * sin(length(p + vec2(0.9, 0.5)) * 8.0 - uTime * 1.1);
  return (0.5 + 0.42 * a) * exp(-d * 0.55) * smoothstep(0.02, 0.2, d + 0.06);
}
float swirl(vec2 p) {
  float d = length(p);
  float arms = sin(atan(p.y, p.x) * 3.0 + log(d + 0.06) * 5.5 - uTime * 0.55);
  return (0.5 + 0.5 * arms) * smoothstep(0.02, 0.5, d) * exp(-max(d - 0.5, 0.0) * 1.1);
}
float sphere(vec2 p) {
  const float R = 0.74;
  float d = length(p);
  vec3 light = normalize(vec3(cos(uTime * 0.35) * 0.9, -0.55, 0.55 + 0.35 * sin(uTime * 0.35)));
  if (d > R) return 0.0;
  vec3 n = vec3(p, sqrt(R * R - d * d)) / R;
  float lit = max(dot(n, light), 0.0);
  float rim = pow(1.0 - n.z, 3.0) * 0.28;
  return 0.03 + pow(lit, 1.15) * 0.86 + pow(lit, 24.0) * 0.4 + rim;
}
/** The picture as \`object-cover\` puts it, averaged over \`cell\` px: the mip whose texel is that wide. */
vec4 shot(vec2 px, float cell) {
  float cover = max(uSize.x / uPictureSize.x, uSize.y / uPictureSize.y);
  vec2 uv = (px - 0.5 * uSize) / (cover * uPictureSize) + 0.5;
  return textureLod(uPicture, uv, max(0.0, log2(cell / cover)));
}
float picture(vec2 px, float cell) {
  vec4 c = shot(px, cell);
  float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  l = pow(clamp((l - uLevels.x) / uLevels.y, 0.0, 1.0), uLevels.z);
  l = clamp((l - 0.5) * uContrast + 0.5, 0.0, 1.0);
  return mix(l, 1.0 - l, uNegative) * c.a;
}
float tone(vec2 px, float cell) {
  float v;
  vec2 p = centred(px);
  if (uPictureOn > 0.5) v = picture(px, cell);
  else if (uField < 0.5) v = silk(p);
  else if (uField < 1.5) v = waves(p);
  else if (uField < 2.5) v = ripple(p);
  else if (uField < 3.5) v = swirl(p);
  else v = sphere(p);
  // The swell: a slanted band of light crossing the box.
  float swell = sin(p.x * 1.5 + p.y * 0.7 - uTime * 0.45);
  v += swell * uWave * (uPictureOn > 0.5 ? 0.12 : 0.3);
  if (uPointer.z > 0.0) {
    float d = distance(px, uPointer.xy);
    v += (0.5 * exp(-d * d / (uPointerRadius * uPointerRadius * 0.3))
      + 0.3 * sin(d * 0.13 - uTime * 7.0) * exp(-d / (uPointerRadius * 0.55))) * uPointer.z;
  }
  return clamp(v, 0.0, 1.0);
}
`;

export const SCREEN_GLSL = `${TONE_GLSL}
uniform float uMode;
uniform float uCell;
uniform float uSteps;
uniform float uStrength;
uniform float uFill;
uniform vec3 uRamp[4];
/** 1: the marks take the picture's own colours. */
uniform float uOwn;
/** Where the picture shows through: x, y, radius, how open. */
uniform vec4 uLens;

vec3 ramp(float v) {
  float p = clamp(v, 0.0, 1.0) * 3.0;
  if (p < 1.0) return mix(uRamp[0], uRamp[1], p);
  if (p < 2.0) return mix(uRamp[1], uRamp[2], p - 1.0);
  return mix(uRamp[2], uRamp[3], p - 2.0);
}
/** How much of a canvas pixel lies inside a shape whose edge is \`d\` px away. */
float inside(float d) { return clamp(d * uDpr + 0.5, 0.0, 1.0); }

vec4 paper() { return ink(uRamp[0], uFill); }
/** The mark's colour: the ramp's, or the picture's. */
vec3 tint(float v, vec2 at) { return uOwn > 0.5 ? shot(at, uCell).rgb : ramp(v); }
/** In its own colours a mark never vanishes: the colour already carries the tone. */
float weight(float v) { return uOwn > 0.5 ? 0.42 + 0.58 * v : v; }

vec4 screen(vec2 px, vec2 id, vec2 at) {
  float top = uSteps - 1.0;
  if (uMode > 2.5 && uMode < 3.5) {
    // A printer's screen, turned 45°: dots grow until they touch, then leave holes.
    vec2 g = mat2(0.7071, 0.7071, -0.7071, 0.7071) * px / (uCell * 1.4142);
    float v = weight(tone(px, uCell));
    vec2 c = cos(2.0 * PI * g);
    float s = 0.5 + 0.25 * (c.x + c.y);
    float a = clamp((s - 1.0 + v) / max(fwidth(s), 0.0001) + 0.5, 0.0, 1.0) * smoothstep(0.02, 0.08, v);
    return mix(paper(), ink(tint(mix(0.6, 1.0, v * v), px), 1.0), a);
  }
  if (uMode > 3.5) {
    vec2 row = vec2(px.x, at.y);
    float v = weight(tone(row, uCell));
    float a = inside(0.47 * uCell * v - abs(px.y - at.y)) * smoothstep(0.02, 0.1, v);
    return mix(paper(), ink(tint(mix(0.5, 1.0, v), row), 1.0), a);
  }

  float v = tone(at, uCell);
  float order = (bayer(ivec2(id)) - 0.5) * uStrength;
  float level = clamp(floor(v * top + order + 0.5), 0.0, top) / top;
  float d = distance(px, at);
  if (uMode < 0.5) {
    if (uOwn > 0.5) return ink(clamp(floor(shot(at, uCell).rgb * top + order + 0.5), 0.0, top) / top, 1.0);
    return level > 0.0 ? ink(ramp(level), 1.0) : paper();
  }
  if (uMode < 1.5) {
    // The size is the tone, the matrix only roughens it: a dot screen on paper.
    float size = weight(clamp(v + order * 0.22, 0.0, 1.0) * smoothstep(0.0, 0.05, v));
    float r = 0.49 * uCell * sqrt(size);
    return mix(paper(), ink(tint(mix(0.34, 1.0, size), at), 1.0), inside(r - d) * step(0.3, r));
  }
  // A panel: every lamp is there, a lit one spills on the glass around it.
  float lamp = inside(0.33 * uCell - d);
  float on = level * level;
  float a = max(lamp * mix(0.1, 1.0, level), on * 0.34 * exp(-d * d / (uCell * uCell * 0.12)));
  vec3 lit = uOwn > 0.5 ? shot(at, uCell).rgb : mix(uRamp[2], uRamp[3], on * 0.45);
  return ink(lit, a) + paper() * (1.0 - a);
}

void main() {
  vec2 px = pixel();
  vec2 id = floor(px / uCell);
  vec2 at = (id + 0.5) * uCell;
  outColor = screen(px, id, at);
  if (uLens.w > 0.0) {
    // The photo grows out of the marks: each cell opens a hole onto it.
    float open = smoothstep(1.0, 0.35, distance(at, uLens.xy) / uLens.z) * uLens.w;
    vec2 e = abs(px - at);
    float d = uMode < 0.5 ? max(e.x, e.y) : length(e);
    vec4 c = shot(px, 1.0 / uDpr);
    outColor = mix(outColor, ink(c.rgb, c.a), inside(open * 0.76 * uCell - d) * step(0.01, open));
  }
}
`;

/** A picture on its way into a screen. */
export interface ScreenPicture {
  readonly picture: ShaderPicture;
  readonly levels: Levels;
}

/** Loads `src` for a screen. Answers nothing when it cannot be read (missing, or another origin without CORS). */
export function loadScreenPicture(
  src: string,
  done: (picture: ScreenPicture) => void,
  refused?: () => void,
): () => void {
  let gone = false;
  const img = new Image();
  img.decoding = "async";
  // Before `src`: without CORS the pixels of another origin may not be read.
  if (!/^(data|blob):/.test(src)) img.crossOrigin = "anonymous";
  img.onload = () => {
    if (gone) return;
    const picture = shaderPicture(img, 1600);
    const small = document.createElement("canvas");
    small.width = 64;
    small.height = 64;
    const ctx = small.getContext("2d", { willReadFrequently: true });
    if (!picture || !ctx) return;
    try {
      ctx.drawImage(picture.source, 0, 0, 64, 64);
      done({ picture, levels: readLevels(ctx.getImageData(0, 0, 64, 64).data) });
    } catch {
      refused?.();
    }
  };
  img.onerror = () => {
    if (!gone) refused?.();
  };
  img.src = src;
  return () => {
    gone = true;
  };
}

/** The uniforms of `TONE_GLSL` for a picture, or for a field. */
export function toneUniforms(loaded: ScreenPicture | null, dark: boolean, contrast = 1) {
  if (!loaded) return { uPictureOn: 0, uNegative: 0, uPictureSize: [1, 1], uContrast: 1 };
  const { picture, levels } = loaded;
  return {
    uPictureOn: 1,
    uPicture: picture,
    uPictureSize: [picture.source.width, picture.source.height],
    uLevels: [levels.lo, levels.range, levels.gamma],
    // Ink is shadow on a light page, light on a dark one.
    uNegative: dark ? 0 : 1,
    uContrast: contrast,
  };
}

/** Canvas pixels per CSS px that put a whole number of them in a cell: no moiré, no soft edge. */
export function screenPixels(cell: number, screen: Screen, wanted: number, lens = false): number {
  // Squares need one pixel a cell: the browser scales them up with hard edges.
  if (screen === "block" && !lens) return 1 / cell;
  return Math.max(1, Math.round(cell * wanted)) / cell;
}
