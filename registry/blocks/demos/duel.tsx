import { useState } from "react";

import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Duel, type DuelItem, type DuelLayout } from "@/registry/blocks/ui/duel";
import { Columns2, Layers, Sparkles } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** 6 curated inline SVG artworks (architectural posters, album covers, film frames — zero network calls). */
const DEMO_ITEMS: readonly DuelItem[] = [
  {
    id: "monolith-pavilion",
    title: "Monolith Pavilion",
    subtitle: "Board-formed concrete colonnade catching low winter sun over a dark reflecting pool.",
    category: "Architecture",
    badge: "Shortlist",
    meta: "Zurich · 2026",
    stats: [
      { label: "Span", value: "34 m" },
      { label: "Daylight", value: "94%" },
      { label: "Carbon", value: "−41%" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="mSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(224 42% 11%)"/>
          <stop offset="52%" stop-color="hsl(22 64% 40%)"/>
          <stop offset="100%" stop-color="hsl(40 92% 74%)"/>
        </linearGradient>
        <linearGradient id="mWall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(222 18% 28%)"/>
          <stop offset="100%" stop-color="hsl(225 28% 10%)"/>
        </linearGradient>
        <linearGradient id="mBeam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="hsl(44 98% 86%)" stop-opacity="0.9"/>
          <stop offset="100%" stop-color="hsl(24 88% 58%)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#mSky)"/>
      <circle cx="508" cy="108" r="52" fill="hsl(46 100% 90%)"/>
      <polygon points="440,122 140,300 280,300 560,148" fill="url(#mBeam)" opacity="0.52"/>
      <rect y="294" width="640" height="106" fill="hsl(224 36% 9%)"/>
      <path d="M68 294 V116 H414 V294 H348 V204 C348 168 316 144 280 144 C244 144 212 168 212 204 V294 H142 V164 H104 V294 Z" fill="url(#mWall)"/>
      <rect x="414" y="162" width="152" height="132" fill="hsl(224 24% 14%)"/>
      <rect x="444" y="196" width="92" height="48" fill="hsl(40 94% 76%)" opacity="0.88"/>
      <ellipse cx="280" cy="342" rx="164" ry="12" fill="hsl(38 92% 72%)" opacity="0.34"/>
      <ellipse cx="490" cy="356" rx="76" ry="7" fill="hsl(40 94% 76%)" opacity="0.28"/>
    </svg>`),
  },
  {
    id: "solstice-tape-lp",
    title: "Solstice Tape LP",
    subtitle: "Warm analog tape loops and bowed brass recorded live at dusk in Reykjavik.",
    category: "Album Cover",
    badge: "First Press",
    meta: "180g · 45 RPM",
    stats: [
      { label: "Tracks", value: "08" },
      { label: "Runtime", value: "41m" },
      { label: "Edition", value: "500" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="sBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(264 46% 12%)"/>
          <stop offset="54%" stop-color="hsl(334 62% 32%)"/>
          <stop offset="100%" stop-color="hsl(32 88% 58%)"/>
        </linearGradient>
        <radialGradient id="sGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="hsl(44 98% 82%)"/>
          <stop offset="55%" stop-color="hsl(18 88% 54%)"/>
          <stop offset="100%" stop-color="hsl(330 68% 26%)"/>
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#sBg)"/>
      <circle cx="320" cy="200" r="158" fill="hsl(246 28% 9%)"/>
      <circle cx="320" cy="200" r="138" fill="none" stroke="hsl(42 90% 76%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="320" cy="200" r="116" fill="none" stroke="hsl(338 78% 70%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="320" cy="200" r="94" fill="none" stroke="hsl(42 90% 76%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="320" cy="200" r="72" fill="none" stroke="hsl(338 78% 70%)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="320" cy="200" r="54" fill="url(#sGlow)"/>
      <circle cx="320" cy="200" r="11" fill="hsl(246 28% 9%)"/>
      <rect x="44" y="44" width="108" height="10" rx="5" fill="hsl(44 96% 84%)" opacity="0.82"/>
      <rect x="44" y="64" width="66" height="6" rx="3" fill="hsl(44 96% 84%)" opacity="0.45"/>
      <rect x="492" y="346" width="104" height="8" rx="4" fill="hsl(44 96% 84%)" opacity="0.72"/>
    </svg>`),
  },
  {
    id: "nocturne-35mm",
    title: "Nocturne 35mm",
    subtitle: "Anamorphic rain-soaked overpass sequence shot wide open on 500T tungsten stock.",
    category: "Film Frame",
    badge: "Director's Cut",
    meta: "2.39:1 · Tokyo",
    stats: [
      { label: "Stock", value: "500T" },
      { label: "Lens", value: "40mm" },
      { label: "Aspect", value: "2.39" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="nBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(216 58% 9%)"/>
          <stop offset="52%" stop-color="hsl(194 74% 24%)"/>
          <stop offset="100%" stop-color="hsl(346 78% 36%)"/>
        </linearGradient>
        <radialGradient id="nFlare" cx="50%" cy="48%" r="48%">
          <stop offset="0%" stop-color="hsl(182 98% 82%)" stop-opacity="0.92"/>
          <stop offset="48%" stop-color="hsl(348 90% 60%)" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="hsl(218 54% 10%)" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#nBg)"/>
      <rect width="640" height="400" fill="url(#nFlare)"/>
      <polygon points="0,36 226,144 226,256 0,364" fill="hsl(220 48% 8%)" opacity="0.78"/>
      <polygon points="640,36 414,144 414,256 640,364" fill="hsl(220 48% 8%)" opacity="0.78"/>
      <rect x="226" y="144" width="188" height="112" rx="14" fill="hsl(184 96% 80%)" opacity="0.9"/>
      <rect x="252" y="166" width="136" height="68" rx="8" fill="hsl(216 56% 11%)"/>
      <rect x="0" y="196" width="640" height="6" fill="hsl(184 100% 84%)" opacity="0.34"/>
      <rect x="242" y="302" width="156" height="9" rx="4.5" fill="hsl(184 94% 78%)" opacity="0.74"/>
      <rect x="274" y="328" width="92" height="7" rx="3.5" fill="hsl(348 92% 66%)" opacity="0.72"/>
      <rect x="0" y="0" width="640" height="36" fill="hsl(220 42% 5%)"/>
      <rect x="0" y="364" width="640" height="36" fill="hsl(220 42% 5%)"/>
    </svg>`),
  },
  {
    id: "kinetic-bauhaus",
    title: "Kinetic Exhibition '26",
    subtitle: "Constructivist exhibition poster pairing crisp geometric arcs with Swiss typographic rhythm.",
    category: "Poster",
    badge: "Museum Print",
    meta: "Dessau · A1",
    stats: [
      { label: "Inks", value: "4 Spot" },
      { label: "Paper", value: "300g" },
      { label: "Run", value: "250" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="kBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(218 42% 13%)"/>
          <stop offset="100%" stop-color="hsl(248 38% 20%)"/>
        </linearGradient>
        <radialGradient id="kOrbA" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stop-color="hsl(48 100% 84%)"/>
          <stop offset="52%" stop-color="hsl(14 92% 56%)"/>
          <stop offset="100%" stop-color="hsl(348 76% 32%)"/>
        </radialGradient>
        <radialGradient id="kOrbB" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="hsl(174 92% 78%)"/>
          <stop offset="56%" stop-color="hsl(198 86% 46%)"/>
          <stop offset="100%" stop-color="hsl(224 72% 24%)"/>
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#kBg)"/>
      <rect x="320" y="0" width="320" height="400" fill="hsl(224 46% 17%)" opacity="0.62"/>
      <circle cx="216" cy="204" r="122" fill="url(#kOrbA)"/>
      <circle cx="436" cy="204" r="98" fill="url(#kOrbB)"/>
      <polygon points="320,42 448,332 192,332" fill="hsl(48 98% 82%)" opacity="0.82"/>
      <circle cx="320" cy="236" r="44" fill="hsl(224 44% 12%)"/>
      <rect x="52" y="42" width="136" height="18" rx="9" fill="hsl(48 96% 84%)"/>
      <rect x="452" y="340" width="136" height="18" rx="9" fill="hsl(174 88% 74%)"/>
    </svg>`),
  },
  {
    id: "glacier-observatory",
    title: "Glacier Observatory",
    subtitle: "Cantilevered timber-and-steel alpine shelter anchored into granite above the cloud line.",
    category: "Architecture",
    badge: "Alpine Prize",
    meta: "Valais · 2,840 m",
    stats: [
      { label: "Wind", value: "210 km/h" },
      { label: "Energy", value: "Net Zero" },
      { label: "Beds", value: "18" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="glSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(216 58% 11%)"/>
          <stop offset="56%" stop-color="hsl(198 64% 32%)"/>
          <stop offset="100%" stop-color="hsl(176 70% 72%)"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#glSky)"/>
      <circle cx="144" cy="96" r="34" fill="hsl(188 90% 88%)" opacity="0.88"/>
      <path d="M0 326 L138 148 L266 260 L414 108 L548 242 L640 184 L640 400 L0 400 Z" fill="hsl(214 44% 15%)"/>
      <path d="M138 148 L206 208 L138 238 Z" fill="hsl(186 78% 86%)" opacity="0.72"/>
      <path d="M414 108 L492 188 L414 220 Z" fill="hsl(186 78% 86%)" opacity="0.8"/>
      <rect x="256" y="216" width="184" height="50" rx="5" fill="hsl(218 36% 9%)"/>
      <rect x="278" y="232" width="140" height="18" rx="3" fill="hsl(42 98% 76%)"/>
      <rect x="330" y="266" width="36" height="86" fill="hsl(216 32% 11%)"/>
    </svg>`),
  },
  {
    id: "echo-chamber-iv",
    title: "Echo Chamber IV",
    subtitle: "Spatial audio installation translating acoustic standing waves into golden interference rings.",
    category: "Sound Art",
    badge: "Biennale",
    meta: "Berlin · 16 ch",
    stats: [
      { label: "Array", value: "16 ch" },
      { label: "Decay", value: "4.2 s" },
      { label: "SPL", value: "88 dB" },
    ],
    image: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs>
        <radialGradient id="eBg" cx="50%" cy="50%" r="68%">
          <stop offset="0%" stop-color="hsl(38 86% 48%)"/>
          <stop offset="46%" stop-color="hsl(258 46% 22%)"/>
          <stop offset="100%" stop-color="hsl(228 52% 8%)"/>
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#eBg)"/>
      <circle cx="240" cy="200" r="142" fill="none" stroke="hsl(44 96% 82%)" stroke-width="3" opacity="0.55"/>
      <circle cx="240" cy="200" r="102" fill="none" stroke="hsl(44 96% 82%)" stroke-width="3" opacity="0.72"/>
      <circle cx="240" cy="200" r="62" fill="none" stroke="hsl(44 96% 82%)" stroke-width="3" opacity="0.88"/>
      <circle cx="400" cy="200" r="142" fill="none" stroke="hsl(182 90% 78%)" stroke-width="3" opacity="0.55"/>
      <circle cx="400" cy="200" r="102" fill="none" stroke="hsl(182 90% 78%)" stroke-width="3" opacity="0.72"/>
      <circle cx="400" cy="200" r="62" fill="none" stroke="hsl(182 90% 78%)" stroke-width="3" opacity="0.88"/>
      <circle cx="320" cy="200" r="24" fill="hsl(46 100% 90%)"/>
    </svg>`),
  },
];

const MODE_OPTIONS = [
  { value: "versus", label: "Versus", icon: <Columns2 className="size-3.5" /> },
  { value: "stack", label: "Tinder stack", icon: <Layers className="size-3.5" /> },
] as const;

const EFFECT_OPTIONS: readonly { readonly value: EffectProp; readonly label: string }[] = [
  { value: "inherit", label: "Auto" },
  { value: "glass", label: "Glass" },
  { value: "dither", label: "Dither" },
  { value: "afterglow", label: "Afterglow" },
  { value: "grainient", label: "Grainient" },
];

export const layout = "padded";

export default function DuelDemo() {
  const [mode, setMode] = useState<DuelLayout>("versus");
  const [effect, setEffect] = useState<EffectProp>("inherit");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* Live interactive showcase toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--card-radius) border border-line bg-surface-raised/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Mode</span>
          <SegmentedControl label="Duel mode" size="sm" value={mode} onValueChange={setMode} options={MODE_OPTIONS} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            <Sparkles className="size-3 text-primary" />
            Effect
          </span>
          <SegmentedControl
            label="Surface effect"
            size="sm"
            value={effect}
            onValueChange={setEffect}
            options={EFFECT_OPTIONS}
          />
        </div>
      </div>

      <Duel items={DEMO_ITEMS} layout={mode} effect={effect} title="Design Jury 2026" />
    </div>
  );
}

export const variants = {
  TinderStack: () => (
    <div className="mx-auto w-full max-w-3xl">
      <Duel items={DEMO_ITEMS} layout="stack" title="Tinder Stack Review" />
    </div>
  ),
  Glass: () => (
    <div className="mx-auto w-full max-w-4xl">
      <Duel items={DEMO_ITEMS} layout="versus" effect="glass" title="Frosted Glass Duel" />
    </div>
  ),
  Dither: () => (
    <div className="mx-auto w-full max-w-4xl">
      <Duel items={DEMO_ITEMS} layout="versus" effect="dither" title="Bayer Dither Duel" />
    </div>
  ),
  Afterglow: () => (
    <div className="mx-auto w-full max-w-4xl">
      <Duel items={DEMO_ITEMS} layout="versus" effect="afterglow" title="Afterglow Duel" />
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
    description: "Dual side-by-side Tinder-swipeable cards or classic 3-card physical Tinder stack.",
  },
  {
    name: "effect",
    type: '"inherit" | "none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"inherit"',
    description: "Material effect applied to cards, artwork (genuine Bayer dithering under dither), and action dock.",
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
    description: "Callback fired on every swipe, tap, or keyboard decision (left, right, tie, skip).",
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
    description: "Displays the floating circular Tinder action dock and shortcut legend.",
  },
  {
    name: "title",
    type: "ReactNode",
    description: "Optional session heading rendered in the top bar.",
  },
];
