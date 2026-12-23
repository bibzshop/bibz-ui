"use client";

/**
 * DitherImage — a picture printed in the theme's inks: dots, squares, lamps,
 * halftone or lines, its tones levelled first (`autoLevels`) so a dark photo stays
 * a photo.
 *
 *   <DitherImage src={photo} alt="A lake at dawn" />
 *   <DitherImage src={photo} alt="Poster" tone="color" mode="block" cellSize={4} />
 *   <DitherImage src={photo} alt="Portrait" revealOnHover />
 *
 * Inside an `<EffectSurface>` it follows the surface: printed under `dither` and
 * `dot`, plain under the others, unless `active` says so. The `<img>` is always
 * there; without WebGL, or when its pixels may not be read, a CSS screen lies over it.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { mixInk, type Rgba, readFxInks } from "@/registry/fx/lib/dither-kit/colors";
import {
  loadScreenPicture,
  SCREEN_GLSL,
  SCREENS,
  type Screen,
  type ScreenPicture,
  screenPixels,
  toneUniforms,
} from "@/registry/fx/lib/dither-kit/screen";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { createShaderLoop, screenRatio } from "@/registry/fx/lib/fx-core/shader";
import { useComponentEffect, useInsideEffectSurface } from "@/registry/fx/ui/effect-surface";

export type DitherImageMode = Screen;
export type DitherImageTone = "primary" | "foreground" | "duotone" | "color";

/** How far the photo shows around the pointer, in CSS px. */
const LENS = 130;

/** Paper to full ink, four stops. */
function readRamp(el: Element, tone: DitherImageTone): { ramp: number[]; dark: boolean } {
  const { paper, ink, text, dark } = readFxInks(el);
  const [low, full]: [Rgba, Rgba] =
    tone === "foreground" ? [text, text] : [ink, mixInk(ink, text, tone === "primary" ? 0.15 : 0.75)];
  return { ramp: [paper, mixInk(paper, low, 0.5), low, full].flatMap((stop) => stop.slice(0, 3)), dark };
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
  /** How a cell draws its tone: `"dot"`, `"block"`, `"led"`, `"halftone"` or `"lines"`. Default `"dot"`. */
  readonly mode?: DitherImageMode | undefined;
  /** The inks: the accent, the text, both, or the picture's own colours. Default `"duotone"`. */
  readonly tone?: DitherImageTone | undefined;
  /** CSS pixels per dither cell. Larger values read chunkier. Default `4`. */
  readonly cellSize?: number | undefined;
  /** Contrast around the middle tone, once the picture is levelled. Default `1.15`. */
  readonly contrast?: number | undefined;
  /** Number of quantisation levels (2–8). Default `4`. */
  readonly levels?: number | undefined;
  /** The photo comes through the marks around the pointer. Default `false`. */
  readonly revealOnHover?: boolean | undefined;
  /** Optional CSS `aspect-ratio` (e.g. `"16/10"`, `"4/3"`, `"1/1"`). */
  readonly aspectRatio?: string | undefined;
}

export function DitherImage({
  src,
  alt,
  active,
  mode = "dot",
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
  onPointerLeave,
  ...props
}: DitherImageProps) {
  const { effect } = useComponentEffect();
  const insideSurface = useInsideEffectSurface();
  const printed = active ?? (effect === "dither" || effect === "dot" || !insideSurface);
  const cell = Math.max(2, Math.round(cellSize));
  const steps = Math.max(mode === "led" ? 4 : 2, Math.min(8, Math.round(levels)));

  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const loopRef = React.useRef<FrameLoop | null>(null);
  const lens = React.useRef({ x: 0, y: 0, open: 0, wanted: 0 });
  const [painted, setPainted] = React.useState(false);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!printed || !host || !canvas) return;
    let loop: FrameLoop | null = null;
    let inks = { ramp: [] as number[], dark: true };
    const start = (picture: ScreenPicture) => {
      // A still, painted when its size or the theme changes; it only runs while the lens moves.
      loop = createShaderLoop({
        host,
        canvas,
        fragment: SCREEN_GLSL,
        fps: 60,
        animated: false,
        ratio: (w, h) => screenPixels(cell, mode, screenRatio(w, h), revealOnHover),
        retint() {
          inks = readRamp(host, tone);
        },
        uniforms(_, dt) {
          const at = lens.current;
          at.open += (at.wanted - at.open) * (1 - Math.exp(-dt * (at.wanted ? 11 : 15)));
          if (dt > 0 && Math.abs(at.wanted - at.open) < 0.004) {
            at.open = at.wanted;
            // Between two moves there is nothing to draw.
            queueMicrotask(() => loopRef.current?.setAnimated(false));
          }
          return {
            ...toneUniforms(picture, inks.dark, Math.max(0.25, Math.min(3, contrast || 1))),
            uRamp: inks.ramp,
            uMode: SCREENS.indexOf(mode),
            uCell: cell,
            uSteps: steps,
            uStrength: mode === "dot" ? 0.35 : 1,
            uFill: 1,
            uOwn: tone === "color" ? 1 : 0,
            uWave: 0,
            uPointer: [0, 0, 0],
            uLens: [at.x, at.y, LENS, at.open],
          };
        },
        onPaint: setPainted,
      });
      loopRef.current = loop;
    };
    const cancel = loadScreenPicture(src, start, () => setPainted(false));
    return () => {
      cancel();
      loopRef.current = null;
      loop?.dispose();
    };
  }, [src, printed, mode, tone, cell, steps, contrast, revealOnHover]);

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerMove?.(event);
    if (!revealOnHover) return;
    const box = event.currentTarget.getBoundingClientRect();
    Object.assign(lens.current, { x: event.clientX - box.left, y: event.clientY - box.top, wanted: 1 });
    const loop = loopRef.current;
    if (loop?.reduced) {
      lens.current.open = 1;
      loop.repaint();
    } else if (lens.current.open < 1) loop?.setAnimated(true);
    else loop?.repaint();
  };

  const handlePointerLeave: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerLeave?.(event);
    lens.current.wanted = 0;
    const loop = loopRef.current;
    if (loop?.reduced) {
      lens.current.open = 0;
      loop.repaint();
    } else loop?.setAnimated(true);
  };

  return (
    <div
      ref={hostRef}
      data-slot="dither-image"
      data-active={printed ? "true" : "false"}
      data-mode={mode}
      data-tone={tone}
      data-painted={painted ? "true" : "false"}
      data-surface-effect={insideSurface ? effect : "none"}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("relative isolate overflow-hidden rounded-(--card-radius) bg-surface-page", className)}
      style={{ ...(aspectRatio ? { aspectRatio } : {}), ...style }}
      {...props}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        data-dither-raw={painted || !printed ? "true" : undefined}
        className={cn(
          "pointer-events-none block h-full w-full select-none object-cover",
          printed && !painted && tone !== "color" && "grayscale contrast-125",
        )}
      />

      {printed && !painted ? (
        <div
          aria-hidden="true"
          data-dither-fallback="true"
          className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply"
          style={{
            backgroundImage: `radial-gradient(circle at center, color-mix(in oklab, var(--${tone === "foreground" ? "foreground" : "primary"}) 38%, transparent) 0 36%, transparent 42%)`,
            backgroundSize: `${cell}px ${cell}px`,
          }}
        />
      ) : null}

      {/* Over the photo, not in its place: switching the print off fades it away. */}
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-10 block max-w-none [image-rendering:pixelated] motion-safe:transition-opacity motion-safe:duration-base",
          printed && painted ? "opacity-100" : "opacity-0",
        )}
      />

      {/* A hairline drawn on the picture: a light photo keeps its edge on a light page. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] border border-line"
      />

      {children ? <div className="relative z-30">{children}</div> : null}
    </div>
  );
}
