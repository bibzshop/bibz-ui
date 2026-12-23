"use client";

/**
 * Grainient — a sheet of silk lit from the side: three colours of the theme in
 * its folds, the page in its shadows, and film grain over the whole.
 *
 *   <Grainient className="h-72" />
 *   <Grainient speed={0.8} grainAmount={0.18} interactive clickSwirl>
 *     …content above
 *   </Grainient>
 *
 * One shader on the page's shared context. Off when it is not seen, one still
 * frame under reduced motion, a CSS mesh without WebGL.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { readFxPalette, resolveColor, toOklab } from "@/registry/fx/lib/dither-kit/colors";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { fxOpacity } from "@/registry/fx/lib/fx-core/layer";
import { createShaderLoop, easedPointer, screenRatio } from "@/registry/fx/lib/fx-core/shader";

/** A slow flow under film grain looks the same at 30 as at 60. */
const FPS = 30;
/** How long a click's swirl lasts. */
const SWIRL_SECONDS = 1.35;

const FRAGMENT = `
uniform vec3 uColors[3];
uniform vec3 uPaper;
uniform float uGrain;
uniform float uSeed;
uniform float uDark;
uniform vec3 uPointer;
uniform vec4 uSwirl;

/** The height of the cloth: each round of sines bends the next. */
float cloth(vec2 p, float t) {
  for (float k = 1.0; k < 5.0; k++) {
    p.x += 0.62 / k * sin(k * 1.35 * p.y + t * 0.55 + k * 0.7);
    p.y += 0.52 / k * cos(k * 1.18 * p.x - t * 0.42 + k * 1.9);
  }
  return sin(p.x * 1.15 + p.y * 0.85);
}

void main() {
  vec2 px = pixel();
  vec2 p = centred(px);
  vec2 hand = centred(uPointer.xy) - p;
  p -= hand * 0.42 * uPointer.z * exp(-dot(hand, hand) * 1.6);
  vec2 hit = p - centred(uSwirl.xy);
  float turn = uSwirl.z * 2.6 * exp(-dot(hit, hit) * 2.4);
  p = centred(uSwirl.xy) + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * hit;
  p *= 1.12;

  float t = uTime * 0.36;
  float h = cloth(p, t);
  const float E = 0.02;
  vec2 slope = vec2(cloth(p + vec2(E, 0.0), t) - h, cloth(p + vec2(0.0, E), t) - h) / E;
  vec3 n = normalize(vec3(-slope * 0.55, 1.0));
  float lit = max(dot(n, normalize(vec3(-0.55, -0.65, 0.55))), 0.0);
  float sheen = pow(lit, 9.0);

  float where = 0.5 + 0.5 * h;
  float drift = 0.5 + 0.5 * flow(p * 0.45 + 3.0, t * 0.8);
  vec3 c = mix(uColors[1], uColors[0], smoothstep(0.02, 0.5, where));
  c = mix(c, uColors[2], smoothstep(0.4, 0.8, drift) * smoothstep(0.95, 0.3, where) * 0.9);
  // The folds turn to the page's own colour, so the sheet belongs to it.
  float shade = smoothstep(0.02, 0.62, lit * 0.72 + where * 0.34);
  c = mix(uPaper, c, mix(0.16, 1.0, shade));
  c.x += sheen * mix(0.1, 0.24, uDark);
  c.yz *= 1.0 - sheen * 0.35;

  vec3 rgb = fromLab(vec3(clamp(c.x, 0.0, 0.985), c.yz));
  // Film grain sits in the middle tones: the light and the dark stay clean.
  float g = hash(gl_FragCoord.xy + uSeed) + hash(gl_FragCoord.yx + uSeed + 71.0) - 1.0;
  float mid = 0.35 + 2.6 * c.x * (1.0 - c.x);
  outColor = ink(clamp(rgb + g * uGrain * 0.42 * mid, 0.0, 1.0), 1.0);
}
`;

const FALLBACK_COLORS = ["var(--primary)", "var(--chart-2)", "var(--chart-3)"] as const;

function readColors(host: HTMLElement, colors: readonly [string, string, string] | undefined) {
  const { paper, dark, lead, light, second } = readFxPalette(host);
  const picked = colors ? colors.map((color) => resolveColor(host, color) ?? lead) : [lead, light, second];
  return { colors: picked.flatMap((c) => toOklab(c)), paper: toOklab(paper), dark: dark ? 1 : 0 };
}

export interface GrainientProps extends React.ComponentProps<"div"> {
  /** Animation speed multiplier. Default `1`. */
  readonly speed?: number | undefined;
  /** Procedural film grain intensity, 0–1. Default `0.14`. */
  readonly grainAmount?: number | undefined;
  /** Whether the film grain re-seeds across frames. Default `true`. */
  readonly grainAnimated?: boolean | undefined;
  /** Subtle pointer drift/warp tracking. Default `true`. */
  readonly interactive?: boolean | undefined;
  /** Radial swirl ripple on pointer click. Default `true`. */
  readonly clickSwirl?: boolean | undefined;
  /** Optional 3-stop palette override (CSS tokens or colours). */
  readonly colors?: readonly [string, string, string] | undefined;
  /** Hold the current frame still without advancing time. Default `false`. */
  readonly frozen?: boolean | undefined;
  /** Layer opacity multiplier, 0–1. Default `1`. */
  readonly opacity?: number | undefined;
  /** Multiplier on `--texture-gain`. Default `1`. */
  readonly gain?: number | undefined;
}

export function Grainient({
  speed = 1,
  grainAmount = 0.14,
  grainAnimated = true,
  interactive = true,
  clickSwirl = true,
  colors,
  frozen = false,
  opacity = 1,
  gain = 1,
  className,
  children,
  onPointerDown,
  ...props
}: GrainientProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [painted, setPainted] = React.useState(false);
  const live = React.useRef({ speed, grainAmount, grainAnimated, colors });
  live.current = { speed, grainAmount, grainAnimated, colors };
  /** Where the last click landed, in CSS px, and how long ago. */
  const swirl = React.useRef({ x: 0, y: 0, age: SWIRL_SECONDS });
  const loopRef = React.useRef<FrameLoop | null>(null);
  const colorKey = colors?.join("|");

  // biome-ignore lint/correctness/useExhaustiveDependencies: `colors` is compared by value, the rest is read from `live`.
  React.useEffect(() => {
    loopRef.current?.setAnimated(!frozen);
    loopRef.current?.retint();
  }, [speed, grainAmount, grainAnimated, frozen, colorKey]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `frozen` is followed above.
  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let inks = { colors: [] as number[], paper: [0, 0, 0] as readonly number[], dark: 1 };
    let clock = 7;
    let seed = 0;
    const pointer = interactive ? easedPointer(host) : null;
    const loop = createShaderLoop({
      host,
      canvas,
      fragment: FRAGMENT,
      fps: FPS,
      animated: !frozen,
      // Grain is read pixel by pixel: one and a half per CSS pixel is as fine as film.
      ratio: (w, h) => screenRatio(w, h, 1.5),
      retint() {
        inks = readColors(host, live.current.colors);
      },
      uniforms(_, dt) {
        const now = live.current;
        clock += dt * Math.max(0, now.speed);
        if (now.grainAnimated && dt > 0) seed = (seed + 37) % 997;
        const at = pointer?.step(dt);
        const hit = swirl.current;
        hit.age = Math.min(SWIRL_SECONDS, hit.age + dt);
        const age = hit.age / SWIRL_SECONDS;
        return {
          uTime: clock,
          uColors: inks.colors,
          uPaper: inks.paper,
          uDark: inks.dark,
          uGrain: Math.max(0, Math.min(1, now.grainAmount)),
          uSeed: seed,
          uPointer: at ? [at.x, at.y, at.energy] : [0, 0, 0],
          // In fast, out slowly, back to rest.
          uSwirl: [hit.x, hit.y, Math.sin(Math.PI * Math.sqrt(age)) * (1 - age), 0],
        };
      },
      onPaint: setPainted,
    });
    loopRef.current = loop;
    return () => {
      loopRef.current = null;
      loop?.dispose();
      pointer?.dispose();
    };
  }, [interactive]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    // A held frame cannot play the swirl out: it would stay bent.
    if (!clickSwirl || frozen || loopRef.current?.reduced) return;
    const box = event.currentTarget.getBoundingClientRect();
    swirl.current = { x: event.clientX - box.left, y: event.clientY - box.top, age: 0 };
  };

  const [c1, c2, c3] = colors ?? FALLBACK_COLORS;
  const fallback = [
    `radial-gradient(62% 66% at 22% 28%, color-mix(in oklab, ${c1} 82%, transparent) 0%, transparent 72%)`,
    `radial-gradient(58% 60% at 80% 24%, color-mix(in oklab, ${c2} 76%, transparent) 0%, transparent 70%)`,
    `radial-gradient(64% 58% at 54% 82%, color-mix(in oklab, ${c3} 74%, transparent) 0%, transparent 72%)`,
  ].join(", ");

  return (
    <div
      ref={hostRef}
      data-slot="grainient"
      data-interactive={interactive ? "true" : "false"}
      data-frozen={frozen ? "true" : "false"}
      onPointerDown={handlePointerDown}
      className={cn("relative isolate overflow-hidden bg-background", className)}
      {...props}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ opacity: fxOpacity(opacity, gain) }}>
        {painted ? null : (
          <div data-fx-fallback="grainient" className="absolute inset-0" style={{ backgroundImage: fallback }} />
        )}
        <canvas ref={canvasRef} className={cn("absolute top-0 left-0 block max-w-none", !painted && "invisible")} />
      </div>
      {children ? <div className="relative z-10 h-full min-h-[inherit] w-full">{children}</div> : null}
    </div>
  );
}
