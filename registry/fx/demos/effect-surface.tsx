import { useState } from "react";

import { Layers, Sparkles } from "@/registry/core/lib/icons";
import { EffectSurface, type EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";

const EFFECTS: readonly EffectSurfaceKind[] = [
  "grainient",
  "dither",
  "afterglow",
  "mesh-gradient",
  "liquid-glass",
  "ascii",
  "none",
];

export default function EffectSurfaceDemo() {
  const [effect, setEffect] = useState<EffectSurfaceKind>("grainient");
  const [active, setActive] = useState(true);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {EFFECTS.map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setEffect(kind)}
              className={
                effect === kind
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {kind}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setActive((v) => !v)}
          className="rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium text-foreground press hover:bg-accent"
        >
          active={String(active)}
        </button>
      </div>

      <EffectSurface
        effect={effect}
        active={active}
        interactive
        className="min-h-56 rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
      >
        <div className="flex h-full min-h-56 flex-col justify-between p-6">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Layers className="size-3.5 text-primary" />
            <span className="font-mono">effect="{effect}"</span>
          </div>
          <div className="max-w-md rounded-(--card-radius) border border-line bg-surface-raised/80 p-4 backdrop-blur-sm">
            <h3 className="font-semibold type-display text-foreground">One wrapper, every Bibz effect</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Swap between dither, grainient, afterglow, mesh-gradient, liquid-glass, ascii, or none without changing
              the card markup inside.
            </p>
          </div>
        </div>
      </EffectSurface>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Dither card": () => (
    <EffectSurface
      effect="dither"
      interactive
      shape="corner"
      className="w-80 rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
    >
      <div className="p-5">
        <div className="text-xs text-muted-foreground">Active pipelines</div>
        <div className="mt-1 text-3xl font-semibold tabular-nums text-foreground">24</div>
      </div>
    </EffectSurface>
  ),
  "Afterglow panel": () => (
    <EffectSurface
      effect="afterglow"
      active
      tone="success"
      className="w-80 rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
    >
      <div className="flex items-center gap-3 p-5">
        <Sparkles className="size-5 text-success" />
        <div>
          <div className="text-sm font-medium text-foreground">Deployment verified</div>
          <div className="text-xs text-muted-foreground">All health checks passing</div>
        </div>
      </div>
    </EffectSurface>
  ),
  "Mesh & ASCII": () => (
    <div className="grid w-full max-w-xl gap-3 sm:grid-cols-2">
      <EffectSurface
        effect="mesh-gradient"
        className="h-36 rounded-(--card-radius) border border-line bg-surface-raised"
      >
        <div className="flex h-full items-end p-4">
          <span className="font-mono text-xs text-foreground">mesh-gradient</span>
        </div>
      </EffectSurface>
      <EffectSurface effect="ascii" className="h-36 rounded-(--card-radius) border border-line bg-surface-raised">
        <div className="flex h-full items-end p-4">
          <span className="font-mono text-xs text-foreground">ascii</span>
        </div>
      </EffectSurface>
    </div>
  ),
};

export const props = [
  {
    name: "effect",
    type: '"dither" | "grainient" | "afterglow" | "mesh-gradient" | "liquid-glass" | "ascii" | "none"',
    default: '"none"',
    description: "Named FX engine applied behind or around children.",
  },
  { name: "gain", type: "number", default: "1", description: "Intensity multiplier forwarded to the active effect." },
  { name: "opacity", type: "number", description: "Optional opacity override for backdrop-layer effects, 0–1." },
  {
    name: "interactive",
    type: "boolean",
    default: "true",
    description: "Enable pointer interactivity where supported.",
  },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description: "Sustained halo on afterglow or elevated presence on backdrop effects.",
  },
  {
    name: "tone",
    type: '"primary" | "success" | "info" | "warning" | "destructive"',
    default: '"primary"',
    description: "Semantic tone forwarded to afterglow.",
  },
  {
    name: "pulseKey",
    type: "string | number",
    description: "Pulse key forwarded to afterglow to trigger a completion sweep.",
  },
  {
    name: "shape",
    type: '"full" | "soft" | "edges" | "corner" | "band" | "side-left" | "side-right"',
    default: '"full"',
    description: "Mask shape forwarded to dither, mesh-gradient, and ascii.",
  },
  { name: "hue", type: "number", description: "Optional OKLCH hue override for dither, mesh-gradient, and ascii." },
  { name: "radius", type: "number", default: "16", description: "Corner radius in px forwarded to liquid-glass." },
];
