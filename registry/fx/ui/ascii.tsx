"use client";

/**
 * Ascii — the theme's ink through a typewriter: a moving field, or a picture
 * (`src`), in the glyphs of a ramp, heavier and brighter with the tone.
 *
 *   <Ascii />                                       a layer that fills its parent
 *   <Ascii field="sphere" ramp=" .:-=+*#" cellSize={14} opacity={1} />
 *   <AsciiCanvas src={photo} />                     the bare canvas
 *
 * The glyphs are drawn once, in the theme's code font, and picked by the page's
 * shared shader: a frame costs the same for a card and for a wall. Off when it is
 * not seen, one still frame under reduced motion, nothing without WebGL.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { mixInk, readFxInks } from "@/registry/fx/lib/dither-kit/colors";
import {
  FIELDS,
  type Field,
  loadScreenPicture,
  type ScreenPicture,
  TONE_GLSL,
  toneUniforms,
} from "@/registry/fx/lib/dither-kit/screen";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import { createShaderLoop, easedPointer, type ShaderPicture, screenRatio } from "@/registry/fx/lib/fx-core/shader";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";

const DEFAULT_RAMP = " .:-=+*#%@";
/** A monospace glyph is about this much of its line. */
const GLYPH_WIDTH = 0.62;

const FRAGMENT = `${TONE_GLSL}
uniform vec2 uCell;
uniform float uGlyphs;
uniform sampler2D uAtlas;
uniform vec3 uInk;
uniform vec3 uBright;

void main() {
  vec2 px = pixel();
  vec2 id = floor(px / uCell);
  float v = tone((id + 0.5) * uCell, uCell.y);
  float n = uGlyphs - 1.0;
  // A little of the ordered matrix, so a slow slope is a texture and not steps.
  float glyph = clamp(floor(v * n + (bayer(ivec2(id)) - 0.5) * 0.7 + 0.5), 0.0, n);
  vec2 at = px / uCell - id;
  float a = textureLod(uAtlas, vec2((glyph + at.x) / uGlyphs, at.y), 0.0).a;
  outColor = ink(mix(uInk, uBright, smoothstep(0.6, 1.0, v)), a * mix(0.4, 1.0, smoothstep(0.1, 0.7, v)));
}
`;

export interface AsciiCanvasProps {
  /** Height of a character cell in CSS px (6 minimum). */
  readonly cellSize?: number | undefined;
  /** Darkest → brightest. A leading space keeps the low end empty. */
  readonly ramp?: string | undefined;
  readonly fps?: number | undefined;
  /** A picture to type out, its tones levelled; without one, `field` plays. */
  readonly src?: string | undefined;
  /** What moves when there is no `src`: folded `silk`, `waves`, `ripple`, `swirl` or a lit `sphere`. Default `silk`. */
  readonly field?: Field | undefined;
  /** Travelling swell, 0…1 — the dither's `wave`, so both move alike. */
  readonly wave?: number | undefined;
  /** OKLCH hue to paint in; omitted, `--fx-ink` or the accent. */
  readonly hue?: number | undefined;
  /** The field answers the pointer. Default `false`. */
  readonly interactive?: boolean | undefined;
  readonly className?: string | undefined;
}

/** The bare canvas. Transparent: only the glyphs paint, so the surface under it stays the ground. */
export function AsciiCanvas({
  cellSize = 12,
  ramp: glyphs,
  fps = 12,
  src,
  field = "silk",
  wave = 0,
  hue,
  interactive = false,
  className,
}: AsciiCanvasProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const loopRef = React.useRef<FrameLoop | null>(null);
  const picture = React.useRef<ScreenPicture | null>(null);
  const height = Math.max(6, cellSize);
  const width = Math.round(height * GLYPH_WIDTH * 2) / 2;
  const ramp = glyphs || DEFAULT_RAMP;
  const live = React.useRef({ field, wave, hue });
  live.current = { field, wave, hue };

  // biome-ignore lint/correctness/useExhaustiveDependencies: they are read from `live` when the loop paints.
  React.useEffect(() => loopRef.current?.retint(), [field, wave, hue]);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const source = document.createElement("canvas");
    const pen = source.getContext("2d");
    if (!host || !canvas || !pen) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const atlas: ShaderPicture = { source, version: 0 };
    let inks = { ink: [0, 0, 0], bright: [0, 0, 0], dark: true };

    const type = () => {
      const font = getComputedStyle(host).getPropertyValue("--type-code").trim() || "monospace";
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      source.width = w * ramp.length;
      source.height = h;
      pen.font = `500 ${Math.round(h * 0.94)}px ${font}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      Array.from(ramp).forEach((glyph, i) => {
        pen.save();
        pen.beginPath();
        pen.rect(i * w, 0, w, h);
        pen.clip();
        pen.fillText(glyph, (i + 0.5) * w, h * 0.54);
        pen.restore();
      });
      atlas.version += 1;
    };

    const pointer = interactive ? easedPointer(host) : null;
    const loop = createShaderLoop({
      host,
      canvas,
      fragment: FRAGMENT,
      fps: interactive ? Math.max(fps, 24) : fps,
      ratio: (w, h) => Math.max(1, Math.round(width * screenRatio(w, h))) / width,
      retint() {
        const { ink, text, dark } = readFxInks(host, live.current.hue);
        inks = { ink: ink.slice(0, 3), bright: mixInk(ink, text, dark ? 0.6 : 0.35).slice(0, 3), dark };
        type();
      },
      uniforms(_, dt) {
        const now = live.current;
        const at = pointer?.step(dt);
        return {
          ...toneUniforms(picture.current, inks.dark),
          uField: FIELDS.indexOf(now.field),
          uWave: Math.max(0, Math.min(1, now.wave)),
          uPointer: at ? [at.x, at.y, at.energy] : [0, 0, 0],
          uPointerRadius: 130,
          uCell: [width, height],
          uGlyphs: ramp.length,
          uAtlas: atlas,
          uInk: inks.ink,
          uBright: inks.bright,
        };
      },
    });
    loopRef.current = loop;
    let gone = false;
    // The code font may land after the first frame: the glyphs are drawn again in it.
    if (document.fonts?.status === "loading")
      void document.fonts.ready.then(() => {
        if (!gone) loop?.retint();
      });
    return () => {
      gone = true;
      loopRef.current = null;
      loop?.dispose();
      pointer?.dispose();
    };
  }, [width, height, ramp, fps, interactive]);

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
    <div
      ref={hostRef}
      aria-hidden="true"
      data-fx-fill="ascii"
      className={cn("relative block h-full w-full overflow-hidden", className)}
    >
      <canvas ref={canvasRef} className="absolute top-0 left-0 block max-w-none" />
    </div>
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
