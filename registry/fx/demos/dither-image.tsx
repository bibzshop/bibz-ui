import { useState } from "react";

import { Eye, Image as ImageIcon, Sparkles } from "@/registry/core/lib/icons";
import { DitherImage, type DitherImageMode, type DitherImageTone } from "@/registry/fx/ui/dither-image";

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

const ARTWORKS = [
  { id: "landscape", label: "Landscape", src: LANDSCAPE_ART, alt: "Sunset alpine ridges over a calm lake" },
  { id: "portrait", label: "Portrait", src: PORTRAIT_ART, alt: "Chiaroscuro studio portrait silhouette" },
  { id: "poster", label: "Poster", src: POSTER_ART, alt: "Modernist geometric spheres and prism poster" },
] as const;

const MODES: readonly DitherImageMode[] = ["dot", "block", "led"];
const TONES: readonly DitherImageTone[] = ["duotone", "primary", "foreground", "color"];
const CELLS = [2, 4, 6, 8] as const;

export default function DitherImageDemo() {
  const [artworkIdx, setArtworkIdx] = useState(0);
  const [mode, setMode] = useState<DitherImageMode>("dot");
  const [tone, setTone] = useState<DitherImageTone>("duotone");
  const [cellSize, setCellSize] = useState<number>(4);
  const [revealOnHover, setRevealOnHover] = useState(true);
  const [active, setActive] = useState(true);

  const artwork = ARTWORKS[artworkIdx] ?? ARTWORKS[0];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {ARTWORKS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setArtworkIdx(idx)}
              className={
                artworkIdx === idx
                  ? "inline-flex items-center gap-1.5 rounded-(--button-radius) bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground press"
                  : "inline-flex items-center gap-1.5 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              <ImageIcon className="size-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRevealOnHover((v) => !v)}
            className={
              revealOnHover
                ? "inline-flex items-center gap-1.5 rounded-(--button-radius) bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground press"
                : "inline-flex items-center gap-1.5 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs text-muted-foreground press hover:text-foreground"
            }
          >
            <Eye className="size-3.5" />
            Reveal on hover
          </button>
          <button
            type="button"
            onClick={() => setActive((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-foreground press hover:bg-accent"
          >
            <Sparkles className="size-3.5 text-primary" />
            active={String(active)}
          </button>
        </div>
      </div>

      <DitherImage
        src={artwork.src}
        alt={artwork.alt}
        active={active}
        mode={mode}
        tone={tone}
        cellSize={cellSize}
        revealOnHover={revealOnHover}
        aspectRatio="16/10"
        className="w-full shadow-(--card-shadow)"
      />

      <div className="grid gap-3 rounded-(--card-radius) border border-line bg-surface-raised p-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">mode</span>
          <div className="flex flex-wrap gap-1">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={
                  mode === m
                    ? "rounded-(--button-radius) bg-primary px-2 py-0.5 font-mono text-xs font-medium text-primary-foreground press"
                    : "rounded-(--button-radius) border border-line bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground press hover:text-foreground"
                }
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">tone</span>
          <div className="flex flex-wrap gap-1">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={
                  tone === t
                    ? "rounded-(--button-radius) bg-primary px-2 py-0.5 font-mono text-xs font-medium text-primary-foreground press"
                    : "rounded-(--button-radius) border border-line bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground press hover:text-foreground"
                }
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">cellSize</span>
          <div className="flex flex-wrap gap-1">
            {CELLS.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setCellSize(size)}
                className={
                  cellSize === size
                    ? "rounded-(--button-radius) bg-primary px-2 py-0.5 font-mono text-xs font-medium text-primary-foreground press"
                    : "rounded-(--button-radius) border border-line bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground press hover:text-foreground"
                }
              >
                {size}px
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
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
  ColorBayer: () => (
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
  RevealOnHover: () => (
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
      <p className="text-center font-mono text-xs text-muted-foreground">
        Move pointer across image to reveal crisp original
      </p>
    </div>
  ),
  LedPanel: () => (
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
