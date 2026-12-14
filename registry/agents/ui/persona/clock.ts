// One requestAnimationFrame loop for every procedural persona (low poly, morph): a persona joins
// it only while it is on screen and animated, the loop stops with the last one and while the tab
// is hidden. Off-screen personas also get `data-paused`, which pauses their CSS animations.
import * as React from "react";

type Draw = (t: number) => void;

const subscribers = new Map<object, { draw: Draw; fps: number; last: number }>();
let raf: number | null = null;

function tick(now: number) {
  raf = null;
  if (typeof document !== "undefined" && document.hidden) return;
  for (const s of [...subscribers.values()]) {
    if (now - s.last >= 1000 / s.fps - 2) {
      s.last = now;
      s.draw(now / 1000);
    }
  }
  if (subscribers.size > 0) raf = requestAnimationFrame(tick);
}

function onVisibility() {
  if (!document.hidden && subscribers.size > 0 && raf === null) raf = requestAnimationFrame(tick);
}

function join(key: object, draw: Draw, fps: number) {
  subscribers.set(key, { draw, fps, last: Number.NEGATIVE_INFINITY });
  if (subscribers.size === 1) document.addEventListener("visibilitychange", onVisibility);
  if (raf === null && !document.hidden) raf = requestAnimationFrame(tick);
}

function leave(key: object) {
  subscribers.delete(key);
  if (subscribers.size === 0) {
    document.removeEventListener("visibilitychange", onVisibility);
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
  }
}

/** Whether the element is on screen (true until known, and where IntersectionObserver is missing). */
export function usePersonaVisible(ref: React.RefObject<Element | null>, enabled: boolean): boolean {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      if (e) setVisible(e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled]);
  return visible;
}

/** Calls `draw(seconds)` on the shared loop while `running`; the latest `draw` is always used. */
export function usePersonaFrame(running: boolean, draw: Draw, fps = 60): void {
  const latest = React.useRef(draw);
  latest.current = draw;
  React.useEffect(() => {
    if (!running || typeof requestAnimationFrame === "undefined") return;
    const key = {};
    join(key, (t) => latest.current(t), fps);
    return () => leave(key);
  }, [running, fps]);
}
