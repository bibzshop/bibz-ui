// The goo's material. The field becomes a height field (a dome over the mass, rippled by a
// flowing noise), its normals are lit per pixel: a wrapped diffuse over a dark albedo, a sharp wet
// specular and the reflection of a soft window, a fresnel rim and a kicker light in the glow
// colour, the main colour bleeding through where the goo is thin, occlusion in the creases, and an
// antialiased edge from the distance. An entity also carries a nebula inside.
import type { View } from "./morph-field";

export type Rgb = readonly [number, number, number];

export interface GooPaint {
  /** The dark body of the goo, the colour that bleeds through thin goo, the second material. */
  base: Rgb;
  sub: Rgb;
  second: Rgb;
  rim: Rgb;
  spec: Rgb;
  nebulaA: Rgb;
  nebulaB: Rgb;
  nebulaC: Rgb;
  /** How much night sky glows inside, 0–1. */
  nebula: number;
  /** Opacity of the heart of the mass (the rim and the highlights stay opaque). */
  alpha: number;
  /** The mass fades out from `fadeY` over `fadeH` units (0: no fade). */
  fadeY: number;
  fadeH: number;
  pattern: "plain" | "stripes" | "spots" | "belly" | "checker";
  /** Centre and radius of the body, for the pattern. */
  px: number;
  py: number;
  pr: number;
  ripple: number;
  t: number;
}

const BEVEL = 30;
const NOISE_SIZE = 64;
const NOISE = makeNoise();

/** A tileable smooth noise, 0–1: random texels blurred with wrap-around. Deterministic. */
function makeNoise(): Float32Array {
  const n = NOISE_SIZE;
  let a = new Float32Array(n * n);
  let seed = 1337;
  for (let i = 0; i < a.length; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    a[i] = seed / 4294967296;
  }
  for (let pass = 0; pass < 5; pass += 1) {
    const b = new Float32Array(n * n);
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) sum += a[((y + dy + n) % n) * n + ((x + dx + n) % n)] as number;
        }
        b[y * n + x] = sum / 9;
      }
    }
    a = b;
  }
  let lo = 1;
  let hi = 0;
  for (const v of a) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let i = 0; i < a.length; i += 1) a[i] = ((a[i] as number) - lo) / (hi - lo);
  return a;
}

export function noise(x: number, y: number): number {
  const xf = Math.floor(x);
  const yf = Math.floor(y);
  const fx = x - xf;
  const fy = y - yf;
  const x0 = xf & 63;
  const y0 = (yf & 63) * NOISE_SIZE;
  const x1 = (xf + 1) & 63;
  const y1 = ((yf + 1) & 63) * NOISE_SIZE;
  const a = NOISE[y0 + x0] as number;
  const b = NOISE[y0 + x1] as number;
  const c = NOISE[y1 + x0] as number;
  const d = NOISE[y1 + x1] as number;
  return a + (b - a) * fx + (c + (d - c) * fx - a - (b - a) * fx) * fy;
}

const SPEC = new Float32Array(257);
for (let i = 0; i <= 256; i += 1) SPEC[i] = (i / 256) ** 90;

// Key light (top left, towards the viewer), its half vector, and a kicker from the lower right.
const LX = -0.42;
const LY = -0.62;
const LZ = 0.66;
const HX = -0.2306;
const HY = -0.3405;
const HZ = 0.9116;
const KX = 0.62;
const KY = 0.4;
const KZ = 0.675;

const smooth = (a: number, b: number, x: number) => {
  const v = (x - a) / (b - a);
  const c = v < 0 ? 0 : Math.min(v, 1);
  return c * c * (3 - 2 * c);
};

export function shadeGoo(
  n: number,
  view: View,
  dist: Float32Array,
  mat: Float32Array,
  thick: Float32Array,
  height: Float32Array,
  out: Uint8ClampedArray,
  p: GooPaint,
): void {
  const u = view.s / n;
  const { t } = p;
  for (let j = 0; j < n; j += 1) {
    const y = view.y + (j + 0.5) * u;
    for (let i = 0; i < n; i += 1) {
      const idx = j * n + i;
      const d = dist[idx] as number;
      if (d >= 0) {
        height[idx] = 0;
        continue;
      }
      const bevel = Math.min(BEVEL, Math.max(1.5, thick[idx] as number));
      const tt = d < -bevel ? 1 : -d / bevel;
      let h = bevel * Math.sqrt(tt * (2 - tt));
      if (p.ripple > 0) {
        const x = view.x + (i + 0.5) * u;
        const r = noise(x * 0.42 + t * 1.9, y * 0.42 - t * 1.1) + noise(x * 0.95 - t * 1.4, y * 0.95 + t * 2.3) * 0.5;
        h += p.ripple * (r - 0.75) * (d < -4 ? 1 : -d / 4) * Math.min(1, bevel / 12);
      }
      height[idx] = h;
    }
  }
  const inv2u = 1 / (2 * u);
  const edge = n - 1;
  for (let j = 0; j < n; j += 1) {
    const y = view.y + (j + 0.5) * u;
    const up = j > 0 ? -n : 0;
    const down = j < edge ? n : 0;
    for (let i = 0; i < n; i += 1) {
      const idx = j * n + i;
      const o = idx * 4;
      const d = dist[idx] as number;
      let a = 0.5 - d / u;
      if (a <= 0) {
        out[o + 3] = 0;
        continue;
      }
      if (a > 1) a = 1;
      const x = view.x + (i + 0.5) * u;
      const h = height[idx] as number;
      const hl = height[idx - (i > 0 ? 1 : 0)] as number;
      const hr = height[idx + (i < edge ? 1 : 0)] as number;
      const hu = height[idx + up] as number;
      const hd = height[idx + down] as number;
      const gx = (hr - hl) * inv2u;
      const gy = (hd - hu) * inv2u;
      const inv = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      const nx = -gx * inv;
      const ny = -gy * inv;
      const nz = inv;

      const ndl = Math.max(0, nx * LX + ny * LY + nz * LZ);
      const ndh = nx * HX + ny * HY + nz * HZ;
      const sharp = ndh > 0 ? (SPEC[(ndh * 256) | 0] as number) : 0;
      // The reflection of a soft window, up and to the left.
      const rx = 2 * nz * nx;
      const ry = 2 * nz * ny;
      const win = smooth(0.3, 0.12, Math.abs(rx + 0.5)) * smooth(0.24, 0.08, Math.abs(ry + 0.62));
      const bounce = smooth(0.5, 0.9, ry) * 0.12;
      const grazing = 1 - nz;
      const fresnel = grazing * grazing * (0.55 + 0.45 * grazing);
      const kick = Math.max(0, nx * KX + ny * KY + nz * KZ);
      const lap = (hl + hr + hu + hd - 4 * h) / u;
      const ao = 1 - (lap <= 0 ? 0 : lap > 0.5 ? 0.6 : lap * 1.2);
      const thin = Math.exp(d * 0.2);

      let m = mat[idx] as number;
      if (p.pattern !== "plain") {
        const dx = (x - p.px) / p.pr;
        const dy = (y - p.py) / p.pr;
        const inside = smooth(1.1, 0.92, Math.sqrt(dx * dx + dy * dy));
        let mark = 0;
        if (p.pattern === "stripes") mark = smooth(0.1, 0.45, Math.sin(dy * 10.5 - 1.2)) * smooth(0.28, 0.4, dy);
        else if (p.pattern === "spots") mark = smooth(0.6, 0.66, noise(x * 0.62 + 9, y * 0.62 + 4));
        else if (p.pattern === "belly") mark = smooth(1, 0.86, Math.hypot(dx / 0.62, (dy - 0.62) / 0.5));
        else mark = smooth(-0.15, 0.15, Math.sin(dx * 7.2) * Math.sin(dy * 7.2)) * smooth(0.3, 0.4, dy);
        m = Math.max(m, mark * inside);
      }
      const lit = (0.24 + 0.9 * ndl) * ao;
      const bleed = (thin * 0.55 + fresnel * 0.3) * (0.35 + 0.65 * ndl) * (1 - m);
      const rim = (fresnel * 0.95 + kick * kick * grazing * 1.1) * (1 - 0.6 * m);
      const wet = sharp * 1.25 + win * 0.6 + bounce;
      let r = (p.base[0] + (p.second[0] - p.base[0]) * m) * lit + p.sub[0] * bleed + p.rim[0] * rim + p.spec[0] * wet;
      let g = (p.base[1] + (p.second[1] - p.base[1]) * m) * lit + p.sub[1] * bleed + p.rim[1] * rim + p.spec[1] * wet;
      let b = (p.base[2] + (p.second[2] - p.base[2]) * m) * lit + p.sub[2] * bleed + p.rim[2] * rim + p.spec[2] * wet;
      if (p.nebula > 0) {
        // A galaxy inside: a tilted band of light, torn by noise, running through three colours.
        const ux = (x - p.px) / p.pr;
        const uy = (y - p.py) / p.pr - 0.38;
        const tilt = -0.55 + Math.sin(t * 0.21) * 0.25;
        const along = ux * Math.cos(tilt) - uy * Math.sin(tilt);
        const n1 = noise(x * 0.36 + t * 0.3, y * 0.36 - t * 0.18);
        const n2 = noise(x * 0.15 - t * 0.2 + 17, y * 0.15 + t * 0.24 + 5);
        const across = ux * Math.sin(tilt) + uy * Math.cos(tilt) + (n2 - 0.5) * 0.7;
        const deep = smooth(7, 16, thick[idx] as number) * smooth(0, -7, d);
        const band = Math.exp(-across * across * 9) * (0.35 + 1.1 * n1 * n1) + smooth(0.62, 0.9, n1) * 0.25;
        const cloud = band * p.nebula * nz * (1 - m) * deep;
        const hue = along * 0.6 + 0.5 + (n1 - 0.5) * 0.5;
        const ca = smooth(0.5, 0.2, hue);
        const cc = smooth(0.55, 0.9, hue);
        const cb = 1 - ca - cc;
        r += (p.nebulaA[0] * ca + p.nebulaB[0] * cb + p.nebulaC[0] * cc) * cloud;
        g += (p.nebulaA[1] * ca + p.nebulaB[1] * cb + p.nebulaC[1] * cc) * cloud;
        b += (p.nebulaA[2] * ca + p.nebulaB[2] * cb + p.nebulaC[2] * cc) * cloud;
      }
      if (p.alpha < 1) a *= Math.min(1, p.alpha + fresnel * 1.4 + wet);
      if (p.fadeH > 0) a *= 1 - smooth(p.fadeY, p.fadeY + p.fadeH, y);
      out[o] = r * 255;
      out[o + 1] = g * 255;
      out[o + 2] = b * 255;
      out[o + 3] = a * 255;
    }
  }
}
