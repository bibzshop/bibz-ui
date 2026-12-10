import { useState } from "react";

import { PersonaCreator, PersonaDesignPicker, PersonaPreview } from "@/registry/agents/ui/persona-creator";
import { DEFAULT_PERSONA_LOOK, type PersonaLook, type PersonaMood } from "@/registry/agents/ui/persona/persona";

export const layout = "padded";

export default function PersonaCreatorDemo() {
  const [look, setLook] = useState<PersonaLook>({ ...DEFAULT_PERSONA_LOOK, color: "cobalt" });
  return <PersonaCreator value={look} onValueChange={setLook} className="mx-auto w-full max-w-5xl" />;
}

function WithoutStage() {
  const [look, setLook] = useState<PersonaLook>({
    ...DEFAULT_PERSONA_LOOK,
    design: "clay",
    kind: "creature",
    color: "ember",
  });
  return <PersonaCreator value={look} onValueChange={setLook} preview={false} className="mx-auto w-full max-w-3xl" />;
}

function PartsAlone() {
  const [look, setLook] = useState<PersonaLook>({
    ...DEFAULT_PERSONA_LOOK,
    design: "morph",
    kind: "spirit",
    color: "lagoon",
  });
  const [mood, setMood] = useState<PersonaMood>("celebrating");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PersonaPreview look={look} mood={mood} onMoodChange={setMood} size={180} className="min-h-72" />
      <PersonaDesignPicker value={look} onValueChange={setLook} />
    </div>
  );
}

export const variants = {
  "Without the stage": WithoutStage,
  "Parts alone": PartsAlone,
};

export const props = [
  {
    name: "value / defaultValue",
    type: "PersonaLook",
    default: "DEFAULT_PERSONA_LOOK",
    description: "The persona being edited (plain JSON).",
  },
  { name: "onValueChange", type: "(look: PersonaLook) => void", default: "—", description: "Every change." },
  { name: "preview", type: "boolean", default: "true", description: "The live stage with its mood row." },
  { name: "mood / onMoodChange", type: "PersonaMood", default: '"idle"', description: "The stage's mood." },
  { name: "random", type: "boolean", default: "true", description: "A Random button (keeps the design)." },
  { name: "labels", type: "Partial<PersonaCreatorLabels>", default: "—", description: "Every word, for translation." },
];
