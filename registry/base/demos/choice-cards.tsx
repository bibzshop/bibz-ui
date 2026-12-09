import * as React from "react";

import { ChoiceCard, ChoiceCards, type ChoiceCardItem } from "@/registry/base/ui/choice-cards";
import { Cpu, Layers, Palette, Rocket, Shield, Sparkles, Terminal, Zap } from "@/registry/core/lib/icons";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const planItems: ChoiceCardItem[] = [
  {
    value: "starter",
    title: "Starter",
    description: "Core tokens, 40+ primitives, and CLI installs for solo projects.",
    icon: <Zap />,
    meta: "Free",
  },
  {
    value: "pro",
    title: "Pro",
    description: "Full motion presets, visual effects, and team themes with priority updates.",
    icon: <Sparkles />,
    badge: "Popular",
    meta: "$29/mo",
  },
  {
    value: "enterprise",
    title: "Enterprise",
    description: "Custom brand skins, dedicated design-system audit, and SLA support.",
    icon: <Shield />,
    meta: "Custom",
  },
];

const stackItems: ChoiceCardItem[] = [
  {
    value: "motion",
    title: "Motion Kit",
    description: "Spring transitions and gesture choreography.",
    icon: <Rocket />,
  },
  {
    value: "themes",
    title: "Theme Engine",
    description: "Multi-skin tokens, palettes, and dark mode.",
    icon: <Palette />,
  },
  {
    value: "blocks",
    title: "App Blocks",
    description: "Ready-made onboarding, billing, and shells.",
    icon: <Layers />,
  },
  {
    value: "cli",
    title: "MCP & CLI",
    description: "Registry search and automated codegen.",
    icon: <Terminal />,
  },
];

export default function ChoiceCardsDemo() {
  const [plan, setPlan] = React.useState("pro");
  return (
    <div className="w-full max-w-2xl">
      <ChoiceCards aria-label="Choose a plan" value={plan} onValueChange={setPlan} columns={3} items={planItems} />
    </div>
  );
}

export const variants = {
  MultiSelect: () => {
    const [selected, setSelected] = React.useState<string[]>(["motion", "themes"]);
    return (
      <div className="grid w-full max-w-2xl gap-2">
        <ChoiceCards
          type="multiple"
          aria-label="Select capabilities"
          value={selected}
          onValueChange={setSelected}
          columns={2}
          items={stackItems}
        />
        <span className="text-xs text-muted-foreground">
          Selected: {selected.length ? selected.join(", ") : "None"}
        </span>
      </div>
    );
  },
  Effects: () => {
    const [selected, setSelected] = React.useState("glass");
    const effects: { effect: ComponentEffect; title: string; description: string }[] = [
      { effect: "glass", title: "Glass", description: "Frosted translucent surface with specular rim." },
      { effect: "afterglow", title: "Afterglow", description: "Primary border illumination and hover aura." },
      { effect: "dither", title: "Dither", description: "Crisp Bayer halftone dot texture." },
      { effect: "grainient", title: "Grainient", description: "Ambient drifting multi-token mesh." },
      { effect: "dot", title: "Dot", description: "Subtle hairline matrix grid background." },
    ];
    return (
      <div className="w-full max-w-2xl">
        <ChoiceCards aria-label="Material surface effects" value={selected} onValueChange={setSelected} columns={3}>
          {effects.map(({ effect, title, description }) => (
            <ChoiceCard key={effect} value={effect} effect={effect} title={title} description={description} />
          ))}
        </ChoiceCards>
      </div>
    );
  },
  Composable: () => {
    const [compute, setCompute] = React.useState("gpu");
    return (
      <div className="w-full max-w-xl">
        <ChoiceCards aria-label="Compute tier" value={compute} onValueChange={setCompute} columns={2}>
          <ChoiceCard
            value="cpu"
            icon={<Cpu />}
            title="Standard CPU"
            description="4 vCPU · 8 GB RAM · Balanced latency"
            meta="$0.08/hr"
          />
          <ChoiceCard
            value="gpu"
            icon={<Zap />}
            title="Accelerated GPU"
            description="A10G · 24 GB VRAM · High throughput"
            badge="Fast"
            meta="$0.75/hr"
          />
        </ChoiceCards>
      </div>
    );
  },
  Disabled: () => (
    <div className="w-full max-w-xl">
      <ChoiceCards
        aria-label="Locked selection"
        defaultValue="pro"
        columns={2}
        disabled
        items={planItems.slice(0, 2)}
      />
    </div>
  ),
};

export const props = [
  {
    name: "type",
    type: '"single" | "multiple"',
    default: '"single"',
    description: "Radio or checkbox selection mode.",
  },
  { name: "value / defaultValue / onValueChange", type: "string (single) | string[] (multiple)" },
  {
    name: "items",
    type: "{ value, title, description?, icon?, badge?, meta?, disabled? }[]",
    description: "Data-driven cards; omit to compose ChoiceCard children directly.",
  },
  { name: "columns", type: "1 | 2 | 3 | 4", default: "2", description: "Responsive grid column count." },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface modifier applied to cards.",
  },
  { name: "name", type: "string", description: "Renders hidden input(s) for native form submission." },
  { name: "disabled", type: "boolean", default: "false" },
];
