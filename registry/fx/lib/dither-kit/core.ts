/**
 * The dither's core, shared by the WebGL field and the static painters: Bayer
 * matrices, procedural noise, thresholding, cell patterns. Copied from Maestro
 * (`packages/ui/src/effects/core.ts`); the hash has the same 32-bit arithmetic
 * as the shader.
 */
import { ditherTokens } from "./tokens";

export type BayerSize = 4 | 8;

const BAYER4_RAW = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

const BAYER8_RAW = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
] as const;

/** Thresholds centred in ]0, 1[: (rank + 0.5) / n². */
function normalize(raw: readonly number[]): readonly number[] {
  return raw.map((v) => (v + 0.5) / raw.length);
}

export const BAYER4: readonly number[] = normalize(BAYER4_RAW);
export const BAYER8: readonly number[] = normalize(BAYER8_RAW);
/** Integer Bayer 8×8 ranks (0…63), for the shader. */
export const BAYER8_RANKS: readonly number[] = BAYER8_RAW;

export function bayer4(col: number, row: number): number {
  return BAYER4[((row & 3) << 2) | (col & 3)] ?? 0;
}

export function bayer8(col: number, row: number): number {
  return BAYER8[((row & 7) << 3) | (col & 7)] ?? 0;
}

export function bayerThreshold(size: BayerSize, col: number, row: number): number {
  return size === 4 ? bayer4(col, row) : bayer8(col, row);
}

export function clamp01(x: number): number {
  return Math.min(Math.max(x, 0), 1);
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** Perceived lightness of sRGB channels, on their own scale. */
export const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** `((tone - lo) / range) ^ gamma`: the curve of `autoLevels`, for a shader to apply. */
export interface Levels {
  readonly lo: number;
  readonly range: number;
  readonly gamma: number;
}

/** Reads the curve of `autoLevels` off a small copy of a picture. */
export function readLevels(rgba: Uint8ClampedArray): Levels {
  const bins = new Uint32Array(256);
  let seen = 0;
  let sum = 0;
  for (let p = 0; p < rgba.length; p += 4) {
    if ((rgba[p + 3] ?? 0) < 128) continue;
    const l = luma(rgba[p] ?? 0, rgba[p + 1] ?? 0, rgba[p + 2] ?? 0);
    const bin = Math.round(l);
    bins[bin] = (bins[bin] ?? 0) + 1;
    seen++;
    sum += l / 255;
  }
  const at = (share: number) => {
    let n = 0;
    for (let i = 0; i < 255; i++) {
      n += bins[i] ?? 0;
      if (n >= share * seen) return i / 255;
    }
    return 1;
  };
  const lo = at(0.02);
  const range = Math.max(0.3, at(0.985) - lo);
  const mean = Math.min(0.92, Math.max(0.08, (sum / Math.max(1, seen) - lo) / range));
  const gamma = Math.min(1.7, Math.max(0.55, Math.log(0.47) / Math.log(mean)));
  return { lo, range, gamma };
}

/**
 * The curve that spreads a picture's tones over the whole range: the darkest and
 * lightest 2% go to the ends, the mean lands near the middle. Without it a dark
 * photo is one black square once it has two levels left. `rgba` is a small copy;
 * its transparent pixels do not count.
 */
export function autoLevels(rgba: Uint8ClampedArray): (lum: number) => number {
  const { lo, range, gamma } = readLevels(rgba);
  return (lum) => clamp01((lum - lo) / range) ** gamma;
}

/** Integer hash → [0, 1], the shader's 32-bit arithmetic. */
export function hash(x: number, y: number, z: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h & 0xffff) / 65535;
}

/** Smoothed 3D value noise, in [0, 1]. */
export function noise(x: number, y: number, z: number): number {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  const fz = Math.floor(z);
  const xf = smooth(x - fx);
  const yf = smooth(y - fy);
  const zf = smooth(z - fz);
  const c000 = hash(fx, fy, fz);
  const c100 = hash(fx + 1, fy, fz);
  const c010 = hash(fx, fy + 1, fz);
  const c110 = hash(fx + 1, fy + 1, fz);
  const c001 = hash(fx, fy, fz + 1);
  const c101 = hash(fx + 1, fy, fz + 1);
  const c011 = hash(fx, fy + 1, fz + 1);
  const c111 = hash(fx + 1, fy + 1, fz + 1);
  const a = mix(mix(c000, c100, xf), mix(c010, c110, xf), yf);
  const b = mix(mix(c001, c101, xf), mix(c011, c111, xf), yf);
  return mix(a, b, zf);
}

/** A sum of `noise` octaves, in [0, 1]. */
export function fbm(x: number, y: number, z: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * freq, y * freq, z * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

/** Is a cell lit for value `v`? (Bayer threshold, no levels) */
export function ditherOn(v: number, col: number, row: number, size: BayerSize = 4): boolean {
  return v > bayerThreshold(size, col, row);
}

/** Dithered level (0 = off … `levels`) of a value 0…1 in cell (col, row) — the shader's formula. */
export function ditherLevel(v: number, col: number, row: number, levels: number, size: BayerSize = 8): number {
  if (v <= 0.0005) return 0;
  const q = Math.min(v, 1) * levels;
  const base = Math.floor(q);
  const level = base + (q - base > bayerThreshold(size, col, row) ? 1 : 0);
  return Math.min(level, levels);
}

/** How one cell is drawn. */
export const DITHER_PATTERNS = ["dots", "squares", "crosses", "ascii"] as const;
export type DitherPattern = (typeof DITHER_PATTERNS)[number];
/** The pattern's index in the shader uniform. ASCII has no shape: canvas 2D only. */
export const PATTERN_INDEX: Readonly<Record<DitherPattern, number>> = {
  dots: 0,
  squares: 1,
  crosses: 2,
  ascii: 3,
};

/** Radius (in cells) of the mark for a level 1…levels. */
export function patternRadius(pattern: DitherPattern, level: number, levels: number): number {
  const { dotScale, dotMin, pattern: p } = ditherTokens;
  const f = level / levels;
  const r = dotScale * (dotMin + (1 - dotMin) * f);
  return pattern === "crosses" ? r * p.crossScale : r;
}

/** The ASCII glyph of a level 1…levels: the ramp spread over the levels (` .:+#`). */
export function asciiGlyph(level: number, levels: number): string {
  const ramp = ditherTokens.pattern.asciiRamp;
  const i = Math.min(ramp.length - 1, Math.max(0, Math.round((level / levels) * (ramp.length - 1))));
  return ramp.charAt(i);
}
