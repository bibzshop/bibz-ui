import { useState } from "react";

import { Archive, RotateCcw, Sparkles, Wind } from "@/registry/core/lib/icons";
import { SandAway, type SandDirection } from "@/registry/motion/ui/sand-away";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const DUNE_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="hsl(224 44% 11%)"/>
      <stop offset="48%" stop-color="hsl(260 36% 22%)"/>
      <stop offset="82%" stop-color="hsl(26 78% 52%)"/>
      <stop offset="100%" stop-color="hsl(42 94% 78%)"/>
    </linearGradient>
    <radialGradient id="sun" cx="68%" cy="34%" r="32%">
      <stop offset="0%" stop-color="hsl(48 100% 94%)"/>
      <stop offset="50%" stop-color="hsl(32 94% 66%)" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="hsl(24 72% 52%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="duneA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(34 78% 66%)"/>
      <stop offset="100%" stop-color="hsl(22 52% 28%)"/>
    </linearGradient>
    <linearGradient id="duneB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(28 66% 44%)"/>
      <stop offset="100%" stop-color="hsl(228 38% 12%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#sky)"/>
  <rect width="800" height="420" fill="url(#sun)"/>
  <circle cx="544" cy="170" r="46" fill="hsl(48 100% 92%)"/>
  <path d="M0 320 Q220 220 430 300 T800 260 L800 500 L0 500 Z" fill="url(#duneA)"/>
  <path d="M0 385 Q260 305 510 375 T800 340 L800 500 L0 500 Z" fill="url(#duneB)"/>
</svg>`);

const DIRECTIONS: readonly SandDirection[] = ["right", "left", "up", "down", "scatter"];

export default function SandAwayDemo() {
  const [dissolved, setDissolved] = useState(false);
  const [settledGone, setSettledGone] = useState(false);
  const [direction, setDirection] = useState<SandDirection>("right");
  const [grainSize, setGrainSize] = useState(3);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {DIRECTIONS.map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => setDirection(dir)}
              className={
                direction === dir
                  ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
                  : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
              }
            >
              {dir}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-(--button-radius) border border-line bg-surface-raised px-2 py-1 font-mono text-xs text-muted-foreground">
            <span>grain</span>
            {[2, 3, 5].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setGrainSize(size)}
                className={
                  grainSize === size
                    ? "rounded px-1.5 py-0.5 bg-primary text-primary-foreground"
                    : "rounded px-1.5 py-0.5 hover:text-foreground"
                }
              >
                {size}px
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setSettledGone(false);
              setDissolved((d) => !d);
            }}
            className="inline-flex items-center gap-1.5 rounded-(--button-radius) bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground press"
          >
            {dissolved ? <RotateCcw className="size-3.5" /> : <Wind className="size-3.5" />}
            {dissolved ? "Reform" : "Sand away"}
          </button>
        </div>
      </div>

      <div className="relative rounded-(--card-radius) border border-dashed border-line/70 bg-surface-sunken/40 p-2">
        <SandAway
          dissolved={dissolved}
          direction={direction}
          grainSize={grainSize}
          onComplete={(state) => setSettledGone(state === "dissolved")}
          src={DUNE_ART}
          alt="Warm twilight desert dunes dissolving into colored sand grains"
          aspectRatio="16 / 9"
        />
        {settledGone ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-full border border-line bg-surface-raised/80 px-3 py-1 font-mono text-xs text-muted-foreground backdrop-blur-sm">
              Dissolved · click Reform to re-materialize
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DismissibleCardsVariant() {
  const [archived, setArchived] = useState<Record<string, boolean>>({});
  const cards = [
    { id: "c1", tag: "Release", title: "v2.4 Shader Pipeline", meta: "Archived sprint note" },
    { id: "c2", tag: "Design", title: "Spatial Lens Prototype", meta: "Click archive to blow away" },
    { id: "c3", tag: "Data", title: "Faceted Collection View", meta: "Works on any DOM card" },
  ];
  const anyArchived = Object.values(archived).some(Boolean);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" />
          Archive a card to dissolve it into theme-colored sand
        </span>
        {anyArchived ? (
          <button
            type="button"
            onClick={() => setArchived({})}
            className="inline-flex items-center gap-1 rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium press hover:bg-accent"
          >
            <RotateCcw className="size-3" />
            Restore all
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((c) => {
          const isGone = !!archived[c.id];
          return (
            <SandAway key={c.id} dissolved={isGone} direction="up" duration={0.95} grainSize={3}>
              <div className="flex h-full flex-col justify-between gap-4 rounded-(--card-radius) border border-line bg-surface-raised p-4 shadow-(--card-shadow)">
                <div className="flex flex-col gap-1.5">
                  <span className="w-fit rounded-full bg-primary/12 px-2 py-0.5 font-mono text-[10px] font-medium text-primary">
                    {c.tag}
                  </span>
                  <h4 className="text-sm font-semibold text-foreground">{c.title}</h4>
                  <p className="text-xs text-muted-foreground">{c.meta}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setArchived((prev) => ({ ...prev, [c.id]: true }))}
                  className="inline-flex w-fit items-center gap-1.5 rounded-(--button-radius) border border-line bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground press hover:text-foreground"
                >
                  <Archive className="size-3" />
                  Archive
                </button>
              </div>
            </SandAway>
          );
        })}
      </div>
    </div>
  );
}

export const layout = "center";

export const variants = {
  DomCards: () => <DismissibleCardsVariant />,
  ClickToggle: () => (
    <div className="w-full max-w-md">
      <SandAway
        trigger="click"
        direction="scatter"
        src={DUNE_ART}
        alt="Click to scatter into grains and click again to reform"
        aspectRatio="16 / 10"
      />
      <p className="mt-2 text-center text-xs text-muted-foreground">Click the image to scatter and reform</p>
    </div>
  ),
};

export const props = [
  {
    name: "dissolved",
    type: "boolean",
    description: "Controlled dissolved state (true = blown into sand, false = solid).",
  },
  { name: "defaultDissolved", type: "boolean", default: "false", description: "Uncontrolled initial state." },
  { name: "onDissolvedChange", type: "(dissolved: boolean) => void", description: "Fires when trigger toggles state." },
  {
    name: "onComplete",
    type: '(state: "dissolved" | "reformed") => void',
    description: "Fires once the particle sweep finishes.",
  },
  {
    name: "direction",
    type: '"right" | "left" | "up" | "down" | "scatter"',
    default: '"right"',
    description: "Wind sweep direction.",
  },
  { name: "grainSize", type: "number", default: "3", description: "Grain size in CSS pixels." },
  { name: "duration", type: "number", default: "1.15", description: "Animation duration in seconds." },
  { name: "turbulence", type: "number", default: "1", description: "Organic curl drift intensity." },
  { name: "wind", type: "number", default: "1", description: "Wind velocity multiplier." },
  {
    name: "trigger",
    type: '"manual" | "click" | "hover"',
    default: '"manual"',
    description: "Built-in interaction trigger.",
  },
  { name: "src", type: "string", description: "Optional image URL for standalone image mode." },
  { name: "alt", type: "string", description: "Alt text when using src." },
];
