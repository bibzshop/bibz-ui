"use client";

/**
 * SandAway — an element that turns to sand and leaves with the wind, or comes
 * back together out of it. Whatever it holds is what the grains are made of: a
 * photo, a card with its text, a row of a list.
 *
 *   <SandAway dissolved={removed} onComplete={(s) => s === "dissolved" && drop(id)}>
 *     <Card>…</Card>
 *   </SandAway>
 *
 * It can be turned back half-way. The grains are one draw call on the page's
 * shared WebGL context; without WebGL the element is swept away, under reduced
 * motion it fades.
 */
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { paintShader } from "@/registry/fx/lib/fx-core/shader";
import { likeness } from "@/registry/motion/lib/likeness";
import { useReducedMotion } from "@/registry/motion/lib/view";

export type SandDirection = "right" | "left" | "up" | "down" | "scatter";
export type SandTrigger = "manual" | "click" | "hover";

export interface SandAwayHandle {
  dissolve: () => void;
  reform: () => void;
  toggle: () => void;
}

export interface SandAwayProps extends React.ComponentPropsWithoutRef<"div"> {
  /** Controlled dissolved state. `true` = blown away into sand; `false` = solid. */
  dissolved?: boolean;
  /** Uncontrolled starting state. Default `false`. */
  defaultDissolved?: boolean;
  /** Fires when uncontrolled/triggered state toggles. */
  onDissolvedChange?: (dissolved: boolean) => void;
  /** Fires once the dissolve or reform animation settles. */
  onComplete?: (state: "dissolved" | "reformed") => void;
  /** Wind sweep direction. Default `"right"`. */
  direction?: SandDirection;
  /** Grain size in CSS pixels (2–6). Default `2`. */
  grainSize?: number;
  /** Animation duration in seconds. Default `0.9`. */
  duration?: number;
  /** Organic curl / drift noise intensity (0–2). Default `1`. */
  turbulence?: number;
  /** Wind push multiplier (0.5–2.5). Default `1`. */
  wind?: number;
  /** Built-in interaction trigger when uncontrolled. Default `"manual"`. */
  trigger?: SandTrigger;
  /** Optional convenience image URL (alternative to passing `children`). */
  src?: string;
  /** Alternative text when using `src`. */
  alt?: string;
  /** CSS aspect-ratio applied when using `src`. Default `"16 / 10"`. */
  aspectRatio?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

/** How far past the frame the grains may fly, px. */
const PAD = 96;
/** The most grains: past it they get larger. */
const MOST_GRAINS = 70_000;

/** Turns of the wind: where the sweep starts, and which way it blows. */
const WIND: Record<SandDirection, readonly [number, number]> = {
  right: [1, 0],
  left: [-1, 0],
  up: [0, -1],
  down: [0, 1],
  scatter: [0, 0],
};
/** Share of the time the sweep takes to cross, and how ragged its edge is. */
const SWEEP = 0.56;
const RAGGED = 0.14;

/* One point per grain. Its place says when it lifts, the wind and the eddies around it say where it goes. */
const GRAINS = `
uniform sampler2D uPicture;
uniform vec2 uBox;
uniform float uPad;
uniform float uStep;
uniform float uGone;
uniform vec2 uWind;
uniform float uPush;
uniform float uSwirl;
uniform float uLod;
out vec4 vColor;
out float vRound;

void main() {
  int cols = int(ceil(uBox.x / uStep));
  vec2 at = (vec2(float(gl_VertexID % cols), float(gl_VertexID / cols)) + 0.5) * uStep;
  vec2 n = at / uBox;
  bool burst = uWind == vec2(0.0);
  vec2 out_ = (n - 0.5) * uBox;
  float far = length(out_) / length(0.5 * uBox);
  float order = burst ? 1.0 - far : abs(uWind.x) > 0.5 ? (uWind.x > 0.0 ? n.x : 1.0 - n.x) : (uWind.y > 0.0 ? n.y : 1.0 - n.y);
  float edge = order * ${SWEEP};
  float lifts = max(0.0, edge + (dice(gl_VertexID, 0) - 0.5) * ${RAGGED});
  float t = clamp((uGone - lifts) / (0.33 + 0.04 * dice(gl_VertexID, 1)), 0.0, 1.0);
  vColor = textureLod(uPicture, n, uLod);
  // Not its turn yet: the element itself is still there. Just before, the grain already covers it.
  if (uGone < edge - ${RAGGED / 2} - 0.02 || t >= 1.0 || vColor.a < 0.03) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  vec2 way = burst ? normalize(out_ + 0.01) : uWind;
  float a = dice(gl_VertexID, 2);
  float b = dice(gl_VertexID, 3) - 0.5;
  float run = t * t * (1.9 - 0.9 * t) * uPush * (90.0 + 190.0 * a * a);
  // Neighbours share an eddy, so the sand leaves in streams rather than as a cloud.
  float eddy = sin(at.x * 0.017 + at.y * 0.031 + t * 3.4) + 0.6 * sin(at.y * 0.053 - at.x * 0.024 - t * 5.0);
  vec2 across = vec2(-way.y, way.x);
  vec2 px = at + way * run + across * (eddy * 26.0 * uSwirl + b * 30.0) * t;
  px.y -= (burst ? 0.0 : abs(way.x) * 26.0) * t * t * uPush * (0.4 + a);
  gl_Position = place(px + uPad);
  gl_PointSize = max(1.0, uStep * uDpr * mix(1.0, 0.45 + 0.4 * a, smoothstep(0.0, 0.5, t)));
  vRound = smoothstep(0.0, 0.25, t);
  vColor.rgb /= max(vColor.a, 0.001);
  vColor.a *= 1.0 - smoothstep(0.4, 1.0, t);
}`;
const GRAIN = `
in vec4 vColor;
in float vRound;
void main() {
  float d = length(gl_PointCoord - 0.5);
  outColor = ink(vColor.rgb, vColor.a * mix(1.0, smoothstep(0.55, 0.35, d), vRound));
}`;

/** What is left of the element once `gone` of the sand has lifted: the part ahead of the sweep, cut clean. */
function cut(direction: SandDirection, gone: number): string {
  if (gone <= 0) return "";
  const front = Math.min(1, Math.max(0, (gone + RAGGED / 2) / SWEEP));
  if (direction === "scatter") return `circle(${((1 - front) * 71).toFixed(2)}% at 50% 50%)`;
  const at = `${(front * 100).toFixed(2)}%`;
  // Its shadow stays whole on the sides that are still there.
  const sides = { down: 0, left: 1, up: 2, right: 3 }[direction];
  return `inset(${[0, 1, 2, 3].map((side) => (side === sides ? at : "-64px")).join(" ")})`;
}

export const SandAway = React.forwardRef<SandAwayHandle, SandAwayProps>(function SandAway(
  {
    dissolved: controlledDissolved,
    defaultDissolved = false,
    onDissolvedChange,
    onComplete,
    direction = "right",
    grainSize = 2,
    duration = 0.9,
    turbulence = 1,
    wind = 1,
    trigger = "manual",
    src,
    alt = "",
    aspectRatio = "16 / 10",
    effect = "inherit",
    className,
    style,
    children,
    onClick,
    onPointerEnter,
    onPointerLeave,
    ...props
  },
  ref,
) {
  const m = useMotionPreset();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(hostRef);
  const isControlled = controlledDissolved !== undefined;
  const [internalDissolved, setInternalDissolved] = React.useState(defaultDissolved);
  const isDissolved = isControlled ? controlledDissolved : internalDissolved;

  const contentRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const prevDissolvedRef = React.useRef<boolean>(isDissolved);
  const rafRef = React.useRef<number | null>(null);
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  // How far the sand has gone: 0 = solid, 1 = dissolved. Kept out of React state —
  // a render per frame would redraw the whole subtree.
  const progress = React.useRef(isDissolved ? 1 : 0);
  const [animating, setAnimating] = React.useState(false);

  const setDissolved = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalDissolved(next);
      onDissolvedChange?.(next);
    },
    [isControlled, onDissolvedChange],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      dissolve: () => setDissolved(true),
      reform: () => setDissolved(false),
      toggle: () => setDissolved(!isDissolved),
    }),
    [setDissolved, isDissolved],
  );

  React.useEffect(() => {
    const prev = prevDissolvedRef.current;
    prevDissolvedRef.current = isDissolved;
    if (prev === isDissolved) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const host = hostRef.current;
    const canvas = canvasRef.current;

    const finish = () => {
      progress.current = isDissolved ? 1 : 0;
      setAnimating(false);
      onCompleteRef.current?.(isDissolved ? "dissolved" : "reformed");
    };
    // Under reduced motion it fades, in CSS.
    if (reduced || !host || !canvas) return finish();

    const content = contentRef.current;
    const rect = host.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    const ctx = canvas.getContext("2d");
    if (!ctx || !content || w < 4 || h < 4) return finish();

    // A whole number of pixels per grain: side by side they are the picture, without a seam.
    const step = Math.max(2, Math.round(grainSize), Math.ceil(Math.sqrt((w * h) / MOST_GRAINS)));
    const ratio = Math.max(1, Math.round(step * Math.min(window.devicePixelRatio || 1, 2))) / step;
    // Grains fly past the frame, never past the page: that would make it scroll sideways.
    const page = document.documentElement;
    const cw = Math.ceil(w + PAD + Math.min(PAD, Math.max(0, page.clientWidth - rect.right)));
    const ch = Math.ceil(h + PAD + Math.min(PAD, Math.max(0, page.scrollHeight - rect.bottom - window.scrollY)));
    canvas.width = Math.round(cw * ratio);
    canvas.height = Math.round(ch * ratio);
    canvas.style.width = `${canvas.width / ratio}px`;
    canvas.style.height = `${canvas.height / ratio}px`;

    // Until the first frame it looks as it was left.
    content.style.clipPath = cut(direction, progress.current);
    const picture = { source: likeness(content, ratio), version: 0 };
    const points = { vertex: GRAINS, count: Math.ceil(w / step) * Math.ceil(h / step) };
    const [wx, wy] = WIND[direction];
    const totalMs = Math.max(240, duration * 1000);
    const dissolving = isDissolved;
    // Turned back half-way: carry on from where it is.
    const begun = dissolving ? progress.current : 1 - progress.current;
    let startTime = -1;

    setAnimating(true);

    const tick = (now: number) => {
      if (startTime < 0) startTime = now - begun * totalMs;
      const t = Math.min(1, (now - startTime) / totalMs);
      const gone = dissolving ? t : 1 - t;
      progress.current = gone;
      content.style.clipPath = cut(direction, gone);
      const painted = paintShader(
        ctx,
        GRAIN,
        {
          uSize: [canvas.width / ratio, canvas.height / ratio],
          uDpr: ratio,
          uTime: t,
          uPicture: picture,
          uBox: [w, h],
          uPad: PAD,
          uStep: step,
          uGone: gone,
          uWind: [wx, wy],
          uPush: wind,
          uSwirl: turbulence,
          uLod: Math.log2(step * ratio),
        },
        points,
      );
      // No WebGL: the sweep alone tells the story.
      if (!painted) content.style.opacity = `${1 - gone}`;
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else {
        // An empty canvas holds no memory.
        canvas.width = 0;
        canvas.height = 0;
        rafRef.current = null;
        // React sets it too, one frame later: a frame of the whole card, for something that just left.
        content.style.opacity = dissolving ? "0" : "1";
        content.style.clipPath = "";
        finish();
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isDissolved, direction, grainSize, duration, turbulence, wind, reduced]);

  // While it plays, the frames own the clip; the opacity only counts at rest, or under reduced motion.
  const contentStyle: React.CSSProperties = {
    opacity: isDissolved && !animating ? 0 : 1,
    ...(reduced ? { transition: `opacity ${Math.min(0.22, m.duration.base)}s ease` } : {}),
  };

  const handleClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (trigger === "click") setDissolved(!isDissolved);
    onClick?.(e);
  };

  // A click trigger is a button: reachable and pressed from the keyboard too.
  const asButton =
    trigger === "click"
      ? {
          role: "button",
          tabIndex: 0,
          "aria-pressed": isDissolved,
          onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
            if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
            e.preventDefault();
            setDissolved(!isDissolved);
          },
        }
      : undefined;

  const handleEnter: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (trigger === "hover") setDissolved(true);
    onPointerEnter?.(e);
  };

  const handleLeave: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (trigger === "hover") setDissolved(false);
    onPointerLeave?.(e);
  };

  return (
    <div
      ref={hostRef}
      data-slot="sand-away"
      data-state={isDissolved ? "dissolved" : "solid"}
      data-animating={animating ? "true" : "false"}
      {...asButton}
      {...effectProps(effect)}
      onClick={handleClick}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      className={cn(
        "relative select-none",
        trigger === "click" &&
          "cursor-pointer rounded-(--card-radius) outline-none focus-visible:ring-2 focus-visible:ring-ring",
        effectClass(effect),
        className,
      )}
      style={style}
      {...props}
    >
      <div
        ref={contentRef}
        data-slot="sand-away-content"
        inert={isDissolved && trigger === "manual"}
        className={cn("size-full", isDissolved && !animating && "pointer-events-none")}
        style={contentStyle}
      >
        {src ? (
          <div
            className="relative w-full overflow-hidden rounded-(--card-radius) border border-line surface-sunken bg-surface-sunken"
            style={{ aspectRatio }}
          >
            <img src={src} alt={alt} crossOrigin="anonymous" className="size-full object-cover" />
          </div>
        ) : (
          children
        )}
      </div>

      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-slot="sand-away-canvas"
        className="pointer-events-none absolute z-30"
        style={{
          left: -PAD,
          top: -PAD,
          display: animating ? undefined : "none",
        }}
      />
    </div>
  );
});
