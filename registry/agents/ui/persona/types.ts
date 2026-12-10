// A persona's vocabulary: its design (the art direction), its kind (what it is), its body shape, a
// wardrobe of parts each design interprets in its own idiom, and a three-colour palette. The part
// lists follow Myne's persona (packages/types/src/persona/spec.ts), Leo's own code. A `PersonaLook`
// is plain JSON: store it, send it, render it anywhere with `<Persona look={look} />`.
import type { BotLook, BotMood, BotRender, BotWorkMode } from "@/registry/agents/ui/agent-mascot/agent-mascot";

/** Each design is its own renderer: its own geometry, shading and motion, not a filter. */
export const PERSONA_DESIGNS = ["pixel", "lowpoly", "morph", "clay", "paper", "line", "bitmap"] as const;
export type PersonaDesign = (typeof PERSONA_DESIGNS)[number];

/** What the persona is: the species idiom (robot plating, creature fur, spirit trail, orb float, humanoid hair). */
export const PERSONA_KINDS = ["robot", "creature", "spirit", "orb", "humanoid"] as const;
export type PersonaKind = (typeof PERSONA_KINDS)[number];

/** The wardrobe. The first value of each list is the default. */
export const PERSONA_PARTS = {
  shape: ["round", "blob", "egg", "box", "tv", "capsule", "bean", "ghost", "pear", "dome"],
  face: ["none", "visor", "screen", "mask", "band"],
  eyes: [
    "round",
    "dots",
    "wide",
    "tall",
    "big",
    "line",
    "sleepy",
    "happy",
    "visor",
    "cyclops",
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
    "smile",
    "none",
    "small",
    "flat",
    "o",
    "grin",
    "teeth",
    "cat",
    "fang",
    "grill",
    "zigzag",
    "tongue",
    "mustache",
    "pout",
  ],
  hat: [
    "none",
    "antenna",
    "twin",
    "propeller",
    "cap",
    "beanie",
    "tophat",
    "crown",
    "party",
    "cowboy",
    "wizard",
    "chef",
    "headphones",
    "cat",
    "bunny",
    "bear",
    "sprout",
    "halo",
    "horns",
    "beret",
    "viking",
    "bow",
    "flower",
    "mohawk",
  ],
  hands: ["nubs", "none", "gloves", "arms", "robot", "claws", "wings", "tiny"],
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
  feet: ["stubs", "none", "boots", "wheels", "unicycle", "jet", "legs", "spring", "tracks"],
  pattern: ["plain", "stripes", "spots", "belly", "bolts", "seam", "checker", "stars", "heart", "number"],
  faceAcc: ["none", "glasses", "sunglasses", "monocle", "eyepatch", "blush", "freckles", "bandaid", "goggles"],
  neck: ["none", "bowtie", "tie", "scarf", "collar", "medal", "badge", "necklace", "cape"],
} as const;
export type PersonaPartKey = keyof typeof PERSONA_PARTS;
export type PersonaPart<K extends PersonaPartKey> = (typeof PERSONA_PARTS)[K][number];
export type PersonaParts = { [K in PersonaPartKey]: PersonaPart<K> };
export const PERSONA_PART_KEYS = Object.keys(PERSONA_PARTS) as PersonaPartKey[];

export type PersonaShape = PersonaPart<"shape">;
export type PersonaEyes = PersonaPart<"eyes">;
export type PersonaHat = PersonaPart<"hat">;

/** The main colour: `accent` follows the theme's primary; the others are the theme's categorical hues. */
export const PERSONA_COLORS = [
  "accent",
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
export type PersonaColor = (typeof PERSONA_COLORS)[number];

/** The theme role behind each main colour (the same as `AGENT_COLOR_OF_LOOK`). */
export const PERSONA_COLOR_VAR: Record<PersonaColor, string> = {
  accent: "var(--primary)",
  ember: "var(--cat-2)",
  ruby: "var(--cat-8)",
  jade: "var(--cat-6)",
  cobalt: "var(--cat-1)",
  amethyst: "var(--cat-7)",
  flamingo: "var(--cat-5)",
  lagoon: "var(--cat-3)",
  gold: "var(--cat-4)",
  ice: "var(--info)",
};

/** How light the main colour is painted. */
export const PERSONA_TONES = ["mid", "light", "dark"] as const;
export type PersonaTone = (typeof PERSONA_TONES)[number];

/** The second colour (hat, clothes, held items, patterns), relative to the main one, as in Myne. */
export const PERSONA_SECONDARIES = ["complement", "analog", "deep", "ink", "cream", "gold"] as const;
export type PersonaSecondary = (typeof PERSONA_SECONDARIES)[number];

/** The third colour: eyes on a screen or visor, sparks and effects. */
export const PERSONA_GLOWS = ["cyan", "lime", "sun", "pink", "white", "orange", "lilac"] as const;
export type PersonaGlow = (typeof PERSONA_GLOWS)[number];

/** The agent states a persona plays: the mascot's moods. */
export type PersonaMood = BotMood;
export type PersonaWork = BotWorkMode;
export { BOT_MOODS as PERSONA_MOODS } from "@/registry/agents/ui/agent-mascot/agent-mascot";

export interface PersonaLook extends PersonaParts {
  design: PersonaDesign;
  kind: PersonaKind;
  color: PersonaColor;
  tone: PersonaTone;
  secondary: PersonaSecondary;
  glow: PersonaGlow;
  /** `bitmap` only: the full mascot look (else derived from the parts) and its paint. */
  bitmap?: { look?: BotLook; render?: BotRender };
}

/**
 * The parts each design draws. A design must draw every value it lists, in its own idiom; the
 * creator hides the others for that design, and the renderer ignores them. Designs fill this in
 * as they grow; `pixel` (Myne's renderer) draws everything.
 */
export type PersonaSupport = { [K in PersonaPartKey]: readonly PersonaPart<K>[] };

const PART_DEFAULTS = Object.fromEntries(PERSONA_PART_KEYS.map((k) => [k, PERSONA_PARTS[k][0]])) as PersonaParts;

export const DEFAULT_PERSONA_LOOK: PersonaLook = {
  ...PART_DEFAULTS,
  design: "pixel",
  kind: "robot",
  hat: "antenna",
  color: "accent",
  tone: "mid",
  secondary: "complement",
  glow: "cyan",
};

/** A few ready-made personas, one per design. */
export const PERSONA_PRESETS: { name: string; look: PersonaLook }[] = [
  {
    name: "Pip",
    look: { ...DEFAULT_PERSONA_LOOK, shape: "bean", hat: "headphones", item: "mug", neck: "scarf", color: "lagoon" },
  },
  {
    name: "Bolt",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "lowpoly",
      shape: "box",
      face: "visor",
      hands: "robot",
      feet: "tracks",
      pattern: "bolts",
      color: "cobalt",
      secondary: "gold",
    },
  },
  {
    name: "Miso",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "clay",
      kind: "creature",
      shape: "pear",
      eyes: "big",
      mouth: "cat",
      hat: "cat",
      faceAcc: "blush",
      pattern: "belly",
      color: "ember",
      secondary: "cream",
    },
  },
  {
    name: "Wisp",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "morph",
      kind: "spirit",
      shape: "ghost",
      eyes: "happy",
      hat: "halo",
      feet: "none",
      hands: "wings",
      color: "amethyst",
      secondary: "analog",
      glow: "lilac",
    },
  },
  {
    name: "Ada",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "line",
      kind: "humanoid",
      shape: "egg",
      eyes: "dots",
      hat: "beret",
      faceAcc: "glasses",
      item: "pencil",
      neck: "tie",
      color: "ruby",
      secondary: "ink",
    },
  },
  {
    name: "Iris",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "paper",
      kind: "orb",
      shape: "round",
      eyes: "cyclops",
      hat: "wizard",
      item: "wand",
      color: "jade",
      secondary: "gold",
      glow: "sun",
    },
  },
];

const pick = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  typeof value === "string" && (list as readonly string[]).includes(value) ? (value as T) : fallback;

/** Former names: `accessory` became `hat`, `leaf` became `sprout`. */
function legacyHat(s: Record<string, unknown>): unknown {
  const old = s.accessory;
  return old === "leaf" ? "sprout" : old;
}

/** Lenient read of a stored look: an unknown or missing field falls back to `fallback`. Pure. */
export function readPersonaLook(raw: unknown, fallback: PersonaLook = DEFAULT_PERSONA_LOOK): PersonaLook {
  const s = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const parts = Object.fromEntries(
    PERSONA_PART_KEYS.map((k) => {
      const value = k === "hat" && s.hat === undefined ? legacyHat(s) : s[k];
      return [k, pick(PERSONA_PARTS[k] as readonly string[], value, fallback[k])];
    }),
  ) as PersonaParts;
  const look: PersonaLook = {
    ...parts,
    design: pick(PERSONA_DESIGNS, s.design, fallback.design),
    kind: pick(PERSONA_KINDS, s.kind, fallback.kind),
    color: pick(PERSONA_COLORS, s.color, fallback.color),
    tone: pick(PERSONA_TONES, s.tone, fallback.tone),
    secondary: pick(PERSONA_SECONDARIES, s.secondary, fallback.secondary),
    glow: pick(PERSONA_GLOWS, s.glow, fallback.glow),
  };
  const bitmap = s.bitmap ?? fallback.bitmap;
  if (typeof bitmap === "object" && bitmap !== null) look.bitmap = bitmap as NonNullable<PersonaLook["bitmap"]>;
  return look;
}

/** Parts left empty more often than not when rolling dice, so a random persona is not overdressed. */
const EMPTY_BIAS: Partial<Record<PersonaPartKey, number>> = {
  face: 0.6,
  item: 0.45,
  faceAcc: 0.55,
  neck: 0.5,
  pattern: 0.4,
};

/**
 * A random look from `rng` (0–1), keeping `keep` fields. With `support`, only parts that design
 * draws are rolled.
 */
export function randomPersonaLook(
  rng: () => number = Math.random,
  keep: Partial<PersonaLook> = {},
  support?: PersonaSupport,
): PersonaLook {
  const one = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length) % list.length] as T;
  const parts = Object.fromEntries(
    PERSONA_PART_KEYS.map((k) => {
      const list = (support?.[k] ?? PERSONA_PARTS[k]) as readonly string[];
      const empty = PERSONA_PARTS[k][0];
      const bias = EMPTY_BIAS[k];
      const value = bias !== undefined && rng() < bias && list.includes(empty) ? empty : one(list);
      return [k, value];
    }),
  ) as PersonaParts;
  return {
    ...parts,
    design: one(PERSONA_DESIGNS.filter((d) => d !== "bitmap")),
    kind: one(PERSONA_KINDS),
    color: one(PERSONA_COLORS),
    tone: rng() < 0.6 ? "mid" : one(PERSONA_TONES),
    secondary: one(PERSONA_SECONDARIES),
    glow: one(PERSONA_GLOWS),
    ...keep,
  };
}

/** The identity colour of a persona as a CSS colour (a theme role). */
export function personaColorOf(look?: Pick<PersonaLook, "color">): string {
  return PERSONA_COLOR_VAR[look?.color ?? "accent"];
}
