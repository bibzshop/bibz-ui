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

import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";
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
 *   - one glyph atlas per (ramp, cell, colour), so a frame is `drawImage` per
 *     non-blank cell, never `fillText`;
 *   - throttled to `fps`, stopped on a hidden tab or offscreen;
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
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let reduced = prefersReducedMotion(canvas);
    const atlas = document.createElement("canvas");
    const actx = atlas.getContext("2d");
    if (!actx) return;

    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let raf = 0;
    let last = -Infinity;
    let visible = true;
    let image: HTMLImageElement | null = null;
    let lum = new Float32Array(0);
    const sampler = document.createElement("canvas");
    const sctx = sampler.getContext("2d", { willReadFrequently: true });

    /** Rebuild the atlas: one row of glyphs, darkest → brightest. */
    const paintAtlas = () => {
      const styles = getComputedStyle(canvas);
      const font = styles.getPropertyValue("--type-code").trim() || "monospace";
      const px = Math.round(cellSize * dpr);
      atlas.width = px * ramp.length;
      atlas.height = px;
      actx.clearRect(0, 0, atlas.width, atlas.height);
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
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      cols = Math.max(1, Math.ceil(rect.width / cellSize));
      rows = Math.max(1, Math.ceil(rect.height / cellSize));
      sampler.width = cols;
      sampler.height = rows;
      lum = new Float32Array(cols * rows);
      paintAtlas();
    };

    /** The artwork's luminance, one sample per cell, `cover`-fitted and drifting. */
    const sampleImage = (img: HTMLImageElement, t: number): boolean => {
      if (!sctx) return false;
      const zoom = 1.06 + Math.sin(t * 0.00007) * 0.04;
      const scale = Math.max(cols / img.width, rows / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;
      sctx.clearRect(0, 0, cols, rows);
      sctx.drawImage(
        img,
        (cols - dw) / 2 + Math.sin(t * 0.00005) * cols * 0.03,
        (rows - dh) / 2 + Math.cos(t * 0.00004) * rows * 0.03,
        dw,
        dh,
      );
      let px: Uint8ClampedArray;
      try {
        px = sctx.getImageData(0, 0, cols, rows).data;
      } catch {
        // A cross-origin artwork without CORS taints the sampler: fall back to
        // the field rather than freezing on a blank panel.
        image = null;
        return false;
      }
      for (let i = 0, p = 0; i < lum.length; i += 1, p += 4)
        lum[i] = ((0.2126 * px[p]! + 0.7152 * px[p + 1]! + 0.0722 * px[p + 2]!) / 255 - 0.5) * 1.25 + 0.5;
      return true;
    };

    /** The dither's field: three ridges, plus its swell when `wave` > 0. */
    const sampleField = (t: number) => {
      const base = 1 - wave * 0.55;
      for (let y = 0; y < rows; y += 1) {
        const v = y / rows;
        for (let x = 0; x < cols; x += 1) {
          const u = x / cols;
          const swell = Math.sin(u * 2.4 - t * 0.00042 + Math.sin(v * 2.1) * 0.9) * Math.sin(u * 1.1 + t * 0.00011);
          lum[y * cols + x] =
            0.5 +
            ((Math.sin(u * 3.1 + t * 0.00013) * 0.28 +
              Math.sin(v * 4.3 - t * 0.00009) * 0.24 +
              Math.sin((u + v) * 5.2 + t * 0.00017) * 0.18) *
              base +
              swell * wave * 0.62) *
              0.9;
        }
      }
    };

    const render = (t: number) => {
      if (!(image && sampleImage(image, t))) sampleField(t);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const px = Math.round(cellSize * dpr);
      const top = ramp.length - 1;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const level = Math.max(0, Math.min(top, Math.round(lum[y * cols + x]! * top)));
          if (ramp[level] === " ") continue;
          ctx.drawImage(atlas, level * px, 0, px, px, x * px, y * px, px, px);
        }
      }
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || t - last < 1000 / fps) return;
      last = t;
      render(t);
    };
    const start = () => {
      if (reduced || raf) return;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    render(0);
    start();

    const unwatchMotion = watchReducedMotion(() => {
      reduced = prefersReducedMotion(canvas);
      if (reduced) stop();
      else start();
    });

    const ro = new ResizeObserver(() => {
      resize();
      render(last === -Infinity ? 0 : last);
    });
    ro.observe(canvas);

    const retint = () => {
      paintAtlas();
      render(last === -Infinity ? 0 : last);
    };
    const themeObserver = new MutationObserver(retint);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-palette", "data-skin"],
    });

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      // Off screen the loop is cancelled, not left spinning on an early return.
      if (visible && !document.hidden) start();
      else stop();
    });
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (src) {
      const img = new Image();
      img.decoding = "async";
      // Before `src`, as in `DitherCanvas`: a CORS-less image taints the sampler.
      img.crossOrigin = "anonymous";
      img.src = src;
      img.onload = () => {
        image = img;
        render(last === -Infinity ? 0 : last);
      };
    }

    return () => {
      stop();
      unwatchMotion();
      ro.disconnect();
      themeObserver.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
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
