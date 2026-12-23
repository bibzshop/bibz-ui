import * as React from "react";

import { ChoiceCard, type ChoiceCardItem, ChoiceCards } from "@/registry/base/ui/choice-cards";
import { Cpu, Layers, Palette, Rocket, Shield, Sparkles, Terminal, Zap } from "@/registry/core/lib/icons";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const planItems: ChoiceCardItem[] = [
  {
    value: "starter",
    title: "Starter",
    description: "One project, every component, updates from the CLI.",
    icon: <Zap />,
    meta: "Free",
  },
  {
    value: "pro",
    title: "Pro",
    description: "Ten projects, shared themes and fixes the day they land.",
    icon: <Sparkles />,
    badge: "Popular",
    meta: "$29/mo",
  },
  {
    value: "enterprise",
    title: "Enterprise",
    description: "Your own style, a yearly audit and a named contact.",
    icon: <Shield />,
    meta: "Custom",
  },
];

const stackItems: ChoiceCardItem[] = [
  {
    value: "motion",
    title: "Motion Kit",
    description: "Presets for menus, sheets and pages.",
    icon: <Rocket />,
  },
  {
    value: "themes",
    title: "Theme Engine",
    description: "Palettes, light and dark, one file.",
    icon: <Palette />,
  },
  {
    value: "blocks",
    title: "App Blocks",
    description: "Onboarding, billing and settings.",
    icon: <Layers />,
  },
  {
    value: "cli",
    title: "MCP & CLI",
    description: "Search and install from the terminal.",
    icon: <Terminal />,
  },
];

export default function ChoiceCardsDemo() {
  const [plan, setPlan] = React.useState("pro");
  return (
    <div className="w-full max-w-2xl">
      <ChoiceCards
        aria-label="Choose a plan"
        value={plan}
        onValueChange={setPlan}
        columns={3}
        items={planItems}
        indicator="notch"
      />
    </div>
  );
}

export const variants = {
  NotchLeftMultiple: () => {
    const [selected, setSelected] = React.useState<string[]>(["themes"]);
    return (
      <div className="w-full max-w-2xl">
        <ChoiceCards
          type="multiple"
          aria-label="Select capabilities"
          value={selected}
          onValueChange={setSelected}
          columns={2}
          items={stackItems}
          indicator="notch"
          indicatorPosition="top-left"
        />
      </div>
    );
  },
  NotchTextOnly: () => (
    <div className="w-full max-w-2xl">
      <ChoiceCards
        aria-label="Billing period"
        defaultValue="yearly"
        columns={2}
        indicator="notch"
        items={[
          { value: "monthly", title: "Monthly", description: "Pay as you go, cancel any time.", meta: "$29" },
          {
            value: "yearly",
            title: "Yearly",
            description: "Two months free, billed once.",
            badge: "-17%",
            meta: "$290",
          },
        ]}
      />
    </div>
  ),
  CheckInline: () => {
    const [plan, setPlan] = React.useState("pro");
    return (
      <div className="w-full max-w-2xl">
        <ChoiceCards aria-label="Choose a plan" value={plan} onValueChange={setPlan} columns={3} items={planItems} />
      </div>
    );
  },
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
        <span className="text-[0.8125rem] leading-5 text-muted-foreground">
          {selected.length === 0 ? "Nothing added" : `${selected.length} of ${stackItems.length} added`}
        </span>
      </div>
    );
  },
  Effects: () => {
    const [selected, setSelected] = React.useState("glass");
    const effects: { effect: ComponentEffect; title: string; description: string }[] = [
      { effect: "glass", title: "Glass", description: "Frosted translucent surface with a 1px specular top rim." },
      {
        effect: "afterglow",
        title: "Afterglow",
        description: "Clean at rest; hairline accent edge on hover and focus.",
      },
      { effect: "shimmer", title: "Shimmer", description: "Whisper-subtle diagonal specular glint sweeping on hover." },
    ];
    return (
      <div className="w-full max-w-2xl rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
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
    name: "indicator",
    type: '"check" | "notch"',
    default: '"check"',
    description: "A box in the header row, or a ball carved into a corner with the outline wrapping around it.",
  },
  {
    name: "indicatorPosition",
    type: '"top-left" | "top-right"',
    default: '"top-right"',
    description: 'The corner the notch carves (indicator="notch").',
  },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow" | "shimmer"',
    default: '"none"',
    description: "Optional glass translucency, hover hairline afterglow, or hover specular shimmer.",
  },
  { name: "name", type: "string", description: "Renders hidden input(s) for native form submission." },
  { name: "disabled", type: "boolean", default: "false" },
];
