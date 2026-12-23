import { useState } from "react";

import { DUNES } from "@/registry/base/demos/shared/photos";
import { Button } from "@/registry/base/ui/button";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { DitherImage } from "@/registry/fx/ui/dither-image";
import { EffectSurface, type EffectSurfaceKind, type EffectSurfaceProps } from "@/registry/fx/ui/effect-surface";

const CARD = "rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)";

const EFFECTS: readonly { readonly id: EffectSurfaceKind; readonly label: string }[] = [
  { id: "none", label: "Plain" },
  { id: "dither", label: "Dither" },
  { id: "grainient", label: "Grainient" },
  { id: "mesh-gradient", label: "Mesh" },
  { id: "ascii", label: "Ascii" },
  { id: "afterglow", label: "Afterglow" },
  { id: "glass", label: "Glass" },
];

/** One card, and the material it is made of: the picture follows. */
export default function EffectSurfaceDemo() {
  const [effect, setEffect] = useState<EffectSurfaceKind>("dither");
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      <EffectSurface effect={effect} active shape="corner" className={`w-full ${CARD}`}>
        <div className="p-3">
          <DitherImage
            src={DUNES}
            alt="Dunes under a low sun"
            aspectRatio="16/9"
            cellSize={5}
            className="w-full rounded-[calc(var(--card-radius)-0.75rem)]"
          />
          <div className="flex items-end justify-between gap-4 p-3 pt-5">
            <div>
              <h3 className="text-2xl type-display">Dunes, 6 am</h3>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">Print, 30 × 20 cm</p>
            </div>
            <Button>$240</Button>
          </div>
        </div>
      </EffectSurface>
      <div className="flex flex-wrap justify-center gap-1.5">
        {EFFECTS.map((item) => (
          <ToggleChip key={item.id} size="sm" pressed={effect === item.id} onClick={() => setEffect(item.id)}>
            {item.label}
          </ToggleChip>
        ))}
      </div>
    </div>
  );
}

export const layout = "center";

function Panel({ title, note, ...surface }: EffectSurfaceProps & { title: string; note: string }) {
  return (
    <EffectSurface className={`w-full ${CARD}`} {...surface}>
      <div className="flex h-36 flex-col justify-end p-5">
        <p className="text-lg type-display">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{note}</p>
      </div>
    </EffectSurface>
  );
}

export const variants = {
  "Behind the text": () => (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-3">
      <Panel effect="dither" shape="side-right" opacity={0.8} title="Dither" note="Answers the pointer" />
      <Panel effect="mesh-gradient" shape="corner" opacity={0.8} title="Mesh" note="Drifts" />
      <Panel effect="ascii" shape="side-right" opacity={0.8} title="Ascii" note="Types" />
    </div>
  ),
  "On the surface": () => (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-3">
      <Panel effect="glass" active title="Glass" note="A sheen under the pointer" />
      <Panel effect="afterglow" active tone="success" title="Afterglow" note="Stays lit" />
      <Panel effect="shimmer" active title="Shimmer" note="Sweeps on hover" />
    </div>
  ),
};

export const props = [
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "grainient" | "afterglow" | "mesh-gradient" | "liquid-glass" | "ascii" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material or FX engine transforming the surface and broadcast via ComponentEffectContext.",
  },
  { name: "gain", type: "number", default: "1", description: "Intensity multiplier forwarded to the active effect." },
  { name: "opacity", type: "number", description: "Optional opacity override for backdrop-layer effects, 0–1." },
  {
    name: "interactive",
    type: "boolean",
    default: "true",
    description: "Enable pointer interactivity where supported (glass sheen, dither ripple, grainient, afterglow).",
  },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description: "Sustained halo on afterglow or elevated presence on material/backdrop effects.",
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
