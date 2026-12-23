"use client";

/**
 * Ascii — a text-mode field: glyphs from a ramp, picked by the luminance of a
 * drifting procedural field or of an artwork, in the accent. Copied from
 * Myne's ascii engine (`components/effects/engines/ascii.tsx`).
 *
 *   <Ascii />                                  a layer that fills its parent
 *   <Ascii ramp=" .:-=+*#" cellSize={14} src="/poster.jpg" opacity={0.5} />
 *   <AsciiCanvas … />                          the bare canvas
 *
 * Client-only paint, paused off-screen and on a hidden tab, one still frame
 * under reduced motion; nothing is drawn where canvas is unavailable.
 */
import * as React from "react";

import { sineField } from "@/registry/fx/lib/fx-core/field";
import { createFrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";

const DEFAULT_RAMP = " .:-=+*#%@";

export interface AsciiCanvasProps {
  /** CSS pixels per character cell (6 minimum). */
  readonly cellSize?: number | undefined;
  /** Darkest → brightest. A leading space keeps the low end empty. */
  readonly ramp?: string | undefined;
  readonly fps?: number | undefined;
  /** Artwork whose luminance picks the glyphs; omitted, the analytic field. */
  readonly src?: string | undefined;
  /** Travelling swell, 0…1 — the dither's `wave`, so both move alike. */
  readonly wave?: number | undefined;
  /** OKLCH hue to paint in; omitted, `--fx-ink` or the accent. */
  readonly hue?: number | undefined;
  readonly className?: string | undefined;
}

/**
 * The same slow interference of sine ridges `DitherCanvas` dithers — swell
 * included (`wave`) — or the luminance of an artwork (`src`), quantised to a
 * ramp of characters instead of to colours. It is also the `ascii` TRAME of a
 * `dither` slot (`fx-core/pattern.ts`), which is why it takes the dither's
 * `src` and `wave`.
 *
 * Cost control mirrors the dither:
 *   - one glyph atlas per (ramp, cell, colour), so a glyph is a `drawImage`,
 *     never `fillText`, and only the cells whose glyph changed are redrawn;
 *   - `fps` frames a second, stopped on a hidden tab or offscreen;
 *   - reduced motion paints exactly one frame.
 * The canvas is transparent: only the glyphs paint, in the accent (or the
 * persona's hue), so the surface under the slot stays the ground.
 */
export function AsciiCanvas({
  cellSize: cell,
  ramp: glyphs,
  fps = 8,
  src,
  wave: swell,
  hue,
  className,
}: AsciiCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const cellSize = Math.max(6, cell ?? 12);
  const ramp = glyphs || DEFAULT_RAMP;
  const wave = Math.max(0, Math.min(1, swell ?? 0));

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const atlas = document.createElement("canvas");
    const actx = atlas.getContext("2d");
    if (!canvas || !ctx || !actx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.round(cellSize * dpr);
    const top = ramp.length - 1;
    let cols = 1;
    let rows = 1;
    let lum = new Float32Array(1);
    /** The glyph drawn in each cell, -1 when the canvas is blank. */
    let drawn = new Int16Array(1);
    let image: HTMLImageElement | null = null;
    let sampler: CanvasRenderingContext2D | null = null;

    /** The atlas: one row of glyphs, darkest → brightest. */
    const paintAtlas = () => {
      const styles = getComputedStyle(canvas);
      const font = styles.getPropertyValue("--type-code").trim() || "monospace";
      atlas.width = px * ramp.length;
      atlas.height = px;
      actx.font = `${Math.round(px * 0.92)}px ${font}`;
      actx.textAlign = "center";
      actx.textBaseline = "middle";
      actx.fillStyle = "#d67a2d";
      // The canvas parses any CSS colour, oklch included; an unparseable one
      // leaves the fallback above in place.
      const styleInk = styles.getPropertyValue("--fx-ink").trim();
      const ink =
        hue !== undefined
          ? `oklch(0.66 0.16 ${hue})`
          : styleInk !== "" && styleInk !== "auto"
            ? styleInk
            : styles.getPropertyValue("--primary").trim();
      if (ink) actx.fillStyle = ink;
      for (let i = 0; i < ramp.length; i += 1) actx.fillText(ramp[i] ?? " ", i * px + px / 2, px / 2 + px * 0.04);
      drawn.fill(-1);
    };

    /** The artwork's luminance, one sample per cell, `cover`-fitted and drifting. */
    const sampleImage = (img: HTMLImageElement, sample: CanvasRenderingContext2D, t: number): boolean => {
      const zoom = 1.06 + Math.sin(t * 0.00007) * 0.04;
      const scale = Math.max(cols / img.width, rows / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;
      sample.clearRect(0, 0, cols, rows);
      sample.drawImage(
        img,
        (cols - dw) / 2 + Math.sin(t * 0.00005) * cols * 0.03,
        (rows - dh) / 2 + Math.cos(t * 0.00004) * rows * 0.03,
        dw,
        dh,
      );
      let data: Uint8ClampedArray;
      try {
        data = sample.getImageData(0, 0, cols, rows).data;
      } catch {
        // A cross-origin artwork without CORS taints the sampler: fall back to
        // the field rather than freezing on a blank panel.
        image = null;
        return false;
      }
      for (let i = 0, p = 0; i < lum.length; i += 1, p += 4)
        lum[i] = ((0.2126 * data[p]! + 0.7152 * data[p + 1]! + 0.0722 * data[p + 2]!) / 255 - 0.5) * 1.25 + 0.5;
      return true;
    };

    const loop = createFrameLoop(canvas, {
      fps,
      resize(width, height) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        cols = Math.ceil(width / cellSize);
        rows = Math.ceil(height / cellSize);
        if (sampler) {
          sampler.canvas.width = cols;
          sampler.canvas.height = rows;
        }
        lum = new Float32Array(cols * rows);
        drawn = new Int16Array(cols * rows).fill(-1);
      },
      retint: paintAtlas,
      draw(t) {
        if (!(image && sampler && sampleImage(image, sampler, t))) sineField(lum, cols, rows, t, wave, 0.9);
        for (let y = 0, i = 0; y < rows; y += 1) {
          for (let x = 0; x < cols; x += 1, i += 1) {
            const level = Math.max(0, Math.min(top, Math.round(lum[i]! * top)));
            if (level === drawn[i]) continue;
            drawn[i] = level;
            ctx.clearRect(x * px, y * px, px, px);
            if (ramp[level] !== " ") ctx.drawImage(atlas, level * px, 0, px, px, x * px, y * px, px, px);
          }
        }
      },
    });

    let gone = false;
    // The code font may land after the first frame: the atlas is drawn again in it.
    if (document.fonts?.status === "loading")
      void document.fonts.ready.then(() => {
        if (!gone) loop.retint();
      });
    if (src) {
      const img = new Image();
      img.decoding = "async";
      // Before `src`, as in `DitherCanvas`: a CORS-less image taints the sampler.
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
      loop.dispose();
    };
  }, [cellSize, ramp, fps, hue, src, wave]);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable.
    <canvas ref={canvasRef} aria-hidden="true" data-fx-fill="ascii" className={className ?? "block h-full w-full"} />
  );
}

export interface AsciiProps extends Omit<AsciiCanvasProps, "className"> {
  /** Opacity at texture 1 and gain 1. */
  readonly opacity?: number | undefined;
  /** This call site's multiplier on the Texture dial (`--texture-gain`). */
  readonly gain?: number | undefined;
  readonly shape?: EffectShape | undefined;
  /** On the layer: position, size, z. */
  readonly className?: string | undefined;
}

/** The ascii field as a layer that follows `--texture-gain`. */
export function Ascii({ opacity = 0.6, gain = 1, shape = "full", className, ...canvas }: AsciiProps) {
  return (
    <FxLayer opacity={opacity} gain={gain} shape={shape} className={className}>
      <AsciiCanvas {...canvas} />
    </FxLayer>
  );
}
