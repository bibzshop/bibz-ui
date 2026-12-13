"use client";

/**
 * DitherImage — renders any image (`src`: URL, data URI, or inline SVG data URI)
 * through genuine 8×8 Bayer ordered dithering on an HTML5 `<canvas>` tinted to
 * the live Bibz theme tokens (`--primary`, `--foreground`, `--background`, `--card`).
 *
 *   <DitherImage src={artwork} alt="Alpine ridges" />
 *   <DitherImage src={artwork} alt="Poster" tone="color" mode="block" cellSize={4} />
 *   <DitherImage src={artwork} alt="Portrait" revealOnHover />
 *
 * Automatically adapts when wrapped inside an `<EffectSurface>`: activates Bayer
 * dithering under `effect="dither"` (unless `active={false}` is explicitly passed),
 * and adapts its framing for `glass`, `afterglow`, `shimmer`, `grainient`, `dot`,
 * and `ascii`. Always preserves the underlying `<img>` with a CSS halftone fallback
 * when canvas or cross-origin pixel access is unavailable.
 */
import * as React from "react";

import { cn, effectClass } from "@/registry/core/lib/utils";
import { parseCssColor } from "@/registry/fx/lib/dither-kit/colors";
import { BAYER8, clamp01 } from "@/registry/fx/lib/dither-kit/core";
import { watchTheme } from "@/registry/fx/lib/dither-kit/theme-watch";
import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";
import { useComponentEffect, useInsideEffectSurface } from "@/registry/fx/ui/effect-surface";

export type DitherImageMode = "dot" | "block" | "led";
export type DitherImageTone = "primary" | "foreground" | "duotone" | "color";

type Rgb255 = readonly [number, number, number];

const FALLBACK_BG: Rgb255 = [14, 14, 16];
const FALLBACK_CARD: Rgb255 = [24, 24, 28];
const FALLBACK_FG: Rgb255 = [242, 242, 245];
const FALLBACK_PRIMARY: Rgb255 = [214, 122, 45];

const DISC_RADIUS: Record<DitherImageMode, readonly [number, number] | undefined> = {
  block: undefined,
  dot: [46, 49],
  led: [34, 38],
};

const LED_ALPHA = [0.12, 0.36, 0.58, 0.8, 1] as const;

function ledAlpha(t: number): number {
  const p = clamp01(t) * (LED_ALPHA.length - 1);
  const lo = Math.floor(p);
  const hi = Math.min(LED_ALPHA.length - 1, lo + 1);
  return LED_ALPHA[lo]! + (LED_ALPHA[hi]! - LED_ALPHA[lo]!) * (p - lo);
}

function luma255(c: Rgb255): number {
  return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
}

function lerpRgb(a: Rgb255, b: Rgb255, t: number): Rgb255 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function readTokenRgb(styles: CSSStyleDeclaration, token: string, fallback: Rgb255): Rgb255 {
  const rgba = parseCssColor(styles.getPropertyValue(token));
  if (!rgba) return fallback;
  return [Math.round(rgba[0] * 255), Math.round(rgba[1] * 255), Math.round(rgba[2] * 255)];
}

function buildToneRamp(
  host: HTMLElement,
  tone: Exclude<DitherImageTone, "color">,
  levels: number,
  led: boolean,
): Uint8ClampedArray {
  const styles = getComputedStyle(host);
  const bg = readTokenRgb(styles, "--background", FALLBACK_BG);
  const card = readTokenRgb(styles, "--card", FALLBACK_CARD);
  const fg = readTokenRgb(styles, "--foreground", FALLBACK_FG);
  const primary = readTokenRgb(styles, "--primary", FALLBACK_PRIMARY);
  const dark = luma255(bg) < 0.5;

  const ramp = new Uint8ClampedArray(levels * 4);

  if (led) {
    for (let i = 0; i < levels; i += 1) {
      const t = i / Math.max(1, levels - 1);
      let c: Rgb255;
      if (tone === "foreground") {
        c = fg;
      } else if (tone === "duotone") {
        c = i === levels - 1 ? lerpRgb(primary, dark ? fg : card, 0.36) : primary;
      } else {
        c = i === levels - 1 ? lerpRgb(primary, fg, 0.22) : primary;
      }
      ramp[i * 4] = Math.round(c[0]);
      ramp[i * 4 + 1] = Math.round(c[1]);
      ramp[i * 4 + 2] = Math.round(c[2]);
      ramp[i * 4 + 3] = Math.round(ledAlpha(t) * 255);
    }
    return ramp;
  }

  let stops: Rgb255[];
  if (tone === "foreground") {
    stops = dark ? [bg, fg] : [fg, bg];
  } else if (tone === "primary") {
    stops = dark
      ? [bg, lerpRgb(bg, primary, 0.5), primary, lerpRgb(primary, fg, 0.18)]
      : [lerpRgb(primary, fg, 0.22), primary, lerpRgb(primary, bg, 0.48), bg];
  } else {
    // duotone: shadows → ink, midtones → primary, highlights → card (light) / foreground (dark)
    stops = dark
      ? [bg, lerpRgb(bg, primary, 0.45), primary, lerpRgb(primary, fg, 0.65)]
      : [fg, lerpRgb(fg, primary, 0.5), primary, lerpRgb(primary, card, 0.58), card];
  }

  for (let i = 0; i < levels; i += 1) {
    const p = (i / Math.max(1, levels - 1)) * (stops.length - 1);
    const lo = Math.min(stops.length - 1, Math.floor(p));
    const hi = Math.min(stops.length - 1, lo + 1);
    const c = lerpRgb(stops[lo]!, stops[hi]!, p - lo);
    ramp[i * 4] = Math.round(c[0]);
    ramp[i * 4 + 1] = Math.round(c[1]);
    ramp[i * 4 + 2] = Math.round(c[2]);
    ramp[i * 4 + 3] = 255;
  }

  return ramp;
}

export interface DitherImageProps extends React.ComponentPropsWithoutRef<"div"> {
  /** Image URL, data URI, or inline SVG data URI to render through Bayer dithering. */
  readonly src: string;
  /** Accessible alternative text for the underlying `<img>`. */
  readonly alt: string;
  /**
   * Toggle Bayer dithering on or off. Defaults to `true` standalone; when nested
   * inside an `<EffectSurface>`, automatically activates when `effect="dither"`
   * (or `"dot"`) unless `active={false}` is explicitly passed.
   */
  readonly active?: boolean | undefined;
  /** Cell geometry: halftone `"dot"`, square `"block"`, or lit `"led"` panel. Default `"dot"`. */
  readonly mode?: DitherImageMode | undefined;
  /** Colour mapping strategy using live theme tokens or per-channel RGB Bayer. Default `"duotone"`. */
  readonly tone?: DitherImageTone | undefined;
  /** CSS pixels per dither cell. Larger values read chunkier. Default `4`. */
  readonly cellSize?: number | undefined;
  /** Contrast multiplier applied before Bayer thresholding. Default `1.15`. */
  readonly contrast?: number | undefined;
  /** Number of quantisation levels (2–8). Default `4`. */
  readonly levels?: number | undefined;
  /** When `true`, hovering reveals the crisp original image inside a cursor-following radial spotlight. Default `false`. */
  readonly revealOnHover?: boolean | undefined;
  /** Optional CSS `aspect-ratio` (e.g. `"16/10"`, `"4/3"`, `"1/1"`). */
  readonly aspectRatio?: string | undefined;
}

export function DitherImage({
  src,
  alt,
  active,
  mode,
  tone = "duotone",
  cellSize = 4,
  contrast = 1.15,
  levels = 4,
  revealOnHover = false,
  aspectRatio,
  className,
  style,
  children,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  ...props
}: DitherImageProps) {
  const parentFx = useComponentEffect();
  const insideSurface = useInsideEffectSurface();

  const effectiveActive =
    active !== undefined ? active : parentFx.effect === "dither" || parentFx.effect === "dot" ? true : !insideSurface;

  const effectiveMode: DitherImageMode = mode ?? "dot";
  const cell = Math.max(2, Math.round(cellSize));
  const steps = Math.max(2, Math.min(8, Math.round(effectiveMode === "led" ? Math.max(4, levels) : levels)));
  const safeContrast = Number.isFinite(contrast) ? Math.max(0.25, Math.min(3, contrast)) : 1.15;

  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [painted, setPainted] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const el = hostRef.current;
    const sync = () => setReducedMotion(prefersReducedMotion(el));
    sync();
    return watchReducedMotion(sync);
  }, []);

  React.useEffect(() => {
    if (!effectiveActive) return;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const led = effectiveMode === "led";
    const ctx = canvas.getContext("2d", { alpha: led });
    if (!ctx) {
      setPainted(false);
      return;
    }

    const buf = document.createElement("canvas");
    const bctx = buf.getContext("2d", { willReadFrequently: true });
    if (!bctx) {
      setPainted(false);
      return;
    }

    let cancelled = false;
    let loadedImg: HTMLImageElement | null = null;

    const paintImage = () => {
      if (cancelled || !loadedImg) return;
      const rect = host.getBoundingClientRect();
      const natW = loadedImg.naturalWidth || loadedImg.width || 320;
      const natH = loadedImg.naturalHeight || loadedImg.height || 200;
      const w = Math.max(1, Math.round(rect.width > 1 ? rect.width : natW));
      const h = Math.max(1, Math.round(rect.height > 1 ? rect.height : natH));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.round(w / cell));
      const ch = Math.max(1, Math.round(h / cell));

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      buf.width = cw;
      buf.height = ch;

      // Exact object-cover projection into the low-res Bayer cell buffer.
      const scale = Math.max(cw / natW, ch / natH);
      const dw = natW * scale;
      const dh = natH * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;

      try {
        bctx.clearRect(0, 0, cw, ch);
        bctx.drawImage(loadedImg, dx, dy, dw, dh);
        const srcData = bctx.getImageData(0, 0, cw, ch);
        const px = srcData.data;
        const out = bctx.createImageData(cw, ch);
        const dst = out.data;
        const top = steps - 1;

        if (tone === "color") {
          for (let y = 0; y < ch; y += 1) {
            const row = (y & 7) << 3;
            for (let x = 0; x < cw; x += 1) {
              const p = (y * cw + x) << 2;
              const bayer = (BAYER8[row + (x & 7)]! - 0.5) / top;
              const r = clamp01((px[p]! / 255 - 0.5) * safeContrast + 0.5);
              const g = clamp01((px[p + 1]! / 255 - 0.5) * safeContrast + 0.5);
              const b = clamp01((px[p + 2]! / 255 - 0.5) * safeContrast + 0.5);
              const qr = Math.max(0, Math.min(top, Math.round((r + bayer) * top)));
              const qg = Math.max(0, Math.min(top, Math.round((g + bayer) * top)));
              const qb = Math.max(0, Math.min(top, Math.round((b + bayer) * top)));
              dst[p] = Math.round((qr / top) * 255);
              dst[p + 1] = Math.round((qg / top) * 255);
              dst[p + 2] = Math.round((qb / top) * 255);
              if (led) {
                const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                dst[p + 3] = Math.round(ledAlpha(lum) * px[p + 3]!);
              } else {
                dst[p + 3] = px[p + 3]!;
              }
            }
          }
        } else {
          const ramp = buildToneRamp(host, tone, steps, led);
          for (let y = 0; y < ch; y += 1) {
            const row = (y & 7) << 3;
            for (let x = 0; x < cw; x += 1) {
              const p = (y * cw + x) << 2;
              const lum = (0.2126 * px[p]! + 0.7152 * px[p + 1]! + 0.0722 * px[p + 2]!) / 255;
              const contrasted = clamp01((lum - 0.5) * safeContrast + 0.5);
              const threshold = (BAYER8[row + (x & 7)]! - 0.5) / top;
              const level = Math.max(0, Math.min(top, Math.round((contrasted + threshold) * top)));
              const c = level << 2;
              dst[p] = ramp[c]!;
              dst[p + 1] = ramp[c + 1]!;
              dst[p + 2] = ramp[c + 2]!;
              dst[p + 3] = ramp[c + 3]!;
            }
          }
        }

        bctx.putImageData(out, 0, 0);
        ctx.imageSmoothingEnabled = false;
        if (led) ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(buf, 0, 0, cw, ch, 0, 0, canvas.width, canvas.height);
        if (!cancelled) setPainted(true);
      } catch {
        // Cross-origin tainted canvas or restricted context: stay on CSS halftone fallback.
        if (!cancelled) setPainted(false);
      }
    };

    const img = new Image();
    img.decoding = "async";
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      if (cancelled) return;
      loadedImg = img;
      paintImage();
    };
    img.onerror = () => {
      if (!cancelled) setPainted(false);
    };
    img.src = src;

    const unwatchTheme = watchTheme(paintImage);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(paintImage);
      ro.observe(host);
    }

    return () => {
      cancelled = true;
      unwatchTheme();
      ro?.disconnect();
    };
  }, [src, effectiveActive, effectiveMode, tone, cell, steps, safeContrast]);

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerMove?.(event);
    if (!revealOnHover || !effectiveActive) return;
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    host.style.setProperty("--dither-spot-x", `${Math.round(event.clientX - rect.left)}px`);
    host.style.setProperty("--dither-spot-y", `${Math.round(event.clientY - rect.top)}px`);
  };

  const handlePointerEnter: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerEnter?.(event);
    if (revealOnHover && effectiveActive) setHovering(true);
  };

  const handlePointerLeave: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerLeave?.(event);
    if (hovering) setHovering(false);
  };

  const disc = DISC_RADIUS[effectiveMode];
  const dotMask = disc
    ? `radial-gradient(circle at center, currentColor 0 ${disc[0]}%, transparent ${disc[1]}% 100%)`
    : undefined;

  const spotlightMask =
    "radial-gradient(circle 104px at var(--dither-spot-x, 50%) var(--dither-spot-y, 50%), currentColor 0%, currentColor 54%, transparent 100%)";

  const surfaceEffect = insideSurface ? parentFx.effect : "none";
  const surfaceGlass = surfaceEffect === "glass" || surfaceEffect === "liquid-glass";
  const surfaceAfterglow = surfaceEffect === "afterglow";
  const surfaceShimmer = surfaceEffect === "shimmer";
  const surfaceGrainient = surfaceEffect === "grainient";
  const surfaceAscii = surfaceEffect === "ascii";

  const fallbackColor =
    tone === "foreground"
      ? "color-mix(in oklab, var(--foreground) 34%, transparent)"
      : "color-mix(in oklab, var(--primary) 38%, transparent)";

  return (
    <div
      ref={hostRef}
      data-slot="dither-image"
      data-active={effectiveActive ? "true" : "false"}
      data-mode={effectiveMode}
      data-tone={tone}
      data-painted={painted ? "true" : "false"}
      data-surface-effect={surfaceEffect}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "relative isolate overflow-hidden rounded-(--card-radius) border border-line",
        effectiveMode === "led" ? "bg-card surface-card" : "bg-background",
        !reducedMotion && "transition-[border-color,box-shadow,filter] duration-slow",
        surfaceGlass &&
          "border-foreground/20 shadow-[inset_0_1px_0_0_color-mix(in_oklab,var(--foreground)_26%,transparent),0_12px_28px_-14px_color-mix(in_oklab,var(--foreground)_28%,transparent)]",
        surfaceAfterglow &&
          "border-primary/55 shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_24%,transparent),0_0_26px_-6px_color-mix(in_oklab,var(--primary)_54%,transparent)]",
        surfaceShimmer && effectClass("shimmer"),
        surfaceGrainient && "border-primary/35",
        revealOnHover && effectiveActive && "cursor-crosshair",
        className,
      )}
      style={{
        ...(aspectRatio ? { aspectRatio } : {}),
        ...style,
      }}
      {...props}
    >
      {/* Underlying image: always present for accessibility, sizing, crisp mode and fallback. */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        data-dither-raw={painted || !effectiveActive ? "true" : undefined}
        className={cn(
          "pointer-events-none block h-full w-full select-none object-cover",
          !reducedMotion && "transition-[opacity,filter,transform] duration-slow",
          effectiveActive && painted && "opacity-0",
          effectiveActive && !painted && tone === "foreground" && "grayscale contrast-125",
          effectiveActive && !painted && tone !== "foreground" && tone !== "color" && "contrast-115 saturate-75",
          surfaceAscii && !effectiveActive && "grayscale contrast-125",
        )}
      />

      {/* CSS halftone fallback when canvas is unavailable (SSR, happy-dom, CORS-blocked). */}
      {effectiveActive && !painted ? (
        <div
          aria-hidden="true"
          data-dither-fallback="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            backgroundImage: `radial-gradient(circle at center, ${fallbackColor} 0 ${effectiveMode === "block" ? 56 : 36}%, transparent ${effectiveMode === "block" ? 56 : 42}%)`,
            backgroundSize: `${cell}px ${cell}px`,
            mixBlendMode: "multiply",
          }}
        />
      ) : null}

      {/* Genuine 8×8 Bayer ordered dithering canvas. */}
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas
        key={effectiveMode === "led" ? "led" : "halftone"}
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 z-10 block h-full w-full",
          !reducedMotion && "transition-opacity duration-slow",
          effectiveActive && painted ? "opacity-100" : "opacity-0",
        )}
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
      />

      {/* Pointer-following crisp radial spotlight reveal. */}
      {revealOnHover && effectiveActive ? (
        <img
          src={src}
          alt=""
          draggable={false}
          aria-hidden="true"
          data-dither-raw="true"
          data-dither-spotlight="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-20 block h-full w-full select-none object-cover",
            !reducedMotion && "transition-opacity duration-base",
            hovering ? "opacity-100" : "opacity-0",
          )}
          style={{
            maskImage: spotlightMask,
            WebkitMaskImage: spotlightMask,
          }}
        />
      ) : null}

      {/* Adaptive specular rim & sheen when wrapped inside a glass EffectSurface. */}
      {surfaceGlass ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent 6%, color-mix(in oklab, var(--foreground) 55%, transparent) 50%, transparent 94%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                "linear-gradient(155deg, color-mix(in oklab, var(--foreground) 16%, transparent) 0%, transparent 42%, color-mix(in oklab, var(--primary) 8%, transparent) 100%)",
            }}
          />
        </>
      ) : null}

      {/* Adaptive ambient aura when wrapped inside an afterglow EffectSurface. */}
      {surfaceAfterglow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            boxShadow: "inset 0 0 24px -6px color-mix(in oklab, var(--primary) 42%, transparent)",
          }}
        />
      ) : null}

      {/* Adaptive scanline texture when wrapped inside an ascii EffectSurface. */}
      {surfaceAscii && !effectiveActive ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 opacity-45"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, color-mix(in oklab, var(--primary) 24%, transparent) 0px, transparent 1px, transparent 4px)",
          }}
        />
      ) : null}

      {children ? <div className="relative z-30">{children}</div> : null}
    </div>
  );
}
