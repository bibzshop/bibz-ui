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
 * Long pages of live demos. A demo mounts when it comes near the screen and is dropped once it is
 * far, one per idle slot, and none while the page flies past: what nobody can read is not drawn.
 */
const nearCallbacks = new WeakMap<Element, (near: boolean) => void>();
const observer = (rootMargin: string, react: (e: IntersectionObserverEntry) => void) => {
  let io: IntersectionObserver | undefined;
  return () => {
    io ??= new IntersectionObserver((entries) => entries.forEach(react), { rootMargin });
    return io;
  };
};
const arriving = observer("300px 0px", (e) => e.isIntersecting && nearCallbacks.get(e.target)?.(true));
const leaving = observer("1200px 0px", (e) => !e.isIntersecting && nearCallbacks.get(e.target)?.(false));

/** True from 300 px before the screen until 1200 px after it. */
export function useNear(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    nearCallbacks.set(el, setNear);
    arriving().observe(el);
    leaving().observe(el);
    return () => {
      nearCallbacks.delete(el);
      arriving().unobserve(el);
      leaving().unobserve(el);
    };
  }, [ref]);
  return near;
}

const queue: (() => void)[] = [];
let draining = false;
let flying = false;
let lastY = 0;
let lastAt = 0;
let landed = 0;
/** Faster than this, in px per ms, nothing on the page can be read. */
const FAST = 3;
if (typeof window !== "undefined")
  window.addEventListener(
    "scroll",
    () => {
      const now = performance.now();
      flying = now - lastAt < 200 && Math.abs(window.scrollY - lastY) / Math.max(now - lastAt, 1) > FAST;
      lastY = window.scrollY;
      lastAt = now;
      window.clearTimeout(landed);
      landed = window.setTimeout(() => {
        flying = false;
      }, 100);
    },
    { passive: true },
  );
const idle = (cb: () => void) => {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 120 });
  else setTimeout(cb, 16);
};

function drain() {
  if (flying) {
    setTimeout(drain, 60);
    return;
  }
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
