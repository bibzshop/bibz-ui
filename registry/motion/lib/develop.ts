/**
 * A picture that arrives. One shader draws it at any point between nothing and
 * the photo, in the way asked for: out of focus, behind reeded glass, in dots
 * that grow, in cells that get finer, in a developing bath, along an edge of
 * light, or in lines that close up.
 *
 *   const develop = createDevelop({ host, canvas, src, kind: "dots", onReady });
 *   develop.to(1, 700, ease);   // carries on from where it is
 *
 * It paints only while it moves (or breathes), stops off screen, and at 1 it is
 * the photo itself: the `<img>` below can take over unseen.
 */
import { type Rgba, readFxInks } from "@/registry/fx/lib/dither-kit/colors";
import { loadScreenPicture, TONE_GLSL, toneUniforms } from "@/registry/fx/lib/dither-kit/screen";
import type { FrameLoop } from "@/registry/fx/lib/fx-core/frames";
import { createShaderLoop, screenRatio } from "@/registry/fx/lib/fx-core/shader";

export const DEVELOP_KINDS = ["focus", "reeded", "cells", "dots", "film", "curtain", "lines"] as const;
export type DevelopKind = (typeof DEVELOP_KINDS)[number];

const DEVELOP_GLSL = `${TONE_GLSL}
uniform float uKind;
uniform float uProgress;
uniform float uCell;
/** 1: something of the picture shows before it starts. */
uniform float uVeil;
/** 1: in the theme's inks, for a page that prints its pictures. */
uniform float uInked;
/** How much it stirs while it waits. */
uniform float uAlive;
uniform float uTurn;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uLight;

float inside(float d) { return clamp(d * uDpr + 0.5, 0.0, 1.0); }
/** How far a place is, 0…1, when each waits its turn \`w\` (0 first … 1 last). */
float turn(float w, float spread) { return clamp((uProgress * (1.0 + spread) - w) / spread, 0.0, 1.0); }
float ease(float k) { return k * k * (3.0 - 2.0 * k); }

/** The photo out of focus: a mip is square, seven taps around it are not. */
vec4 soft(vec2 px, float r) {
  if (r < 0.75) return shot(px, 1.0 / uDpr);
  vec4 c = shot(px, r) * 2.0;
  for (int i = 0; i < 7; i++) {
    float a = float(i) * 0.8976;
    c += shot(px + vec2(cos(a), sin(a)) * r * 1.1, r);
  }
  return c / 9.0;
}
vec4 own(vec2 px, float cell) {
  vec4 c = shot(px, cell);
  return uInked > 0.5 ? vec4(mix(uPaper, uInk, 0.35 + 0.65 * picture(px, cell)), c.a) : c;
}

void main() {
  vec2 px = pixel();
  vec2 p = px / uSize;
  float slope = (p.x * uSize.x + p.y * uSize.y) / (uSize.x + uSize.y);
  float cloud = 0.5 + 0.5 * flow(centred(px) * 1.4 + 3.0, uTime * 0.7);
  vec4 c;

  if (uKind < 0.5) {
    float k = ease(turn(mix(0.5, cloud, 0.8) * 0.75, 0.9));
    float blur = (1.0 - k) * 0.06 * sqrt(uSize.x * uSize.y) * (1.0 + uAlive * 0.5 * (cloud - 0.5));
    // It comes forward as it gets sharp.
    vec2 at = (px - 0.5 * uSize) * mix(0.93, 1.0, ease(uProgress)) + 0.5 * uSize;
    c = soft(at, blur);
    outColor = ink(c.rgb, c.a * max(uVeil, smoothstep(0.0, 0.45, k)));
    return;
  }
  if (uKind < 1.5) {
    float w = max(18.0, uSize.x / 22.0);
    float u = fract(px.x / w) - 0.5;
    float k = ease(turn(p.x * 0.8, 0.6));
    float glass = 1.0 - k;
    // Each rib is a lens: it turns its strip over.
    vec2 at = px - vec2(u * w * 2.6 * glass + sin(u * PI) * w * 1.4 * glass, 0.0);
    c = soft(at, glass * 7.0);
    float line = smoothstep(0.42, 0.5, abs(u)) * 0.22 - smoothstep(0.3, 0.0, abs(u + 0.24)) * 0.16;
    outColor = ink(clamp(c.rgb - line * glass, 0.0, 1.0), c.a * max(uVeil, smoothstep(0.0, 0.25, k)));
    return;
  }
  if (uKind < 2.5) {
    // Every step halves the cells; the matrix says which go first.
    float big = uCell * 4.0;
    vec2 block = floor(px / big);
    vec2 mid = (block + 0.5) * big;
    float order = bayer(ivec2(block));
    float stir = uAlive * 0.22 * flow(block * 0.35 + 5.0, uTime * 1.6);
    float k = turn(clamp((mid.x + mid.y) / (uSize.x + uSize.y) * 0.45 + order * 0.4 + stir, 0.0, 1.0), 0.7);
    float cell = k < 0.34 ? big : k < 0.6 ? big * 0.5 : k < 0.86 ? uCell : 0.0;
    if (cell == 0.0 && uInked < 0.5) {
      outColor = shot(px, 1.0 / uDpr);
      return;
    }
    cell = max(cell, uCell);
    vec2 id = floor(px / cell);
    vec2 at = (id + 0.5) * cell;
    c = shot(at, cell);
    float t = bayer(ivec2(id)) - 0.5;
    float v = picture(at, cell);
    if (uInked > 0.5) c.rgb = v + t * 0.9 > 0.5 ? uInk : uPaper;
    else if (k < 0.34) c.rgb = mix(uPaper, mix(uInk, c.rgb, 0.5), floor(v * 3.0 + t + 0.5) / 3.0);
    else c.rgb = clamp(floor(c.rgb * 5.0 + t + 0.5) / 5.0, 0.0, 1.0);
    outColor = ink(c.rgb, c.a * max(uVeil, step(0.001, k)));
    return;
  }
  if (uKind < 3.5) {
    mat2 m = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn));
    vec2 g = m * px;
    vec2 mid = (floor(g / uCell) + 0.5) * uCell;
    vec2 at = mid * m;
    float d = distance(g, mid);
    float wave = 0.5 + 0.5 * flow(centred(at) * 1.1 + 8.0, uTime * 0.9);
    vec2 from = centred(at) - vec2(-0.5, 0.45);
    float k = ease(turn(clamp(length(from) * 0.42 + (wave - 0.5) * 0.35, 0.0, 1.0), 0.55));
    float v = picture(at, uCell);
    // A small dot says how light the place is, a grown one is the place itself.
    float rest = uVeil * (0.16 + 0.2 * v) * (1.0 + uAlive * 0.9 * (wave - 0.5));
    float most = uInked > 0.5 ? 0.49 * sqrt(v) : 0.75;
    float r = uCell * mix(rest * (uInked > 0.5 ? 1.2 * sqrt(v) : 1.0), most, k);
    // Once they touch, the dot stops being one colour.
    c = mix(own(at, uCell), own(px, 1.0 / uDpr), uInked > 0.5 ? 0.0 : smoothstep(0.55, 1.0, k));
    if (uInked > 0.5) c.rgb = uInk;
    outColor = ink(c.rgb, c.a * inside(r - d) * step(0.2, r));
    if (uInked < 0.5) outColor = mix(outColor, shot(px, 1.0 / uDpr), smoothstep(0.97, 1.0, k));
    return;
  }
  if (uKind < 4.5) {
    // The bath: what is dense comes first, the colours last, the grain settles.
    c = shot(px, 1.0 / uDpr);
    float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
    float k = mix(uVeil * 0.22, 1.0, turn(cloud * 0.4, 0.8));
    float late = uNegative > 0.5 ? l : 1.0 - l;
    float dense = smoothstep(0.0, 1.0, k * 2.3 - late * 1.1);
    float grain = (hash(px * uDpr / 1.5 + floor(uTime * 24.0) * 17.0) - 0.5) * (1.0 - k) * 0.35;
    vec3 grey = mix(vec3(l), uInk, 0.18);
    vec3 col = mix(grey, c.rgb, smoothstep(0.35, 0.95, k));
    outColor = ink(clamp(mix(uPaper, col, dense) + grain * dense, 0.0, 1.0), c.a);
    return;
  }
  if (uKind < 5.5) {
    // A line of light crosses the picture and leaves it lit.
    float edge = uProgress * 1.24 - 0.12 + (p.y - 0.5) * 0.05;
    float d = p.x - edge;
    float w = 0.09;
    float past = smoothstep(w * 0.4, -w * 0.4, d);
    vec2 at = px + vec2(exp(-abs(d) / w) * 14.0 * (1.0 - past), 0.0);
    c = soft(at, exp(-abs(d) / w) * 5.0);
    float glow = exp(-abs(d + 0.016) / 0.024);
    vec3 lit = c.rgb + mix(vec3(1.0), uLight, 0.35) * glow * 0.75;
    outColor = ink(clamp(lit, 0.0, 1.0), c.a * max(past, uVeil * 0.22));
    return;
  }
  // Lines that thicken until they close.
  float row = (floor(px.y / uCell) + 0.5) * uCell;
  float k = ease(turn(p.x * 0.35 + row / uSize.y * 0.4, 0.6));
  float v = picture(vec2(px.x, row), uCell);
  float half_ = uCell * mix(uVeil * (0.08 + 0.18 * v), uInked > 0.5 ? 0.47 * v : 0.52, k);
  c = uInked > 0.5 ? vec4(uInk, 1.0) : mix(shot(vec2(px.x, row), uCell), shot(px, 1.0 / uDpr), smoothstep(0.6, 1.0, k));
  outColor = ink(c.rgb, c.a * inside(half_ - abs(px.y - row)) * step(0.15, half_));
}
`;

export interface DevelopOptions {
  /** The box: its size, its theme, and whether it is on screen. */
  readonly host: Element;
  readonly canvas: HTMLCanvasElement;
  readonly src: string;
  readonly kind: DevelopKind;
  /** Size of a dot, a cell or a line, px. */
  readonly cell?: number;
  /** Turn of the dots, radians (a printer's screen is at 45°). */
  readonly turn?: number;
  /** Something of the picture shows at 0. */
  readonly veil?: boolean;
  /** In the theme's inks, for a page that prints its pictures. */
  readonly inked?: boolean;
  readonly from?: number;
  /** The picture is loaded and its first frame painted. */
  readonly onReady?: () => void;
  /** It cannot be read, or there is no WebGL: show the `<img>` some other way. */
  readonly onRefused?: () => void;
}

export interface Develop {
  /** Goes to `progress` in `ms`, from where it is. `done` runs only if it gets there. */
  to(progress: number, ms: number, ease: (t: number) => number, done?: () => void): void;
  /** Stirs while it waits (a picture still being made), 0–1. */
  breathe(amount: number): void;
  dispose(): void;
}

const rgb = (c: Rgba) => c.slice(0, 3);

export function createDevelop(options: DevelopOptions): Develop {
  const { host, canvas, src, kind, cell = 10, turn = 0, veil = false, inked = false } = options;
  let loop: FrameLoop | null = null;
  let gone = false;
  let progress = options.from ?? 0;
  let alive = 0;
  let stirring = 0;
  let move: {
    from: number;
    to: number;
    ms: number;
    at: number;
    ease: (t: number) => number;
    done?: () => void;
  } | null = null;
  let inks = readFxInks(host);

  const wake = () => loop?.setAnimated(move !== null || alive > 0 || stirring > 0.01);
  const step = (dt: number) => {
    stirring += (alive - stirring) * (1 - Math.exp(-dt * 4));
    if (!move) return;
    move.at += dt * 1000;
    const t = Math.min(1, move.at / move.ms);
    progress = move.from + (move.to - move.from) * move.ease(t);
    if (t < 1) return;
    const { done, to } = move;
    progress = to;
    move = null;
    queueMicrotask(() => {
      if (gone) return;
      wake();
      done?.();
    });
  };

  const cancel = loadScreenPicture(
    src,
    (picture) => {
      let ready = false;
      loop = createShaderLoop({
        host,
        canvas,
        fragment: DEVELOP_GLSL,
        fps: 60,
        animated: false,
        // Out of focus or in motion, one pixel and a half per CSS px is plenty.
        ratio: (w, h) => screenRatio(w, h, 1.5),
        retint() {
          inks = readFxInks(host);
        },
        uniforms(_, dt) {
          step(dt);
          return {
            ...toneUniforms(picture, inks.dark, 1.1),
            uKind: DEVELOP_KINDS.indexOf(kind),
            uProgress: progress,
            uCell: cell,
            uVeil: veil ? 1 : 0,
            uInked: inked ? 1 : 0,
            uAlive: stirring,
            uTurn: turn,
            uPaper: rgb(inks.paper),
            uInk: rgb(inks.text),
            uLight: rgb(inks.ink),
          };
        },
        onPaint(painted) {
          if (ready || gone) return;
          ready = true;
          queueMicrotask(() => {
            if (!gone) (painted ? options.onReady : options.onRefused)?.();
          });
        },
      });
      if (!loop) options.onRefused?.();
      wake();
    },
    options.onRefused,
  );

  return {
    to(next, ms, ease, done) {
      if (loop?.reduced || ms <= 0) {
        progress = next;
        move = null;
        loop?.repaint();
        done?.();
        return;
      }
      // Half the way back takes half the time.
      const share = Math.max(0.25, Math.min(1, Math.abs(next - progress)));
      move = { from: progress, to: next, ms: ms * share, at: 0, ease, ...(done ? { done } : {}) };
      wake();
    },
    breathe(amount) {
      alive = loop?.reduced ? 0 : amount;
      wake();
    },
    dispose() {
      gone = true;
      cancel();
      loop?.dispose();
      loop = null;
      // An empty canvas holds no memory.
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}
