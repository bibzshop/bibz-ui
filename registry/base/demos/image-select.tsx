import { useState } from "react";

import type { SelectNotchPosition } from "@/registry/base/lib/select-notch";
import { ImageSelect, type ImageSelectIndicator, type ImageSelectOption } from "@/registry/base/ui/image-select";
import type { EffectProp } from "@/registry/core/lib/utils";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const COVER_ALPINE = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="hsl(224 48% 12%)"/>
      <stop offset="62%" stop-color="hsl(252 38% 26%)"/>
      <stop offset="100%" stop-color="hsl(26 84% 58%)"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#s)"/>
  <circle cx="480" cy="112" r="36" fill="hsl(46 100% 90%)"/>
  <path d="M0 264 L132 154 L268 228 L406 130 L548 216 L640 164 L640 360 L0 360 Z" fill="hsl(230 38% 14%)"/>
  <path d="M0 302 L180 226 L354 294 L520 218 L640 286 L640 360 L0 360 Z" fill="hsl(224 46% 9%)"/>
</svg>`);

const COVER_COAST = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="c" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(204 56% 16%)"/>
      <stop offset="56%" stop-color="hsl(182 54% 34%)"/>
      <stop offset="100%" stop-color="hsl(162 62% 58%)"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#c)"/>
  <circle cx="176" cy="118" r="54" fill="hsl(168 92% 84%)" opacity="0.82"/>
  <path d="M0 240 Q160 190 320 236 T640 218 L640 360 L0 360 Z" fill="hsl(206 48% 12%)" opacity="0.84"/>
  <path d="M0 292 Q180 256 360 288 T640 274 L640 360 L0 360 Z" fill="hsl(212 52% 8%)"/>
</svg>`);

const COVER_STUDIO = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="st" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(32 42% 20%)"/>
      <stop offset="100%" stop-color="hsl(232 34% 12%)"/>
    </linearGradient>
    <radialGradient id="lamp" cx="50%" cy="32%" r="54%">
      <stop offset="0%" stop-color="hsl(42 96% 86%)"/>
      <stop offset="60%" stop-color="hsl(18 78% 50%)" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="hsl(232 34% 12%)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="640" height="360" fill="url(#st)"/>
  <rect width="640" height="360" fill="url(#lamp)"/>
  <rect x="214" y="74" width="212" height="212" rx="18" fill="none" stroke="hsl(42 92% 84%)" stroke-width="2" opacity="0.72"/>
  <circle cx="320" cy="180" r="64" fill="hsl(32 90% 68%)" opacity="0.86"/>
</svg>`);

const COVER_GRID = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="gr" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(264 42% 14%)"/>
      <stop offset="100%" stop-color="hsl(214 48% 18%)"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#gr)"/>
  <g fill="none" stroke="hsl(286 82% 76%)" stroke-opacity="0.35">
    <line x1="0" y1="90" x2="640" y2="90"/><line x1="0" y1="180" x2="640" y2="180"/><line x1="0" y1="270" x2="640" y2="270"/>
    <line x1="160" y1="0" x2="160" y2="360"/><line x1="320" y1="0" x2="320" y2="360"/><line x1="480" y1="0" x2="480" y2="360"/>
  </g>
  <polygon points="320,56 444,284 196,284" fill="hsl(286 84% 66%)" opacity="0.74"/>
  <circle cx="320" cy="204" r="44" fill="hsl(192 92% 74%)" opacity="0.88"/>
</svg>`);

const TEMPLATE_OPTIONS: ImageSelectOption[] = [
  {
    value: "alpine",
    src: COVER_ALPINE,
    label: "Alpine Dusk",
    description: "Warm horizon editorial header",
    badge: "Hero",
  },
  {
    value: "coast",
    src: COVER_COAST,
    label: "Nordic Coast",
    description: "Cool maritime tonal wash",
    badge: "Clean",
  },
  {
    value: "studio",
    src: COVER_STUDIO,
    label: "Chiaroscuro",
    description: "Focused architectural key light",
    badge: "Pro",
  },
];

const MOOD_OPTIONS: ImageSelectOption[] = [
  ...TEMPLATE_OPTIONS,
  {
    value: "grid",
    src: COVER_GRID,
    label: "Prism Grid",
    description: "Technical vector blueprint plate",
    badge: "New",
  },
];

const EFFECTS: readonly EffectProp[] = ["inherit", "none", "glass", "dither", "afterglow"];

const INDICATORS: readonly { label: string; indicator: ImageSelectIndicator; position: SelectNotchPosition }[] = [
  { label: "notch right", indicator: "notch", position: "top-right" },
  { label: "notch left", indicator: "notch", position: "top-left" },
  { label: "check", indicator: "check", position: "top-right" },
];

function Pick<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={
            value === option
              ? "rounded-(--button-radius) bg-primary px-2.5 py-1 font-mono text-xs font-medium text-primary-foreground press"
              : "rounded-(--button-radius) border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-muted-foreground press hover:text-foreground"
          }
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export default function ImageSelectDemo() {
  const [selected, setSelected] = useState<string>("alpine");
  const [effect, setEffect] = useState<EffectProp>("inherit");
  const [indicatorLabel, setIndicatorLabel] = useState("notch right");
  const mode = INDICATORS.find((entry) => entry.label === indicatorLabel) ?? INDICATORS[0];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Pick options={INDICATORS.map((entry) => entry.label)} value={indicatorLabel} onChange={setIndicatorLabel} />
        <span className="font-mono text-xs text-muted-foreground">
          Selected: <strong className="text-foreground">{selected}</strong>
        </span>
      </div>
      <Pick options={EFFECTS} value={effect} onChange={setEffect} />

      <ImageSelect
        options={TEMPLATE_OPTIONS}
        value={selected}
        onValueChange={(next) => {
          if (typeof next === "string") setSelected(next);
        }}
        columns={3}
        aspectRatio="video"
        indicator={mode?.indicator}
        indicatorPosition={mode?.position}
        effect={effect}
        aria-label="Choose a cover theme"
      />
    </div>
  );
}

function MultiSelectVariant() {
  const [values, setValues] = useState<string[]>(["alpine", "studio"]);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Select up to 2 reference plates</span>
        <span className="font-mono tabular-nums text-foreground">{values.length} / 2</span>
      </div>
      <ImageSelect
        options={MOOD_OPTIONS}
        multiple
        max={2}
        columns={4}
        aspectRatio="square"
        indicator="notch"
        indicatorPosition="top-left"
        value={values}
        onValueChange={(next) => {
          if (Array.isArray(next)) setValues(next);
        }}
        aria-label="Select up to two reference plates"
      />
    </div>
  );
}

export const layout = "center";

export const variants = {
  NotchLeftMultiple: MultiSelectVariant,
  NotchRightPortrait: () => (
    <div className="w-full max-w-2xl">
      <ImageSelect
        options={TEMPLATE_OPTIONS}
        defaultValue="coast"
        columns={3}
        aspectRatio="portrait"
        indicator="notch"
        aria-label="Select a portrait cover"
      />
    </div>
  ),
  CheckPill: () => (
    <div className="w-full max-w-2xl">
      <ImageSelect
        options={TEMPLATE_OPTIONS}
        defaultValue="alpine"
        columns={3}
        aspectRatio="video"
        aria-label="Select a cover with the check pill"
      />
    </div>
  ),
  GlassCards: () => (
    <div className="w-full max-w-2xl">
      <ImageSelect
        options={TEMPLATE_OPTIONS}
        defaultValue="coast"
        columns={3}
        aspectRatio="portrait"
        effect="glass"
        aria-label="Select frosted glass cover"
      />
    </div>
  ),
  DitherThumbnails: () => (
    <div className="w-full max-w-2xl">
      <ImageSelect
        options={TEMPLATE_OPTIONS}
        defaultValue="studio"
        columns={3}
        aspectRatio="video"
        effect="dither"
        aria-label="Select Bayer dithered cover"
      />
    </div>
  ),
  AfterglowCards: () => (
    <div className="w-full max-w-2xl">
      <ImageSelect
        options={MOOD_OPTIONS.slice(0, 2)}
        defaultValue="alpine"
        columns={2}
        aspectRatio="video"
        effect="afterglow"
        aria-label="Select afterglow cover"
      />
    </div>
  ),
};

export const props = [
  {
    name: "options",
    type: "ImageSelectOption[]",
    description: "Array of { value, src, label, description?, badge?, disabled? } media cards.",
  },
  {
    name: "value",
    type: "string | string[]",
    description: "Controlled selected value (or array when multiple is true).",
  },
  {
    name: "defaultValue",
    type: "string | string[]",
    description: "Initial uncontrolled selected value.",
  },
  {
    name: "onValueChange",
    type: "(value: string | string[]) => void",
    description: "Called whenever the selection changes.",
  },
  { name: "multiple", type: "boolean", default: "false", description: "Allow selecting multiple image cards." },
  { name: "max", type: "number", description: "Maximum number of selected cards in multiple mode." },
  { name: "columns", type: "2 | 3 | 4", default: "3", description: "Desktop grid column count." },
  {
    name: "aspectRatio",
    type: '"square" | "video" | "portrait"',
    default: '"video"',
    description: "Aspect ratio for each media thumbnail.",
  },
  {
    name: "indicator",
    type: '"check" | "notch"',
    default: '"check"',
    description: "A check pill over the image, or a ball carved into a corner with the outline wrapping around it.",
  },
  {
    name: "indicatorPosition",
    type: '"top-left" | "top-right"',
    default: '"top-right"',
    description: 'The corner the notch carves (indicator="notch").',
  },
  {
    name: "effect",
    type: '"inherit" | "none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"inherit"',
    description: "Material finish resolved via useActiveEffect().",
  },
];
