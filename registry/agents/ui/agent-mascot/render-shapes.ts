// The renders that trade the cells for a surface: `morph` (a liquid blob — a metaball field on a
// finer grid, its iso-contour by marching squares, a gradient fill, a glossy core, the brightest
// cells redrawn on top so the eyes stay readable) and `lowpoly` (a jittered triangle mesh over
// the lit cells, each facet lit by a fixed light: a cut gem). Colours come from the palette.
import { hash } from "@/registry/fx/lib/dither-kit/core";

import type { Rgba } from "./color";
import { BOT_COLS, BOT_ROWS } from "./constants";
import type { BotContext, DrawOptions } from "./draw";
import { TINT_COUNT } from "./grid";
import { type BotLayout, inVignette, levelAt, lift, sampleGrid, shade } from "./paint";
import { botCss } from "./palette";
import type { BotImage } from "./raster";

// --- morph ----------------------------------------------------------------------------------

const MORPH = {
  /** Field samples per cell: finer on big mascots. */
  res: 2,
  resLarge: 3,
  largeFrom: 3.5,
  /** Kernel radius (cells), the cells that count, and the two iso levels (surface, gloss). */
  radius: 1.4,
  from: 0.28,
  iso: 0.62,
  gloss: 1.38,
  /** The gloss sits up and left, toward the light (cells). */
  glossShift: 0.14,
  glossAlpha: 0.55,
  /** Ripple: cell drift (cells), its speeds, and the radius' breathing. */
  drift: 0.11,
  breathe: 0.05,
  /** Details redrawn on top: level, dot radius (× pitch), lift. */
  detail: 0.98,
  detailR: 0.3,
  detailLift: 0.7,
  /** Gradient: top lift, bottom shade. */
  top: 0.32,
  bottom: 0.68,
  backdropAlpha: 0.05,
} as const;

// Scratch fields, reused between frames.
let fieldCache: { size: number; fields: Float32Array[] } = { size: 0, fields: [] };

function fields(size: number): Float32Array[] {
  if (fieldCache.size !== size) {
    fieldCache = { size, fields: Array.from({ length: TINT_COUNT }, () => new Float32Array(size)) };
  } else {
    for (const f of fieldCache.fields) f.fill(0);
  }
  return fieldCache.fields;
}

/**
 * Adds the inside of a field's iso-contour to the current path: marching squares, one polygon
 * per square (all clockwise, so the union fills without seams).
 */
function contour(
  ctx: BotContext,
  f: Float32Array,
  sw: number,
  iso: number,
  box: [number, number, number, number],
  X: (a: number) => number,
  Y: (b: number) => number,
): void {
  const [a0, b0, a1, b1] = box;
  const lerp = (p: number, q: number) => (iso - p) / (q - p);
  for (let b = b0; b < b1; b++) {
    for (let a = a0; a < a1; a++) {
      const k = b * sw + a;
      const tl = f[k] as number;
      const tr = f[k + 1] as number;
      const br = f[k + sw + 1] as number;
      const bl = f[k + sw] as number;
      const idx = (tl >= iso ? 1 : 0) | (tr >= iso ? 2 : 0) | (br >= iso ? 4 : 0) | (bl >= iso ? 8 : 0);
      if (idx === 0) continue;
      if (idx === 15) {
        ctx.rect(X(a), Y(b), X(a + 1) - X(a), Y(b + 1) - Y(b));
        continue;
      }
      // Walk the square clockwise: corners inside, and the crossing on each edge that changes.
      const pts: number[] = [];
      const corner = (x: number, y: number) => pts.push(X(x), Y(y));
      const edge = (x0: number, y0: number, x1: number, y1: number, p: number, q: number) => {
        const s = lerp(p, q);
        pts.push(X(x0 + (x1 - x0) * s), Y(y0 + (y1 - y0) * s));
      };
      if (idx & 1) corner(a, b);
      if ((idx & 1) !== (idx & 2) >> 1) edge(a, b, a + 1, b, tl, tr);
      if (idx & 2) corner(a + 1, b);
      if ((idx & 2) >> 1 !== (idx & 4) >> 2) edge(a + 1, b, a + 1, b + 1, tr, br);
      if (idx & 4) corner(a + 1, b + 1);
      if ((idx & 4) >> 2 !== (idx & 8) >> 3) edge(a + 1, b + 1, a, b + 1, br, bl);
      if (idx & 8) corner(a, b + 1);
      if ((idx & 8) >> 3 !== (idx & 1)) edge(a, b + 1, a, b, bl, tl);
      ctx.moveTo(pts[0] as number, pts[1] as number);
      for (let n = 2; n < pts.length; n += 2) ctx.lineTo(pts[n] as number, pts[n + 1] as number);
      ctx.closePath();
    }
  }
}

export function drawMorph(ctx: BotContext, image: BotImage, o: DrawOptions, L: BotLayout, tints: Rgba[]): void {
  const res = L.pitch >= MORPH.largeFrom ? MORPH.resLarge : MORPH.res;
  const sw = L.colCount * res + 1;
  const sh = BOT_ROWS * res + 1;
  const fs = fields(sw * sh);
  const time = o.t;
  const boxes: [number, number, number, number][] = Array.from({ length: TINT_COUNT }, () => [sw, sh, 0, 0]);
  const details: number[] = [];
  const back: number[] = [];
  const R = MORPH.radius * res;
  for (let j = 0; j < BOT_ROWS; j++) {
    for (let c = 0; c < L.colCount; c++) {
      const i = L.firstCol + c;
      const v = levelAt(image, i, j);
      if (v < MORPH.from) {
        if (o.background && (i + j) % 2 === 0 && inVignette(L, i, j)) back.push(c, j);
        continue;
      }
      const t = image.grid.tint[j * BOT_COLS + i] ?? 0;
      const f = fs[t] as Float32Array;
      const box = boxes[t] as [number, number, number, number];
      if (v >= MORPH.detail) details.push(c, j, t);
      // The ripple: every cell drifts on slow sines, the kernel breathes.
      const wx = time === undefined ? 0 : MORPH.drift * Math.sin(time * 1.9 + j * 0.62 + i * 0.21);
      const wy = time === undefined ? 0 : MORPH.drift * Math.sin(time * 1.4 + i * 0.47 - j * 0.18);
      const r = R * (1 + (time === undefined ? 0 : MORPH.breathe * Math.sin(time * 2.3 + (i + j) * 0.4)));
      const cx = (c + 0.5 + wx) * res;
      const cy = (j + 0.5 + wy) * res;
      const w = v * v;
      const a0 = Math.max(0, Math.ceil(cx - r));
      const a1 = Math.min(sw - 1, Math.floor(cx + r));
      const b0 = Math.max(0, Math.ceil(cy - r));
      const b1 = Math.min(sh - 1, Math.floor(cy + r));
      const r2 = r * r;
      for (let b = b0; b <= b1; b++) {
        const dy = b - cy;
        for (let a = a0; a <= a1; a++) {
          const dx = a - cx;
          const d = 1 - (dx * dx + dy * dy) / r2;
          if (d > 0) f[b * sw + a] = (f[b * sw + a] as number) + w * d * d;
        }
      }
      box[0] = Math.min(box[0], a0);
      box[1] = Math.min(box[1], b0);
      box[2] = Math.max(box[2], a1);
      box[3] = Math.max(box[3], b1);
    }
  }
  const step = L.pitch / res;
  const X = (a: number) => L.ox + a * step;
  const Y = (b: number) => L.oy + b * step;

  if (back.length > 0) {
    ctx.beginPath();
    for (let n = 0; n < back.length; n += 2) {
      const x = L.ox + ((back[n] as number) + 0.5) * L.pitch;
      const y = L.oy + ((back[n + 1] as number) + 0.5) * L.pitch;
      ctx.moveTo(x + L.pitch * 0.18, y);
      ctx.arc(x, y, L.pitch * 0.18, 0, 2 * Math.PI);
    }
    ctx.fillStyle = botCss(o.palette.ink, MORPH.backdropAlpha);
    ctx.fill();
  }

  for (let t = 0; t < TINT_COUNT; t++) {
    const box = boxes[t] as [number, number, number, number];
    if (box[2] < box[0]) continue;
    const f = fs[t] as Float32Array;
    const c = tints[t] as Rgba;
    const cut: [number, number, number, number] = [box[0], box[1], Math.min(sw - 1, box[2]), Math.min(sh - 1, box[3])];
    const g = ctx.createLinearGradient(0, Y(box[1]), 0, Y(box[3]));
    g.addColorStop(0, botCss(lift(c, MORPH.top)));
    g.addColorStop(0.55, botCss(c));
    g.addColorStop(1, botCss(shade(c, MORPH.bottom)));
    ctx.beginPath();
    contour(ctx, f, sw, MORPH.iso, cut, X, Y);
    ctx.fillStyle = g;
    ctx.fill();
    // The gloss: where the liquid is thickest, a lighter core nudged toward the light.
    const s = MORPH.glossShift * L.pitch;
    ctx.beginPath();
    contour(
      ctx,
      f,
      sw,
      MORPH.gloss,
      cut,
      (a) => X(a) - s,
      (b) => Y(b) - s,
    );
    ctx.fillStyle = botCss(lift(c, 0.55), MORPH.glossAlpha);
    ctx.fill();
  }

  // Eyes, mouth, sparks: the brightest cells as hot beads over the liquid.
  if (details.length > 0) {
    for (let t = 0; t < TINT_COUNT; t++) {
      ctx.beginPath();
      let any = false;
      for (let n = 0; n < details.length; n += 3) {
        if (details[n + 2] !== t) continue;
        any = true;
        const x = L.ox + ((details[n] as number) + 0.5) * L.pitch;
        const y = L.oy + ((details[n + 1] as number) + 0.5) * L.pitch;
        const r = L.pitch * MORPH.detailR;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 2 * Math.PI);
      }
      if (!any) continue;
      ctx.fillStyle = botCss(lift(tints[t] as Rgba, MORPH.detailLift));
      ctx.fill();
    }
  }
}

// --- lowpoly --------------------------------------------------------------------------------

const POLY = {
  /** Vertex jitter (cells) and per-facet normal jitter: the cut of the gem. */
  jitter: 0.42,
  facet: 0.85,
  /** A facet is drawn from this level; under `solid` it is translucent. */
  from: 0.3,
  solid: 0.6,
  ghost: 0.55,
  /** Slope of the level field read as height. */
  relief: 1.4,
  /** Light: direction (x, y, z, toward the viewer) and its slow swing (radians, speed). */
  light: [-0.55, -0.7, 0.62],
  swing: 0.5,
  swingSpeed: 0.7,
  /** Brightness: ambient + diffuse; above 1 it lifts toward white (the glint). */
  ambient: 0.42,
  diffuse: 0.85,
  bands: 8,
  /** Seam cover: a hairline stroke in the facet's colour, CSS px. */
  seam: 0.6,
  backdropAlpha: 0.05,
} as const;

interface Mesh {
  /** Vertex positions in cell units, (colCount + 1) × (rows + 1). */
  vx: Float32Array;
  vy: Float32Array;
  /** Per triangle: normal jitter x, y. */
  nx: Float32Array;
  ny: Float32Array;
}

const meshes = new Map<string, Mesh>();

/** The jittered mesh of a framing and a seed: built once, kept. */
function meshOf(colCount: number, seed: number): Mesh {
  const key = `${colCount}|${seed}`;
  const hit = meshes.get(key);
  if (hit) return hit;
  const w = colCount + 1;
  const n = w * (BOT_ROWS + 1);
  const vx = new Float32Array(n);
  const vy = new Float32Array(n);
  for (let b = 0; b <= BOT_ROWS; b++) {
    for (let a = 0; a < w; a++) {
      const k = b * w + a;
      // The frame's border stays straight: only inner vertices move.
      const inner = a > 0 && a < colCount && b > 0 && b < BOT_ROWS;
      vx[k] = a + (inner ? (hash(a, b, seed * 2 + 1) - 0.5) * POLY.jitter : 0);
      vy[k] = b + (inner ? (hash(a, b, seed * 2 + 2) - 0.5) * POLY.jitter : 0);
    }
  }
  const tris = colCount * BOT_ROWS * 2;
  const nx = new Float32Array(tris);
  const ny = new Float32Array(tris);
  for (let k = 0; k < tris; k++) {
    nx[k] = (hash(k, 11, seed) - 0.5) * POLY.facet;
    ny[k] = (hash(k, 13, seed) - 0.5) * POLY.facet;
  }
  const mesh = { vx, vy, nx, ny };
  meshes.set(key, mesh);
  if (meshes.size > 32) meshes.delete(meshes.keys().next().value as string);
  return mesh;
}

export function drawLowpoly(ctx: BotContext, image: BotImage, o: DrawOptions, L: BotLayout, tints: Rgba[]): void {
  const mesh = meshOf(L.colCount, o.seed ?? 0);
  const w = L.colCount + 1;
  const swing = o.t === undefined ? 0 : POLY.swing * Math.sin(o.t * POLY.swingSpeed);
  const [lx0, ly0, lz] = POLY.light;
  const lx = lx0 * Math.cos(swing) - ly0 * Math.sin(swing);
  const ly = lx0 * Math.sin(swing) + ly0 * Math.cos(swing);
  const ln = Math.hypot(lx, ly, lz);
  const buckets: number[][] = Array.from({ length: TINT_COUNT * POLY.bands * 2 }, () => []);
  const back: number[] = [];
  const s = { v: 0, t: 0 };
  const at = (x: number, y: number) => {
    sampleGrid(image, L.firstCol + x, y, s);
    return s.v;
  };
  const tri = (k: number, p: number, q: number, r: number) => {
    const ax = mesh.vx[p] as number;
    const ay = mesh.vy[p] as number;
    const bx = mesh.vx[q] as number;
    const by = mesh.vy[q] as number;
    const cx = mesh.vx[r] as number;
    const cy = mesh.vy[r] as number;
    const mx = (ax + bx + cx) / 3;
    const my = (ay + by + cy) / 3;
    // Thin strokes must survive: the facet also takes most of its own cell's level.
    const own = levelAt(image, L.firstCol + Math.floor(mx), Math.floor(my));
    sampleGrid(image, L.firstCol + mx, my, s);
    const tint = s.t;
    const v = Math.max(s.v, own * 0.85);
    if (v < POLY.from) {
      if (o.background && k % 3 === 0 && inVignette(L, L.firstCol + Math.floor(mx), Math.floor(my))) {
        back.push(ax, ay, bx, by, cx, cy);
      }
      return;
    }
    const gx = at(mx + 0.5, my) - at(mx - 0.5, my);
    const gy = at(mx, my + 0.5) - at(mx, my - 0.5);
    const nx = -gx * POLY.relief + (mesh.nx[k] as number);
    const ny = -gy * POLY.relief + (mesh.ny[k] as number);
    const lam = Math.max(0, (nx * lx + ny * ly + lz) / (Math.hypot(nx, ny, 1) * ln));
    const bright = POLY.ambient + POLY.diffuse * lam;
    const band = Math.max(0, Math.min(POLY.bands - 1, Math.round(((bright - 0.3) / 1.0) * (POLY.bands - 1))));
    const ghost = v < POLY.solid ? 1 : 0;
    buckets[(tint * POLY.bands + band) * 2 + ghost]?.push(ax, ay, bx, by, cx, cy);
  };
  for (let b = 0; b < BOT_ROWS; b++) {
    for (let a = 0; a < L.colCount; a++) {
      const tl = b * w + a;
      const tr = tl + 1;
      const bl = tl + w;
      const br = bl + 1;
      const k = (b * L.colCount + a) * 2;
      // Diagonals alternate: a diamond lattice rather than stripes.
      if ((a + b) % 2 === 0) {
        tri(k, tl, tr, br);
        tri(k + 1, tl, br, bl);
      } else {
        tri(k, tl, tr, bl);
        tri(k + 1, tr, br, bl);
      }
    }
  }
  const X = (x: number) => L.ox + x * L.pitch;
  const Y = (y: number) => L.oy + y * L.pitch;
  const path = (pts: number[]) => {
    ctx.beginPath();
    for (let n = 0; n < pts.length; n += 6) {
      ctx.moveTo(X(pts[n] as number), Y(pts[n + 1] as number));
      ctx.lineTo(X(pts[n + 2] as number), Y(pts[n + 3] as number));
      ctx.lineTo(X(pts[n + 4] as number), Y(pts[n + 5] as number));
      ctx.closePath();
    }
  };
  if (back.length > 0) {
    path(back);
    ctx.fillStyle = botCss(o.palette.ink, POLY.backdropAlpha);
    ctx.fill();
  }
  ctx.lineJoin = "round";
  ctx.lineWidth = POLY.seam;
  for (let ghost = 1; ghost >= 0; ghost--) {
    for (let t = 0; t < TINT_COUNT; t++) {
      const c = tints[t] as Rgba;
      for (let band = 0; band < POLY.bands; band++) {
        const pts = buckets[(t * POLY.bands + band) * 2 + ghost] ?? [];
        if (pts.length === 0) continue;
        const bright = 0.3 + band / (POLY.bands - 1);
        const color = bright <= 1 ? shade(c, bright) : lift(c, (bright - 1) * 1.6);
        const css = botCss(color, ghost ? POLY.ghost : 1);
        path(pts);
        ctx.fillStyle = css;
        ctx.fill();
        if (!ghost) {
          ctx.strokeStyle = css;
          ctx.stroke();
        }
      }
    }
  }
}
