"use client";

/**
 * Dither — the palette run through Bayer ordered dithering: an artwork (`src`)
 * or a drifting procedural field, in halftone dots, square cells or a lit LED
 * panel. Copied from Myne (`components/visual/dither-canvas.tsx`).
 *
 *   <Dither />                         a layer: fills its `relative` parent,
 *                                      follows `--texture-gain` and the palette
 *   <Dither mode="block" cellSize={3} opacity={0.6} shape="corner" />
 *   <DitherCanvas … />                 the bare canvas, no layer, no fallback
 *
 * Client-only paint, a static CSS dot screen until the first frame (and where
 * canvas is unavailable), paused off-screen and on a hidden tab, one still
 * frame under reduced motion.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { sineField } from "@/registry/fx/lib/fx-core/field";
import { createFrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";

/**
 * 8×8 Bayer (ordered) dither matrix. Values 0…63; divided by 64 in the loop to
 * become the per-cell threshold offset. Ordered dithering — rather than
 * error-diffusion (Floyd–Steinberg) — is the deliberate pick: its threshold map
 * is *fixed*, so a slowly drifting source image produces a stable crosshatch
 * that shimmers instead of the crawling noise error-diffusion would give.
 */
const BAYER_8 = new Uint8Array([
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
]);

type Rgb = readonly [number, number, number];

/**
 * The disc each masked mode punches out of its cell, as [solid, gone] % of the
 * cell — a halftone dot nearly fills it, an LED leaves the gap that makes a
 * panel. `block` is unmasked.
 */
const DISC_RADIUS: Record<"block" | "dot" | "led", readonly [number, number] | undefined> = {
  block: undefined,
  dot: [46, 48],
  led: [34, 37],
};

/** Rec. 709 luma test — decides which end of the ramp the theme is on. */
const isDarkish = (c: Rgb): boolean => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 < 0.5;

/** Resolve any CSS colour string to RGB by painting one pixel (see `readToken`). */
function paint(probe: CanvasRenderingContext2D, value: string, fallback: Rgb): Rgb {
  probe.fillStyle = "#000000";
  probe.fillStyle = value;
  if (probe.fillStyle === "#000000" && value !== "#000000") return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r ?? 0, g ?? 0, b ?? 0];
}

const lerpRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * Resolve a theme token (`--primary`, …) to RGB by *painting* it.
 *
 * The tokens are authored in `oklch()`, and `getComputedStyle().getPropertyValue`
 * hands back that raw string — whose serialization differs per engine, so string
 * parsing is a trap. Canvas `fillStyle` accepts any colour the browser can parse,
 * so filling one pixel and reading it back is the one conversion that cannot
 * drift. The sentinel guards the case where `fillStyle` silently ignores an
 * unparseable value and keeps its previous colour.
 */
function readToken(probe: CanvasRenderingContext2D, styles: CSSStyleDeclaration, token: string, fallback: Rgb): Rgb {
  const raw = styles.getPropertyValue(token).trim();
  if (!raw) return fallback;
  return paint(probe, raw, fallback);
}

/**
 * An LED's brightness per quantised level, unlit → fully lit — the dot-matrix
 * vocabulary's own steps (`DOT_LEVEL_OPACITY` in `dot-matrix.tsx`), so a lit
 * dither field and a dot-matrix chart read as the same panel.
 */
const LED_ALPHA = [0.1, 0.35, 0.55, 0.78, 1] as const;

/** `LED_ALPHA` sampled at `t` ∈ [0, 1], linearly between its steps. */
function ledAlpha(t: number): number {
  const p = Math.max(0, Math.min(1, t)) * (LED_ALPHA.length - 1);
  const lo = Math.floor(p);
  const hi = Math.min(LED_ALPHA.length - 1, lo + 1);
  return LED_ALPHA[lo]! + (LED_ALPHA[hi]! - LED_ALPHA[lo]!) * (p - lo);
}

/**
 * Build the quantisation ramp the dither snaps to, out of live theme tokens so
 * the panel re-tints itself when the user flips light/dark. RGBA per level.
 *
 * `led` is a different ramp, not a different palette: every level is the
 * accent (the brightest warming a little toward the foreground, the way a
 * driven LED blooms) and what steps is the ALPHA, from a barely-there unlit dot
 * to fully lit, on a transparent canvas — so the surface under the slot is the
 * panel's ground, as it is under a real dot-matrix display.
 *
 * Darkest stop is `--background` on purpose: the deepest shadows of the artwork
 * dissolve into the page instead of ending at a visible panel edge.
 *
 * When an `--app-h` is in scope (every palette sets it), that hue replaces
 * `--primary` as the mid stop — so a chat tinted to an agent, or a rail tinted
 * to an app, dithers in that app's colour without the caller passing anything.
 * An explicit `hueOverride` (the `hue` prop) wins over both.
 */
function buildRamp(
  host: HTMLElement,
  levels: number,
  hueOverride?: number,
  led = false,
): Uint8ClampedArray<ArrayBuffer> {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const pctx = probe.getContext("2d", { willReadFrequently: true });
  const styles = getComputedStyle(host);

  let bg: Rgb = [10, 10, 10];
  let accent: Rgb = [214, 122, 45];
  let fg: Rgb = [245, 245, 245];
  if (pctx) {
    bg = readToken(pctx, styles, "--background", bg);
    accent = readToken(pctx, styles, "--primary", accent);
    fg = readToken(pctx, styles, "--foreground", fg);

    // A style's own ink (`--fx-ink`, roles.effects.css) replaces the accent
    // — and the `--app-h` tint — unless the caller pinned a hue.
    const ink = styles.getPropertyValue("--fx-ink").trim();
    const styleInk = hueOverride === undefined && ink !== "" && ink !== "auto";
    if (styleInk) accent = paint(pctx, ink, accent);

    const hue = hueOverride ?? Number.parseFloat(styles.getPropertyValue("--app-h"));
    if (!styleInk && Number.isFinite(hue)) {
      // Myne's `.app-accent-*` lightness/chroma, so the dither and the flat
      // accents around it read as the same colour.
      const dark = isDarkish(bg);
      const l = dark ? 0.78 : 0.56;
      const c = dark ? 0.15 : 0.16;
      accent = paint(pctx, `oklch(${l} ${c} ${hue})`, accent);
    }
  }

  const ramp = new Uint8ClampedArray(levels * 4);
  if (led) {
    for (let i = 0; i < levels; i += 1) {
      const t = i / Math.max(1, levels - 1);
      const c = i === levels - 1 ? lerpRgb(accent, fg, 0.28) : accent;
      ramp[i * 4] = c[0];
      ramp[i * 4 + 1] = c[1];
      ramp[i * 4 + 2] = c[2];
      ramp[i * 4 + 3] = Math.round(ledAlpha(t) * 255);
    }
    return ramp;
  }

  const stops: Rgb[] = [bg, lerpRgb(bg, accent, 0.45), accent, lerpRgb(accent, fg, 0.62)];

  for (let i = 0; i < levels; i += 1) {
    const p = (i / Math.max(1, levels - 1)) * (stops.length - 1);
    const lo = Math.min(stops.length - 1, Math.floor(p));
    const hi = Math.min(stops.length - 1, lo + 1);
    const c = lerpRgb(stops[lo]!, stops[hi]!, p - lo);
    ramp[i * 4] = c[0];
    ramp[i * 4 + 1] = c[1];
    ramp[i * 4 + 2] = c[2];
    ramp[i * 4 + 3] = 255;
  }
  return ramp;
}

export interface DitherCanvasProps {
  /**
   * Artwork to dither. Omitted — or still loading, or failed — the canvas draws
   * an analytic flow field instead, so the panel is never blank and the whole
   * effect works with no asset committed at all.
   */
  readonly src?: string | undefined;
  /** CSS pixels per dither cell. Larger reads chunkier / more retro. */
  readonly cellSize?: number | undefined;
  /** How hard the Bayer matrix perturbs the threshold, 0…1. */
  readonly strength?: number | undefined;
  /** Quantisation steps, 2…6. Two is pure 1-bit; four keeps some form. */
  readonly levels?: number | undefined;
  /**
   * Deliberately low. The dither is a *texture*, not motion — stepping it at
   * film-ish rates reads as digital and costs a fraction of a 60 Hz redraw.
   */
  readonly fps?: number | undefined;
  /**
   * `block` fills each cell (the classic 1-bit look). `dot` draws a halftone
   * disc whose radius follows the quantised level, which reads softer and is
   * what an ambient backdrop wants — a field of squares behind text looks like
   * a glitch, a field of dots looks like paper.
   *
   * `led` is a lit dot-matrix panel (a departure board, a Nothing glyph
   * matrix): round LEDs on a strict pitch, every one of them faintly there
   * when unlit, lit by the field's luminance in the accent alone — on a
   * transparent canvas, so the ground is whatever the slot sits on.
   */
  readonly mode?: "block" | "dot" | "led" | undefined;
  /**
   * Amplitude of the travelling wave, 0…1.
   *
   * At 0 the field only breathes in place. Higher values send a visible swell
   * across it — the dither pattern itself does not move (the Bayer matrix is
   * fixed to the grid), what travels is the *luminance*, so cells cross
   * quantisation boundaries in a band that sweeps the surface.
   */
  readonly wave?: number | undefined;
  /**
   * OKLCH hue the mid stop is built on, overriding `--app-h` and `--primary` —
   * e.g. the hue of the persona the chat is talking to. Changing it re-tints
   * the running canvas in place rather than rebuilding it.
   */
  readonly hue?: number | undefined;
  /** Subtle pointer-driven Bayer wave ripple across the field. Default `false`. */
  readonly interactive?: boolean | undefined;
  /** Radius in CSS pixels of the interactive pointer ripple. Default `120`. */
  readonly waveRadius?: number | undefined;
  /** Called once, after the first frame is on the canvas. */
  readonly onPaint?: (() => void) | undefined;
  readonly className?: string | undefined;
}

/**
 * A full-bleed canvas that runs an image (or a procedural field) through Bayer
 * ordered dithering, tinted to the live theme ramp, drifting slowly.
 *
 * Cost control, in order of how much they save:
 *   - the canvas holds one pixel per cell and the browser scales it up
 *     (`image-rendering: pixelated`), so a 900×1000 panel is ~100 k pixels, not
 *     ~900 k, or 3.6 M on a Retina screen;
 *   - `fps` frames a second, on the page's one shared loop;
 *   - it stops entirely when the tab is hidden or the canvas scrolls out of view;
 *   - `prefers-reduced-motion` renders exactly one frame and never schedules
 *     another (resize and theme flips still repaint).
 */
export function DitherCanvas({
  src,
  cellSize = 3,
  strength = 0.9,
  levels = 4,
  fps = 20,
  mode = "block",
  wave = 0.25,
  hue,
  interactive = false,
  waveRadius = 120,
  onPaint,
  className,
}: DitherCanvasProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const onPaintRef = React.useRef(onPaint);
  onPaintRef.current = onPaint;
  // Read through a ref, not the effect deps: a new hue only swaps the ramp, so
  // switching agents does not tear down the canvas and restart the wave at t=0.
  const hueRef = React.useRef(hue);
  const retintRef = React.useRef<(() => void) | null>(null);
  React.useEffect(() => {
    if (hueRef.current === hue) return;
    hueRef.current = hue;
    retintRef.current?.();
  }, [hue]);

  const cell = Math.max(1, cellSize);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !canvas || !ctx) return;
    const led = mode === "led";
    // A panel needs enough steps to tell unlit from dim from lit.
    const steps = led ? Math.max(4, levels) : levels;
    // Cell space: the threshold of each Bayer cell, in quantisation steps.
    const thresholds = Float32Array.from(BAYER_8, (v) => (v / 64 - 0.5) * strength);

    let cols = 1;
    let rows = 1;
    let lum = new Float32Array(1);
    let out: ImageData | null = null;
    let pixels = new Uint32Array(1);
    let ramp = new Uint32Array(1);
    let image: HTMLImageElement | null = null;
    let sampler: CanvasRenderingContext2D | null = null;
    const radius = Math.max(24, waveRadius);
    const pointer = { x: 0, y: 0, energy: 0, inside: false };

    /** Luminance of the artwork, sampled `cover`-style with drift + breathing zoom. */
    const sampleImage = (img: HTMLImageElement, sample: CanvasRenderingContext2D, t: number) => {
      const zoom = 1.08 + Math.sin(t * 0.00007) * 0.05;
      const scale = Math.max(cols / img.width, rows / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (cols - dw) / 2 + Math.sin(t * 0.00005) * cols * 0.035;
      const dy = (rows - dh) / 2 + Math.cos(t * 0.00004) * rows * 0.035;
      sample.clearRect(0, 0, cols, rows);
      sample.drawImage(img, dx, dy, dw, dh);
      const px = sample.getImageData(0, 0, cols, rows).data;
      for (let i = 0, p = 0; i < lum.length; i += 1, p += 4) {
        // Rec. 709 luma — the perceptual weighting, so a saturated orange in the
        // artwork doesn't quantise to the same step as an equally bright blue.
        lum[i] = (0.2126 * px[p]! + 0.7152 * px[p + 1]! + 0.0722 * px[p + 2]!) / 255;
      }
    };

    /** Adds the pointer's ripple to the luminance, and lets it die away. */
    const addRipple = (t: number) => {
      const rect = host.getBoundingClientRect();
      const px = pointer.x - rect.left;
      const py = pointer.y - rect.top;
      const x0 = Math.max(0, Math.floor((px - radius) / cell));
      const x1 = Math.min(cols, Math.ceil((px + radius) / cell));
      const y0 = Math.max(0, Math.floor((py - radius) / cell));
      const y1 = Math.min(rows, Math.ceil((py + radius) / cell));
      for (let y = y0; y < y1; y += 1)
        for (let x = x0; x < x1; x += 1) {
          const d = Math.hypot((x + 0.5) * cell - px, (y + 0.5) * cell - py);
          if (d >= radius) continue;
          const i = y * cols + x;
          lum[i]! += Math.sin(d * 0.14 - t * 0.011) * Math.exp(-d / (radius * 0.58)) * pointer.energy * 0.3;
        }
      pointer.energy *= pointer.inside ? 0.9 : 0.82;
      if (pointer.energy < 0.005) pointer.energy = 0;
    };

    const draw = (t: number) => {
      if (!out) return;
      if (image && sampler) sampleImage(image, sampler, t);
      else sineField(lum, cols, rows, t, wave, 0.72);
      if (pointer.energy > 0) addRipple(t);

      const top = steps - 1;
      // Global wash and a slanted sweep: they push the frame up and down through
      // the ramp so the banding travels. It is what makes a still image alive.
      const bias = Math.sin(t * 0.00011) * 0.045;
      for (let y = 0, i = 0; y < rows; y += 1) {
        const row = (y & 7) << 3;
        const slant = (y / rows) * 1.1 - t * 0.00018;
        const sweepSin = Math.sin(slant) * 0.045;
        const sweepCos = Math.cos(slant) * 0.045;
        // sin(slant + x · step), advanced by rotation rather than recomputed.
        const step = 2.2 / cols;
        const stepSin = Math.sin(step);
        const stepCos = Math.cos(step);
        let a = sweepSin;
        let b = sweepCos;
        for (let x = 0; x < cols; x += 1, i += 1) {
          // Contrast curve first: the artwork's midtones are where the dither
          // texture lives, so widening them before thresholding is what decides
          // how much crosshatch you actually see.
          const v = ((lum[i]! - 0.5) * 1.22 + 0.5 + bias + a) * top + thresholds[row + (x & 7)]!;
          pixels[i] = ramp[v <= 0 ? 0 : v >= top ? top : Math.round(v)]!;
          const next = a * stepCos + b * stepSin;
          b = b * stepCos - a * stepSin;
          a = next;
        }
      }
      ctx.putImageData(out, 0, 0);
    };

    const loop = createFrameLoop(host, {
      fps,
      resize(width, height) {
        // Whole cells, the last ones cut by the box: the disc mask tiles on the same grid.
        cols = Math.ceil(width / cell);
        rows = Math.ceil(height / cell);
        canvas.width = cols;
        canvas.height = rows;
        canvas.style.width = `${cols * cell}px`;
        canvas.style.height = `${rows * cell}px`;
        if (sampler) {
          sampler.canvas.width = cols;
          sampler.canvas.height = rows;
        }
        lum = new Float32Array(cols * rows);
        out = ctx.createImageData(cols, rows);
        pixels = new Uint32Array(out.data.buffer);
      },
      retint() {
        ramp = new Uint32Array(buildRamp(host, steps, hueRef.current, led).buffer);
      },
      draw,
    });
    retintRef.current = loop.retint;
    onPaintRef.current?.();

    const onPointerMove = (e: PointerEvent) => {
      if (loop.reduced) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
      pointer.energy = 1;
    };
    const onPointerReset = () => {
      pointer.inside = false;
    };
    if (interactive) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerReset);
    }

    let gone = false;
    if (src) {
      const img = new Image();
      img.decoding = "async";
      // Before `src`: a cross-origin image (a TMDB backdrop) loaded without
      // CORS taints the canvas and the dither's getImageData throws. The CDN
      // must answer with Access-Control-Allow-Origin; same-origin is unaffected.
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (gone) return;
        const buffer = document.createElement("canvas");
        buffer.width = cols;
        buffer.height = rows;
        sampler = buffer.getContext("2d", { willReadFrequently: true });
        image = img;
        loop.repaint();
      };
      img.src = src;
    }

    return () => {
      gone = true;
      retintRef.current = null;
      loop.dispose();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerReset);
    };
  }, [src, cell, strength, levels, fps, mode, wave, interactive, waveRadius]);

  /**
   * Dots are a mask, not a draw call.
   *
   * Rendering one disc per cell — `Path2D` + `fill` — is the obvious way and it
   * cost 70ms main-thread tasks at a 5px cell on a full-width surface, because
   * the work is rasterising tens of thousands of circles, not the loop that
   * queues them. The cell grid is already exactly `cellSize`, so tiling a
   * circle-shaped mask over the finished block render punches the same halftone
   * out of it for free. What varies per cell is then the dot's colour rather
   * than its radius, which at this scale and opacity is indistinguishable.
   *
   * Note for callers: the mask keeps only ~a third of each cell, so a `dot`
   * field reads roughly three times fainter than the same `block` field. Opacity
   * has to be raised to match, not carried over (`fx-core/pattern.ts` does it
   * for `<Effect>`).
   *
   * `led` is the same trick with a smaller disc: an LED is ~70% of its pitch
   * across, and the dark gap between two of them is what makes it a panel.
   */
  const disc = DISC_RADIUS[mode];
  const dotMask = disc
    ? `radial-gradient(circle at center, #000 0 ${disc[0]}%, transparent ${disc[1]}% 100%)`
    : undefined;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={cn("relative block h-full w-full overflow-hidden", className)}
      style={
        dotMask
          ? {
              maskImage: dotMask,
              WebkitMaskImage: dotMask,
              maskSize: `${cell}px ${cell}px`,
              WebkitMaskSize: `${cell}px ${cell}px`,
              maskRepeat: "repeat",
              WebkitMaskRepeat: "repeat",
            }
          : undefined
      }
    >
      <canvas ref={canvasRef} className="absolute top-0 left-0 block max-w-none [image-rendering:pixelated]" />
    </div>
  );
}

export interface DitherProps extends Omit<DitherCanvasProps, "className" | "onPaint"> {
  /** Opacity at texture 1 and gain 1. */
  readonly opacity?: number | undefined;
  /** This call site's multiplier on the Texture dial (`--texture-gain`). */
  readonly gain?: number | undefined;
  /** Where inside the box the texture may show. */
  readonly shape?: EffectShape | undefined;
  /** On the layer: position, size, z (`-z-10`, `bottom-auto h-24`). */
  readonly className?: string | undefined;
}

/**
 * The dither as a layer: `DitherCanvas` inside an `FxLayer`, over a static CSS
 * dot screen that stays until the canvas has painted — so the server render,
 * a browser without canvas and the first frame all show a texture.
 */
export function Dither({ opacity = 0.5, gain = 1, shape = "full", className, ...canvas }: DitherProps) {
  const [painted, setPainted] = React.useState(false);
  const cell = Math.max(3, canvas.cellSize ?? 4);
  return (
    <FxLayer opacity={opacity} gain={gain} shape={shape} className={className}>
      {painted ? null : (
        <div
          data-fx-fallback="dither"
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at center, var(--primary) 0 ${canvas.mode === "block" ? 50 : 32}%, transparent ${canvas.mode === "block" ? 50 : 36}%)`,
            backgroundSize: `${cell}px ${cell}px`,
            maskImage: "linear-gradient(160deg, transparent 5%, #000 95%)",
            WebkitMaskImage: "linear-gradient(160deg, transparent 5%, #000 95%)",
          }}
        />
      )}
      <DitherCanvas {...canvas} onPaint={() => setPainted(true)} className="absolute inset-0" />
    </FxLayer>
  );
}
