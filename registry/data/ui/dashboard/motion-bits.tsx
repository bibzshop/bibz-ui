"use client";

/**
 * The dashboard's small motion kit: numbers that count up, a "has it
 * landed yet" flag for CSS transitions that grow from zero, and the size of a tile body
 * so a renderer can shed detail when the user shrinks its tile.
 *
 * Every timing comes from the live motion preset (the style's tempo); reduced motion
 * (OS or the in-app switch) renders the final state at once.
 */
import * as React from "react";
import { animate } from "motion/react";

import { useMotionPreset } from "@/registry/core/lib/motion";

/** True once the element has painted at its starting state — flip a CSS value on it. */
export function useLanded(): boolean {
  const { reduced } = useMotionPreset();
  const [landed, setLanded] = React.useState(false);
  React.useEffect(() => {
    if (reduced) {
      setLanded(true);
      return;
    }
    // Two frames: the first paints the zero state, the second starts the transition.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setLanded(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [reduced]);
  return landed || reduced;
}

/**
 * A number counting up from zero to `value`, formatted by `format` at every step. The
 * final text is what assistive tech reads (once); the rolling digits are hidden from it.
 */
export function CountUp({
  value,
  format,
  className,
}: {
  readonly value: number;
  readonly format: (v: number) => string;
  readonly className?: string | undefined;
}) {
  const preset = useMotionPreset();
  const [shown, setShown] = React.useState(preset.reduced ? value : 0);
  const fromRef = React.useRef(preset.reduced ? value : 0);

  React.useEffect(() => {
    if (preset.reduced) {
      fromRef.current = value;
      setShown(value);
      return;
    }
    const controls = animate(fromRef.current, value, {
      // A count reads best a bit slower than a UI transition: two "slower" beats.
      duration: preset.duration.slower * 2,
      ease: preset.ease.enter,
      onUpdate: (v) => {
        fromRef.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, preset.reduced, preset.duration.slower, preset.ease.enter]);

  const final = format(value);
  if (preset.reduced) return <span className={className}>{final}</span>;
  const rolling = Number.isInteger(value) ? Math.round(shown) : shown;
  return (
    <span className={className}>
      <span className="sr-only">{final}</span>
      <span aria-hidden>{format(rolling)}</span>
    </span>
  );
}

/** The content-box size of `ref`'s element, live (ResizeObserver). 0×0 until measured. */
export function useElementSize<T extends HTMLElement>(): [
  React.RefObject<T | null>,
  { readonly width: number; readonly height: number },
] {
  const ref = React.useRef<T | null>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}

/** Stable, url()-safe ids for SVG defs (React's ids carry colons). */
export function useSvgId(prefix: string): string {
  return `${prefix}-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
