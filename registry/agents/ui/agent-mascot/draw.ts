// Draws a frame on a 2D canvas. `dots` (the original): round, square or diamond dots, three
// intensity regimes (full, dimmed strokes, Bayer dithering). The other renders live in
// `render-cells.ts` (dither, pixel, crt) and `render-shapes.ts` (morph, lowpoly).
// Dots copied from Maestro (packages/ui/src/bot/draw.ts), Leo's own code.
import { BOT_COLS, BOT_ROWS, DOT } from "./constants";
import { T, TINT_COUNT, threshold } from "./grid";
import { botLayout, frameTints } from "./paint";
import { type BotPalette, botCss, botTintColor } from "./palette";
import { type BotImage, framingBox } from "./raster";
import { drawCrt, drawDither, drawPixel } from "./render-cells";
import { drawLowpoly, drawMorph } from "./render-shapes";
import type { BotRender } from "./render-style";

export type BotDotShape = "round" | "square" | "diamond";

/** What drawing needs from the 2D context (a fake is enough in tests). */
export type BotContext = Pick<
  CanvasRenderingContext2D,
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "arc"
  | "rect"
  | "closePath"
  | "fill"
  | "clearRect"
  | "fillStyle"
  | "stroke"
  | "strokeStyle"
  | "lineWidth"
  | "lineJoin"
  | "globalAlpha"
  | "globalCompositeOperation"
  | "createLinearGradient"
>;

export interface DrawOptions {
  /** Canvas size in CSS px. */
  width: number;
  height: number;
  palette: BotPalette;
  shape?: BotDotShape;
  /** Faint unlit dots, in a soft vignette around the mascot. */
  background?: boolean;
  /** During a dissolve between two moods: the in-between tint shift. */
  shift?: { warn: number; alarm: number };
  /** How the grid is painted (default `dots`). */
  render?: BotRender;
  /** Clock in seconds for the render's own life (flicker, ripple, glint); absent: a still frame. */
  t?: number;
  /** Seeds the render's fixed randomness (the low-poly mesh). */
  seed?: number;
  /** Canvas pixels per CSS px: crisp edges for `pixel`. */
  dpr?: number;
}

/** Draws the frame: clears the canvas first, the background stays transparent. */
export function drawBotImage(ctx: BotContext, image: BotImage, o: DrawOptions): void {
  ctx.clearRect(0, 0, o.width, o.height);
  const render = o.render ?? "dots";
  if (render === "dots") {
    drawDots(ctx, image, o);
    return;
  }
  RENDERERS[render](ctx, image, o, botLayout(image.framing, o.width, o.height), frameTints(image, o));
}

const RENDERERS = {
  dither: drawDither,
  pixel: drawPixel,
  crt: drawCrt,
  morph: drawMorph,
  lowpoly: drawLowpoly,
} as const satisfies Record<Exclude<BotRender, "dots">, unknown>;

// Dot intensity classes: bloom, dithered, three bands, full.
const CLASS_BLOOM = 0;
const CLASS_LOW = 1;
const CLASS_MID = 2; // 2, 3, 4
const CLASS_LIT = 5;
const CLASS_COUNT = 6;

function addDot(ctx: BotContext, shape: BotDotShape, x: number, y: number, rad: number): void {
  if (shape === "round") {
    ctx.moveTo(x + rad, y);
    ctx.arc(x, y, rad, 0, 2 * Math.PI);
  } else if (shape === "square") {
    const h = rad * DOT.squareHalf;
    ctx.rect(x - h, y - h, h * 2, h * 2);
  } else {
    const h = rad * DOT.diamondHalf;
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + h, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - h, y);
    ctx.closePath();
  }
}

function drawDots(ctx: BotContext, image: BotImage, o: DrawOptions): void {
  const shape = o.shape ?? "round";
  const { firstCol, colCount } = framingBox(image.framing);
  const grid = image.grid;
  const pitch = Math.min(o.width / colCount, o.height / BOT_ROWS);
  const ox = (o.width - pitch * colCount) / 2;
  const oy = (o.height - pitch * BOT_ROWS) / 2;
  const small = pitch < DOT.smallPitch;
  // At small sizes, slightly bigger dots stay readable.
  const litR = pitch * (small ? DOT.litRadiusSmall : DOT.litRadius);
  const glowR = pitch * (small ? DOT.glowRadiusSmall : DOT.glowRadius);
  const offR = pitch * DOT.offRadius;
  const bloomR = pitch * DOT.bloomRadius;
  const shift = o.shift ?? { warn: image.warn, alarm: image.alarm };

  // Cells bucketed by tint and class: one path per bucket.
  const buckets: number[][] = Array.from({ length: TINT_COUNT * CLASS_COUNT }, () => []);
  const off: number[] = [];
  const cxm = firstCol + (colCount - 1) / 2;
  const cym = (BOT_ROWS - 1) / 2;
  for (let j = 0; j < BOT_ROWS; j++) {
    const y = oy + (j + 0.5) * pitch;
    for (let i = firstCol; i < firstCol + colCount; i++) {
      const k = j * BOT_COLS + i;
      const x = ox + (i - firstCol + 0.5) * pitch;
      const v = grid.level[k] ?? 0;
      const t = grid.tint[k] ?? 0;
      const at = (cls: number) => buckets[t * CLASS_COUNT + cls]?.push(x, y);
      if (v >= DOT.full) {
        at(CLASS_LIT);
        if (pitch >= DOT.bloomFrom) at(CLASS_BLOOM);
      } else if (v >= DOT.midFrom) {
        at(CLASS_MID + (v < (DOT.midBands[0] ?? 0.6) ? 0 : v < (DOT.midBands[1] ?? 0.75) ? 1 : 2));
      } else if (v * DOT.lowGain > threshold(i, j)) {
        at(CLASS_LOW);
      } else if (o.background) {
        const dx = (i - cxm) / (colCount * DOT.vignetteWidth);
        const dy = (j - cym) / (BOT_ROWS * DOT.vignetteHeight);
        if (dx * dx + dy * dy < DOT.vignetteLimit) off.push(x, y);
      }
    }
  }

  const fill = (pts: number[], rad: number, css: string, round = shape): void => {
    if (pts.length === 0) return;
    ctx.beginPath();
    for (let n = 0; n < pts.length; n += 2) addDot(ctx, round, pts[n] as number, pts[n + 1] as number, rad);
    ctx.fillStyle = css;
    ctx.fill();
  };

  fill(off, offR, botCss(o.palette.ink, DOT.alphaOff), "round");
  for (let t = 0; t < TINT_COUNT; t++) {
    const c = botTintColor(o.palette, t, shift.warn, shift.alarm);
    const at = (cls: number) => buckets[t * CLASS_COUNT + cls] ?? [];
    fill(at(CLASS_BLOOM), bloomR, botCss(c, DOT.alphaBloom), "round");
    fill(at(CLASS_LOW), glowR, botCss(c, small ? DOT.alphaLowSmall : t === T.SMOKE ? DOT.alphaLowSmoke : DOT.alphaLow));
    for (let b = 0; b < 3; b++)
      fill(at(CLASS_MID + b), glowR, botCss(c, (small ? DOT.alphaMidSmall : DOT.alphaMid)[b] ?? 1));
    fill(at(CLASS_LIT), litR, botCss(c));
  }
}
