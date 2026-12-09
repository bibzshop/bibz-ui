import { useState } from "react";

import { RotateCcw, Sparkles } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";
import { ImageReveal, type ImageRevealStyle } from "@/registry/motion/ui/image-reveal";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const PAVILION_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="hsl(222 44% 12%)"/>
      <stop offset="52%" stop-color="hsl(246 36% 24%)"/>
      <stop offset="86%" stop-color="hsl(24 72% 52%)"/>
      <stop offset="100%" stop-color="hsl(42 90% 76%)"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="32%" r="36%">
      <stop offset="0%" stop-color="hsl(46 98% 92%)"/>
      <stop offset="45%" stop-color="hsl(28 92% 62%)" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="hsl(24 72% 52%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="concrete" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(230 22% 30%)"/>
      <stop offset="100%" stop-color="hsl(226 30% 13%)"/>
    </linearGradient>
    <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(32 82% 62%)" stop-opacity="0.82"/>
      <stop offset="46%" stop-color="hsl(236 36% 22%)"/>
      <stop offset="100%" stop-color="hsl(222 46% 9%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#sky)"/>
  <rect width="800" height="360" fill="url(#glow)"/>
  <circle cx="576" cy="154" r="52" fill="hsl(46 100% 90%)"/>
  <path d="M0 326 L180 232 L340 288 L508 214 L670 274 L800 236 L800 356 L0 356 Z" fill="hsl(236 32% 18%)" opacity="0.86"/>
  <rect x="118" y="182" width="388" height="24" fill="hsl(38 56% 78%)"/>
  <rect x="144" y="206" width="16" height="148" fill="url(#concrete)"/>
  <rect x="272" y="206" width="16" height="148" fill="url(#concrete)"/>
  <rect x="448" y="206" width="22" height="148" fill="url(#concrete)"/>
  <rect x="160" y="218" width="288" height="136" fill="hsl(228 34% 16%)" opacity="0.72"/>
  <rect x="184" y="236" width="120" height="118" fill="hsl(36 88% 72%)" opacity="0.34"/>
  <rect y="354" width="800" height="146" fill="url(#pool)"/>
  <line x1="0" y1="354" x2="800" y2="354" stroke="hsl(44 96% 84%)" stroke-width="1.5" opacity="0.72"/>
  <ellipse cx="576" cy="396" rx="112" ry="12" fill="hsl(42 96% 80%)" opacity="0.52"/>
  <ellipse cx="576" cy="434" rx="68" ry="6" fill="hsl(28 90% 66%)" opacity="0.36"/>
</svg>`);

const MONOLITH_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(214 38% 12%)"/>
      <stop offset="100%" stop-color="hsl(196 42% 22%)"/>
    </linearGradient>
    <radialGradient id="orb" cx="42%" cy="38%" r="58%">
      <stop offset="0%" stop-color="hsl(168 88% 82%)"/>
      <stop offset="52%" stop-color="hsl(188 78% 46%)"/>
      <stop offset="100%" stop-color="hsl(216 56% 18%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="slab" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(190 48% 68%)"/>
      <stop offset="48%" stop-color="hsl(212 38% 28%)"/>
      <stop offset="100%" stop-color="hsl(220 44% 10%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#bg)"/>
  <circle cx="340" cy="196" r="210" fill="url(#orb)"/>
  <rect x="330" y="74" width="144" height="352" rx="4" fill="url(#slab)"/>
  <line x1="330" y1="74" x2="474" y2="74" stroke="hsl(170 92% 84%)" stroke-width="2" opacity="0.8"/>
  <circle cx="560" cy="240" r="96" fill="none" stroke="hsl(176 74% 72%)" stroke-opacity="0.35" stroke-width="1.5"/>
  <circle cx="560" cy="240" r="142" fill="none" stroke="hsl(176 74% 72%)" stroke-opacity="0.18" stroke-dasharray="4 8"/>
  <path d="M0 392 H800" stroke="hsl(180 72% 76%)" stroke-opacity="0.3" stroke-width="1"/>
</svg>`);

const BOTANICAL_ART =
  svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(36 32% 16%)"/>
      <stop offset="55%" stop-color="hsl(152 28% 18%)"/>
      <stop offset="100%" stop-color="hsl(174 36% 11%)"/>
    </linearGradient>
    <radialGradient id="sun" cx="28%" cy="24%" r="55%">
      <stop offset="0%" stop-color="hsl(44 92% 84%)" stop-opacity="0.82"/>
      <stop offset="56%" stop-color="hsl(22 76% 52%)" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="hsl(152 28% 18%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="leafA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(148 56% 58%)"/>
      <stop offset="100%" stop-color="hsl(166 52% 24%)"/>
    </linearGradient>
    <linearGradient id="leafB" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0%" stop-color="hsl(36 86% 64%)"/>
      <stop offset="100%" stop-color="hsl(14 78% 48%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#paper)"/>
  <rect width="800" height="500" fill="url(#sun)"/>
  <path d="M160 500 C210 310 310 210 470 118 C430 284 352 390 198 500 Z" fill="url(#leafA)" opacity="0.92"/>
  <path d="M350 500 C376 340 468 238 646 174 C598 326 516 420 388 500 Z" fill="url(#leafB)" opacity="0.86"/>
  <path d="M198 486 C272 346 356 244 460 132" fill="none" stroke="hsl(44 90% 86%)" stroke-width="2" opacity="0.72"/>
  <circle cx="222" cy="134" r="46" fill="hsl(44 96% 86%)" opacity="0.85"/>
</svg>`);

const REVEAL_STYLES: readonly ImageRevealStyle[] = [
  "auto",
  "reeded",
  "mist",
  "dither",
  "film",
  "curtain",
  "dissolve",
  "sand",
];
const EFFECTS: readonly EffectProp[] = ["inherit", "none", "glass", "dither", "afterglow", "grainient", "dot"];

export default function ImageRevealDemo() {
  const [reveal, setReveal] = useState<ImageRevealStyle>("reeded");
  const [effect, setEffect] = useState<EffectProp>("inherit");
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {REVEAL_STYLES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setReveal(item);
                setReplayKey((k) => k + 1);
              }}
              className={
                reveal === item
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {item}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="inline-flex items-center gap-1.5 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium text-foreground press hover:bg-accent"
        >
          <RotateCcw className="size-3.5" />
          Replay
        </button>
      </div>

      <ImageReveal
        key={`${reveal}-${effect}-${replayKey}`}
        src={PAVILION_ART}
        alt="Modernist lakeside pavilion silhouetted against a warm twilight horizon"
        reveal={reveal}
        effect={effect}
        aspectRatio="16 / 10"
        caption={
          <>
            <span>Pavilion Study 04 — Horizon Light</span>
            <span className="font-mono text-[11px]">
              reveal={reveal} · effect={effect}
            </span>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 rounded-(--card-radius) border border-line bg-surface-raised p-2.5">
        <span className="inline-flex items-center gap-1 px-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          <Sparkles className="size-3 text-primary" />
          effect
        </span>
        {EFFECTS.map((fx) => (
          <button
            key={fx}
            type="button"
            onClick={() => {
              setEffect(fx);
              setReplayKey((k) => k + 1);
            }}
            className={
              effect === fx
                ? "rounded-(--button-radius) bg-primary px-2 py-0.5 font-mono text-xs font-medium text-primary-foreground press"
                : "rounded-(--button-radius) border border-line bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground press hover:text-foreground"
            }
          >
            {fx}
          </button>
        ))}
      </div>
    </div>
  );
}

export const layout = "center";

export const variants = {
  Reeded: () => (
    <div className="w-full max-w-md">
      <ImageReveal
        src={PAVILION_ART}
        alt="Lakeside pavilion revealed through fluted reeded glass ribs"
        reveal="reeded"
        effect="glass"
        aspectRatio="16 / 10"
        caption={<span>Reeded Glass · Fluted Rib Reveal</span>}
      />
    </div>
  ),
  DitherReveal: () => (
    <div className="w-full max-w-md">
      <ImageReveal
        src={MONOLITH_ART}
        alt="Teal architectural monolith stepping from coarse Bayer dithering into detail"
        reveal="dither"
        effect="dither"
        aspectRatio="16 / 10"
        caption={<span>Bayer Dither · Coarse 8px → Fine 4px</span>}
      />
    </div>
  ),
  Film: () => (
    <div className="w-full max-w-md">
      <ImageReveal
        src={BOTANICAL_ART}
        alt="Botanical study developing from monochrome darkroom exposure"
        reveal="film"
        effect="grainient"
        aspectRatio="16 / 10"
        caption={<span>Film Develop · Darkroom Exposure</span>}
      />
    </div>
  ),
  Curtain: () => (
    <div className="w-full max-w-md">
      <ImageReveal
        src={MONOLITH_ART}
        alt="Monolith revealed by a crisp luminous hairline scanline wipe"
        reveal="curtain"
        effect="afterglow"
        aspectRatio="16 / 10"
        caption={<span>Curtain Wipe · Luminous Scanline</span>}
      />
    </div>
  ),
  Dissolve: () => (
    <div className="w-full max-w-md">
      <ImageReveal
        src={BOTANICAL_ART}
        alt="Botanical plate clearing through a staggered diagonal mosaic wave"
        reveal="dissolve"
        effect="dot"
        aspectRatio="16 / 10"
        caption={<span>Mosaic Dissolve · Diagonal Grid Wave</span>}
      />
    </div>
  ),
  Sand: () => (
    <div className="w-full max-w-md">
      <ImageReveal
        src={PAVILION_ART}
        alt="Lakeside pavilion reforming from drifting sand grains"
        reveal="sand"
        aspectRatio="16 / 10"
        caption={<span>Sand Away · Grain Reform</span>}
      />
    </div>
  ),
};

export const props = [
  { name: "src", type: "string", description: "Image source URL or inline SVG/data URI." },
  { name: "alt", type: "string", description: "Accessible alternative text for the image." },
  {
    name: "reveal",
    type: '"auto" | "reeded" | "mist" | "dither" | "film" | "curtain" | "dissolve" | "sand"',
    default: '"auto"',
    description: "Reveal choreography. 'auto' picks the choreography matching the active theme effect.",
  },
  {
    name: "effect",
    type: '"inherit" | "none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"inherit"',
    description: "Material finish resolved via useActiveEffect(); keeps Bayer dithering active when 'dither'.",
  },
  {
    name: "trigger",
    type: '"mount" | "view" | "hover" | "manual"',
    default: '"mount"',
    description: "Event that triggers the image reveal choreography.",
  },
  {
    name: "revealed",
    type: "boolean",
    description: "Controlled reveal state; overrides trigger when provided.",
  },
  {
    name: "duration",
    type: "number",
    description: "Override reveal duration in seconds (defaults to the active motion preset).",
  },
  {
    name: "aspectRatio",
    type: "string",
    default: '"16 / 10"',
    description: "CSS aspect-ratio applied to the frame.",
  },
  {
    name: "caption",
    type: "ReactNode",
    description: "Optional caption displayed below the media frame.",
  },
];
