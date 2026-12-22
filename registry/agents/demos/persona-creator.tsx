import { useState } from "react";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_PRESETS,
  type PersonaLook,
  type PersonaMood,
} from "@/registry/agents/ui/persona/persona";
import {
  PersonaCreator,
  PersonaCreatorGroup,
  PersonaPalettePicker,
  PersonaPartPicker,
  PersonaPresetPicker,
  PersonaPreview,
  PersonaWardrobe,
  personaValueLabel,
} from "@/registry/agents/ui/persona-creator";

export const layout = "padded";

const PIP: PersonaLook = PERSONA_PRESETS[0]?.look ?? DEFAULT_PERSONA_LOOK;

export default function PersonaCreatorDemo() {
  const [look, setLook] = useState<PersonaLook>(PIP);
  return (
    <PersonaCreator
      value={look}
      onValueChange={setLook}
      defaultValue={PIP}
      defaultTab="head"
      className="mx-auto w-full max-w-6xl"
    />
  );
}

function WithoutStage() {
  const [look, setLook] = useState<PersonaLook>({
    ...DEFAULT_PERSONA_LOOK,
    design: "morph",
    kind: "entity",
    hands: "tentacles",
    color: "ember",
  });
  return <PersonaCreator value={look} onValueChange={setLook} preview={false} className="mx-auto w-full max-w-3xl" />;
}

function OnePart() {
  const [look, setLook] = useState<PersonaLook>({ ...DEFAULT_PERSONA_LOOK, design: "paper", color: "jade" });
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <PersonaCreatorGroup title="Hat" hint={personaValueLabel("hat", look.hat)}>
        <PersonaPartPicker part="hat" value={look} onValueChange={setLook} />
      </PersonaCreatorGroup>
      <PersonaCreatorGroup title="Legs" hint={personaValueLabel("feet", look.feet)}>
        <PersonaPartPicker part="feet" value={look} onValueChange={setLook} />
      </PersonaCreatorGroup>
    </div>
  );
}

function OwnLayout() {
  const [look, setLook] = useState<PersonaLook>(PERSONA_PRESETS[3]?.look ?? DEFAULT_PERSONA_LOOK);
  const [mood, setMood] = useState<PersonaMood>("celebrating");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PersonaPresetPicker value={look} onValueChange={setLook} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PersonaPreview look={look} mood={mood} onMoodChange={setMood} size={170} className="min-h-64" />
        <PersonaPalettePicker value={look} onValueChange={setLook} className="self-center" />
      </div>
      <PersonaWardrobe
        value={look}
        onValueChange={setLook}
        character={false}
        categories={[
          { id: "head", parts: ["eyes", "mouth"] },
          { id: "effects", parts: ["aura"] },
        ]}
      />
    </div>
  );
}

export const variants = {
  "Without the stage": WithoutStage,
  "One part alone": OnePart,
  "Your own layout": OwnLayout,
};

export const props = [
  {
    name: "value / defaultValue",
    type: "PersonaLook",
    default: "DEFAULT_PERSONA_LOOK",
    description: "The persona being edited (plain JSON). Reset returns to `defaultValue`.",
  },
  { name: "onValueChange", type: "(look: PersonaLook) => void", default: "—", description: "Every change." },
  { name: "preview", type: "boolean", default: "true", description: "The live stage with its mood row." },
  { name: "mood / onMoodChange", type: "PersonaMood", default: '"idle"', description: "The stage's mood." },
  {
    name: "presets",
    type: "{ name, look }[] | false",
    default: "PERSONA_PRESETS",
    description: "Ready-made characters above the wardrobe.",
  },
  {
    name: "random / reset",
    type: "boolean",
    default: "true",
    description: "Random rolls every part the design draws and keeps the design; Reset goes back to the start.",
  },
  {
    name: "categories",
    type: "{ id, parts: PersonaPartKey[] }[]",
    default: "PERSONA_CREATOR_CATEGORIES",
    description: "The wardrobe's tabs and the parts each one holds.",
  },
  {
    name: "tab / defaultTab / onTabChange",
    type: "string",
    default: '"character"',
    description: "The open tab: `character` (design and kind) or a category id.",
  },
  {
    name: "labels",
    type: "Partial<PersonaCreatorLabels>",
    default: "—",
    description: "Every word and every asset name (`values.hat.tophat`), for translation.",
  },
  {
    name: "PersonaPartPicker · part",
    type: "PersonaPartKey",
    default: "—",
    description: "One of the thirteen parts, alone: a tile per asset the design draws (`options`, `framing`, `size`).",
  },
];
