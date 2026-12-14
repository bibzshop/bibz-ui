// Bitmap: the dot-matrix bot (`AgentMascot`) as one persona design among others. Every part of the
// persona picks the mascot's matching part; a full mascot look (`look.bitmap.look`) wins.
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
  type PersonaKind,
  type PersonaLook,
  type PersonaPart,
  type PersonaSupport,
} from "./types";

/** The parts the bitmap design draws: all of them. */
export const BITMAP_SUPPORT: PersonaSupport = PERSONA_PARTS;

/** What a kind is made of: a robot and a humanoid stand on a torso, the others are a floating head. */
const KIND: Record<PersonaKind, Pick<BotLook, "ears" | "body">> = {
  robot: { ears: "classic", body: "classic" },
  spirit: { ears: "none", body: "float" },
  orb: { ears: "none", body: "float" },
  humanoid: { ears: "round", body: "classic" },
  entity: { ears: "none", body: "float" },
};

const HEAD: Record<PersonaPart<"shape">, BotLook["head"]> = {
  round: "round",
  blob: "blob",
  egg: "egg",
  box: "classic",
  tv: "tv",
  capsule: "capsule",
  bean: "bean",
  ghost: "ghost",
  pear: "pear",
  dome: "dome",
};

/** Persona values the mascot names otherwise; every other value has the same name on both sides. */
const EYES: Partial<Record<PersonaPart<"eyes">, BotLook["eyes"]>> = { round: "classic", wide: "anime" };
const MOUTH: Partial<Record<PersonaPart<"mouth">, BotLook["mouth"]>> = { flat: "classic", fang: "fangs" };
const ARMS: Partial<Record<PersonaPart<"hands">, BotLook["arms"]>> = { arms: "classic" };
const FACE: Partial<Record<PersonaPart<"faceAcc">, BotLook["face"]>> = { sunglasses: "shades" };

/** A persona hat is an antenna, a pair of ears or a hat of the mascot. */
const HAT: Partial<Record<PersonaPart<"hat">, Partial<Pick<BotLook, "antenna" | "ears" | "hat">>>> = {
  antenna: { antenna: "ball" },
  twin: { antenna: "double" },
  propeller: { antenna: "propeller" },
  sprout: { antenna: "sprout" },
  cat: { ears: "cat" },
  bunny: { ears: "bunny" },
  bear: { ears: "bear" },
};

/** The mascot look a persona stands for in the bitmap design. Pure. */
export function personaBotLook(look: PersonaLook): BotLook {
  if (look.bitmap?.look) return { ...look.bitmap.look, color: look.color };
  const kind = KIND[look.kind];
  const floats = kind.body === "float";
  // A floating kind trails off unless it is given real feet; a unicycle is the mascot's wheel body.
  const legs: BotLook["legs"] = look.feet === "unicycle" || (floats && look.feet === "stubs") ? "none" : look.feet;
  return {
    ...DEFAULT_BOT_LOOK,
    kind: look.kind,
    ...kind,
    ...(look.feet === "unicycle" ? { body: "wheel" as const } : {}),
    head: HEAD[look.shape],
    plate: look.face,
    eyes: EYES[look.eyes] ?? (look.eyes as BotLook["eyes"]),
    mouth: MOUTH[look.mouth] ?? (look.mouth as BotLook["mouth"]),
    antenna: "none",
    hat: "none",
    ...(HAT[look.hat] ?? { hat: look.hat as BotLook["hat"] }),
    arms: ARMS[look.hands] ?? (look.hands as BotLook["arms"]),
    item: look.item,
    legs,
    pattern: look.pattern,
    face: FACE[look.faceAcc] ?? (look.faceAcc as BotLook["face"]),
    neck: look.neck,
    back: look.back,
    aura: look.aura,
    color: look.color,
  };
}

/** The persona value a mascot value stands for: the inverse of a rename table, else the same name. */
function back<P extends string>(table: Partial<Record<P, string>>, list: readonly P[], value: string, fallback: P): P {
  const renamed = (Object.keys(table) as P[]).find((k) => table[k] === value);
  return renamed ?? (list.includes(value as P) ? (value as P) : fallback);
}

/** A persona from a mascot look (an agent saved before personas): bitmap, same parts and colour. Pure. */
export function personaFromBotLook(look: BotLook, render?: BotRender): PersonaLook {
  const bot = { ...DEFAULT_BOT_LOOK, ...look };
  const kind: PersonaKind =
    bot.kind !== "robot"
      ? bot.kind
      : bot.trait === "aura"
        ? "entity"
        : bot.head === "dome"
          ? "spirit"
          : bot.body === "float"
            ? "orb"
            : "robot";
  const P = PERSONA_PARTS;
  const worn = (Object.keys(HAT) as PersonaPart<"hat">[]).find((k) => {
    const h = HAT[k];
    return h?.antenna ? h.antenna === bot.antenna : h?.ears === bot.ears;
  });
  return {
    ...DEFAULT_PERSONA_LOOK,
    design: "bitmap",
    kind,
    shape: back(HEAD, P.shape, bot.head, "round"),
    face: back({}, P.face, bot.plate, "none"),
    eyes: back(EYES, P.eyes, bot.eyes, "round"),
    mouth: back(MOUTH, P.mouth, bot.mouth, "flat"),
    hat: bot.hat !== "none" ? back({}, P.hat, bot.hat, "none") : (worn ?? "none"),
    hands: back(ARMS, P.hands, bot.arms, "arms"),
    item: bot.item,
    feet: bot.body === "wheel" ? "unicycle" : bot.legs,
    pattern: bot.pattern,
    faceAcc: back(FACE, P.faceAcc, bot.face, "none"),
    neck: bot.neck,
    back: bot.back,
    aura: bot.aura,
    color: bot.color,
    bitmap: { look, ...(render ? { render } : {}) },
  };
}

/** The persona's main colour (with its tone) is the mascot's accent, its glow the cold lights. */
const COLORS = { accent: "var(--persona-main)", water: "var(--persona-glow)" };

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
  // Under ~110 px the round dots thin out to a haze: small personas are painted as solid cells.
  const render = look.bitmap?.render ?? (framing === "full" && size < 110 ? "pixel" : undefined);
  return (
    <AgentMascot
      look={personaBotLook(look)}
      mood={mood}
      work={work}
      framing={framing === "head" ? "head" : "stage"}
      size={Math.max(8, Math.round(framing === "head" ? size / 1.3 : size / 1.9))}
      seed={seed}
      {...(still ? { frozen: true } : {})}
      {...(look.bitmap?.look ? {} : { colors: COLORS })}
      {...(render ? { render } : {})}
    />
  );
}
