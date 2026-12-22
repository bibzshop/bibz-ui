import { useState } from "react";

import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_DESIGNS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PRESETS,
  PERSONA_SUPPORT,
  Persona,
  type PersonaDesign,
  type PersonaKind,
  type PersonaLook,
  type PersonaMood,
  randomPersonaLook,
} from "@/registry/agents/ui/persona/persona";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";

const DESIGN_LABELS: Record<PersonaDesign, string> = {
  pixel: "Pixel",
  bitmap: "Bitmap",
  morph: "Morph",
  paper: "Paper",
  line: "Line",
};

const MOOD_LABELS: Record<PersonaMood, string> = {
  idle: "Idle",
  sleeping: "Sleeping",
  working: "Working",
  attention: "Attention",
  celebrating: "Celebrating",
  listening: "Listening",
  eating: "Eating",
  error: "Error",
};

const KIND_LABELS: Record<PersonaKind, string> = {
  robot: "Robot",
  spirit: "Spirit",
  orb: "Orb",
  humanoid: "Humanoid",
  entity: "Entity",
};

/** A seeded generator (mulberry32): the same crowd on every render. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function crowd(count: number, seed: number): PersonaLook[] {
  const rng = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const design = PERSONA_DESIGNS[i % PERSONA_DESIGNS.length] ?? "pixel";
    return randomPersonaLook(rng, { design }, PERSONA_SUPPORT[design]);
  });
}

const OUTFITS: { name: string; parts: Partial<PersonaLook> }[] = [
  { name: "Bare", parts: { hat: "none" } },
  { name: "Barista", parts: { hat: "cap", item: "mug", neck: "bowtie", faceAcc: "glasses" } },
  { name: "Wizard", parts: { hat: "wizard", item: "wand", neck: "cape", aura: "stars", secondary: "deep" } },
  { name: "Explorer", parts: { hat: "cowboy", back: "backpack", feet: "boots", item: "magnifier", neck: "scarf" } },
  { name: "Rocketeer", parts: { hat: "helmet", back: "jetpack", feet: "jet", faceAcc: "goggles", aura: "flames" } },
  { name: "Royal", parts: { hat: "crown", neck: "medal", hands: "gloves", pattern: "stars", secondary: "gold" } },
];

const WALL = crowd(30, 7);
const FACES = crowd(20, 21);

export const layout = "center";

/** A quiet select for the stage below. */
function Pick<T extends string>({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  options: Record<T, string>;
}) {
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as T)}>
      <SelectTrigger size="sm" aria-label={label} className="w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(options) as T[]).map((option) => (
          <SelectItem key={option} value={option}>
            {options[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function PersonaDemo() {
  const [design, setDesign] = useState<PersonaDesign>("pixel");
  const [mood, setMood] = useState<PersonaMood>("idle");
  return (
    <div className="flex flex-col items-center gap-5">
      <Persona
        look={{
          ...DEFAULT_PERSONA_LOOK,
          design,
          kind: "robot",
          hat: "headphones",
          item: "mug",
          neck: "scarf",
          back: "backpack",
          color: "lagoon",
        }}
        mood={mood}
        size={200}
        label={`${DESIGN_LABELS[design]}, ${MOOD_LABELS[mood]}`}
      />
      <div className="flex gap-2">
        <Pick label="Design" value={design} onValueChange={setDesign} options={DESIGN_LABELS} />
        <Pick label="Mood" value={mood} onValueChange={setMood} options={MOOD_LABELS} />
      </div>
    </div>
  );
}

export const variants = {
  "Designs × kinds": () => (
    <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] items-center gap-x-3 gap-y-2">
      <span />
      {PERSONA_KINDS.map((k) => (
        <span key={k} className="text-center text-muted-foreground text-xs">
          {KIND_LABELS[k]}
        </span>
      ))}
      {PERSONA_DESIGNS.map((d, row) => (
        <div key={d} className="contents">
          <span className="text-muted-foreground text-xs">{DESIGN_LABELS[d]}</span>
          {PERSONA_KINDS.map((k, col) => (
            <div key={k} className="grid place-items-center">
              <Persona look={{ ...DEFAULT_PERSONA_LOOK, design: d, kind: k }} size={84} seed={row * 5 + col} />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  "A crowd": () => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
      {WALL.map((look, i) => (
        <div key={i} className="grid aspect-square place-items-center rounded-(--card-radius) bg-surface-sunken">
          <Persona look={look} size={80} seed={i} frozen />
        </div>
      ))}
    </div>
  ),
  Moods: () => (
    <div className="flex flex-wrap justify-center gap-4">
      {PERSONA_MOODS.map((m, i) => (
        <figure key={m} className="m-0 flex flex-col items-center gap-1">
          <Persona
            look={{
              ...DEFAULT_PERSONA_LOOK,
              design: "paper",
              kind: "spirit",
              eyes: "wide",
              hat: "sprout",
              color: "ember",
            }}
            mood={m}
            size={96}
            seed={i}
          />
          <figcaption className="text-muted-foreground text-xs">{MOOD_LABELS[m]}</figcaption>
        </figure>
      ))}
    </div>
  ),
  Presets: () => (
    <div className="flex flex-wrap justify-center gap-6">
      {PERSONA_PRESETS.map((p, i) => (
        <figure key={p.name} className="m-0 flex flex-col items-center gap-1">
          <Persona look={p.look} mood={i === 2 ? "celebrating" : "idle"} size={120} seed={i} label={p.name} />
          <figcaption className="text-xs">
            {p.name} <span className="text-muted-foreground">{DESIGN_LABELS[p.look.design]}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  ),
  "One character, dressed": () => (
    <div className="flex flex-wrap items-end justify-center gap-5">
      {OUTFITS.map((outfit, i) => (
        <figure key={outfit.name} className="m-0 flex flex-col items-center gap-1">
          <Persona look={{ ...DEFAULT_PERSONA_LOOK, color: "cobalt", ...outfit.parts }} size={112} seed={i} />
          <figcaption className="text-muted-foreground text-xs">{outfit.name}</figcaption>
        </figure>
      ))}
    </div>
  ),
  Avatars: () => (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {FACES.map((look, i) => (
        <span
          key={i}
          className="grid size-14 place-items-center overflow-hidden rounded-full border border-line-subtle bg-muted"
        >
          <Persona look={look} framing="head" size={56} seed={i} frozen />
        </span>
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "look",
    type: "PersonaLook",
    default: "DEFAULT_PERSONA_LOOK",
    description: "design, kind, thirteen parts, color, tone, secondary, glow (plain JSON).",
  },
  { name: "design | kind | eyes | hat | color", type: "…", default: "—", description: "One field over `look`." },
  {
    name: "mood",
    type: "PersonaMood",
    default: '"idle"',
    description: "idle, sleeping, working, attention, celebrating, listening, eating, error.",
  },
  { name: "work", type: '"thinking" | "typing"', default: '"typing"', description: "Sub-mode of working." },
  { name: "size", type: "number", default: "96", description: "Width and height in px." },
  {
    name: "framing",
    type: '"full" | "head"',
    default: '"full"',
    description: "The whole character, or a square on the head.",
  },
  { name: "frozen", type: "boolean", default: "false", description: "One still frame." },
  { name: "accent", type: "string", default: "—", description: "A CSS colour over the look's colour." },
  {
    name: "label",
    type: "string",
    default: "—",
    description: "Accessible name; without it the persona is decorative.",
  },
];
