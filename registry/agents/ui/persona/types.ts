// A persona's vocabulary: its design (the art direction), its kind (what it is), its body shape, a
// wardrobe of thirteen parts every design draws in its own idiom, and a three-colour palette. The part
// lists follow Myne's persona (packages/types/src/persona/spec.ts), Leo's own code. A `PersonaLook`
// is plain JSON: store it, send it, render it anywhere with `<Persona look={look} />`.
import type { BotLook, BotMood, BotRender, BotWorkMode } from "@/registry/agents/ui/agent-mascot/agent-mascot";

/** Each design is its own renderer: its own geometry, shading and motion, not a filter. */
export const PERSONA_DESIGNS = ["pixel", "bitmap", "morph", "paper", "line"] as const;
export type PersonaDesign = (typeof PERSONA_DESIGNS)[number];

/**
 * What the persona is: a robot (plating, bolts), a spirit (a ghost that trails off), an orb (a
 * floating core in its ring), a humanoid (hair, ears) or an entity (a presence with no species: a
 * piece of night sky, stars inside, a halo of dust around).
 */
export const PERSONA_KINDS = ["robot", "spirit", "orb", "humanoid", "entity"] as const;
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
    "helmet",
    "hood",
  ],
  hands: ["nubs", "none", "gloves", "arms", "robot", "claws", "wings", "tiny", "tentacles"],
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
  feet: ["stubs", "none", "boots", "wheels", "unicycle", "jet", "legs", "spring", "tracks", "tentacles", "hover"],
  pattern: ["plain", "stripes", "spots", "belly", "bolts", "seam", "checker", "stars", "heart", "number"],
  faceAcc: ["none", "glasses", "sunglasses", "monocle", "eyepatch", "blush", "freckles", "bandaid", "goggles"],
  neck: ["none", "bowtie", "tie", "scarf", "collar", "medal", "badge", "necklace", "cape"],
  /** Worn on the back, showing behind the body. */
  back: ["none", "backpack", "jetpack", "tail", "fins", "shell", "tank", "sword", "tendrils"],
  /** An effect that lives around the persona. */
  aura: ["none", "sparks", "orbit", "stars", "flames", "bubbles", "glitch", "rings", "nebula"],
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
 * creator hides the others for that design, and the renderer ignores them. Every design draws the
 * whole wardrobe.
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

/** A few ready-made personas, across the designs and kinds. */
export const PERSONA_PRESETS: { name: string; look: PersonaLook }[] = [
  {
    name: "Pip",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      shape: "bean",
      hat: "headphones",
      item: "mug",
      neck: "scarf",
      back: "backpack",
      color: "lagoon",
    },
  },
  {
    name: "Bolt",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "bitmap",
      shape: "tv",
      eyes: "visor",
      hat: "twin",
      hands: "robot",
      feet: "tracks",
      pattern: "bolts",
      back: "jetpack",
      color: "cobalt",
      secondary: "gold",
    },
  },
  {
    name: "Venom",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      design: "morph",
      kind: "entity",
      shape: "blob",
      eyes: "angry",
      mouth: "teeth",
      hat: "horns",
      hands: "tentacles",
      feet: "tentacles",
      back: "tendrils",
      color: "amethyst",
      tone: "dark",
      secondary: "deep",
      glow: "lime",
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
      aura: "bubbles",
      color: "lagoon",
      secondary: "analog",
      glow: "lilac",
    },
  },
  {
    name: "Nova",
    look: {
      ...DEFAULT_PERSONA_LOOK,
      kind: "entity",
      shape: "round",
      eyes: "star",
      mouth: "none",
      hat: "none",
      hands: "none",
      feet: "hover",
      aura: "nebula",
      color: "cobalt",
      tone: "dark",
      secondary: "analog",
      glow: "pink",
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
      hands: "arms",
      feet: "legs",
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
      aura: "stars",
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

/** Former names: the `lowpoly` and `clay` designs are gone, `creature` became `entity`. */
const legacyDesign = (v: unknown) => (v === "lowpoly" || v === "clay" ? "morph" : v);
const legacyKind = (v: unknown) => (v === "creature" ? "entity" : v);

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
    design: pick(PERSONA_DESIGNS, legacyDesign(s.design), fallback.design),
    kind: pick(PERSONA_KINDS, legacyKind(s.kind), fallback.kind),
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
  back: 0.6,
  aura: 0.65,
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
    design: one(PERSONA_DESIGNS),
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
