"use client";

/**
 * DitherField — a full-frame procedural dither on the GPU: WebGL2 (a fragment
 * shader), with a canvas 2D fallback when WebGL is unavailable or the context
 * is lost. Copied from Maestro (`packages/ui/src/effects/dither-canvas.tsx`).
 *
 *   <DitherField mode="embers" pattern="dots" />
 *   <DitherField mode="scan" pattern="squares" cell=6 gain=0.8 />
 *
 * Main props: `mode` (the field: noise, embers, scan, ambient), `pattern` (dots,
 * squares, crosses, ascii), `cell`, `levels`, `gain` (× the Texture dial),
 * `frozen`. Colours follow `--fx-ink` / the accent. Nothing is drawn on a
 * hidden tab or off-screen; under reduced motion only a frozen field
 * (`frozen`, `freezeOnReduced`) is drawn, as a still frame.
 */
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

import { type EffectColors, type Rgba, readEffectColors } from "@/registry/fx/lib/dither-kit/colors";
import type { DitherPattern } from "@/registry/fx/lib/dither-kit/core";
import { useMotionAllowed, watchTheme } from "@/registry/fx/lib/dither-kit/theme-watch";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import type { DitherBackend, DitherFrame } from "./backend";
import { createCanvas2dBackend } from "./backend-canvas2d";
import { createWebglBackend } from "./backend-webgl";
import { ambientCadence, ambientGain } from "./cadence";
import type { DitherMode, DitherZone } from "./fields";
import { DitherLoop } from "./loop";

export interface DitherFieldProps {
  /** The value field: `noise` (grain), `embers`, `scan` or `ambient` (edges, driven by activity). */
  mode?: DitherMode;
  /** Cell side in CSS px. */
  cell?: number;
  /** Gain 0–1, multiplied by the Texture dial (`--texture-gain`). */
  gain?: number;
  /** Activity 0–1 (`ambient` field). */
  activity?: number;
  /** Attention 0–1 (`ambient` field): the ink pulls to amber and pulses. */
  attention?: number;
  /**
   * Adaptive cadence of the ambient field: 24/10/6 fps by work and focus,
   * frozen (0 fps) after a few calm seconds. No effect outside `ambient`.
   */
  adaptive?: boolean;
  /** Reduced motion: draw ONE still frame (default) — `false` draws nothing. */
  freezeOnReduced?: boolean;
  /** A zone to spare (CSS px), e.g. behind the content. */
  zone?: DitherZone;
  levels?: number;
  /** How a cell is drawn: dots (default), squares, crosses, ASCII (canvas 2D only). */
  pattern?: DitherPattern;
  /** Share of the field kept inside the spared zone. */
  zoneFloor?: number;
  /** Frames per second; otherwise by field and activity. */
  fps?: number;
  /** Off: nothing is drawn, the canvas is cleared. */
  enabled?: boolean;
  /** Frozen: one still frame. `true` = the reference time, a number = that time (seconds). */
  frozen?: boolean | number;
  /** Forces the canvas 2D fallback (tests, captures). */
  forceCanvas2d?: boolean;
  className?: string;
  style?: CSSProperties;
}

interface Latest {
  props: DitherFieldProps;
  colors: EffectColors | null;
  activity: number;
  attention: number;
  focused: boolean;
}

/** Pulls a colour toward another (`k` 0–1); no effect at 0, so without attention. */
function tintToward(c: Rgba, to: readonly number[], k: number): Rgba {
  if (k <= 0) return c;
  const m = (i: number) => (c[i] ?? 0) + ((to[i] ?? 0) - (c[i] ?? 0)) * k;
  return [m(0), m(1), m(2), c[3]];
}

function restFps(mode: DitherMode, activity: number, fps: number | undefined): number {
  if (fps !== undefined) return fps;
  if (mode === "ambient" || mode === "embers") {
    return activity < T.embers.quietActivity ? T.fpsRest : T.fpsActive;
  }
  return T.fpsBackground;
}

function effectiveGain(latest: Latest): number {
  const { props, colors } = latest;
  const base = props.gain ?? 1;
  const theme = colors?.dither ?? T.fallbackDither;
  if (props.mode !== "ambient") return base * theme;
  // Ambient field: the intensity alone sets the gain (reference = the default intensity), no
  // resting attenuation: the field's shape (breathing, rare sparks) keeps it quiet.
  return ambientGain(base, theme);
}

export function DitherField(props: DitherFieldProps): ReactNode {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const motionOk = useMotionAllowed(ref);
  const latest = useRef<Latest>({
    props,
    colors: null,
    activity: 0,
    attention: 0,
    focused: typeof document === "undefined" || document.hasFocus(),
  });
  const loopRef = useRef<DitherLoop | null>(null);
  const applyRef = useRef<() => void>(() => {});
  const motionOkRef = useRef(motionOk);
  motionOkRef.current = motionOk;
  // ASCII has no WebGL atlas: it draws in canvas 2D (automatic fallback).
  const useCanvas2d = fallback || props.forceCanvas2d === true || props.pattern === "ascii";

  latest.current.props = props;

  // The renderer (and the loop) for this canvas.
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let backend: DitherBackend | null = null;
    if (!useCanvas2d) {
      const gl = createWebglBackend(canvas);
      if (gl === "tainted") {
        setFallback(true); // the canvas is held by WebGL: mount another one for 2D
        return;
      }
      if (gl !== "unavailable") backend = gl;
    }
    backend ??= createCanvas2dBackend(canvas);
    if (!backend) {
      setUnavailable(true);
      return;
    }
    const kind = backend.kind;

    const loop = new DitherLoop(canvas, backend, {
      ...(latest.current.props.mode === "ambient" ? { maxDpr: T.ambient.maxDpr } : {}),
      frame(time, dt): DitherFrame {
        const l = latest.current;
        const p = l.props;
        const target = p.activity ?? 0;
        const tau = target > l.activity ? T.embers.attackTau : T.embers.decayTau;
        l.activity += (target - l.activity) * (1 - Math.exp(-dt / tau));
        const colors = l.colors ?? readEffectColors(canvas);
        l.attention += ((p.attention ?? 0) - l.attention) * (1 - Math.exp(-dt / T.embers.decayTau));
        const cell =
          p.cell ??
          (p.pattern === "ascii" ? T.pattern.asciiCell : kind === "canvas2d" ? T.cellSizeFallback : T.cellSize);
        const w = canvas.clientWidth || canvas.getBoundingClientRect().width;
        const h = canvas.clientHeight || canvas.getBoundingClientRect().height;
        return {
          mode: p.mode ?? "noise",
          width: w,
          height: h,
          time: typeof p.frozen === "number" ? p.frozen : time,
          cell,
          gain: effectiveGain(l),
          activity: l.activity,
          attention: l.attention,
          glow: colors.glow,
          zone: p.zone ?? null,
          levels: p.levels ?? T.levels,
          pattern: p.pattern ?? "dots",
          zoneFloor: p.zoneFloor ?? 0,
          ink: tintToward(colors.ink, T.ambient.amber, l.attention),
          hot: tintToward(colors.hot, T.ambient.attentionHot, l.attention),
        };
      },
    });
    loopRef.current = loop;

    const apply = () => {
      const l = latest.current;
      const p = l.props;
      l.colors ??= readEffectColors(canvas);
      const reducedHold = p.freezeOnReduced !== false && !motionOkRef.current;
      const frozen = (p.frozen !== undefined && p.frozen !== false) || reducedHold;
      if (frozen) {
        l.activity = p.activity ?? 0;
        l.attention = p.attention ?? 0;
      }
      const cadence =
        p.adaptive === true && p.mode === "ambient"
          ? ambientCadence({
              activity: p.activity ?? 0,
              attention: p.attention ?? 0,
              focused: l.focused,
            })
          : null;
      loop.configure({
        active: (p.enabled ?? true) && (motionOkRef.current || reducedHold) && effectiveGain(l) > 0,
        animated: !frozen,
        fps: cadence?.fps ?? restFps(p.mode ?? "noise", l.activity, p.fps),
        calmAfter: cadence?.calmAfter ?? null,
      });
      loop.invalidate();
    };
    applyRef.current = apply;

    const unwatchTheme = watchTheme(() => {
      latest.current.colors = readEffectColors(canvas);
      apply();
    });
    // Window focus changes the cadence and the calm delay.
    const onFocus = (focused: boolean) => () => {
      latest.current.focused = focused;
      apply();
    };
    const gainFocus = onFocus(true);
    const loseFocus = onFocus(false);
    window.addEventListener("focus", gainFocus);
    window.addEventListener("blur", loseFocus);
    // A gesture restarts a field frozen after the calm (never a mere hover: too frequent).
    const onGesture = () => loop.wake();
    const gestures = ["pointerdown", "keydown", "wheel"] as const;
    for (const name of gestures) window.addEventListener(name, onGesture, { passive: true });
    const onLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    latest.current.colors = readEffectColors(canvas);
    apply();

    return () => {
      unwatchTheme();
      window.removeEventListener("focus", gainFocus);
      window.removeEventListener("blur", loseFocus);
      for (const name of gestures) window.removeEventListener(name, onGesture);
      canvas.removeEventListener("webglcontextlost", onLost);
      loop.dispose();
      loopRef.current = null;
      applyRef.current = () => {};
    };
  }, [useCanvas2d]);

  // On every render: the props or the motion setting may have changed.
  useEffect(() => {
    applyRef.current();
  });

  if (unavailable) {
    // No canvas at all: a static CSS dot screen in the ink, as loud as the field would be.
    return (
      <div
        aria-hidden="true"
        data-engine="css"
        className={["pointer-events-none block size-full", props.className].filter(Boolean).join(" ")}
        style={{
          backgroundImage: "radial-gradient(circle at center, var(--primary) 0 30%, transparent 34%)",
          backgroundSize: `${props.cell ?? T.cellSize}px ${props.cell ?? T.cellSize}px`,
          opacity: `calc(0.3 * ${props.gain ?? 1} * var(--texture-gain, 1))`,
          maskImage: "linear-gradient(to top, #000, transparent 70%)",
          ...props.style,
        }}
      />
    );
  }

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable.
    <canvas
      key={useCanvas2d ? "canvas2d" : "webgl"}
      ref={ref}
      aria-hidden="true"
      data-pattern={props.pattern ?? "dots"}
      data-engine={useCanvas2d ? "canvas2d" : "webgl"}
      className={["pointer-events-none block size-full", props.className].filter(Boolean).join(" ")}
      style={props.style}
    />
  );
}
