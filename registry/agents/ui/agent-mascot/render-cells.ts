// The renders that keep the grid's cells: `dither` (1-bit Bayer trame on sub-cells), `pixel`
// (8-bit sprite: square cells, three shades, a dark outline) and `crt` (phosphor dots, bloom,
// scanlines, R/B fringes, flicker). Each reads the same BotImage; colours come from the palette.
import { bayer8, hash } from "@/registry/fx/lib/dither-kit/core";

import type { Rgba } from "./color";
import { BOT_COLS, BOT_ROWS } from "./constants";
import type { BotContext, DrawOptions } from "./draw";
import { T, TINT_COUNT } from "./grid";
import { type BotLayout, blend, inVignette, levelAt, lift, sampleGrid, shade } from "./paint";
import { botCss } from "./palette";
import type { BotImage } from "./raster";

/** Fills every rect of `pts` (x, y, w, h…) as one path. */
function fillRects(ctx: BotContext, pts: number[], css: string): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  for (let n = 0; n < pts.length; n += 4) {
    ctx.rect(pts[n] as number, pts[n + 1] as number, pts[n + 2] as number, pts[n + 3] as number);
  }
  ctx.fillStyle = css;
  ctx.fill();
}

/** Fills every disc of `pts` (x, y…) of radius `r` as one path. */
function fillDiscs(ctx: BotContext, pts: number[], r: number, css: string): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  for (let n = 0; n < pts.length; n += 2) {
    const x = pts[n] as number;
    const y = pts[n + 1] as number;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, 2 * Math.PI);
  }
  ctx.fillStyle = css;
  ctx.fill();
}

const bucketsOf = (n: number): number[][] => Array.from({ length: n }, () => []);

// --- dither ---------------------------------------------------------------------------------

const DITHER = {
  /** Target size of a trame pixel, CSS px: a cell splits into 1…4 sub-cells per side. */
  pixel: 1.3,
  maxSub: 4,
  /** Levels are lifted so strokes stay solid and only glows break into trame. */
  gain: 1.22,
  floor: 0.04,
  /** Threshold jitter (fine shimmer on the trame's edges) and its rate. */
  flicker: 0.14,
  fps: 12,
  /** Faint background trame: share of Bayer cells kept, ink alpha. */
  backdrop: 0.09,
  backdropAlpha: 0.14,
} as const;

const sample = { v: 0, t: 0 };

export function drawDither(ctx: BotContext, image: BotImage, o: DrawOptions, L: BotLayout, tints: Rgba[]): void {
  const sub = Math.max(1, Math.min(DITHER.maxSub, Math.round(L.pitch / DITHER.pixel)));
  const step = L.pitch / sub;
  const live = o.t !== undefined;
  const frame = live ? Math.floor((o.t as number) * DITHER.fps) : 0;
  const buckets = bucketsOf(TINT_COUNT);
  const back: number[] = [];
  const rows = BOT_ROWS * sub;
  const cols = L.colCount * sub;
  for (let py = 0; py < rows; py++) {
    const y = (py + 0.5) / sub;
    for (let px = 0; px < cols; px++) {
      const x = L.firstCol + (px + 0.5) / sub;
      sampleGrid(image, x, y, sample);
      const thr = bayer8(px, py) + (live ? (hash(px, py, frame) - 0.5) * DITHER.flicker : 0);
      const v = (sample.v - DITHER.floor) * DITHER.gain;
      const rx = L.ox + px * step;
      const ry = L.oy + py * step;
      if (v > thr) buckets[sample.t]?.push(rx, ry, step, step);
      else if (o.background && sample.v < DITHER.floor && bayer8(px, py) < DITHER.backdrop) {
        if (inVignette(L, Math.floor(x), Math.floor(y))) back.push(rx, ry, step, step);
      }
    }
  }
  fillRects(ctx, back, botCss(o.palette.ink, DITHER.backdropAlpha));
  for (let t = 0; t < TINT_COUNT; t++) fillRects(ctx, buckets[t] ?? [], botCss(tints[t] as Rgba));
}

// --- pixel ----------------------------------------------------------------------------------

const PIXEL = {
  /** A cell counts from this level; below, it is empty (glows vanish: a clean silhouette). */
  on: 0.3,
  /** Under `mid`: the dark shade; from `bright`: the light one. */
  mid: 0.58,
  bright: 0.97,
  dark: 0.58,
  light: 0.42,
  /** The outline: the deep tint, darkened. */
  outline: 0.42,
  backdropAlpha: 0.07,
} as const;

// Shade slots per tint: dark, base, light.
const SHADES = 3;

/** Cell edges snapped to device pixels: neighbours touch with no seam. */
function edges(origin: number, count: number, pitch: number, dpr: number): Float64Array {
  const out = new Float64Array(count + 1);
  for (let k = 0; k <= count; k++) out[k] = Math.round((origin + k * pitch) * dpr) / dpr;
  return out;
}

/**
 * Empty cells reachable from the frame's border through empty cells: the outside. The outline
 * hugs only these, so the gaps inside the sprite (between eyes, inside a visor) stay open.
 */
function outside(L: BotLayout, on: (i: number, j: number) => boolean): Uint8Array {
  const w = L.colCount;
  const seen = new Uint8Array(w * BOT_ROWS);
  const stack: number[] = [];
  const push = (c: number, j: number) => {
    if (c < 0 || j < 0 || c >= w || j >= BOT_ROWS) return;
    const k = j * w + c;
    if (seen[k] || on(L.firstCol + c, j)) return;
    seen[k] = 1;
    stack.push(c, j);
  };
  for (let c = 0; c < w; c++) {
    push(c, 0);
    push(c, BOT_ROWS - 1);
  }
  for (let j = 0; j < BOT_ROWS; j++) {
    push(0, j);
    push(w - 1, j);
  }
  while (stack.length > 0) {
    const j = stack.pop() as number;
    const c = stack.pop() as number;
    push(c + 1, j);
    push(c - 1, j);
    push(c, j + 1);
    push(c, j - 1);
  }
  return seen;
}

export function drawPixel(ctx: BotContext, image: BotImage, o: DrawOptions, L: BotLayout, tints: Rgba[]): void {
  const dpr = o.dpr ?? 1;
  const xs = edges(L.ox, L.colCount, L.pitch, dpr);
  const ys = edges(L.oy, BOT_ROWS, L.pitch, dpr);
  const buckets = bucketsOf(TINT_COUNT * SHADES);
  const outline: number[] = [];
  const back: number[] = [];
  const on = (i: number, j: number) => levelAt(image, i, j) >= PIXEL.on;
  const out = outside(L, on);
  const near = (i: number, j: number) => {
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (on(i + di, j + dj)) return true;
    return false;
  };
  for (let j = 0; j < BOT_ROWS; j++) {
    const y = ys[j] as number;
    const h = (ys[j + 1] as number) - y;
    for (let c = 0; c < L.colCount; c++) {
      const i = L.firstCol + c;
      const x = xs[c] as number;
      const w = (xs[c + 1] as number) - x;
      const v = levelAt(image, i, j);
      if (v >= PIXEL.on) {
        const t = image.grid.tint[j * BOT_COLS + i] ?? 0;
        // Light from the top left: a lit rim where the sprite meets the void above or left.
        const rim = !on(i, j - 1) || !on(i - 1, j);
        const s = v < PIXEL.mid ? 0 : v >= PIXEL.bright || rim ? 2 : 1;
        buckets[t * SHADES + s]?.push(x, y, w, h);
      } else if (out[j * L.colCount + c] && near(i, j)) {
        outline.push(x, y, w, h);
      } else if (o.background && (i + j) % 2 === 0 && inVignette(L, i, j)) {
        back.push(x, y, w, h);
      }
    }
  }
  fillRects(ctx, back, botCss(o.palette.ink, PIXEL.backdropAlpha));
  fillRects(ctx, outline, botCss(shade(tints[T.DEEP] as Rgba, PIXEL.outline)));
  for (let t = 0; t < TINT_COUNT; t++) {
    const c = tints[t] as Rgba;
    fillRects(ctx, buckets[t * SHADES] ?? [], botCss(shade(c, PIXEL.dark)));
    fillRects(ctx, buckets[t * SHADES + 1] ?? [], botCss(c));
    fillRects(ctx, buckets[t * SHADES + 2] ?? [], botCss(lift(c, PIXEL.light)));
  }
}

// --- crt ------------------------------------------------------------------------------------

const CRT = {
  /** Phosphor radius (× pitch) from level 0 to 1, and the lit core. */
  rMin: 0.2,
  rMax: 0.44,
  core: 0.2,
  coreLift: 0.6,
  /** Two bloom halos: radius × pitch, alpha. */
  bloom: [
    [1.35, 0.05],
    [0.78, 0.11],
  ],
  /** R/B fringe: offset × pitch (min 0.6 px), alpha. */
  fringe: 0.24,
  fringeMin: 0.6,
  fringeAlpha: 0.5,
  /** Scanlines: a gap between rows, as a share of the pitch, and how much it erases. */
  scan: 0.3,
  scanAlpha: 0.55,
  /** The bright refresh band rolling down: period (s), height (share of height), alpha. */
  roll: 3.2,
  rollHeight: 0.22,
  rollAlpha: 0.12,
  /** Brightness flicker, its rate, and how often a line jolts sideways. */
  flicker: 0.1,
  fps: 24,
  jolt: 0.03,
  from: 0.3,
  offAlpha: 0.07,
} as const;

const BANDS = 4;

export function drawCrt(ctx: BotContext, image: BotImage, o: DrawOptions, L: BotLayout, tints: Rgba[]): void {
  const live = o.t !== undefined;
  const time = o.t ?? 0;
  const frame = Math.floor(time * CRT.fps);
  const p = L.pitch;
  // One frame in a few dozen, the picture jumps by a fringe's width: the tube is old.
  const jolt = live && hash(frame, 7, 3) < CRT.jolt ? p * CRT.fringe * 2 : 0;
  const dots = bucketsOf(TINT_COUNT * BANDS);
  const lit = bucketsOf(TINT_COUNT);
  const off: number[] = [];
  for (let j = 0; j < BOT_ROWS; j++) {
    const y = L.oy + (j + 0.5) * p;
    for (let c = 0; c < L.colCount; c++) {
      const i = L.firstCol + c;
      const x = L.ox + (c + 0.5) * p + jolt;
      const v = levelAt(image, i, j);
      if (v >= CRT.from) {
        const t = image.grid.tint[j * BOT_COLS + i] ?? 0;
        const band = Math.min(BANDS - 1, Math.floor(((v - CRT.from) / (1 - CRT.from)) * BANDS));
        dots[t * BANDS + band]?.push(x, y);
        if (v >= 0.86) lit[t]?.push(x, y);
      } else if (o.background && inVignette(L, i, j)) {
        off.push(x, y);
      }
    }
  }
  ctx.globalAlpha = live ? 1 - CRT.flicker * hash(frame, 1, 9) : 1;
  fillDiscs(ctx, off, p * CRT.rMin, botCss(o.palette.ink, CRT.offAlpha));
  // Bloom, then the R and B guns slightly off target, then the phosphor itself.
  for (let t = 0; t < TINT_COUNT; t++) {
    const pts = lit[t] ?? [];
    if (pts.length === 0) continue;
    const c = tints[t] as Rgba;
    for (const [r, a] of CRT.bloom) fillDiscs(ctx, pts, p * r, botCss(c, a));
  }
  const dx = Math.max(CRT.fringeMin, p * CRT.fringe);
  const shifted = (pts: number[], by: number) => pts.map((v, n) => (n % 2 === 0 ? v + by : v));
  for (let t = 0; t < TINT_COUNT; t++) {
    const pts = lit[t] ?? [];
    if (pts.length === 0) continue;
    const c = tints[t] as Rgba;
    fillDiscs(ctx, shifted(pts, -dx), p * CRT.rMax, botCss([c[0], 0, 0, 1], CRT.fringeAlpha));
    fillDiscs(ctx, shifted(pts, dx), p * CRT.rMax, botCss([0, 0, c[2], 1], CRT.fringeAlpha));
  }
  for (let t = 0; t < TINT_COUNT; t++) {
    const c = tints[t] as Rgba;
    for (let b = 0; b < BANDS; b++) {
      const k = (b + 1) / BANDS;
      fillDiscs(ctx, dots[t * BANDS + b] ?? [], p * (CRT.rMin + (CRT.rMax - CRT.rMin) * k), botCss(c, 0.35 + 0.65 * k));
    }
    fillDiscs(ctx, lit[t] ?? [], p * CRT.core, botCss(lift(c, CRT.coreLift)));
  }
  // Scanlines erase a thin band between rows; the refresh band brightens what is lit.
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "destination-out";
  const gap: number[] = [];
  for (let j = 0; j <= BOT_ROWS; j++) gap.push(0, L.oy + j * p - (p * CRT.scan) / 2, o.width, p * CRT.scan);
  fillRects(ctx, gap, botCss(o.palette.ink, CRT.scanAlpha));
  if (live) {
    ctx.globalCompositeOperation = "source-atop";
    const k = (time / CRT.roll) % 1;
    const band = o.height * CRT.rollHeight;
    fillRects(
      ctx,
      [0, -band + k * (o.height + band), o.width, band],
      botCss(blend(tints[T.HOT] as Rgba, o.palette.ink, 0.5), CRT.rollAlpha),
    );
  }
  ctx.globalCompositeOperation = "source-over";
}
