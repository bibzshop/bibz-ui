import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Duel, type DuelItem, type DuelLayout, type DuelVariant } from "@/registry/blocks/ui/duel";
import { Columns2, Layers, LayoutGrid, List, RectangleVertical, SlidersHorizontal } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** 6 modern inline SVG graphic posters (600x800 portrait viewBox — zero external URLs). */
const POSTER_ITEMS: readonly DuelItem[] = [
  {
    id: "solstice-pavilion",
    title: "Solstice Pavilion",
    subtitle: "Board-formed concrete colonnade catching low winter sun over a dark basalt pool.",
    category: "Architecture",
    badge: "Shortlist",
    meta: "Zurich · 2026",
    stats: [
      { label: "Span", value: "34 m" },
      { label: "Daylight", value: "94%" },
      { label: "Carbon", value: "−41%" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="p1Sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(226 44% 11%)"/>
          <stop offset="46%" stop-color="hsl(18 64% 38%)"/>
          <stop offset="100%" stop-color="hsl(38 92% 72%)"/>
        </linearGradient>
        <linearGradient id="p1Wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(222 18% 28%)"/>
          <stop offset="100%" stop-color="hsl(225 28% 10%)"/>
        </linearGradient>
        <linearGradient id="p1Beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="hsl(44 98% 88%)" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="hsl(24 88% 58%)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#p1Sky)"/>
      <circle cx="446" cy="186" r="78" fill="hsl(46 100% 90%)"/>
      <polygon points="390,210 92,530 246,530 520,256" fill="url(#p1Beam)" opacity="0.46"/>
      <rect y="530" width="600" height="270" fill="hsl(224 36% 8%)"/>
      <path d="M58 530 V248 H392 V530 H322 V372 C322 322 284 286 236 286 C188 286 150 322 150 372 V530 H102 V328 H76 V530 Z" fill="url(#p1Wall)"/>
      <rect x="392" y="308" width="144" height="222" fill="hsl(224 24% 14%)"/>
      <rect x="424" y="356" width="80" height="68" fill="hsl(40 96% 78%)" opacity="0.88"/>
      <ellipse cx="236" cy="596" rx="154" ry="14" fill="hsl(38 92% 72%)" opacity="0.34"/>
      <ellipse cx="464" cy="624" rx="70" ry="8" fill="hsl(40 94% 76%)" opacity="0.26"/>
    </svg>`),
  },
  {
    id: "kinetic-form-26",
    title: "Kinetic Form '26",
    subtitle: "Constructivist exhibition poster pairing crisp geometric arcs with Swiss grid rhythm.",
    category: "Poster",
    badge: "Museum Print",
    meta: "Dessau · A1",
    stats: [
      { label: "Inks", value: "4 Spot" },
      { label: "Stock", value: "300g" },
      { label: "Run", value: "250" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="p2Bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(220 42% 11%)"/>
          <stop offset="100%" stop-color="hsl(246 36% 18%)"/>
        </linearGradient>
        <radialGradient id="p2OrbA" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="hsl(48 100% 85%)"/>
          <stop offset="52%" stop-color="hsl(14 92% 56%)"/>
          <stop offset="100%" stop-color="hsl(348 76% 30%)"/>
        </radialGradient>
        <radialGradient id="p2OrbB" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="hsl(174 92% 80%)"/>
          <stop offset="56%" stop-color="hsl(198 86% 44%)"/>
          <stop offset="100%" stop-color="hsl(224 72% 22%)"/>
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#p2Bg)"/>
      <rect x="300" y="0" width="300" height="800" fill="hsl(224 44% 16%)" opacity="0.62"/>
      <line x1="60" y1="0" x2="60" y2="800" stroke="hsl(48 80% 86%)" stroke-width="1" opacity="0.16"/>
      <line x1="300" y1="0" x2="300" y2="800" stroke="hsl(48 80% 86%)" stroke-width="1" opacity="0.22"/>
      <line x1="540" y1="0" x2="540" y2="800" stroke="hsl(48 80% 86%)" stroke-width="1" opacity="0.16"/>
      <circle cx="212" cy="310" r="144" fill="url(#p2OrbA)"/>
      <circle cx="404" cy="378" r="118" fill="url(#p2OrbB)"/>
      <polygon points="300,126 446,512 154,512" fill="hsl(48 98% 84%)" opacity="0.86"/>
      <circle cx="300" cy="390" r="54" fill="hsl(224 44% 11%)"/>
      <rect x="60" y="96" width="152" height="16" rx="8" fill="hsl(48 96% 84%)"/>
      <rect x="388" y="546" width="152" height="16" rx="8" fill="hsl(174 88% 76%)"/>
    </svg>`),
  },
  {
    id: "nocturne-35mm",
    title: "Nocturne 35mm",
    subtitle: "Anamorphic rain-soaked overpass study shot wide open on 500T tungsten stock.",
    category: "Cinema",
    badge: "Director's Cut",
    meta: "Tokyo · 2.39:1",
    stats: [
      { label: "Stock", value: "500T" },
      { label: "Lens", value: "40mm" },
      { label: "Grade", value: "HDR" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="p3Bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(216 58% 8%)"/>
          <stop offset="52%" stop-color="hsl(194 74% 22%)"/>
          <stop offset="100%" stop-color="hsl(346 78% 34%)"/>
        </linearGradient>
        <radialGradient id="p3Flare" cx="50%" cy="44%" r="48%">
          <stop offset="0%" stop-color="hsl(182 98% 84%)" stop-opacity="0.94"/>
          <stop offset="48%" stop-color="hsl(348 90% 58%)" stop-opacity="0.44"/>
          <stop offset="100%" stop-color="hsl(218 54% 9%)" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#p3Bg)"/>
      <rect width="600" height="800" fill="url(#p3Flare)"/>
      <polygon points="0,72 198,266 198,442 0,636" fill="hsl(220 48% 7%)" opacity="0.78"/>
      <polygon points="600,72 402,266 402,442 600,636" fill="hsl(220 48% 7%)" opacity="0.78"/>
      <rect x="198" y="266" width="204" height="176" rx="18" fill="hsl(184 96% 80%)" opacity="0.92"/>
      <rect x="226" y="296" width="148" height="116" rx="10" fill="hsl(216 56% 10%)"/>
      <rect x="0" y="350" width="600" height="7" fill="hsl(184 100% 86%)" opacity="0.38"/>
      <rect x="210" y="520" width="180" height="10" rx="5" fill="hsl(184 94% 78%)" opacity="0.76"/>
      <rect x="248" y="552" width="104" height="8" rx="4" fill="hsl(348 92% 66%)" opacity="0.74"/>
    </svg>`),
  },
  {
    id: "harmonic-drift-lp",
    title: "Harmonic Drift LP",
    subtitle: "Warm analog tape loops and bowed brass recorded live at dusk in Reykjavik.",
    category: "Vinyl",
    badge: "First Press",
    meta: "180g · 45 RPM",
    stats: [
      { label: "Tracks", value: "08" },
      { label: "Length", value: "41 min" },
      { label: "Edition", value: "500" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="p4Bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(266 48% 12%)"/>
          <stop offset="54%" stop-color="hsl(334 62% 32%)"/>
          <stop offset="100%" stop-color="hsl(32 90% 58%)"/>
        </linearGradient>
        <radialGradient id="p4Glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="hsl(44 98% 84%)"/>
          <stop offset="55%" stop-color="hsl(18 88% 54%)"/>
          <stop offset="100%" stop-color="hsl(330 68% 26%)"/>
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#p4Bg)"/>
      <circle cx="300" cy="348" r="218" fill="hsl(246 28% 9%)"/>
      <circle cx="300" cy="348" r="192" fill="none" stroke="hsl(42 90% 76%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="300" cy="348" r="162" fill="none" stroke="hsl(338 78% 70%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="300" cy="348" r="132" fill="none" stroke="hsl(42 90% 76%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="300" cy="348" r="102" fill="none" stroke="hsl(338 78% 70%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="300" cy="348" r="76" fill="url(#p4Glow)"/>
      <circle cx="300" cy="348" r="15" fill="hsl(246 28% 9%)"/>
      <rect x="52" y="92" width="124" height="12" rx="6" fill="hsl(44 96% 84%)" opacity="0.82"/>
      <rect x="52" y="114" width="72" height="7" rx="3.5" fill="hsl(44 96% 84%)" opacity="0.46"/>
    </svg>`),
  },
  {
    id: "glacier-shelter",
    title: "Glacier Shelter",
    subtitle: "Cantilevered timber-and-steel alpine observatory anchored above the cloud line.",
    category: "Architecture",
    badge: "Alpine Prize",
    meta: "Valais · 2,840 m",
    stats: [
      { label: "Wind", value: "210 km/h" },
      { label: "Grid", value: "Net Zero" },
      { label: "Beds", value: "18" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <linearGradient id="p5Sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(216 58% 10%)"/>
          <stop offset="56%" stop-color="hsl(198 64% 32%)"/>
          <stop offset="100%" stop-color="hsl(176 70% 72%)"/>
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill="url(#p5Sky)"/>
      <circle cx="148" cy="166" r="46" fill="hsl(188 92% 88%)" opacity="0.9"/>
      <path d="M0 564 L132 288 L258 446 L406 214 L538 416 L600 352 L600 800 L0 800 Z" fill="hsl(214 44% 14%)"/>
      <path d="M132 288 L206 372 L132 414 Z" fill="hsl(186 78% 86%)" opacity="0.72"/>
      <path d="M406 214 L490 338 L406 382 Z" fill="hsl(186 78% 86%)" opacity="0.82"/>
      <rect x="212" y="388" width="224" height="62" rx="6" fill="hsl(218 36% 9%)"/>
      <rect x="236" y="408" width="176" height="22" rx="3" fill="hsl(42 98% 76%)"/>
      <rect x="302" y="450" width="44" height="128" fill="hsl(216 32% 11%)"/>
    </svg>`),
  },
  {
    id: "chromatic-echo",
    title: "Chromatic Echo IV",
    subtitle: "Spatial audio installation translating acoustic standing waves into golden rings.",
    category: "Sound Art",
    badge: "Biennale",
    meta: "Berlin · 16 ch",
    stats: [
      { label: "Array", value: "16 ch" },
      { label: "Decay", value: "4.2 s" },
      { label: "SPL", value: "88 dB" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
      <defs>
        <radialGradient id="p6Bg" cx="50%" cy="44%" r="64%">
          <stop offset="0%" stop-color="hsl(38 86% 48%)"/>
          <stop offset="46%" stop-color="hsl(258 46% 20%)"/>
          <stop offset="100%" stop-color="hsl(228 52% 8%)"/>
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill="url(#p6Bg)"/>
      <circle cx="228" cy="356" r="184" fill="none" stroke="hsl(44 96% 84%)" stroke-width="3" opacity="0.52"/>
      <circle cx="228" cy="356" r="132" fill="none" stroke="hsl(44 96% 84%)" stroke-width="3" opacity="0.7"/>
      <circle cx="228" cy="356" r="80" fill="none" stroke="hsl(44 96% 84%)" stroke-width="3" opacity="0.88"/>
      <circle cx="372" cy="356" r="184" fill="none" stroke="hsl(182 90% 78%)" stroke-width="3" opacity="0.52"/>
      <circle cx="372" cy="356" r="132" fill="none" stroke="hsl(182 90% 78%)" stroke-width="3" opacity="0.7"/>
      <circle cx="372" cy="356" r="80" fill="none" stroke="hsl(182 90% 78%)" stroke-width="3" opacity="0.88"/>
      <circle cx="300" cy="356" r="28" fill="hsl(46 100% 90%)"/>
    </svg>`),
  },
];

/** Fast A/B text & UI comparison deck for the `Compact` variant. */
const COMPACT_ITEMS: readonly DuelItem[] = [
  {
    id: "prompt-concise",
    title: "Concise Executive Brief",
    subtitle: "Leads with the bottom-line recommendation in 2 sentences, followed by 3 bulleted trade-offs.",
    category: "Prompt A",
    badge: "v2.4",
    meta: "310 tokens",
    stats: [
      { label: "Latency", value: "0.9s" },
      { label: "Clarity", value: "96%" },
      { label: "Cost", value: "$0.002" },
    ],
  },
  {
    id: "prompt-structured",
    title: "Structured Decision Matrix",
    subtitle: "Compares candidate options along cost, risk, and time-to-ship with explicit confidence bands.",
    category: "Prompt B",
    badge: "v2.5",
    meta: "480 tokens",
    stats: [
      { label: "Latency", value: "1.4s" },
      { label: "Clarity", value: "92%" },
      { label: "Cost", value: "$0.004" },
    ],
  },
  {
    id: "prompt-socratic",
    title: "Socratic Critique Pass",
    subtitle: "Surfaces hidden assumptions first, then proposes the smallest reversible next step.",
    category: "Prompt C",
    badge: "v3.0",
    meta: "390 tokens",
    stats: [
      { label: "Latency", value: "1.1s" },
      { label: "Clarity", value: "94%" },
      { label: "Cost", value: "$0.003" },
    ],
  },
  {
    id: "prompt-narrative",
    title: "Narrative Memo Style",
    subtitle: "Writes a crisp two-paragraph design memo tailored for async product reviews.",
    category: "Prompt D",
    badge: "v2.1",
    meta: "420 tokens",
    stats: [
      { label: "Latency", value: "1.2s" },
      { label: "Clarity", value: "91%" },
      { label: "Cost", value: "$0.003" },
    ],
  },
];

const LAYOUT_OPTIONS = [
  { value: "stack", label: "Stack", icon: <Layers className="size-3.5" /> },
  { value: "versus", label: "Versus", icon: <Columns2 className="size-3.5" /> },
] as const;

const VARIANT_OPTIONS = [
  { value: "poster", label: "Poster", icon: <RectangleVertical className="size-3.5" /> },
  { value: "editorial", label: "Editorial", icon: <LayoutGrid className="size-3.5" /> },
  { value: "compact", label: "Compact", icon: <List className="size-3.5" /> },
] as const;

const EFFECT_OPTIONS: readonly { readonly value: EffectProp; readonly label: string }[] = [
  { value: "inherit", label: "Auto" },
  { value: "none", label: "Clean" },
  { value: "dither", label: "Dither" },
  { value: "glass", label: "Glass" },
  { value: "afterglow", label: "Afterglow" },
];

export const layout = "padded";

export default function DuelDemo() {
  const [mode, setMode] = useState<DuelLayout>("stack");
  const [variant, setVariant] = useState<DuelVariant>("poster");
  const [effect, setEffect] = useState<EffectProp>("inherit");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* One quiet row: the layout in view, the look behind a button */}
      <div className="flex items-center justify-between gap-2">
        <SegmentedControl label="Layout" size="sm" value={mode} onValueChange={setMode} options={LAYOUT_OPTIONS} />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm">
              <SlidersHorizontal />
              Look
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="flex w-auto max-w-[calc(100vw-2rem)] flex-col gap-4 p-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">Card</span>
              <SegmentedControl
                label="Card"
                size="sm"
                value={variant}
                onValueChange={setVariant}
                options={VARIANT_OPTIONS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">Effect</span>
              <SegmentedControl
                label="Effect"
                size="sm"
                value={effect}
                onValueChange={setEffect}
                options={EFFECT_OPTIONS}
              />
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <Duel items={POSTER_ITEMS} layout={mode} variant={variant} effect={effect} title="Design jury" />
    </div>
  );
}

export const variants = {
  "Swipe deck": () => (
    <div className="mx-auto w-full max-w-xl">
      <Duel items={POSTER_ITEMS} layout="stack" variant="poster" title="Poster deck" />
    </div>
  ),
  "Dithered artwork": () => (
    <div className="mx-auto w-full max-w-4xl">
      <Duel items={POSTER_ITEMS} layout="versus" variant="editorial" effect="dither" title="Dithered artwork" />
    </div>
  ),
  Glass: () => (
    <div className="mx-auto w-full max-w-3xl">
      <Duel items={POSTER_ITEMS} layout="versus" variant="poster" effect="glass" title="Frosted overlays" />
    </div>
  ),
  Editorial: () => (
    <div className="mx-auto w-full max-w-4xl">
      <Duel items={POSTER_ITEMS} layout="versus" variant="editorial" title="Editorial gallery" />
    </div>
  ),
  Compact: () => (
    <div className="mx-auto w-full max-w-4xl">
      <Duel items={COMPACT_ITEMS} layout="versus" variant="compact" title="Prompt comparison" />
    </div>
  ),
};

export const props = [
  {
    name: "items",
    type: "readonly DuelItem[]",
    description: "Candidate cards for an out-of-the-box swipe session with progress, undo, and ELO podium.",
  },
  {
    name: "pairs",
    type: "readonly [DuelItem, DuelItem][]",
    description: "Explicit head-to-head pairs for versus mode (overrides auto-generated matchups).",
  },
  {
    name: "layout",
    type: '"versus" | "stack"',
    default: '"versus"',
    description: "Dual side-by-side interactive cards or classic 3-card physical Tinder stack.",
  },
  {
    name: "variant",
    type: '"poster" | "editorial" | "compact"',
    default: '"poster"',
    description: "Full-bleed Tinder poster card, structured 4:3 gallery card, or compact horizontal A/B card.",
  },
  {
    name: "effect",
    type: '"inherit" | "none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"inherit"',
    description:
      "Surgical material effect: dither shaders artwork only, glass frosts floating overlays, afterglow illuminates dynamically on drag.",
  },
  {
    name: "left",
    type: "DuelItem",
    description: "Low-level controlled single-round left card (or active card in stack layout).",
  },
  {
    name: "right",
    type: "DuelItem",
    description: "Low-level controlled single-round right card.",
  },
  {
    name: "onChoose",
    type: "(outcome: DuelOutcome, meta: DuelChoiceMeta) => void",
    description: "Callback fired on every swipe, flick, tap, or keyboard decision (left, right, tie, skip).",
  },
  {
    name: "onComplete",
    type: "(summary: DuelCompletionSummary) => void",
    description: "Callback fired when all rounds finish with final ELO rankings and vote history.",
  },
  {
    name: "keyboard",
    type: "boolean",
    default: "true",
    description: "Enables guarded keyboard shortcuts (ArrowLeft, ArrowUp, ArrowRight, Space, Z).",
  },
  {
    name: "showProgress",
    type: "boolean",
    default: "true",
    description: "Displays the round counter, live ELO leader badge, and progress bar.",
  },
  {
    name: "showControls",
    type: "boolean",
    default: "true",
    description: "Displays the floating circular action dock and minimalist shortcut legend.",
  },
  {
    name: "title",
    type: "ReactNode",
    description: "Optional session heading rendered in the top bar.",
  },
];
