"use client";

/**
 * DitherGauge — a meter drawn as a strip of dithered dots: a faint track, the
 * filled part in the accent with a hot dithered leading edge, gliding to a new
 * value.
 *
 *   <DitherGauge value={0.62} label="Monthly budget" />
 *
 * Main props: `value` (0–1), `label` (what it measures, for assistive tech),
 * `valueText`, `dither` (false = solid dots), `frozen`. A static canvas,
 * repainted on theme or size changes; the glide is skipped under reduced motion.
 */
import { type ReactNode, useEffect, useRef } from "react";

import { clamp01 } from "@/registry/fx/lib/dither-kit/core";
import { paintGauge } from "@/registry/fx/lib/dither-kit/static";
import { motionAllowed } from "@/registry/fx/lib/dither-kit/theme-watch";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { useElementWidth, usePaint } from "@/registry/fx/lib/dither-kit/use-paint";

export interface DitherGaugeProps {
  /** 0–1. */
  value: number;
  /** What the gauge measures. */
  label: string;
  /** Spoken value; defaults to the percentage. */
  valueText?: string;
  /** Dithered cells (default) or solid ones. */
  dither?: boolean;
  className?: string;
  /** No glide toward a new value (reference captures). */
  frozen?: boolean;
}

/** A dithered meter (usage, progress). */
export function DitherGauge(props: DitherGaugeProps): ReactNode {
  const dither = { enabled: props.dither ?? true };
  const value = clamp01(props.value);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = useElementWidth(wrap);
  /** What is on the canvas now, and how to draw another value there. */
  const shown = useRef(value);
  const paint = useRef<(v: number) => void>(() => {});
  usePaint(
    canvas,
    (el, colors) => {
      paint.current = (v) => {
        if (width >= 1) paintGauge(el, width, T.gauge.height, v, dither.enabled, colors);
      };
      paint.current(shown.current);
    },
    [width, dither.enabled],
  );

  // The glide draws on the canvas itself: React renders once per value, not once per frame.
  useEffect(() => {
    const start = shown.current;
    if (props.frozen || start === value || document.hidden || !motionAllowed(canvas.current)) {
      shown.current = value;
      paint.current(value);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const step = (now: number) => {
      t0 ||= now;
      const k = clamp01((now - t0) / T.gauge.animateMs);
      shown.current = start + (value - start) * (1 - (1 - k) ** 3);
      paint.current(shown.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, props.frozen]);

  return (
    <div
      ref={wrap}
      role="meter"
      aria-label={props.label}
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={value}
      aria-valuetext={props.valueText ?? `${Math.round(value * 100)}%`}
      className={["w-full", props.className].filter(Boolean).join(" ")}
      style={{ height: T.gauge.height }}
    >
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
      <canvas ref={canvas} aria-hidden="true" className="block" style={{ width, height: T.gauge.height }} />
    </div>
  );
}
