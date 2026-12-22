/** On a phone, a swipe on the demo brings the next component of the shelf. */
import { type RefObject, useEffect } from "react";

/** Elements that own a sideways drag of their own: the page swipe leaves them alone. */
const NO_SWIPE =
  "input, textarea, select, canvas, video, [role=slider], [role=scrollbar], [contenteditable=true], [draggable=true], [data-no-swipe], [data-slot*=swipe], [data-slot*=carousel], [data-slot*=drawer], [data-slot*=kanban], [data-slot*=sortable], [data-slot*=gantt], [data-slot*=image-compare], [data-slot*=duel], .react-flow, .excalidraw, .rbc-calendar";

/**
 * True when the touch starts on something that may move sideways itself: a
 * listed control, an element that changed `touch-action` (drag libraries do),
 * or a container that scrolls horizontally.
 */
function ownsSidewaysDrag(target: EventTarget | null, root: HTMLElement) {
  let el = target instanceof Element ? target : null;
  if (el?.closest(NO_SWIPE)) return true;
  while (el && el !== root) {
    const css = getComputedStyle(el);
    if (css.touchAction !== "auto" && css.touchAction !== "manipulation") return true;
    if (/(auto|scroll)/.test(css.overflowX) && el.scrollWidth > el.clientWidth + 2) return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Swipe left or right on `ref` to leave for a neighbour. The element follows
 * the finger, then either goes (direction-aware page transition) or springs back.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, go: (dir: -1 | 1) => boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let axis: "x" | "y" | null = null;
    let live = false;
    const set = (v: number, animate: boolean) => {
      el.style.transition = animate ? "translate 280ms var(--motion-ease-spring, ease-out), opacity 280ms" : "none";
      el.style.translate = v ? `${v}px 0` : "";
      el.style.opacity = v ? String(1 - Math.min(Math.abs(v) / 600, 0.4)) : "";
    };
    const start = (e: TouchEvent) => {
      live = e.touches.length === 1 && !ownsSidewaysDrag(e.target, el);
      if (!live) return;
      const t = e.touches[0];
      if (!t) return;
      x0 = t.clientX;
      y0 = t.clientY;
      dx = 0;
      axis = null;
    };
    const move = (e: TouchEvent) => {
      if (!live) return;
      const t = e.touches[0];
      if (!t) return;
      const mx = t.clientX - x0;
      const my = t.clientY - y0;
      if (!axis && Math.hypot(mx, my) > 10) axis = Math.abs(mx) > Math.abs(my) * 1.4 ? "x" : "y";
      if (axis !== "x") return;
      dx = mx;
      set(dx * 0.55, false);
    };
    const end = () => {
      if (!live || axis !== "x") return;
      live = false;
      if (Math.abs(dx) > 70 && go(dx < 0 ? 1 : -1)) return;
      set(0, true);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [ref, go]);
}
