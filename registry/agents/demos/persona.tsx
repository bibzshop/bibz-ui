import { useState } from "react";

import {
  PERSONA_DESIGNS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PRESETS,
  Persona,
  type PersonaDesign,
  type PersonaKind,
  type PersonaMood,
} from "@/registry/agents/ui/persona/persona";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";

const DESIGN_LABELS: Record<PersonaDesign, string> = {
  lowpoly: "Low poly",
  morph: "Morph",
  clay: "Clay",
  paper: "Paper",
  line: "Line",
  bitmap: "Bitmap",
};

const KIND_LABELS: Record<PersonaKind, string> = {
  robot: "Robot",
  creature: "Creature",
  spirit: "Spirit",
  orb: "Orb",
  humanoid: "Humanoid",
};

export const layout = "padded";

export default function PersonaDemo() {
  const [design, setDesign] = useState<PersonaDesign>("lowpoly");
  const [kind, setKind] = useState<PersonaKind>("robot");
  const [mood, setMood] = useState<PersonaMood>("idle");
  return (
    <div className="flex flex-col items-center gap-5">
      <Persona
        look={{ design, kind, eyes: "round", accessory: "antenna", color: "accent" }}
        mood={mood}
        size={200}
        label={`${KIND_LABELS[kind]}, ${DESIGN_LABELS[design]}, ${mood}`}
      />
      <SegmentedControl
        label="Design"
        size="sm"
        value={design}
        onValueChange={setDesign}
        options={PERSONA_DESIGNS.map((d) => ({ value: d, label: DESIGN_LABELS[d] }))}
      />
      <SegmentedControl
        label="Kind"
        size="sm"
        value={kind}
        onValueChange={setKind}
        options={PERSONA_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
      />
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={mood}
        onValueChange={(v) => v && setMood(v as PersonaMood)}
        aria-label="Mood"
        className="flex-wrap justify-center"
      >
        {PERSONA_MOODS.map((m) => (
          <ToggleGroupItem key={m} value={m} className="capitalize">
            {m}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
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
              <Persona
                look={{ design: d, kind: k, eyes: "round", accessory: "none", color: "accent" }}
                size={84}
                seed={row * 5 + col}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  Moods: () => (
    <div className="flex flex-wrap justify-center gap-4">
      {PERSONA_MOODS.map((m, i) => (
        <figure key={m} className="m-0 flex flex-col items-center gap-1">
          <Persona
            design="clay"
            kind="creature"
            eyes="wide"
            accessory="leaf"
            color="ember"
            mood={m}
            size={96}
            seed={i}
          />
          <figcaption className="text-muted-foreground text-xs capitalize">{m}</figcaption>
        </figure>
      ))}
    </div>
  ),
  Presets: () => (
    <div className="flex flex-wrap justify-center gap-6">
      {PERSONA_PRESETS.map((p, i) => (
        <figure key={p.name} className="m-0 flex flex-col items-center gap-1">
          <Persona look={p.look} mood={i === 2 ? "celebrating" : "idle"} size={120} seed={i} label={p.name} />
          <figcaption className="text-xs">{p.name}</figcaption>
        </figure>
      ))}
    </div>
  ),
  "Head framing": () => (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {PERSONA_DESIGNS.map((d, i) => (
        <span key={d} className="grid size-14 place-items-center overflow-hidden rounded-full bg-muted">
          <Persona design={d} kind="humanoid" accessory="headphones" color="cobalt" framing="head" size={56} seed={i} />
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
    description: "design, kind, eyes, accessory, color (plain JSON).",
  },
  { name: "design | kind | eyes | accessory | color", type: "…", default: "—", description: "One field over `look`." },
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
