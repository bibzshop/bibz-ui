"use client";

/**
 * MeshGradient — pools of the palette drifting through each other: the accent,
 * its light, two chart colours and the page, mixed in OKLab so two of them never
 * meet in grey.
 *
 *   <MeshGradient />                     a layer that fills its parent
 *   <MeshGradient hue={250} period={20} opacity={0.5} shape="soft" />
 *   <MeshGradient colors={["var(--chart-1)", "var(--chart-4)", "var(--background)"]} />
 *
 * One shader on the page's shared context, at half the screen's density (there is
 * no edge to keep sharp). Off when it is not seen, still under reduced motion,
 * the same pools in CSS without WebGL.
 */
import * as React from "react";
import {
  mixInk,
  parseCssColor,
  type Rgba,
  readFxPalette,
  resolveColor,
  toOklab,
} from "@/registry/fx/lib/dither-kit/colors";
import { accentColor } from "@/registry/fx/lib/fx-core/color";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import { createShaderLoop } from "@/registry/fx/lib/fx-core/shader";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";

/** The most pools a mesh takes. */
const MOST = 6;
/** Turns of the hue for a mesh in one hue: a family, not a rainbow. */
const FAN = [0, 28, -34, 12] as const;

const FRAGMENT = `
uniform vec3 uColors[${MOST}];
uniform float uCount;

void main() {
  vec2 p = centred(pixel());
  float t = uTime * 0.13;
  // The sheet itself is bent before the pools are read: their edges fold.
  p += 0.34 * vec2(flow(p * 0.8 + 2.0, t * 2.0), flow(p * 0.8 + 11.0, t * 2.3));
  float d = length(p);
  float turn = 0.7 * exp(-d * d * 0.8) * sin(t * 1.3);
  p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p;

  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < ${MOST}; i++) {
    float k = float(i);
    if (k >= uCount) break;
    float a = k * 2.399 + t * (0.8 + 0.23 * k) * (mod(k, 2.0) < 0.5 ? 1.0 : -1.0);
    vec2 at = vec2(cos(a) * 1.05, sin(a * 1.13 + k) * 0.78);
    float w = pow(1.0 / (0.06 + dot(p - at, p - at)), 1.75);
    sum += uColors[i] * w;
    total += w;
  }
  // Half a level of noise: a slow gradient has no bands.
  float grain = (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  outColor = ink(fromLab(sum / total) + grain, 1.0);
}
`;

export interface MeshGradientFillProps {
  /** OKLCH hue: replaces the palette with that hue and its close neighbours. */
  readonly hue?: number | undefined;
  /** Any CSS colours (`var(--chart-2)` included), 2 to 6, in place of the palette's. */
  readonly colors?: readonly string[] | undefined;
  /** Seconds per drift cycle; 0 holds the mesh still. */
  readonly period?: number | undefined;
}

function readPools(el: HTMLElement, hue: number | undefined, colors: readonly string[] | undefined): Rgba[] {
  const { paper, lead, light, second, third, dark } = readFxPalette(el, hue);
  if (colors) return colors.slice(0, MOST).map((color) => resolveColor(el, color) ?? lead);
  const turned = (turn: number) =>
    parseCssColor(`oklch(${dark ? "0.6 0.15" : "0.72 0.13"} ${(hue ?? 0) + turn})`) ?? lead;
  // The accent leads twice (itself and its light), the page keeps a calm corner for the text.
  const [b, c] = hue === undefined ? [second, third] : [turned(FAN[1]), turned(FAN[2])];
  return [lead, paper, b, light, c, mixInk(paper, lead, 0.4)];
}

/** The same pools where there is no WebGL. */
const POOLS = ["60% 70% at 16% 22%", "52% 60% at 88% 14%", "64% 60% at 74% 88%", "46% 56% at 20% 86%"] as const;
const POOL_COLORS = ["var(--primary)", "var(--chart-2)", "var(--chart-3)", "var(--primary)"] as const;

/** The bare mesh, filling its positioned parent. */
export function MeshGradientFill({ hue, colors, period = 48 }: MeshGradientFillProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const loopRef = React.useRef<FrameLoop | null>(null);
  const [painted, setPainted] = React.useState(false);
  const live = React.useRef({ hue, colors, period });
  live.current = { hue, colors, period };
  const colorKey = colors?.join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `colors` is compared by value, the rest is read from `live`.
  React.useEffect(() => {
    loopRef.current?.setAnimated(period > 0);
    loopRef.current?.retint();
  }, [hue, colorKey, period]);

  React.useEffect(() => {
    const host = ref.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let pools: number[] = [];
    let count = 0;
    // Its own clock: a new `period` changes the pace, not the place.
    let clock = 12;
    const loop = createShaderLoop({
      host,
      canvas,
      fragment: FRAGMENT,
      fps: 24,
      animated: live.current.period > 0,
      ratio: (w, h) => Math.min(1, Math.sqrt(5e5 / (w * h))),
      retint() {
        const colors = readPools(host, live.current.hue, live.current.colors);
        count = colors.length;
        pools = Array.from({ length: MOST }, (_, i) => toOklab(colors[i] ?? colors[0] ?? [0, 0, 0, 1])).flat();
      },
      uniforms(_, dt) {
        clock += live.current.period > 0 ? (dt * 48) / live.current.period : 0;
        return { uTime: clock, uColors: pools, uCount: count };
      },
      onPaint: setPainted,
    });
    loopRef.current = loop;
    return () => {
      loopRef.current = null;
      loop?.dispose();
    };
  }, []);

  const fallback = POOLS.map((pool, i) => {
    const colour = colors?.[i] ?? (hue !== undefined ? accentColor(hue, FAN[i]) : POOL_COLORS[i]);
    return `radial-gradient(${pool} in oklab, color-mix(in oklab, ${colour} 85%, transparent), transparent)`;
  }).join(", ");

  return (
    <div
      ref={ref}
      data-fx-fill="gradient"
      className="absolute inset-0 overflow-hidden"
      style={painted ? undefined : { backgroundImage: fallback }}
    >
      <canvas ref={canvasRef} className="absolute top-0 left-0 block max-w-none" />
    </div>
  );
}

export interface MeshGradientProps extends MeshGradientFillProps {
  /** Opacity at texture 1 and gain 1. */
  readonly opacity?: number | undefined;
  /** This call site's multiplier on the Texture dial (`--texture-gain`). */
  readonly gain?: number | undefined;
  readonly shape?: EffectShape | undefined;
  /** On the layer: position, size, z. */
  readonly className?: string | undefined;
}

/** The mesh as a layer that follows `--texture-gain`. */
export function MeshGradient({ opacity = 0.7, gain = 1, shape = "full", className, ...fill }: MeshGradientProps) {
  return (
    <FxLayer opacity={opacity} gain={gain} shape={shape} className={className}>
      <MeshGradientFill {...fill} />
    </FxLayer>
  );
}
