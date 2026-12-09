import { useState } from "react";

import { type ModelOption, ModelSelector } from "@/registry/ai/ui/model-selector";

const models: ModelOption[] = [
  { id: "fast", name: "Fast", description: "small-model-v3", contextTokens: 128_000 },
  { id: "balanced", name: "Balanced", description: "medium-model-v5", contextTokens: 200_000 },
  { id: "deep", name: "Deep reasoning", description: "large-model-v5", contextTokens: 1_000_000 },
];

export default function ModelSelectorDemo() {
  const [selected, setSelected] = useState<string | undefined>("balanced");
  return <ModelSelector models={models} selectedModelId={selected} onSelectModel={setSelected} />;
}

export const variants = {
  "Icon only": () => <ModelSelector models={models} iconOnly />,
  "No default row": () => <ModelSelector models={models} selectedModelId="fast" defaultOption={false} compact />,
};

export const props = [
  { name: "models", type: "ModelOption[]", description: "{ id, name, description?, contextTokens? }" },
  { name: "selectedModelId", type: "string | undefined", description: "Undefined: the default row is active." },
  { name: "onSelectModel", type: "(id: string | undefined) => void" },
  { name: "defaultOption", type: "{ label; description? } | false", default: '{ label: "Default model" }' },
  { name: "compact / iconOnly", type: "boolean", default: "false" },
];
