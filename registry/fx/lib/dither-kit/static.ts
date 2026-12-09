/**
 * Static drawings of the gauge, the logo and the empty-state motif: levels
 * computed (pure), then dots painted on a 2D canvas. Copied from Maestro
 * (`effects/static.ts`).
 */
import { levelColor, type Rgba, rgbaToCss } from "./colors";
import { clamp01, ditherLevel, ditherOn } from "./core";
import { glyphPoints } from "./font";
import { ditherTokens as T } from "./tokens";

/**
 * Levels (0…levels) of every cell of a `cols × rows` gauge, row by row.
 * Without dithering: a filled cell is `levels`, an empty one 0.
 */
export function gaugeLevels(value: number, cols: number, rows: number, dither: boolean): number[] {
  const v = clamp01(value);
  const g = T.gauge;
  const edgeW = Math.max(g.edgeMin, g.edgeCells / Math.max(cols, 1));
  const out: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols;
      if (v <= 0 || u > v + edgeW) {
        out.push(0);
        continue;
      }
      if (!dither) {
        out.push(u <= v ? T.levels : 0);
        continue;
      }
      let cell: number;
      if (u <= v - edgeW) cell = g.bodyValue;
      else {
        // Leading edge: hot, then dithered.
        const k = (v + edgeW - u) / (2 * edgeW);
        cell = k > g.hotThreshold ? g.hotValue : k * g.hotSlope;
      }
      out.push(ditherLevel(cell, c, r, T.levels, 4));
    }
  }
  return out;
}

/** Geometry of a gauge `height` CSS px tall: cell pitch, columns, rows. */
export function gaugeGrid(width: number, height: number): { pitch: number; cols: number; rows: number } {
  const pitch = height <= T.gauge.height ? height / 2 : Math.min(T.gauge.pitchMax, height / 2);
  return {
    pitch,
    cols: Math.max(1, Math.floor(width / pitch)),
    rows: Math.max(1, Math.round(height / pitch)),
  };
}

export interface PaintColors {
  accent: Rgba;
  hot: Rgba;
  muted: Rgba;
  glow: number;
}

function prepare(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
  const dpr = Math.min(window.devicePixelRatio || 1, T.maxDpr);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

function dot(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Gauge: a faint track, then the filled cells, dithered (or solid when dithering is off). */
export function paintGauge(
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
  value: number,
  dither: boolean,
  colors: PaintColors,
): void {
  const ctx = prepare(canvas, w, h);
  if (!ctx) return;
  const { pitch, cols, rows } = gaugeGrid(w, h);
  const levels = gaugeLevels(value, cols, rows, dither);
  ctx.fillStyle = rgbaToCss(colors.muted, T.gauge.trackOpacity);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) dot(ctx, (c + 0.5) * pitch, (r + 0.5) * pitch, pitch * T.gauge.trackDot);
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const level = levels[r * cols + c] ?? 0;
      if (level === 0) continue;
      const f = level / T.levels;
      ctx.fillStyle = rgbaToCss(dither ? levelColor(colors.accent, colors.hot, f) : colors.accent);
      const rad = pitch * T.gauge.dotScale * (dither ? T.dotMin + (1 - T.dotMin) * f : 1);
      dot(ctx, (c + 0.5) * pitch, (r + 0.5) * pitch, rad);
    }
  }
}

/** Size in CSS px of the logo `text` at `pitch`. */
export function logoSize(text: string, pitch: number): { width: number; height: number } {
  const g = glyphPoints(text);
  return { width: g.columns * pitch, height: g.rows * pitch };
}

/**
 * Full or dimmed, for a lit logo dot on row `row`: a vertical gradient against
 * Bayer 4×4 (`v = .28 + .72 * y/(h-1)`). Without dithering: always full.
 */
export function logoDotFull(col: number, row: number, rows: number, dither: boolean): boolean {
  if (!dither) return true;
  const v = T.logo.gradientBase + T.logo.gradientRange * (row / Math.max(rows - 1, 1));
  return ditherOn(v, col, row, 4);
}

export function paintLogo(
  canvas: HTMLCanvasElement,
  text: string,
  pitch: number,
  dither: boolean,
  colors: PaintColors,
): void {
  const g = glyphPoints(text);
  const { width, height } = logoSize(text, pitch);
  const pad = colors.glow > 0 ? pitch * T.logo.glowBlur : 0;
  const ctx = prepare(canvas, width + pad * 2, height + pad * 2);
  if (!ctx) return;
  const r = pitch * T.logo.dotRadius;
  if (pad > 0) {
    ctx.shadowColor = rgbaToCss(colors.accent, colors.glow);
    ctx.shadowBlur = pad * colors.glow * T.logo.glowBlur * pitch;
  }
  for (const [c, row] of g.on) {
    const full = logoDotFull(c, row, g.rows, dither);
    ctx.fillStyle = rgbaToCss(colors.accent, full ? 1 : T.logo.dimOpacity);
    dot(ctx, pad + (c + 0.5) * pitch, pad + (row + 0.5) * pitch, r);
  }
}

/** Value (0…1) of the empty-state motif at (x, y) of an `n × n` grid: a diagonal gradient. */
export function emptyPatternValue(x: number, y: number): number {
  const e = T.emptyState;
  const d = clamp01((e.offset - x + (e.offset - y)) / e.spread + 0.5);
  return e.base + e.range * d;
}

export function paintEmptyPattern(canvas: HTMLCanvasElement, dither: boolean, colors: PaintColors): void {
  const e = T.emptyState;
  const size = e.size * e.scale;
  const ctx = prepare(canvas, size, size);
  if (!ctx) return;
  ctx.fillStyle = rgbaToCss(colors.accent);
  for (let y = 0; y < e.size; y++) {
    for (let x = 0; x < e.size; x++) {
      if (dither && !ditherOn(emptyPatternValue(x, y), x, y, 4)) continue;
      ctx.fillRect(x * e.scale, y * e.scale, e.scale, e.scale);
    }
  }
}
