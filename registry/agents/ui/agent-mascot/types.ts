// The mascot's vocabulary: its parts and their values, its looks, moods and work modes.
// Copied from Maestro (packages/contract/src/domains/looks.ts and appearance/theme.ts), Leo's own
// code, as plain TypeScript.

/** The parts and their values; the first value is the default unless stated. */
export const BOT_PARTS = {
  head: ["classic", "round", "tv", "capsule", "dome", "blob", "egg", "bean", "ghost", "pear"],
  eyes: [
    "classic",
    "dots",
    "visor",
    "cyclops",
    "sleepy",
    "anime",
    "pixel",
    "tall",
    "big",
    "line",
    "happy",
    "x",
    "heart",
    "star",
    "angry",
    "sad",
    "spiral",
    "dollar",
    "scan",
  ],
  mouth: [
    "classic",
    "grill",
    "fangs",
    "none",
    "smile",
    "small",
    "o",
    "grin",
    "teeth",
    "cat",
    "zigzag",
    "tongue",
    "mustache",
    "pout",
  ],
  antenna: ["ball", "double", "bolt", "ring", "sprout", "none", "propeller"],
  ears: ["classic", "round", "cat", "bolts", "none", "bunny", "bear"],
  hat: [
    "none",
    "cap",
    "crown",
    "tophat",
    "beanie",
    "halo",
    "wizard",
    "viking",
    "party",
    "cowboy",
    "chef",
    "headphones",
    "horns",
    "beret",
    "bow",
    "flower",
    "mohawk",
    "helmet",
    "hood",
  ],
  face: [
    "none",
    "glasses",
    "shades",
    "monocle",
    "mustache",
    "mask",
    "eyepatch",
    "blush",
    "freckles",
    "bandaid",
    "goggles",
  ],
  neck: ["none", "bowtie", "scarf", "tie", "medal", "collar", "badge", "necklace", "cape"],
  body: ["classic", "float", "wheel"],
  dots: ["round", "square", "diamond"],
  trait: ["none", "bounce", "float", "wobble", "glitch", "sparkle", "orbit", "aura"],
  /** What it is: a robot (the original), or an idiom drawn around the same parts. */
  kind: ["robot", "spirit", "orb", "humanoid", "entity"],
  /** A plate over the screen. */
  plate: ["none", "visor", "screen", "mask", "band"],
  arms: ["classic", "none", "nubs", "gloves", "robot", "claws", "wings", "tiny", "tentacles"],
  /** Held in the right hand. */
  item: [
    "none",
    "mug",
    "book",
    "wrench",
    "wand",
    "flag",
    "balloon",
    "clipboard",
    "popcorn",
    "magnifier",
    "pencil",
    "coin",
    "letter",
    "calendar",
    "flower",
  ],
  legs: ["none", "stubs", "boots", "wheels", "jet", "legs", "spring", "tracks", "tentacles", "hover"],
  /** A texture or an emblem on the screen. */
  pattern: ["plain", "stripes", "spots", "belly", "bolts", "seam", "checker", "stars", "heart", "number"],
  /** Worn on the back, showing behind the body. */
  back: ["none", "backpack", "jetpack", "tail", "fins", "shell", "tank", "sword", "tendrils"],
  /** An effect that lives around the mascot. */
  aura: ["none", "sparks", "orbit", "stars", "flames", "bubbles", "glitch", "rings", "nebula"],
} as const;
export type BotPartName = keyof typeof BOT_PARTS;
export const BOT_PART_NAMES = Object.keys(BOT_PARTS) as BotPartName[];

/** The mascot's own colour presets (see `palette.ts`). */
export const ACCENT_PRESETS = [
  "ember",
  "ruby",
  "jade",
  "cobalt",
  "amethyst",
  "flamingo",
  "lagoon",
  "gold",
  "ice",
] as const;
export type AccentPreset = (typeof ACCENT_PRESETS)[number];

/** `accent` follows the theme's primary colour; otherwise one of the nine presets. */
export type BotColor = "accent" | AccentPreset;

export type BotLook = { [K in BotPartName]: (typeof BOT_PARTS)[K][number] } & { color: BotColor };

export const DEFAULT_BOT_LOOK: BotLook = {
  head: "classic",
  eyes: "classic",
  mouth: "classic",
  antenna: "ball",
  ears: "classic",
  hat: "none",
  face: "none",
  neck: "none",
  body: "classic",
  dots: "round",
  trait: "none",
  kind: "robot",
  plate: "none",
  arms: "classic",
  item: "none",
  legs: "none",
  pattern: "plain",
  back: "none",
  aura: "none",
  color: "accent",
};

/** A ready-made look: dot eyes, glasses, tie, ring antenna, cobalt, floating. */
export const DEFAULT_MENTOR_LOOK: BotLook = {
  ...DEFAULT_BOT_LOOK,
  eyes: "dots",
  face: "glasses",
  neck: "tie",
  antenna: "ring",
  color: "cobalt",
  trait: "float",
};

function isBotColor(value: unknown): value is BotColor {
  return value === "accent" || (ACCENT_PRESETS as readonly unknown[]).includes(value);
}

/** Lenient read of a stored look: an unknown or missing part falls back to `fallback`. Pure. */
export function readBotLook(raw: unknown, fallback: BotLook = DEFAULT_BOT_LOOK): BotLook {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const out: Record<string, unknown> = { ...fallback };
  for (const name of BOT_PART_NAMES) {
    const value = source[name];
    if (typeof value === "string" && (BOT_PARTS[name] as readonly string[]).includes(value)) {
      out[name] = value;
    }
  }
  if (isBotColor(source.color)) out.color = source.color;
  return out as BotLook;
}

/** The mascot knows nothing of sessions: the interface picks the mood. */
export const BOT_MOODS = [
  "idle",
  "sleeping",
  "working",
  "attention",
  "celebrating",
  "listening",
  "eating",
  "error",
] as const;
export type BotMood = (typeof BOT_MOODS)[number];

/** While working: a thought bubble (`thinking`) or a tiny keyboard (`typing`). */
export const BOT_WORK_MODES = ["thinking", "typing"] as const;
export type BotWorkMode = (typeof BOT_WORK_MODES)[number];
