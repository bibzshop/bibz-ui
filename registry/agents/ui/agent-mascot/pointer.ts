// The pointer position, tracked only while an animated mascot reads it (the eyes' gaze).
// Copied from Maestro (packages/ui/src/bot/pointer.ts), Leo's own code.
import { BOT_GAZE } from "./constants";

let last: { x: number; y: number; at: number } | null = null;
let users = 0;

const onMove = (e: PointerEvent): void => {
  last = { x: e.clientX, y: e.clientY, at: performance.now() };
};

/** Starts tracking the pointer; returns the stop function. */
export function trackPointer(): () => void {
  if (users === 0) window.addEventListener("pointermove", onMove, { passive: true });
  users += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    users -= 1;
    if (users === 0) {
      window.removeEventListener("pointermove", onMove);
      last = null;
    }
  };
}

/**
 * Gaze -1…1 toward the pointer, seen from the head's centre; `null` when the pointer has been
 * still for a few seconds (the mascot then looks around).
 */
export function gazeToward(
  rect: { left: number; top: number; width: number; height: number },
  headU: number,
  nowMs: number,
): { x: number; y: number } | null {
  if (!last || nowMs - last.at > BOT_GAZE.idleAfter * 1000 || rect.width <= 0) return null;
  const hx = rect.left + rect.width * headU;
  const hy = rect.top + rect.height * 0.5;
  const reach = Math.max(BOT_GAZE.reachMin, rect.height * BOT_GAZE.reachHeights);
  return { x: Math.tanh((last.x - hx) / reach), y: Math.tanh((last.y - hy) / reach) };
}
