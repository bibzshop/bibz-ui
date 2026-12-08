// The look dice: a random look with the original weights, and a seeded generator for stable picks.
// Copied from Maestro (packages/ui/src/bot/random.ts), Leo's own code.
import { ACCENT_PRESETS, BOT_PARTS, type BotLook, DEFAULT_BOT_LOOK } from "./types";

/** Uniform draw in [0, 1) (`Math.random` by default). */
export type Rng = () => number;

/** Deterministic generator (mulberry32) from an integer seed. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))] as T;
}

/** A random look. The draw order is the original's, so a seed always gives the same look. */
export function randomBotLook(rng: Rng = Math.random): BotLook {
  const bool = () => rng() < 0.5;
  const out = { ...DEFAULT_BOT_LOOK };
  out.head = pick(BOT_PARTS.head, rng);
  out.eyes = pick(BOT_PARTS.eyes, rng);
  // The classic mouth weighs twice.
  out.mouth = pick(["classic", "classic", "grill", "fangs"] as const, rng);
  out.antenna = pick(BOT_PARTS.antenna, rng);
  out.ears = pick(BOT_PARTS.ears, rng);
  out.hat = bool() ? pick(BOT_PARTS.hat, rng) : "none";
  out.face = bool() ? pick(BOT_PARTS.face, rng) : "none";
  out.neck = bool() ? pick(BOT_PARTS.neck, rng) : "none";
  out.body = pick(["classic", "classic", "float", "wheel"] as const, rng);
  out.color = pick(["accent", ...ACCENT_PRESETS] as const, rng);
  out.dots = pick(["round", "round", "square", "diamond"] as const, rng);
  out.trait = pick(BOT_PARTS.trait, rng);
  return out;
}
