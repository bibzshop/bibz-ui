"use client";

/**
 * DitherGauge — a meter drawn as a strip of dithered dots: a faint track, the
 * filled part in the accent with a hot dithered leading edge, gliding to a new
 * value. Copied from Maestro (`packages/ui/src/effects/dither-gauge.tsx`).
 *
 *   <DitherGauge value={0.62} label="Monthly budget" />
 *
 * Main props: `value` (0–1), `label` (what it measures, for assistive tech),
 * `valueText`, `dither` (false = solid dots), `frozen`. A static canvas,
 * repainted on theme or size changes; the glide is skipped under reduced motion.
 */
import { type ReactNode, useEffect, useRef, useState } from "react";

import { clamp01 } from "@/registry/fx/lib/dither-kit/core";
import { paintGauge } from "@/registry/fx/lib/dither-kit/static";
import { motionAllowed } from "@/registry/fx/lib/dither-kit/theme-watch";
import { ditherTokens as T } from "@/registry/fx/lib/dither-kit/tokens";
import { useElementWidth, usePaint } from "@/registry/fx/lib/dither-kit/use-paint";

/** The shown value: jumps to the target, or glides over `animateMs` when motion is allowed. */
function useAnimatedValue(target: number, animate: boolean): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (!animate || start === target || document.hidden || !motionAllowed(null)) {
      from.current = target;
      setShown(target);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const step = (now: number) => {
      t0 ||= now;
      const k = clamp01((now - t0) / T.gauge.animateMs);
      const eased = 1 - (1 - k) ** 3;
      const v = start + (target - start) * eased;
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, animate]);
  return shown;
}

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
  const shown = useAnimatedValue(value, !props.frozen);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = useElementWidth(wrap);
  usePaint(
    canvas,
    (el, colors) => {
      if (width >= 1) paintGauge(el, width, T.gauge.height, shown, dither.enabled, colors);
    },
    [width, shown, dither.enabled],
  );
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
