import { type RefObject, useEffect, useState, useSyncExternalStore } from "react";
import { useTheme } from "@/registry/core/lib/theme";

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

/** The OS setting or the theme's own `motion: "reduced"`. */
export function useReducedMotion(): boolean {
  const { theme } = useTheme();
  const os = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  return os || theme.motion === "reduced";
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True while the element is near the viewport. */
export function useInView(ref: RefObject<Element | null>, rootMargin = "200px", once = false): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e || (once && !e.isIntersecting)) return;
        setSeen(e.isIntersecting);
        if (once && e.isIntersecting) io.disconnect();
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, once]);
  return seen;
}

/*
 * Mounting thirty live demos at once is one long task. The queue lets them in
 * one per idle slot, so the first frame paints and the pointer stays smooth.
 */
const queue: (() => void)[] = [];
let draining = false;
const idle = (cb: () => void) => {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 120 });
  else setTimeout(cb, 16);
};

function drain() {
  const next = queue.shift();
  if (!next) {
    draining = false;
    return;
  }
  next();
  idle(drain);
}

export function enqueueMount(cb: () => void): () => void {
  queue.push(cb);
  if (!draining) {
    draining = true;
    idle(drain);
  }
  return () => {
    const i = queue.indexOf(cb);
    if (i >= 0) queue.splice(i, 1);
  };
}

/** Any CSS colour (oklch included) as `rgb()`, by letting a canvas parse it. */
export function toRgb(css: string): string {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx) return "#888";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}
