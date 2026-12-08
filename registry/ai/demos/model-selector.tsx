import { useState } from "react";

import { type EffortOption, type ModelOption, ModelSelector } from "@/registry/ai/ui/model-selector";

const models: ModelOption[] = [
  { id: "fast", name: "Fast", description: "small-model-v3", contextTokens: 128_000 },
  { id: "balanced", name: "Balanced", description: "medium-model-v5", contextTokens: 200_000 },
  { id: "deep", name: "Deep reasoning", description: "large-model-v5", contextTokens: 1_000_000 },
];

export default function ModelSelectorDemo() {
  const [selected, setSelected] = useState<string | undefined>("balanced");
  return <ModelSelector models={models} selectedModelId={selected} onSelectModel={setSelected} />;
}

const grouped: ModelOption[] = [
  { id: "large", name: "Large", description: "large-model-v5", contextTokens: 1_000_000, group: "Hosted" },
  { id: "medium", name: "Medium", description: "medium-model-v5", contextTokens: 200_000, group: "Hosted" },
  {
    id: "small",
    name: "Small",
    description: "small-model-v3",
    contextTokens: 128_000,
    group: "Hosted",
    efforts: ["low", "medium"],
  },
  {
    id: "local",
    name: "Local 8B",
    description: "runs on this machine",
    contextTokens: 32_000,
    group: "Local",
    efforts: [],
  },
];

const efforts: EffortOption[] = [
  { id: "low", label: "Low", description: "fast" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "max", label: "Max", description: "slow" },
];

function EffortDemo() {
  const [model, setModel] = useState<string | undefined>("large");
  const [effort, setEffort] = useState("high");
  return (
    <ModelSelector
      models={grouped}
      selectedModelId={model}
      onSelectModel={setModel}
      efforts={efforts}
      selectedEffort={effort}
      onSelectEffort={setEffort}
      defaultOption={false}
    />
  );
}

export const variants = {
  "Model and effort, grouped": EffortDemo,
  "Icon only": () => <ModelSelector models={models} iconOnly />,
  "No default row": () => <ModelSelector models={models} selectedModelId="fast" defaultOption={false} compact />,
};

export const props = [
  { name: "models", type: "ModelOption[]", description: "{ id, name, description?, contextTokens? }" },
  { name: "selectedModelId", type: "string | undefined", description: "Undefined: the default row is active." },
  { name: "onSelectModel", type: "(id: string | undefined) => void" },
  { name: "defaultOption", type: "{ label; description? } | false", default: '{ label: "Default model" }' },
  { name: "compact / iconOnly", type: "boolean", default: "false" },
  { name: "ModelOption.group", type: "string", description: "Models with a group sit under its heading." },
  {
    name: "ModelOption.efforts",
    type: "string[]",
    description: "The effort ids the model supports; others are disabled.",
  },
  { name: "efforts", type: "EffortOption[]", description: "{ id, label, description? }: adds an effort section." },
  { name: "selectedEffort / onSelectEffort", type: "string / (id) => void" },
];
