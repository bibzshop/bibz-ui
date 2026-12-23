/** Static canvases (gauge, logo, empty state): paint once, repaint on theme, size or setting changes. */
import { type RefObject, useEffect, useState } from "react";

import { readEffectColors } from "./colors";
import type { PaintColors } from "./static";
import { useThemeTick } from "./theme-watch";

/** Paints a static canvas, and repaints it on every theme, size or setting change. */
export function usePaint(
  ref: RefObject<HTMLCanvasElement | null>,
  paint: (canvas: HTMLCanvasElement, colors: PaintColors) => void,
  deps: readonly unknown[],
): void {
  const tick = useThemeTick(ref);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `deps` is the caller's list.
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const c = readEffectColors(canvas);
    paint(canvas, { accent: c.accent, hot: c.hot, muted: c.muted, glow: c.glow });
  }, [ref, tick, ...deps]);
}

/** An element's width in CSS px, followed with `ResizeObserver` (0 until known). */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) setWidth(last.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}
