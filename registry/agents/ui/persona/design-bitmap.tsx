// Bitmap: the original dot-matrix bot (`AgentMascot`) as one persona design among others. The
// persona's kind and traits pick the mascot's parts; a full mascot look (`look.bitmap.look`) wins.
import {
  AgentMascot,
  type BotLook,
  type BotMood,
  type BotRender,
  type BotWorkMode,
  DEFAULT_BOT_LOOK,
} from "@/registry/agents/ui/agent-mascot/agent-mascot";

import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_PARTS,
  type PersonaEyes,
  type PersonaHat,
  type PersonaKind,
  type PersonaLook,
  type PersonaSupport,
} from "./types";

/** The parts the bitmap design draws: all of them. */
export const BITMAP_SUPPORT: PersonaSupport = PERSONA_PARTS;

const KIND: Record<PersonaKind, Partial<BotLook>> = {
  robot: { head: "classic", ears: "classic", body: "classic" },
  spirit: { head: "dome", ears: "none", body: "float", trait: "float" },
  orb: { head: "round", ears: "none", body: "float", trait: "orbit" },
  humanoid: { head: "capsule", ears: "round", body: "classic" },
  entity: { head: "round", ears: "none", body: "float", trait: "aura" },
};

const EYES: Partial<Record<PersonaEyes, BotLook["eyes"]>> = {
  round: "classic",
  dots: "dots",
  wide: "anime",
  visor: "visor",
  cyclops: "cyclops",
};

const ACCESSORY: Partial<Record<PersonaHat, Partial<BotLook>>> = {
  none: { antenna: "none", hat: "none" },
  antenna: { antenna: "ball", hat: "none" },
  horns: { antenna: "none", hat: "viking" },
  halo: { antenna: "none", hat: "halo" },
  crown: { antenna: "none", hat: "crown" },
  sprout: { antenna: "sprout", hat: "none" },
  headphones: { antenna: "none", hat: "none", ears: "bolts" },
};

/** The mascot look a persona stands for in the bitmap design. Pure. */
export function personaBotLook(look: PersonaLook): BotLook {
  if (look.bitmap?.look) return { ...look.bitmap.look, color: look.color };
  return {
    ...DEFAULT_BOT_LOOK,
    ...KIND[look.kind],
    eyes: EYES[look.eyes] ?? "classic",
    ...ACCESSORY[look.hat],
    color: look.color,
  };
}

/** A persona from a mascot look (an agent saved before personas): bitmap, same parts and colour. Pure. */
export function personaFromBotLook(look: BotLook, render?: BotRender): PersonaLook {
  const kind: PersonaKind =
    look.trait === "aura" ? "entity" : look.head === "dome" ? "spirit" : look.body === "float" ? "orb" : "robot";
  const eyes = (Object.entries(EYES).find(([, v]) => v === look.eyes)?.[0] ?? "round") as PersonaEyes;
  const hat: PersonaHat =
    look.hat === "halo" ? "halo" : look.hat === "crown" ? "crown" : look.antenna === "none" ? "none" : "antenna";
  return {
    ...DEFAULT_PERSONA_LOOK,
    design: "bitmap",
    kind,
    eyes,
    hat,
    color: look.color,
    bitmap: { look, ...(render ? { render } : {}) },
  };
}

export function BitmapDesign({
  look,
  mood,
  work,
  size,
  framing,
  still,
  seed,
}: {
  look: PersonaLook;
  mood: BotMood;
  work: BotWorkMode;
  size: number;
  framing: "full" | "head";
  still: boolean;
  seed: number;
}) {
  return (
    <AgentMascot
      look={personaBotLook(look)}
      mood={mood}
      work={work}
      framing={framing === "head" ? "head" : "stage"}
      size={Math.max(8, Math.round(framing === "head" ? size / 1.3 : size / 2.25))}
      seed={seed}
      {...(still ? { frozen: true } : {})}
      {...(look.bitmap?.render ? { render: look.bitmap.render } : {})}
    />
  );
}
