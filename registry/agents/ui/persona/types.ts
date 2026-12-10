// A persona's vocabulary: its design (the art direction), its kind (what it is), a few traits each
// design interprets in its own idiom, and its colour. A `PersonaLook` is plain JSON: store it,
// send it, render it anywhere with `<Persona look={look} />`.
import type { BotLook, BotMood, BotRender, BotWorkMode } from "@/registry/agents/ui/agent-mascot/agent-mascot";

/** Each design is its own renderer: its own geometry, shading and motion, not a filter. */
export const PERSONA_DESIGNS = ["lowpoly", "morph", "clay", "paper", "line", "bitmap"] as const;
export type PersonaDesign = (typeof PERSONA_DESIGNS)[number];

/** What the persona is; every design draws every kind. */
export const PERSONA_KINDS = ["robot", "creature", "spirit", "orb", "humanoid"] as const;
export type PersonaKind = (typeof PERSONA_KINDS)[number];

export const PERSONA_EYES = ["round", "dots", "wide", "visor", "cyclops"] as const;
export type PersonaEyes = (typeof PERSONA_EYES)[number];

export const PERSONA_ACCESSORIES = ["none", "antenna", "horns", "halo", "crown", "leaf", "headphones"] as const;
export type PersonaAccessory = (typeof PERSONA_ACCESSORIES)[number];

/** `accent` follows the theme's primary; the others are the theme's categorical hues. */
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

/** The theme role behind each colour (the same as `AGENT_COLOR_OF_LOOK`). */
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

/** The agent states a persona plays: the mascot's moods. */
export type PersonaMood = BotMood;
export type PersonaWork = BotWorkMode;
export { BOT_MOODS as PERSONA_MOODS } from "@/registry/agents/ui/agent-mascot/agent-mascot";

export interface PersonaLook {
  design: PersonaDesign;
  kind: PersonaKind;
  eyes: PersonaEyes;
  accessory: PersonaAccessory;
  color: PersonaColor;
  /** `bitmap` only: the full mascot look (else derived from kind and traits) and its paint. */
  bitmap?: { look?: BotLook; render?: BotRender };
}

export const DEFAULT_PERSONA_LOOK: PersonaLook = {
  design: "lowpoly",
  kind: "robot",
  eyes: "round",
  accessory: "antenna",
  color: "accent",
};

/** A few ready-made personas, one per kind. */
export const PERSONA_PRESETS: { name: string; look: PersonaLook }[] = [
  { name: "Bolt", look: { ...DEFAULT_PERSONA_LOOK, color: "cobalt" } },
  { name: "Miso", look: { design: "clay", kind: "creature", eyes: "wide", accessory: "leaf", color: "ember" } },
  { name: "Wisp", look: { design: "morph", kind: "spirit", eyes: "round", accessory: "halo", color: "lagoon" } },
  { name: "Iris", look: { design: "paper", kind: "orb", eyes: "cyclops", accessory: "none", color: "amethyst" } },
  { name: "Ada", look: { design: "line", kind: "humanoid", eyes: "dots", accessory: "headphones", color: "cobalt" } },
];

const pick = <T extends string>(list: readonly T[], value: unknown, fallback: T): T =>
  typeof value === "string" && (list as readonly string[]).includes(value) ? (value as T) : fallback;

/** Lenient read of a stored look: an unknown or missing field falls back to `fallback`. Pure. */
export function readPersonaLook(raw: unknown, fallback: PersonaLook = DEFAULT_PERSONA_LOOK): PersonaLook {
  const s = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const look: PersonaLook = {
    design: pick(PERSONA_DESIGNS, s.design, fallback.design),
    kind: pick(PERSONA_KINDS, s.kind, fallback.kind),
    eyes: pick(PERSONA_EYES, s.eyes, fallback.eyes),
    accessory: pick(PERSONA_ACCESSORIES, s.accessory, fallback.accessory),
    color: pick(PERSONA_COLORS, s.color, fallback.color),
  };
  const bitmap = s.bitmap ?? fallback.bitmap;
  if (typeof bitmap === "object" && bitmap !== null) look.bitmap = bitmap as NonNullable<PersonaLook["bitmap"]>;
  return look;
}

/** A random look from `rng` (0–1), keeping `keep` fields. */
export function randomPersonaLook(rng: () => number = Math.random, keep: Partial<PersonaLook> = {}): PersonaLook {
  const one = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length) % list.length] as T;
  return {
    design: one(PERSONA_DESIGNS.filter((d) => d !== "bitmap")),
    kind: one(PERSONA_KINDS),
    eyes: one(PERSONA_EYES),
    accessory: one(PERSONA_ACCESSORIES),
    color: one(PERSONA_COLORS),
    ...keep,
  };
}

/** The identity colour of a persona as a CSS colour (a theme role). */
export function personaColorOf(look?: Pick<PersonaLook, "color">): string {
  return PERSONA_COLOR_VAR[look?.color ?? "accent"];
}
