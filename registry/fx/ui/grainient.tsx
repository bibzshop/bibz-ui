"use client";

/**
 * Grainient — a flowing, grainy mesh gradient rendered on a WebGL2 fragment
 * shader with a Canvas 2D and pure-CSS token fallback.
 *
 *   <Grainient className="h-72 rounded-xl" />
 *   <Grainient speed={0.8} grainAmount={0.18} interactive clickSwirl>
 *     ...content above the gradient
 *   </Grainient>
 *
 * Reads live theme tokens (`--primary`, `--chart-1`, `--chart-2`, `--chart-3`,
 * `--background`, `--foreground`) via a MutationObserver so it adapts to every
 * style, palette and light/dark mode. Respects reduced motion (single still
 * frame), pauses off-screen and on a hidden tab.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { parseCssColor, type Rgba } from "@/registry/fx/lib/dither-kit/colors";
import { watchTheme } from "@/registry/fx/lib/dither-kit/theme-watch";
import { fxOpacity } from "@/registry/fx/lib/fx-core/layer";
import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";

type Vec3 = readonly [number, number, number];

interface ResolvedPalette {
  readonly c1: Vec3;
  readonly c2: Vec3;
  readonly c3: Vec3;
  readonly bg: Vec3;
  readonly fg: Vec3;
}

const DEFAULT_PALETTE: ResolvedPalette = {
  c1: [0.36, 0.42, 0.78],
  c2: [0.76, 0.44, 0.34],
  c3: [0.24, 0.58, 0.62],
  bg: [0.09, 0.09, 0.11],
  fg: [0.95, 0.95, 0.96],
};

function toVec3(rgba: Rgba | null, fallback: Vec3): Vec3 {
  if (!rgba) return fallback;
  return [rgba[0], rgba[1], rgba[2]];
}

function resolveCssValue(raw: string, styles: CSSStyleDeclaration): string {
  const trimmed = raw.trim();
  const varMatch = /^var\(\s*(--[\w-]+)(?:\s*,\s*(.+))?\)$/.exec(trimmed);
  if (!varMatch) return trimmed;
  const resolved = styles.getPropertyValue(varMatch[1]!).trim();
  return resolved || (varMatch[2]?.trim() ?? "");
}

function resolvePalette(host: HTMLElement, colors?: readonly [string, string, string]): ResolvedPalette {
  const win = host.ownerDocument.defaultView;
  if (!win) return DEFAULT_PALETTE;
  const styles = win.getComputedStyle(host);
  const readToken = (token: string, fallback: Vec3): Vec3 =>
    toVec3(parseCssColor(styles.getPropertyValue(token)), fallback);

  const bg = readToken("--background", DEFAULT_PALETTE.bg);
  const fg = readToken("--foreground", DEFAULT_PALETTE.fg);
  const primary = readToken("--primary", DEFAULT_PALETTE.c1);
  const chart1 = readToken("--chart-1", primary);
  const chart2 = readToken("--chart-2", DEFAULT_PALETTE.c2);
  const chart3 = readToken("--chart-3", DEFAULT_PALETTE.c3);

  if (colors) {
    return {
      c1: toVec3(parseCssColor(resolveCssValue(colors[0], styles)), primary),
      c2: toVec3(parseCssColor(resolveCssValue(colors[1], styles)), chart2),
      c3: toVec3(parseCssColor(resolveCssValue(colors[2], styles)), chart3),
      bg,
      fg,
    };
  }

  // Blend primary with chart-1 so neutral palettes still carry rich chroma while
  // strongly tinted palettes stay faithful to `--primary`.
  const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
  return {
    c1: mix(primary, chart1, 0.35),
    c2: chart2,
    c3: chart3,
    bg,
    fg,
  };
}

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uGrain;
uniform float uGrainAnim;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uBg;
uniform vec3 uFg;
uniform vec4 uPointer; // xy: normalized pointer, z: energy, w: unused
uniform vec4 uSwirl;   // xy: click origin, z: age (0..1), w: strength

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    sum += amp * valueNoise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 st = (uv - 0.5) * vec2(aspect, 1.0);

  // Subtle pointer drift/warp pulling the flow field toward the cursor.
  vec2 ptr = (uPointer.xy - 0.5) * vec2(aspect, 1.0);
  vec2 dPtr = st - ptr;
  float ptrDist = length(dPtr);
  float ptrInfluence = exp(-ptrDist * 2.4) * uPointer.z;
  st -= dPtr * ptrInfluence * 0.24;

  // Click ripple swirl: local vortex that expands and fades out.
  if (uSwirl.w > 0.001) {
    vec2 orig = (uSwirl.xy - 0.5) * vec2(aspect, 1.0);
    vec2 dSwirl = st - orig;
    float r = length(dSwirl);
    float ring = exp(-pow((r - uSwirl.z * 1.15) * 4.5, 2.0));
    float angle = (ring * 2.4 + exp(-r * 3.2) * 1.4) * uSwirl.w;
    float ca = cos(angle);
    float sa = sin(angle);
    st = orig + mat2(ca, -sa, sa, ca) * dSwirl;
  }

  float t = uTime * 0.22;
  vec2 warpA = vec2(
    fbm(st * 1.35 + vec2(t * 0.7, -t * 0.4)),
    fbm(st * 1.35 + vec2(-t * 0.5, t * 0.6) + vec2(4.2, 1.9))
  );
  vec2 warpB = vec2(
    fbm(st * 1.8 + warpA * 1.7 + vec2(-t * 0.35, t * 0.55)),
    fbm(st * 1.8 + warpA * 1.7 + vec2(t * 0.45, -t * 0.3) + vec2(2.8, 6.1))
  );

  float field1 = smoothstep(0.18, 0.86, fbm(st * 1.15 + warpB * 1.45));
  float field2 = smoothstep(0.22, 0.84, warpA.x * 0.65 + warpB.y * 0.45);
  float ridge = sin(st.x * 2.1 - st.y * 1.7 + warpB.x * 4.2 + t * 0.8) * 0.5 + 0.5;

  vec3 col = mix(uBg, uC1, smoothstep(0.08, 0.92, field1 * 0.85 + 0.15));
  col = mix(col, uC2, smoothstep(0.2, 0.88, field2));
  col = mix(col, uC3, smoothstep(0.28, 0.92, ridge * field1));

  // Soft luminance lift near active pointer + gentle vignette into background.
  float edge = smoothstep(1.25, 0.2, length(st));
  col = mix(uBg, col, 0.68 + edge * 0.32);
  col = mix(col, uFg, ptrInfluence * 0.08);

  // Procedural film grain.
  float seed = uGrainAnim > 0.5 ? fract(uTime * 11.7) * 67.3 : 0.0;
  float n = hash21(gl_FragCoord.xy + vec2(seed, seed * 1.37)) - 0.5;
  col = clamp(col + n * uGrain * 0.75, 0.0, 1.0);

  fragColor = vec4(col, 1.0);
}
`;

interface GrainientRenderer {
  resize: (width: number, height: number, dpr: number) => void;
  draw: (state: RenderState) => void;
  dispose: () => void;
}

interface RenderState {
  readonly width: number;
  readonly height: number;
  readonly time: number;
  readonly grain: number;
  readonly grainAnimated: boolean;
  readonly palette: ResolvedPalette;
  readonly pointerX: number;
  readonly pointerY: number;
  readonly pointerEnergy: number;
  readonly swirlX: number;
  readonly swirlY: number;
  readonly swirlAge: number;
  readonly swirlStrength: number;
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === false) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createWebglRenderer(canvas: HTMLCanvasElement): GrainientRenderer | "unavailable" | "tainted" {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch {
    gl = null;
  }
  if (!gl) return "unavailable";
  const context = gl;

  const vs = compileShader(context, context.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(context, context.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = context.createProgram();
  if (!vs || !fs || !program) return "tainted";

  context.attachShader(program, vs);
  context.attachShader(program, fs);
  context.linkProgram(program);
  if (context.getProgramParameter(program, context.LINK_STATUS) === false) {
    context.deleteProgram(program);
    context.deleteShader(vs);
    context.deleteShader(fs);
    return "tainted";
  }

  // biome-ignore lint/correctness/useHookAtTopLevel: `useProgram` is a WebGL call, not a React hook.
  context.useProgram(program);
  const vao = context.createVertexArray();
  context.bindVertexArray(vao);

  const loc = (name: string) => context.getUniformLocation(program, name);
  const uRes = loc("uRes");
  const uTime = loc("uTime");
  const uGrain = loc("uGrain");
  const uGrainAnim = loc("uGrainAnim");
  const uC1 = loc("uC1");
  const uC2 = loc("uC2");
  const uC3 = loc("uC3");
  const uBg = loc("uBg");
  const uFg = loc("uFg");
  const uPointer = loc("uPointer");
  const uSwirl = loc("uSwirl");
  let disposed = false;

  return {
    resize(width, height, dpr) {
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      context.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(s) {
      if (disposed || context.isContextLost()) return;
      context.uniform2f(uRes, canvas.width, canvas.height);
      context.uniform1f(uTime, s.time);
      context.uniform1f(uGrain, s.grain);
      context.uniform1f(uGrainAnim, s.grainAnimated ? 1 : 0);
      context.uniform3f(uC1, s.palette.c1[0], s.palette.c1[1], s.palette.c1[2]);
      context.uniform3f(uC2, s.palette.c2[0], s.palette.c2[1], s.palette.c2[2]);
      context.uniform3f(uC3, s.palette.c3[0], s.palette.c3[1], s.palette.c3[2]);
      context.uniform3f(uBg, s.palette.bg[0], s.palette.bg[1], s.palette.bg[2]);
      context.uniform3f(uFg, s.palette.fg[0], s.palette.fg[1], s.palette.fg[2]);
      context.uniform4f(uPointer, s.pointerX, s.pointerY, s.pointerEnergy, 0);
      context.uniform4f(uSwirl, s.swirlX, s.swirlY, s.swirlAge, s.swirlStrength);
      context.drawArrays(context.TRIANGLES, 0, 3);
    },
    dispose() {
      disposed = true;
      context.deleteProgram(program);
      context.deleteShader(vs);
      context.deleteShader(fs);
      context.deleteVertexArray(vao);
    },
  };
}

function rgbStr(c: Vec3, alpha = 1): string {
  const r = Math.round(Math.max(0, Math.min(1, c[0])) * 255);
  const g = Math.round(Math.max(0, Math.min(1, c[1])) * 255);
  const b = Math.round(Math.max(0, Math.min(1, c[2])) * 255);
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}

function createCanvas2dRenderer(canvas: HTMLCanvasElement): GrainientRenderer | null {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d", { alpha: false });
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const context = ctx;

  // Low-res noise tile for fast film-grain compositing in 2D fallback.
  const tileSize = 96;
  const noiseCanvas = document.createElement("canvas");
  noiseCanvas.width = tileSize;
  noiseCanvas.height = tileSize;
  const nctx = noiseCanvas.getContext("2d");
  let seedCounter = 1;

  const paintNoiseTile = (grain: number, seed: number) => {
    if (!nctx) return;
    const img = nctx.createImageData(tileSize, tileSize);
    const data = img.data;
    let x = (seed * 1664525 + 1013904223) >>> 0;
    const alpha = Math.round(Math.max(0, Math.min(1, grain)) * 90);
    for (let i = 0; i < data.length; i += 4) {
      x = (x * 1664525 + 1013904223) >>> 0;
      const v = (x >>> 24) & 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = alpha;
    }
    nctx.putImageData(img, 0, 0);
  };

  paintNoiseTile(0.14, 1);

  return {
    resize(width, height, dpr) {
      const scale = Math.min(1.5, dpr);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
    },
    draw(s) {
      const w = canvas.width;
      const h = canvas.height;
      const t = s.time * 0.35;
      context.fillStyle = rgbStr(s.palette.bg, 1);
      context.fillRect(0, 0, w, h);

      const swirlPush = s.swirlStrength * 0.14;
      const blobs: readonly { x: number; y: number; r: number; c: Vec3; a: number }[] = [
        {
          x: 0.25 + Math.sin(t * 0.7) * 0.18 + (s.pointerX - 0.5) * s.pointerEnergy * 0.12,
          y: 0.3 + Math.cos(t * 0.55) * 0.16 + (s.pointerY - 0.5) * s.pointerEnergy * 0.12,
          r: 0.68,
          c: s.palette.c1,
          a: 0.92,
        },
        {
          x: 0.76 + Math.cos(t * 0.62) * 0.16 + Math.sin(s.swirlAge * 6) * swirlPush,
          y: 0.28 + Math.sin(t * 0.48) * 0.18,
          r: 0.62,
          c: s.palette.c2,
          a: 0.82,
        },
        {
          x: 0.55 + Math.sin(t * 0.44 + 1.4) * 0.22,
          y: 0.76 + Math.cos(t * 0.67 + 0.8) * 0.16 - Math.cos(s.swirlAge * 6) * swirlPush,
          r: 0.66,
          c: s.palette.c3,
          a: 0.8,
        },
      ];

      const diag = Math.hypot(w, h);
      for (const b of blobs) {
        const cx = b.x * w;
        const cy = b.y * h;
        const rad = Math.max(1, b.r * diag * 0.65);
        const grad = context.createRadialGradient(cx, cy, 0, cx, cy, rad);
        grad.addColorStop(0, rgbStr(b.c, b.a));
        grad.addColorStop(1, rgbStr(b.c, 0));
        context.fillStyle = grad;
        context.fillRect(0, 0, w, h);
      }

      if (s.grain > 0.005 && nctx) {
        if (s.grainAnimated) {
          seedCounter = (seedCounter + 1) % 64;
          paintNoiseTile(s.grain, seedCounter);
        }
        const pattern = context.createPattern(noiseCanvas, "repeat");
        if (pattern) {
          context.save();
          context.globalCompositeOperation = "overlay";
          context.fillStyle = pattern;
          context.fillRect(0, 0, w, h);
          context.restore();
        }
      }
    },
    dispose() {
      // No GPU resources to release.
    },
  };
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
  style,
  children,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  ...props
}: GrainientProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [painted, setPainted] = React.useState(false);

  const configRef = React.useRef({ speed, grainAmount, grainAnimated, interactive, clickSwirl, frozen, colors });
  configRef.current = { speed, grainAmount, grainAnimated, interactive, clickSwirl, frozen, colors };

  const pointerRef = React.useRef({
    targetX: 0.5,
    targetY: 0.5,
    x: 0.5,
    y: 0.5,
    targetEnergy: 0,
    energy: 0,
    swirlX: 0.5,
    swirlY: 0.5,
    swirlStart: -10,
    elapsed: 0,
  });

  const repaintRef = React.useRef<(() => void) | null>(null);
  const color0 = colors?.[0];
  const color1 = colors?.[1];
  const color2 = colors?.[2];

  React.useEffect(() => {
    const resolvedColors: readonly [string, string, string] | undefined =
      color0 !== undefined && color1 !== undefined && color2 !== undefined ? [color0, color1, color2] : undefined;
    configRef.current = {
      speed,
      grainAmount,
      grainAnimated,
      interactive,
      clickSwirl,
      frozen,
      colors: resolvedColors,
    };
    repaintRef.current?.();
  }, [speed, grainAmount, grainAnimated, interactive, clickSwirl, frozen, color0, color1, color2]);

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || typeof window === "undefined") return;

    const webgl = createWebglRenderer(canvas);
    let renderer: GrainientRenderer | null = null;
    if (webgl === "unavailable") {
      renderer = createCanvas2dRenderer(canvas);
    } else if (webgl !== "tainted") {
      renderer = webgl;
    }
    if (!renderer) return;

    let palette = resolvePalette(host, configRef.current.colors);
    let reduced = prefersReducedMotion(host);
    let visible = true;
    let width = 1;
    let height = 1;
    let raf = 0;
    let elapsed = 0;
    let lastTs = 0;

    const measure = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.resize(width, height, dpr);
    };

    const drawFrame = () => {
      const cfg = configRef.current;
      const p = pointerRef.current;
      const swirlAge = Math.max(0, (elapsed - p.swirlStart) / 1.35);
      const swirlStrength = cfg.clickSwirl && swirlAge < 1 ? (1 - swirlAge) * (1 - swirlAge) : 0;

      renderer.draw({
        width,
        height,
        time: elapsed,
        grain: Math.max(0, Math.min(1, cfg.grainAmount)),
        grainAnimated: cfg.grainAnimated && !reduced && !cfg.frozen,
        palette,
        pointerX: p.x,
        pointerY: p.y,
        pointerEnergy: cfg.interactive ? p.energy : 0,
        swirlX: p.swirlX,
        swirlY: p.swirlY,
        swirlAge: Math.min(1, swirlAge),
        swirlStrength,
      });
    };

    const tick = (ts: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0;
      lastTs = ts;

      const cfg = configRef.current;
      if (!cfg.frozen && !reduced) {
        elapsed += dt * Math.max(0, cfg.speed);
      }
      const p = pointerRef.current;
      p.elapsed = elapsed;
      const lerpFactor = Math.min(1, dt * 6);
      p.x += (p.targetX - p.x) * lerpFactor;
      p.y += (p.targetY - p.y) * lerpFactor;
      p.energy += (p.targetEnergy - p.energy) * Math.min(1, dt * 4);

      drawFrame();

      if (!reduced && !cfg.frozen && typeof window.requestAnimationFrame === "function") {
        raf = window.requestAnimationFrame(tick);
      }
    };

    const start = () => {
      if (raf || reduced || configRef.current.frozen || !visible || document.hidden) return;
      if (typeof window.requestAnimationFrame !== "function") return;
      lastTs = 0;
      raf = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (!raf) return;
      if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(raf);
      raf = 0;
    };

    repaintRef.current = () => {
      palette = resolvePalette(host, configRef.current.colors);
      drawFrame();
      if (configRef.current.frozen || reduced) stop();
      else start();
    };

    measure();
    drawFrame();
    setPainted(true);
    start();

    const unwatchMotion = watchReducedMotion(() => {
      reduced = prefersReducedMotion(host);
      if (reduced) {
        stop();
        drawFrame();
      } else {
        start();
      }
    });

    const unwatchTheme = watchTheme(() => {
      palette = resolvePalette(host, configRef.current.colors);
      drawFrame();
    });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        measure();
        drawFrame();
      });
      ro.observe(host);
    }

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) start();
        else stop();
      });
      io.observe(host);
    }

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      repaintRef.current = null;
      stop();
      unwatchMotion();
      unwatchTheme();
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.dispose();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (!interactive) return;
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const p = pointerRef.current;
    p.targetX = (e.clientX - rect.left) / rect.width;
    // Flip Y for WebGL UV space (0 at bottom, 1 at top).
    p.targetY = 1 - (e.clientY - rect.top) / rect.height;
    p.targetEnergy = 1;
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    pointerRef.current.targetEnergy = 0;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (!clickSwirl) return;
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const p = pointerRef.current;
    p.swirlX = (e.clientX - rect.left) / rect.width;
    p.swirlY = 1 - (e.clientY - rect.top) / rect.height;
    p.swirlStart = p.elapsed;
    repaintRef.current?.();
  };

  const c1 = colors?.[0] ?? "var(--primary)";
  const c2 = colors?.[1] ?? "var(--chart-2)";
  const c3 = colors?.[2] ?? "var(--chart-3)";
  const fallbackBg = [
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
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      className={cn("relative isolate overflow-hidden bg-background", className)}
      style={style}
      {...props}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ opacity: fxOpacity(opacity, gain) }}>
        {painted ? null : (
          <div data-fx-fallback="grainient" className="absolute inset-0" style={{ backgroundImage: fallbackBg }} />
        )}
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      {children ? <div className="relative z-10 h-full w-full">{children}</div> : null}
    </div>
  );
}
