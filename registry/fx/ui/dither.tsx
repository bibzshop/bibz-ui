"use client";

/**
 * Dither — the theme's ink through a screen: a moving field, or a picture (`src`),
 * drawn in squares, dots, lamps, halftone or lines.
 *
 *   <Dither />                                 a layer behind its `relative` parent
 *   <Dither mode="halftone" field="sphere" cellSize={6} opacity={1} />
 *   <DitherCanvas src={photo} mode="dot" />    the bare canvas, no layer, no fallback
 *
 * One shader on the page's shared context (`fx-core/shader.ts`), off when it is
 * not seen, one still frame under reduced motion, a CSS dot screen without WebGL.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { mixInk, type Rgba, readFxInks } from "@/registry/fx/lib/dither-kit/colors";
import {
  FIELDS,
  type Field,
  loadScreenPicture,
  SCREEN_GLSL,
  SCREENS,
  type Screen,
  type ScreenPicture,
  screenPixels,
  toneUniforms,
} from "@/registry/fx/lib/dither-kit/screen";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import { createShaderLoop, easedPointer, screenRatio } from "@/registry/fx/lib/fx-core/shader";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";

export type { Field as DitherField, Screen as DitherScreen };

/** Page, half ink, ink, and the ink leaning to the text: four stops, three floats each. */
function readRamp(el: Element, hue: number | undefined): { ramp: number[]; dark: boolean } {
  const { paper, ink, text, dark } = readFxInks(el, hue);
  const stops: Rgba[] = [paper, mixInk(paper, ink, 0.5), ink, mixInk(ink, text, dark ? 0.55 : 0.4)];
  return { ramp: stops.flatMap((stop) => stop.slice(0, 3)), dark };
}

export interface DitherCanvasProps {
  /**
   * A picture to dither, its tones levelled. Without one, while it loads or when
   * it fails, `field` plays: the panel is never blank.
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
   * How a cell draws its tone.
   * `block`: a square, the 1-bit look. `dot`: a disc as large as the tone.
   * `led`: a lit panel, every lamp faintly there and the bright ones spilling.
   * `halftone`: a printer's screen at 45°, dots that touch and leave holes.
   * `lines`: rows as heavy as the tone. Default `block`.
   */
  readonly mode?: Screen | undefined;
  /** What moves when there is no `src`: folded `silk`, `waves`, `ripple`, `swirl` or a lit `sphere`. Default `silk`. */
  readonly field?: Field | undefined;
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

/** The bare canvas: fills its box, no layer around it. */
export function DitherCanvas({
  src,
  cellSize = 3,
  strength = 0.9,
  levels = 4,
  fps = 20,
  mode = "block",
  field = "silk",
  wave = 0.25,
  hue,
  interactive = false,
  waveRadius = 120,
  onPaint,
  className,
}: DitherCanvasProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const loopRef = React.useRef<FrameLoop | null>(null);
  const picture = React.useRef<ScreenPicture | null>(null);
  const cell = Math.max(1, cellSize);
  // Read at each frame: a knob turned while it plays does not restart the field.
  const live = React.useRef({ strength, levels, field, wave, hue, waveRadius, onPaint });
  live.current = { strength, levels, field, wave, hue, waveRadius, onPaint };

  // biome-ignore lint/correctness/useExhaustiveDependencies: they are read from `live` when the loop paints.
  React.useEffect(() => loopRef.current?.retint(), [strength, levels, field, wave, hue, waveRadius]);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let inks = { ramp: [] as number[], dark: true };
    const pointer = interactive ? easedPointer(host) : null;
    const loop = createShaderLoop({
      host,
      canvas,
      fragment: SCREEN_GLSL,
      fps: interactive ? Math.max(fps, 30) : fps,
      ratio: (w, h) => screenPixels(cell, mode, screenRatio(w, h)),
      retint() {
        inks = readRamp(host, live.current.hue);
      },
      uniforms(_, dt) {
        const now = live.current;
        const at = pointer?.step(dt);
        return {
          ...toneUniforms(picture.current, inks.dark),
          uRamp: inks.ramp,
          uMode: SCREENS.indexOf(mode),
          uField: FIELDS.indexOf(now.field),
          uCell: cell,
          // A panel needs enough steps to tell unlit from dim from lit.
          uSteps: Math.max(mode === "led" ? 4 : 2, now.levels),
          uStrength: now.strength,
          uFill: 0,
          uOwn: 0,
          uLens: [0, 0, 1, 0],
          uWave: Math.max(0, Math.min(1, now.wave)),
          uPointer: at ? [at.x, at.y, at.energy] : [0, 0, 0],
          uPointerRadius: Math.max(24, now.waveRadius),
        };
      },
      onPaint: (painted) => {
        if (painted) live.current.onPaint?.();
      },
    });
    loopRef.current = loop;
    return () => {
      loopRef.current = null;
      loop?.dispose();
      pointer?.dispose();
    };
  }, [cell, fps, mode, interactive]);

  React.useEffect(() => {
    picture.current = null;
    if (!src) return;
    const cancel = loadScreenPicture(src, (loaded) => {
      picture.current = loaded;
      loopRef.current?.repaint();
    });
    return () => {
      cancel();
      picture.current = null;
    };
  }, [src]);

  return (
    <div ref={hostRef} aria-hidden="true" className={cn("relative block h-full w-full overflow-hidden", className)}>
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
