import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Check, Sparkles, Zap } from "@/registry/core/lib/icons";
import { Afterglow, type AfterglowTone } from "@/registry/fx/ui/afterglow";

const TONES: readonly { tone: AfterglowTone; label: string; caption: string }[] = [
  { tone: "primary", label: "Primary", caption: "Selected" },
  { tone: "success", label: "Success", caption: "Deployed" },
  { tone: "info", label: "Info", caption: "Syncing" },
  { tone: "warning", label: "Warning", caption: "Near its limit" },
  { tone: "destructive", label: "Destructive", caption: "Failed" },
];

const ENVIRONMENTS = [
  { name: "Production", detail: "v2.41 · 3 min ago" },
  { name: "Staging", detail: "v2.42-rc.1 · 18 min ago" },
] as const;

export default function AfterglowDemo() {
  const [pulse, setPulse] = useState(0);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Afterglow
        trigger="manual"
        active
        pulseKey={pulse}
        tone="success"
        className="border border-line bg-surface-raised shadow-(--card-shadow)"
      >
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-medium">
              <Check className="size-4 shrink-0 text-success" />
              {ENVIRONMENTS[0].name}
            </div>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">{ENVIRONMENTS[0].detail}</p>
          </div>
          <Button size="sm" onClick={() => setPulse((n) => n + 1)}>
            Redeploy
          </Button>
        </div>
      </Afterglow>
      <Afterglow trigger="hover" className="border border-line bg-surface-raised shadow-(--card-shadow)">
        <div className="p-5">
          <div className="flex items-center gap-2 font-medium">
            <Zap className="size-4 shrink-0 text-muted-foreground" />
            {ENVIRONMENTS[1].name}
          </div>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">{ENVIRONMENTS[1].detail}</p>
        </div>
      </Afterglow>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Click sweep": () => (
    <Afterglow
      trigger="click"
      tone="info"
      className="w-full max-w-72 cursor-pointer border border-line bg-surface-raised"
    >
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="text-sm font-medium text-foreground">Send a test event</div>
          <div className="text-xs text-muted-foreground">webhook.site/7f3a</div>
        </div>
        <Zap className="size-4 shrink-0 text-info" />
      </div>
    </Afterglow>
  ),
  "All tones": () => (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
      {TONES.map((item) => (
        <Afterglow
          key={item.tone}
          trigger="hover"
          active
          tone={item.tone}
          className="border border-line bg-surface-raised"
        >
          <div className="p-3.5">
            <div className="text-sm font-medium text-foreground">{item.label}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{item.caption}</div>
          </div>
        </Afterglow>
      ))}
    </div>
  ),
  "As child button": () => (
    <Afterglow trigger="click" tone="primary" asChild>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-(--button-radius) border border-line bg-surface-raised px-4 py-2 text-sm font-medium text-foreground shadow-(--card-shadow) press"
      >
        <Sparkles className="size-4 text-primary" />
        <span>Deploy release</span>
      </button>
    </Afterglow>
  ),
};

export const props = [
  {
    name: "trigger",
    type: '"hover" | "click" | "manual"',
    default: '"hover"',
    description: "How the glow fires: pointer tracking on hover, sweep on click, or programmatic.",
  },
  { name: "active", type: "boolean", default: "false", description: "Keep the luminous rim and aura lit." },
  {
    name: "pulseKey",
    type: "string | number",
    description: "Changing this value triggers a sweeping light-ribbon and fading halo.",
  },
  {
    name: "tone",
    type: '"primary" | "success" | "info" | "warning" | "destructive"',
    default: '"primary"',
    description: "Semantic theme token tinting the glow.",
  },
  { name: "intensity", type: "number", default: "1", description: "Glow brightness multiplier, 0–2." },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Compose the glow directly onto the single child element via Radix Slot.",
  },
];
