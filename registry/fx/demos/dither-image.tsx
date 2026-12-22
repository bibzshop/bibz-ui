import { useState } from "react";

import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { DitherImage, type DitherImageMode } from "@/registry/fx/ui/dither-image";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Inline alpine sunset landscape (zero network calls) with smooth tonal ramps for Bayer dithering. */
const LANDSCAPE_ART =
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(228 48% 12%)"/>
      <stop offset="48%" stop-color="hsl(252 44% 28%)"/>
      <stop offset="76%" stop-color="hsl(18 82% 58%)"/>
      <stop offset="100%" stop-color="hsl(42 94% 76%)"/>
    </linearGradient>
    <radialGradient id="sun" cx="68%" cy="44%" r="32%">
      <stop offset="0%" stop-color="hsl(48 100% 94%)"/>
      <stop offset="40%" stop-color="hsl(32 96% 68%)"/>
      <stop offset="100%" stop-color="hsl(18 82% 58%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ridge1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(258 34% 32%)"/>
      <stop offset="100%" stop-color="hsl(232 42% 14%)"/>
    </linearGradient>
    <linearGradient id="ridge2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(234 40% 20%)"/>
      <stop offset="100%" stop-color="hsl(224 48% 8%)"/>
    </linearGradient>
    <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(28 84% 64%)"/>
      <stop offset="42%" stop-color="hsl(252 38% 26%)"/>
      <stop offset="100%" stop-color="hsl(224 52% 9%)"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#sky)"/>
  <rect width="640" height="290" fill="url(#sun)"/>
  <circle cx="436" cy="176" r="46" fill="hsl(48 100% 92%)"/>
  <path d="M0 248 L112 146 L216 206 L332 118 L452 214 L548 158 L640 220 L640 300 L0 300 Z" fill="url(#ridge1)"/>
  <path d="M0 278 L88 202 L198 258 L302 184 L418 254 L528 198 L640 264 L640 310 L0 310 Z" fill="url(#ridge2)"/>
  <rect y="294" width="640" height="106" fill="url(#lake)"/>
  <ellipse cx="436" cy="316" rx="92" ry="12" fill="hsl(46 98% 82%)" opacity="0.72"/>
  <ellipse cx="436" cy="344" rx="60" ry="7" fill="hsl(36 94% 72%)" opacity="0.46"/>
  <ellipse cx="436" cy="368" rx="34" ry="4" fill="hsl(26 90% 64%)" opacity="0.32"/>
</svg>`);

/** Inline studio chiaroscuro portrait artwork with strong key/rim lighting. */
const PORTRAIT_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <radialGradient id="backdrop" cx="44%" cy="34%" r="72%">
      <stop offset="0%" stop-color="hsl(34 62% 76%)"/>
      <stop offset="46%" stop-color="hsl(18 46% 36%)"/>
      <stop offset="100%" stop-color="hsl(230 32% 10%)"/>
    </radialGradient>
    <radialGradient id="face" cx="38%" cy="36%" r="60%">
      <stop offset="0%" stop-color="hsl(38 88% 90%)"/>
      <stop offset="52%" stop-color="hsl(24 58% 58%)"/>
      <stop offset="100%" stop-color="hsl(236 36% 14%)"/>
    </radialGradient>
    <linearGradient id="coat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(28 52% 48%)"/>
      <stop offset="45%" stop-color="hsl(232 32% 18%)"/>
      <stop offset="100%" stop-color="hsl(228 42% 8%)"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="50%" r="50%">
      <stop offset="68%" stop-color="hsl(44 96% 86%)" stop-opacity="0"/>
      <stop offset="90%" stop-color="hsl(44 96% 86%)" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="hsl(44 96% 86%)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="640" height="400" fill="url(#backdrop)"/>
  <circle cx="320" cy="172" r="146" fill="url(#halo)"/>
  <path d="M168 400 C182 308 238 274 320 274 C402 274 458 308 472 400 Z" fill="url(#coat)"/>
  <rect x="292" y="232" width="56" height="58" rx="22" fill="url(#face)"/>
  <ellipse cx="320" cy="166" rx="74" ry="92" fill="url(#face)"/>
  <path d="M246 154 C248 88 286 62 332 66 C378 70 398 106 394 156 C374 114 338 102 292 108 C268 112 254 132 246 154 Z" fill="hsl(228 38% 12%)"/>
  <circle cx="294" cy="162" r="7" fill="hsl(228 42% 10%)"/>
  <circle cx="344" cy="162" r="7" fill="hsl(228 42% 10%)"/>
  <path d="M300 212 Q320 226 342 210" fill="none" stroke="hsl(228 36% 16%)" stroke-width="5" stroke-linecap="round"/>
</svg>`);

/** Inline modernist geometric poster artwork with vivid chromatic contrast. */
const POSTER_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(216 44% 12%)"/>
      <stop offset="100%" stop-color="hsl(252 40% 20%)"/>
    </linearGradient>
    <radialGradient id="orbA" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="hsl(48 98% 82%)"/>
      <stop offset="52%" stop-color="hsl(14 90% 56%)"/>
      <stop offset="100%" stop-color="hsl(342 74% 30%)"/>
    </radialGradient>
    <radialGradient id="orbB" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="hsl(172 90% 78%)"/>
      <stop offset="56%" stop-color="hsl(196 86% 46%)"/>
      <stop offset="100%" stop-color="hsl(224 72% 24%)"/>
    </radialGradient>
    <linearGradient id="prism" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(312 84% 72%)"/>
      <stop offset="50%" stop-color="hsl(264 80% 56%)"/>
      <stop offset="100%" stop-color="hsl(198 88% 52%)"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#bg)"/>
  <path d="M0 0 H320 V400 H0 Z" fill="hsl(224 44% 16%)" opacity="0.65"/>
  <circle cx="212" cy="196" r="126" fill="url(#orbA)"/>
  <circle cx="436" cy="216" r="98" fill="url(#orbB)"/>
  <polygon points="320,44 452,320 188,320" fill="url(#prism)" opacity="0.86"/>
  <rect x="64" y="54" width="128" height="22" rx="11" fill="hsl(48 96% 84%)"/>
  <rect x="448" y="332" width="128" height="22" rx="11" fill="hsl(172 86% 74%)"/>
</svg>`);

type Look = DitherImageMode | "off";
const LOOKS: { value: Look; label: string }[] = [
  { value: "dot", label: "Halftone" },
  { value: "block", label: "Blocks" },
  { value: "led", label: "LED" },
  { value: "off", label: "Original" },
];

export default function DitherImageDemo() {
  const [look, setLook] = useState<Look>("block");
  return (
    <figure className="flex w-full max-w-lg flex-col items-center gap-4">
      <DitherImage
        src={LANDSCAPE_ART}
        alt="Sunset over alpine ridges and a calm lake"
        active={look !== "off"}
        mode={look === "off" ? "dot" : look}
        tone="duotone"
        cellSize={look === "led" ? 6 : 3}
        revealOnHover
        aspectRatio="16/10"
        className="w-full shadow-(--card-shadow)"
      />
      <SegmentedControl label="Rendering" size="sm" value={look} onValueChange={setLook} options={LOOKS} />
    </figure>
  );
}

export const layout = "center";

export const variants = {
  Duotone: () => (
    <div className="w-full max-w-md">
      <DitherImage
        src={PORTRAIT_ART}
        alt="Chiaroscuro portrait in duotone Bayer halftone"
        mode="dot"
        tone="duotone"
        cellSize={4}
        aspectRatio="16/10"
        className="w-full shadow-(--card-shadow)"
      />
    </div>
  ),
  "Per-channel color": () => (
    <div className="w-full max-w-md">
      <DitherImage
        src={POSTER_ART}
        alt="Geometric poster with per-channel RGB Bayer ordered dithering"
        mode="block"
        tone="color"
        cellSize={4}
        levels={4}
        aspectRatio="16/10"
        className="w-full shadow-(--card-shadow)"
      />
    </div>
  ),
  "Reveal under the pointer": () => (
    <div className="w-full max-w-md space-y-2">
      <DitherImage
        src={LANDSCAPE_ART}
        alt="Alpine ridges with pointer spotlight reveal"
        mode="dot"
        tone="primary"
        cellSize={4}
        revealOnHover
        aspectRatio="16/10"
        className="w-full shadow-(--card-shadow)"
      />
    </div>
  ),
  "LED panel": () => (
    <div className="w-full max-w-md">
      <DitherImage
        src={POSTER_ART}
        alt="Geometric poster rendered on a lit LED dot-matrix panel"
        mode="led"
        tone="duotone"
        cellSize={6}
        levels={5}
        aspectRatio="16/10"
        className="w-full shadow-(--card-shadow)"
      />
    </div>
  ),
};

export const props = [
  { name: "src", type: "string", description: "Image URL, data URI, or inline SVG data URI to dither." },
  { name: "alt", type: "string", description: "Accessible alternative text for the underlying <img>." },
  {
    name: "active",
    type: "boolean",
    default: "true",
    description: "Toggle Bayer dithering. Auto-activates inside EffectSurface effect='dither' unless false.",
  },
  {
    name: "mode",
    type: '"dot" | "block" | "led"',
    default: '"dot"',
    description: "Cell geometry: halftone dots, square blocks, or a lit LED panel.",
  },
  {
    name: "tone",
    type: '"primary" | "foreground" | "duotone" | "color"',
    default: '"duotone"',
    description: "Theme token ramp mapping or per-channel RGB Bayer dithering.",
  },
  { name: "cellSize", type: "number", default: "4", description: "CSS pixels per Bayer dither cell." },
  {
    name: "contrast",
    type: "number",
    default: "1.15",
    description: "Contrast multiplier applied before ordered thresholding.",
  },
  { name: "levels", type: "number", default: "4", description: "Quantisation steps per ramp or RGB channel (2–8)." },
  {
    name: "revealOnHover",
    type: "boolean",
    default: "false",
    description: "Reveal the crisp original image inside a cursor-following radial spotlight.",
  },
  { name: "aspectRatio", type: "string", description: "Optional CSS aspect-ratio (e.g. '16/10', '4/3', '1/1')." },
];
