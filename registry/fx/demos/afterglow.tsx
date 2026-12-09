import { useState } from "react";

import { Check, Sparkles, Zap } from "@/registry/core/lib/icons";
import { Afterglow, type AfterglowTone } from "@/registry/fx/ui/afterglow";

const TONES: readonly { tone: AfterglowTone; label: string; caption: string }[] = [
  { tone: "primary", label: "Primary", caption: "Hover for trailing aura" },
  { tone: "success", label: "Success", caption: "Completion halo" },
  { tone: "info", label: "Info", caption: "Active sync signal" },
  { tone: "warning", label: "Warning", caption: "Threshold notice" },
  { tone: "destructive", label: "Destructive", caption: "Critical confirmation" },
];

export default function AfterglowDemo() {
  const [pulse, setPulse] = useState(0);
  const [active, setActive] = useState(false);

  return (
    <div className="@container w-full max-w-2xl">
      <div className="grid w-full grid-cols-1 gap-4 @md:grid-cols-2">
        <Afterglow
          trigger="hover"
          tone="primary"
          className="border border-line bg-surface-raised shadow-(--card-shadow)"
        >
          <div className="flex flex-col gap-2 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Sparkles className="size-4 shrink-0 text-primary" />
              <span>Hover trail</span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Glide the cursor across the surface. The bloom tracks your pointer and lingers softly as it leaves.
            </p>
          </div>
        </Afterglow>

        <Afterglow
          trigger="manual"
          pulseKey={pulse}
          active={active}
          tone="success"
          className="border border-line bg-surface-raised shadow-(--card-shadow)"
        >
          <div className="flex h-full flex-col justify-between gap-3 p-4 sm:p-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Check className="size-4 shrink-0 text-success" />
                <span>Completion pulse</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Increment <code className="font-mono text-foreground">pulseKey</code> to fire a sweeping light-ribbon.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPulse((n) => n + 1)}
                className="rounded-(--button-radius) bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground press transition-opacity hover:opacity-90"
              >
                Fire pulse ({pulse})
              </button>
              <button
                type="button"
                onClick={() => setActive((v) => !v)}
                className="rounded-(--button-radius) border border-line bg-background px-3 py-1.5 text-xs font-medium text-foreground press transition-colors hover:bg-accent"
              >
                {active ? "Active: on" : "Active: off"}
              </button>
            </div>
          </div>
        </Afterglow>
      </div>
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
          <div className="text-sm font-medium text-foreground">Click anywhere</div>
          <div className="text-xs text-muted-foreground">Triggers a sweeping ribbon</div>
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
