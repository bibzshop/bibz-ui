// The mascot's numbers: grid, sizes, timings, dot thresholds, and its own preset palette.
// Theme colours are not here: they come from CSS custom properties (see `palette.ts`).
// Copied from Maestro (packages/ui/src/bot/constants.ts), Leo's own code.
import type { Rgba } from "./color";
import type { AccentPreset } from "./types";

export const BOT_COLS = 47;
export const BOT_ROWS = 27;
/** The head's resting position (origin of stage coordinates). */
export const BOT_HOME_X = 23;
export const BOT_HOME_Y = 13;
/** Columns kept when framing the head only. */
export const BOT_HEAD_COLS = 27;
/** A cell is `size / BOT_SIZE_DIVISOR` px. */
export const BOT_SIZE_DIVISOR = 21.6;

/** Common sizes (head height, antenna included, in CSS px). */
export const BOT_SIZES = { badge: 22, small: 28, medium: 54, large: 84, huge: 160 } as const;

/** Default frozen time, in seconds. */
export const BOT_FROZEN_TIME = 1000.6;

/** Clock offset per `seed`. */
export const BOT_SEED_PERIOD = 97;
export const BOT_SEED_STEP = 1.37;
/** Period of a mood replayed in a loop (head framing). */
export const BOT_LOOP_PERIOD = 30;
export const BOT_LOOP_PERIOD_CELEBRATING = 6;

/** Length of the dithered dissolve between two moods, in seconds. */
export const BOT_TRANSITION = 0.5;

/** Dot rendering thresholds. */
export const DOT = {
  full: 0.86,
  midFrom: 0.45,
  midBands: [0.6, 0.75],
  lowGain: 2.1,
  litRadius: 0.42,
  litRadiusSmall: 0.56,
  glowRadius: 0.38,
  glowRadiusSmall: 0.52,
  smallPitch: 2,
  offRadius: 0.17,
  bloomRadius: 0.85,
  bloomFrom: 2.2,
  squareHalf: 0.92,
  diamondHalf: 1.18,
  // Opacity per class: background, bloom, the three mid bands, dithered (smoke denser).
  alphaOff: 0.06,
  alphaBloom: 0.07,
  alphaLow: 0.36,
  alphaLowSmoke: 0.4,
  alphaMid: [0.42, 0.58, 0.78],
  // Under `smallPitch` the dots merge into a tint: denser, or the face washes out.
  alphaLowSmall: 0.6,
  alphaMidSmall: [0.68, 0.82, 0.95],
  vignetteWidth: 0.5,
  vignetteHeight: 0.62,
  vignetteLimit: 0.8,
} as const;

/** Frames per second. */
export const BOT_FPS = {
  lively: 30,
  busy: 20,
  rest: 10,
  sleeping: 6,
  /** Reduced motion: the mood alone, slowed down. */
  reduced: 4,
  /** Head framing, idle or sleeping. */
  avatarRest: 8,
  /** Window in the background: nobody is watching, no frames. */
  background: 0,
  /** Asleep for this many seconds: one still frame until the next mood. */
  sleepingFreezeAfter: 6,
  /** The timer wakes the loop this many ms before the frame is due, then rAF aligns it. */
  wakeLead: 20,
} as const;

/** Gaze toward the pointer. */
export const BOT_GAZE = {
  /** Past this many seconds of a still pointer, the gaze wanders. */
  idleAfter: 4,
  reachMin: 140,
  reachHeights: 3,
  moveEpsilon: 0.5,
} as const;

/** Frozen badge cache size. */
export const BOT_BADGE_CACHE_SIZE = 256;

/** A zone's tint once shifted to amber (attention) or red (error). */
export const BOT_SHIFT = {
  /** Share of ink mixed into the hot and light-red tints. */
  hotInk: 0.4,
  alarmHotInk: 0.35,
  /** Shadow factor of each tint. */
  deepWarm: 0.7,
  deepAlarm: 0.5,
  deep: 0.72,
  /** Hot tint = accent mixed toward the hot colour. */
  hotMix: 0.8,
  hotInkMix: 0.08,
} as const;

/** Used when a colour cannot be read (no DOM, unknown value). */
export const BOT_FALLBACK = {
  ink: [0.85, 0.85, 0.85, 1],
  hot: [1, 1, 1, 1],
  accent: [0.85, 0.85, 0.85, 1],
  muted: [0.6, 0.6, 0.6, 1],
} as const satisfies Record<string, Rgba>;

/** Device pixel ratio cap for the canvas. */
export const BOT_MAX_DPR = 2;
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** Set on `<html>` by the theme engine: `reduced` slows the mascot down. */
export const MOTION_ATTRIBUTE = "data-motion";

/** The mascot's own palette for a look's `color` preset (not theme roles, on purpose). */
export const ACCENT_PRESET_HEX: Record<AccentPreset, string> = {
  ember: "#ff7321",
  ruby: "#ff454d",
  jade: "#42eb85",
  cobalt: "#4d94ff",
  amethyst: "#b373ff",
  flamingo: "#ff66b8",
  lagoon: "#33dbe6",
  gold: "#ffc733",
  ice: "#d6e6f5",
};
/** A preset's hot tint: the preset mixed this far toward white. */
export const BOT_PRESET_HOT_WHITE = 0.35;
