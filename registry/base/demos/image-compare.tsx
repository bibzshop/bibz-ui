import { useState } from "react";

import { ImageCompare, type ImageCompareOrientation } from "@/registry/base/ui/image-compare";
import type { DitherImageMode } from "@/registry/fx/ui/dither-image";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Architectural facade — monochrome wireframe draft (Before). */
const ARCHITECT_DRAFT =
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="hsl(220 18% 32%)" stroke-width="0.8" opacity="0.4"/>
    </pattern>
  </defs>
  <rect width="800" height="500" fill="hsl(222 22% 13%)"/>
  <rect width="800" height="500" fill="url(#grid)"/>
  <g fill="none" stroke="hsl(214 24% 72%)" stroke-width="1.5">
    <path d="M0 360 L190 250 L360 310 L535 210 L800 320"/>
    <rect x="148" y="162" width="474" height="26"/>
    <rect x="176" y="188" width="20" height="172"/>
    <rect x="314" y="188" width="20" height="172"/>
    <rect x="468" y="188" width="20" height="172"/>
    <rect x="576" y="188" width="24" height="172"/>
    <rect x="206" y="206" width="98" height="154" stroke-dasharray="4 4"/>
    <rect x="344" y="206" width="114" height="154" stroke-dasharray="4 4"/>
    <circle cx="634" cy="126" r="46" stroke-dasharray="5 5"/>
    <line x1="0" y1="360" x2="800" y2="360"/>
    <line x1="0" y1="416" x2="800" y2="416" stroke-opacity="0.4"/>
  </g>
</svg>`);

/** Architectural facade — full twilight render (After). */
const ARCHITECT_RENDER =
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0%" stop-color="hsl(226 48% 12%)"/>
      <stop offset="52%" stop-color="hsl(252 40% 24%)"/>
      <stop offset="86%" stop-color="hsl(18 82% 54%)"/>
      <stop offset="100%" stop-color="hsl(42 94% 76%)"/>
    </linearGradient>
    <radialGradient id="sun" cx="79%" cy="25%" r="34%">
      <stop offset="0%" stop-color="hsl(48 100% 94%)"/>
      <stop offset="45%" stop-color="hsl(30 96% 64%)" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="hsl(18 82% 54%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(30 82% 62%)" stop-opacity="0.86"/>
      <stop offset="48%" stop-color="hsl(240 36% 20%)"/>
      <stop offset="100%" stop-color="hsl(224 48% 9%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#sky)"/>
  <rect width="800" height="360" fill="url(#sun)"/>
  <circle cx="634" cy="126" r="46" fill="hsl(48 100% 92%)"/>
  <path d="M0 360 L190 250 L360 310 L535 210 L800 320 L800 360 L0 360 Z" fill="hsl(232 36% 15%)"/>
  <rect x="148" y="162" width="474" height="26" fill="hsl(38 66% 80%)"/>
  <rect x="176" y="188" width="20" height="172" fill="hsl(230 28% 22%)"/>
  <rect x="314" y="188" width="20" height="172" fill="hsl(230 28% 22%)"/>
  <rect x="468" y="188" width="20" height="172" fill="hsl(230 28% 22%)"/>
  <rect x="576" y="188" width="24" height="172" fill="hsl(228 32% 16%)"/>
  <rect x="206" y="206" width="98" height="154" fill="hsl(36 92% 72%)" opacity="0.52"/>
  <rect x="344" y="206" width="114" height="154" fill="hsl(32 88% 66%)" opacity="0.34"/>
  <rect y="360" width="800" height="140" fill="url(#water)"/>
  <ellipse cx="634" cy="402" rx="96" ry="10" fill="hsl(44 96% 82%)" opacity="0.56"/>
  <ellipse cx="634" cy="442" rx="56" ry="5" fill="hsl(26 90% 66%)" opacity="0.38"/>
</svg>`);

const CANYON_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="csky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(216 44% 12%)"/>
      <stop offset="56%" stop-color="hsl(188 48% 24%)"/>
      <stop offset="100%" stop-color="hsl(34 86% 64%)"/>
    </linearGradient>
    <linearGradient id="mesaA" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(20 76% 52%)"/>
      <stop offset="100%" stop-color="hsl(232 34% 14%)"/>
    </linearGradient>
    <linearGradient id="mesaB" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(184 54% 44%)"/>
      <stop offset="100%" stop-color="hsl(222 44% 10%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#csky)"/>
  <circle cx="242" cy="146" r="56" fill="hsl(44 100% 90%)"/>
  <path d="M0 296 L140 212 L252 212 L348 310 L512 192 L656 192 L800 288 L800 500 L0 500 Z" fill="url(#mesaA)"/>
  <path d="M0 364 L196 278 L374 352 L552 268 L800 356 L800 500 L0 500 Z" fill="url(#mesaB)" opacity="0.9"/>
</svg>`);

export default function ImageCompareDemo() {
  const [orientation, setOrientation] = useState<ImageCompareOrientation>("horizontal");
  const [hoverFollow, setHoverFollow] = useState(false);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(["horizontal", "vertical"] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => setOrientation(dir)}
              className={
                orientation === dir
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {dir}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setHoverFollow((v) => !v)}
          className={
            hoverFollow
              ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
              : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
          }
        >
          hoverFollow={String(hoverFollow)}
        </button>
      </div>

      <ImageCompare
        before={ARCHITECT_DRAFT}
        after={ARCHITECT_RENDER}
        beforeAlt="Wireframe architectural blueprint"
        afterAlt="Final twilight architectural rendering"
        beforeLabel="Wireframe"
        afterLabel="Twilight Render"
        orientation={orientation}
        hoverFollow={hoverFollow}
        aspectRatio="16 / 10"
      />
    </div>
  );
}

function DitherCompareVariant() {
  const [mode, setMode] = useState<DitherImageMode>("dot");
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="flex items-center gap-1">
        {(["dot", "block", "led"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={
              mode === m
                ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
            }
          >
            {m}
          </button>
        ))}
      </div>
      <ImageCompare
        before={CANYON_ART}
        beforeAlt="Crisp desert mesa illustration"
        afterAlt="Live 8x8 Bayer dithered desert mesa"
        ditherCompare
        ditherMode={mode}
        ditherTone="duotone"
        ditherCellSize={4}
        aspectRatio="16 / 10"
      />
    </div>
  );
}

export const layout = "center";

export const variants = {
  DitherCompare: DitherCompareVariant,
  VerticalSplit: () => (
    <div className="w-full max-w-md">
      <ImageCompare
        before={ARCHITECT_DRAFT}
        after={ARCHITECT_RENDER}
        beforeLabel="CAD Wireframe"
        afterLabel="Lit Render"
        orientation="vertical"
        defaultValue={46}
        aspectRatio="4 / 3"
      />
    </div>
  ),
  GlassAndAfterglow: () => (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
      <ImageCompare before={CANYON_ART} ditherCompare effect="glass" defaultValue={55} aspectRatio="16 / 10" />
      <ImageCompare
        before={ARCHITECT_DRAFT}
        after={ARCHITECT_RENDER}
        beforeLabel="Draft"
        afterLabel="Final"
        effect="afterglow"
        defaultValue={45}
        aspectRatio="16 / 10"
      />
    </div>
  ),
};

export const props = [
  { name: "before", type: "string", description: "Primary image URL or inline SVG/data URI." },
  {
    name: "after",
    type: "string",
    description: "Comparison image URL. Optional when ditherCompare is true.",
  },
  {
    name: "beforeLabel",
    type: "ReactNode",
    default: '"Before"',
    description: "Frosted glass badge for the before side (defaults to 'Original' in ditherCompare mode).",
  },
  {
    name: "afterLabel",
    type: "ReactNode",
    default: '"After"',
    description: "Frosted glass badge for the after side (defaults to 'Bayer Dither' in ditherCompare mode).",
  },
  {
    name: "orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Split axis orientation.",
  },
  { name: "value", type: "number", description: "Controlled split percentage (0–100)." },
  { name: "defaultValue", type: "number", default: "50", description: "Initial split percentage (0–100)." },
  { name: "onValueChange", type: "(value: number) => void", description: "Called when the split position changes." },
  {
    name: "hoverFollow",
    type: "boolean",
    default: "false",
    description: "Follow pointer movement on hover without clicking.",
  },
  {
    name: "ditherCompare",
    type: "boolean",
    default: "false",
    description: "Compares the crisp before image against a live Bayer <DitherImage>.",
  },
  {
    name: "effect",
    type: '"inherit" | "none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"inherit"',
    description: "Material finish applied to the comparison frame.",
  },
];
