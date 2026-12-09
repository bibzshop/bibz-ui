// How much the mascot may move: the OS "reduce motion" setting, then the theme engine's
// `data-motion` attribute (`reduced`).
// Copied from Maestro (packages/ui/src/bot/motion.ts), Leo's own code.
import { MOTION_ATTRIBUTE, REDUCED_MOTION_QUERY } from "./constants";

/** `full`: everything; `reduced`: the mood without its tic, slowed down; `none`: one still frame. */
export type BotMotion = "full" | "reduced" | "none";

export function readBotMotion(el: Element | null): BotMotion {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return "none";
  }
  if (typeof document === "undefined") return "full";
  const host = el?.closest(`[${MOTION_ATTRIBUTE}]`) ?? document.documentElement;
  const value = host.getAttribute(MOTION_ATTRIBUTE);
  if (value === "reduced") return "reduced";
  return value === "none" ? "none" : "full";
}
