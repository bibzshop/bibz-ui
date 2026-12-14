import { useState } from "react";

import { type EffortOption, type ModelOption, ModelSelector } from "@/registry/ai/ui/model-selector";

const models: ModelOption[] = [
  {
    id: "opus",
    name: "Opus",
    provider: "Anthropic",
    description: "Long, careful work",
    reasoning: true,
    contextTokens: 1_000_000,
  },
  {
    id: "sonnet",
    name: "Sonnet",
    provider: "Anthropic",
    description: "Everyday coding",
    fast: true,
    vision: true,
    contextTokens: 200_000,
  },
  {
    id: "haiku",
    name: "Haiku",
    provider: "Anthropic",
    description: "Quick replies",
    fast: true,
    contextTokens: 200_000,
  },
  {
    id: "large",
    name: "Large",
    provider: "OpenAI",
    description: "General purpose",
    vision: true,
    contextTokens: 400_000,
    badges: ["New"],
  },
  {
    id: "flash",
    name: "Flash",
    provider: "Google",
    description: "Cheap and fast",
    fast: true,
    contextTokens: 1_000_000,
  },
  { id: "local", name: "Local 8B", provider: "Local", description: "On this machine", contextTokens: 32_000 },
];

export default function ModelSelectorDemo() {
  const [selected, setSelected] = useState<string | undefined>("sonnet");
  return (
    <div className="flex flex-col items-center gap-3">
      <ModelSelector models={models} selectedModelId={selected} onSelectModel={setSelected} />
      <p className="text-muted-foreground text-xs">⌘/ or Ctrl+/ opens it from anywhere.</p>
    </div>
  );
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
      shortcut={false}
    />
  );
}

export const variants = {
  "Model and effort, grouped": EffortDemo,
  "Compact, in a toolbar": () => (
    <div className="flex items-center gap-1 rounded-full bg-surface-raised p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <ModelSelector models={models} selectedModelId="opus" compact shortcut={false} />
    </div>
  ),
  "Icon only": () => <ModelSelector models={models} selectedModelId="large" iconOnly shortcut={false} />,
  "No default row": () => (
    <ModelSelector models={models.slice(0, 3)} selectedModelId="haiku" defaultOption={false} shortcut={false} />
  ),
};

export const props = [
  {
    name: "models",
    type: "ModelOption[]",
    description:
      "{ id, name, description?, provider?, group?, tone?, icon?, contextTokens?, fast?, reasoning?, vision?, badges?, efforts?, disabled? }",
  },
  { name: "selectedModelId", type: "string | undefined", description: "Undefined: the default row is active." },
  { name: "onSelectModel", type: "(id: string | undefined) => void" },
  { name: "defaultOption", type: "{ label; description? } | false", default: '{ label: "Default model" }' },
  { name: "compact / iconOnly", type: "boolean", default: "false", description: "A borderless pill; the dot alone." },
  {
    name: "shortcut",
    type: "string | false",
    default: '"mod+/"',
    description: "Opens the list from anywhere (mod = ⌘ or Ctrl).",
  },
  { name: "searchable", type: "boolean", description: "A search field; on from six models." },
  { name: "ModelOption.provider", type: "string", description: "The heading and the dot's colour." },
  {
    name: "ModelOption.efforts",
    type: "string[]",
    description: "The effort ids the model supports; others are disabled.",
  },
  { name: "efforts", type: "EffortOption[]", description: "{ id, label, description? }: adds an effort row." },
  { name: "selectedEffort / onSelectEffort", type: "string / (id) => void" },
  { name: "effect", type: "ComponentEffect", description: "The panel's material; the page's by default." },
];
