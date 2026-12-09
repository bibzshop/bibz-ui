import { useState } from "react";

import { Layers, Sparkles } from "@/registry/core/lib/icons";
import { DitherImage } from "@/registry/fx/ui/dither-image";
import { EffectSurface, type EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";

const STUDIO_ARTWORK = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(232 48% 12%)"/>
      <stop offset="55%" stop-color="hsl(260 44% 26%)"/>
      <stop offset="100%" stop-color="hsl(20 82% 54%)"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="32%" r="44%">
      <stop offset="0%" stop-color="hsl(46 98% 88%)"/>
      <stop offset="48%" stop-color="hsl(26 92% 62%)"/>
      <stop offset="100%" stop-color="hsl(260 44% 26%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dune" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(248 36% 24%)"/>
      <stop offset="100%" stop-color="hsl(226 48% 8%)"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#bg)"/>
  <rect width="640" height="320" fill="url(#glow)"/>
  <circle cx="460" cy="128" r="54" fill="hsl(48 100% 92%)"/>
  <path d="M0 264 Q160 176 324 242 T640 218 L640 400 L0 400 Z" fill="url(#dune)"/>
  <path d="M0 318 Q210 256 410 306 T640 288 L640 400 L0 400 Z" fill="hsl(226 52% 10%)"/>
</svg>`)}`;

const EFFECTS: readonly { readonly id: EffectSurfaceKind; readonly label: string }[] = [
  { id: "glass", label: "Glass" },
  { id: "dither", label: "Dither" },
  { id: "afterglow", label: "Afterglow" },
  { id: "grainient", label: "Grainient" },
  { id: "shimmer", label: "Shimmer" },
  { id: "dot", label: "Dot" },
  { id: "liquid-glass", label: "Liquid glass" },
  { id: "ascii", label: "ASCII" },
  { id: "mesh-gradient", label: "Mesh" },
  { id: "none", label: "None" },
];

export default function EffectSurfaceDemo() {
  const [effect, setEffect] = useState<EffectSurfaceKind>("glass");
  const [active, setActive] = useState(true);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {EFFECTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEffect(item.id)}
              className={
                effect === item.id
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setActive((v) => !v)}
          className="rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs font-medium text-foreground press hover:bg-accent"
        >
          active={String(active)}
        </button>
      </div>

      {/* Tonal geometric stage so frosted glass & liquid-glass visibly blur/refract behind the card */}
      <div className="relative overflow-hidden rounded-(--card-radius) border border-line bg-muted/40 p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -left-10 size-52 rounded-full bg-primary/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-12 size-56 rounded-full bg-chart-2/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 size-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-3/20 blur-xl"
        />

        <EffectSurface
          effect={effect}
          active={active}
          interactive
          className="rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
        >
          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:items-center">
            <div className="flex flex-col justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Layers className="size-3.5 text-primary" />
                <span className="font-mono">effect="{effect}"</span>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold type-display text-foreground">Adaptive material & media</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Switching the surface effect transforms both this card&apos;s material and the nested{" "}
                  <code className="font-mono text-foreground">DitherImage</code> via{" "}
                  <code className="font-mono text-foreground">ComponentEffectContext</code>.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="inline-block size-1.5 rounded-full bg-primary" />
                <span>
                  {effect === "dither" || effect === "dot"
                    ? "Nested image auto-dithered (hover to peek)"
                    : effect === "glass" || effect === "liquid-glass"
                      ? "Frosted surface + specular rim on nested image"
                      : effect === "afterglow"
                        ? "Luminous aura synced across card and image"
                        : "Card surface & nested media synced"}
                </span>
              </div>
            </div>

            <DitherImage
              src={STUDIO_ARTWORK}
              alt="Dunes and sun horizon preview inside EffectSurface"
              tone="duotone"
              cellSize={4}
              revealOnHover
              aspectRatio="16/10"
              className="w-full"
            />
          </div>
        </EffectSurface>
      </div>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Glass card": () => (
    <div className="relative w-full max-w-80 overflow-hidden rounded-(--card-radius) border border-line bg-muted/40 p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full bg-primary/30 blur-xl"
      />
      <EffectSurface
        effect="glass"
        active
        interactive
        className="rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
      >
        <div className="space-y-2 p-4">
          <div className="text-xs text-muted-foreground">Glass material</div>
          <div className="text-base font-semibold text-foreground">Specular rim + cursor sheen</div>
        </div>
      </EffectSurface>
    </div>
  ),
  "Dither + media": () => (
    <EffectSurface
      effect="dither"
      interactive
      shape="corner"
      className="w-full max-w-80 rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
    >
      <div className="space-y-3 p-4">
        <DitherImage src={STUDIO_ARTWORK} alt="Auto-dithered horizon preview" aspectRatio="16/10" className="w-full" />
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">Active pipelines</span>
          <span className="text-xl font-semibold tabular-nums text-foreground">24</span>
        </div>
      </div>
    </EffectSurface>
  ),
  "Afterglow panel": () => (
    <EffectSurface
      effect="afterglow"
      active
      tone="success"
      className="w-full max-w-80 rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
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
  "Shimmer & Dot": () => (
    <div className="grid w-full max-w-xl gap-3 sm:grid-cols-2">
      <EffectSurface
        effect="shimmer"
        active
        className="h-32 rounded-(--card-radius) border border-line bg-surface-raised"
      >
        <div className="flex h-full items-end p-4">
          <span className="font-mono text-xs text-foreground">shimmer · hover to sweep</span>
        </div>
      </EffectSurface>
      <EffectSurface effect="dot" active className="h-32 rounded-(--card-radius) border border-line bg-surface-raised">
        <div className="flex h-full items-end p-4">
          <span className="font-mono text-xs text-foreground">dot</span>
        </div>
      </EffectSurface>
    </div>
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
