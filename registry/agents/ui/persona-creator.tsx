"use client";

/**
 * PersonaCreator — a character configurator for an agent's persona: a live stage that plays every
 * mood, the five designs and five kinds, a wardrobe of thirteen parts sorted in tabs (body, head,
 * headwear, arms, legs, outfit, effects) where every asset is a tile showing the current character
 * wearing it, a four-axis palette, presets, Random and Reset. Controlled or not; the value is a
 * plain, serialisable `PersonaLook`, ready for `<Persona look={…} />`.
 *
 *   const [look, setLook] = useState(DEFAULT_PERSONA_LOOK);
 *   <PersonaCreator value={look} onValueChange={setLook} />
 *
 * Every part works alone with `value` / `onValueChange`: `PersonaPreview` (the stage and its mood
 * row), `PersonaPresetPicker`, `PersonaDesignPicker`, `PersonaKindPicker`, `PersonaPartPicker`
 * (`part`: one of the thirteen), `PersonaWardrobe` (the tabs), `PersonaColorPicker`,
 * `PersonaTonePicker`, `PersonaSecondaryPicker`, `PersonaGlowPicker`, `PersonaPalettePicker` (the
 * four together), `PersonaCreatorGroup` (a titled row).
 *
 * Props: `value` / `defaultValue` / `onValueChange`, `preview` (the stage, default true; turn it
 * off when the host already shows the persona), `mood` / `onMoodChange` (the stage's mood),
 * `presets` (a list, or false), `random` and `reset` (the buttons, default true), `categories`
 * (the wardrobe's tabs), `tab` / `defaultTab` / `onTabChange`, `labels` (every word, every asset
 * name).
 */
import * as React from "react";

import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_COLOR_VAR,
  PERSONA_COLORS,
  PERSONA_DESIGNS,
  PERSONA_GLOWS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PRESETS,
  PERSONA_SECONDARIES,
  PERSONA_SUPPORT,
  PERSONA_TONES,
  Persona,
  type PersonaDesign,
  type PersonaFraming,
  type PersonaKind,
  type PersonaLook,
  type PersonaMood,
  type PersonaPartKey,
  personaPaletteVars,
  randomPersonaLook,
} from "@/registry/agents/ui/persona/persona";
import { Button } from "@/registry/base/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Dices, RotateCcw } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/** The wardrobe's tabs: which parts sit together. */
export interface PersonaCreatorCategory {
  id: string;
  parts: readonly PersonaPartKey[];
}

export const PERSONA_CREATOR_CATEGORIES: readonly PersonaCreatorCategory[] = [
  { id: "body", parts: ["shape", "pattern"] },
  { id: "head", parts: ["eyes", "mouth", "face", "faceAcc"] },
  { id: "headwear", parts: ["hat"] },
  { id: "arms", parts: ["hands", "item"] },
  { id: "legs", parts: ["feet"] },
  { id: "outfit", parts: ["neck", "back"] },
  { id: "effects", parts: ["aura"] },
];

/** Parts previewed on the head; the others show the whole character. */
const HEAD_PARTS: readonly PersonaPartKey[] = ["face", "eyes", "mouth", "hat", "faceAcc"];

export const DEFAULT_PERSONA_CREATOR_LABELS = {
  design: "Design",
  designHint: "Each one is drawn its own way.",
  kind: "Kind",
  kindHint: "What the character is.",
  color: "Colour",
  tone: "Tone",
  secondary: "Second colour",
  glow: "Glow",
  presets: "Presets",
  random: "Random",
  reset: "Reset",
  stage: "Mood",
  wardrobe: "Wardrobe",
  /** The first tab: design and kind. */
  character: "Character",
  categories: {
    body: "Body",
    head: "Head",
    headwear: "Headwear",
    arms: "Arms",
    legs: "Legs",
    outfit: "Outfit",
    effects: "Effects",
  } as Record<string, string>,
  parts: {
    shape: "Body shape",
    face: "Face plate",
    eyes: "Eyes",
    mouth: "Mouth",
    hat: "Hat",
    hands: "Arms",
    item: "Held item",
    feet: "Legs",
    pattern: "Pattern",
    faceAcc: "Face accessory",
    neck: "Neck",
    back: "Back",
    aura: "Aura",
  } as Record<PersonaPartKey, string>,
  /** Asset names, by part then value. A value without a name gets its own, capitalised. */
  values: {
    shape: { tv: "TV" },
    eyes: { x: "Crossed", dollar: "Dollars", scan: "Scanner" },
    mouth: { o: "Open", cat: "Cat", grill: "Grille" },
    hat: { tophat: "Top hat", twin: "Twin antennas", cat: "Cat ears", bunny: "Bunny ears", bear: "Bear ears" },
    faceAcc: { bandaid: "Plaster" },
    feet: { jet: "Jets" },
  } as Partial<Record<PersonaPartKey, Record<string, string>>>,
  designs: {
    pixel: "Pixel",
    bitmap: "Bitmap",
    morph: "Morph",
    paper: "Paper",
    line: "Line",
  } as Record<PersonaDesign, string>,
  designBlurbs: {
    pixel: "A dithered sprite",
    bitmap: "The dot-matrix bot",
    morph: "A living mass of glossy goo",
    paper: "Cut paper, stop motion",
    line: "Ink that draws itself",
  } as Record<PersonaDesign, string>,
  kinds: {
    robot: "Robot",
    spirit: "Spirit",
    orb: "Orb",
    humanoid: "Humanoid",
    entity: "Entity",
  } as Record<PersonaKind, string>,
  moods: {
    idle: "Idle",
    sleeping: "Sleeping",
    working: "Working",
    attention: "Attention",
    celebrating: "Celebrating",
    listening: "Listening",
    eating: "Eating",
    error: "Error",
  } as Record<PersonaMood, string>,
};
export type PersonaCreatorLabels = typeof DEFAULT_PERSONA_CREATOR_LABELS;

const L = DEFAULT_PERSONA_CREATOR_LABELS;
const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The name of an asset: `labels.values[part][value]`, else the value, capitalised. */
export function personaValueLabel(
  part: PersonaPartKey,
  value: string,
  labels?: Partial<PersonaCreatorLabels> | undefined,
): string {
  return labels?.values?.[part]?.[value] ?? L.values[part]?.[value] ?? titleCase(value);
}

const colorVar = (look: PersonaLook) => ({ "--persona-color": PERSONA_COLOR_VAR[look.color] }) as React.CSSProperties;

/** Arrow keys move through the radios of a group and choose, as a native radio group does. */
function onRadioKeys(event: React.KeyboardEvent<HTMLElement>) {
  const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
  if (!forward && event.key !== "ArrowLeft" && event.key !== "ArrowUp") return;
  const radios = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
  const at = radios.indexOf(document.activeElement as HTMLElement);
  const next = radios[(at + (forward ? 1 : -1) + radios.length) % radios.length];
  if (!next) return;
  event.preventDefault();
  next.focus();
  next.click();
}

/** A titled row of choices. */
function PersonaCreatorGroup({
  title,
  hint,
  action,
  className,
  children,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-slot="persona-creator-group" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex items-baseline gap-2">
        <span className="text-xs font-semibold tracking-tight">{title}</span>
        {hint ? <span className="truncate text-xs text-muted-foreground">{hint}</span> : null}
        {action ? <span className="ms-auto">{action}</span> : null}
      </div>
      {children}
    </div>
  );
}

/** A grid of tiles, one choice each, keyboard-navigable as a radio group. */
function TileGroup<T extends string>({
  look,
  value,
  onValueChange,
  options,
  label,
  min = "5.5rem",
  render,
  caption,
  sub,
  className,
  ...props
}: {
  look: PersonaLook;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly T[];
  label: string;
  min?: string;
  render: (option: T, selected: boolean) => React.ReactNode;
  caption: (option: T) => React.ReactNode;
  sub?: (option: T) => React.ReactNode;
  className?: string | undefined;
  "data-slot": string;
  "data-part"?: string;
}) {
  const known = options.includes(value);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onRadioKeys}
      className={cn("grid gap-2", className)}
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}, 1fr))`, ...colorVar(look) }}
      {...props}
    >
      {options.map((option, index) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (!known && index === 0) ? 0 : -1}
            data-slot="persona-creator-tile"
            data-state={selected ? "checked" : "unchecked"}
            onClick={() => onValueChange(option)}
            className={cn(
              "group/tile flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-(--field-radius) border border-line-subtle p-1.5 pb-2 text-center outline-none",
              "transition-[border-color,background-color,box-shadow] duration-fast ease-standard hover:border-line-strong focus-visible:ring-[3px] focus-visible:ring-ring/50",
              "data-[state=checked]:border-[color-mix(in_oklab,var(--persona-color)_65%,transparent)] data-[state=checked]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--persona-color)_16%,transparent)]",
            )}
            style={{
              background: selected
                ? "radial-gradient(circle at 50% 30%, color-mix(in oklab, var(--persona-color) 16%, var(--card)), color-mix(in oklab, var(--persona-color) 5%, var(--muted)))"
                : "color-mix(in oklab, var(--muted) 55%, var(--card))",
            }}
          >
            <span className="grid w-full place-items-center">{render(option, selected)}</span>
            <span
              className={cn(
                "w-full truncate text-xs leading-tight",
                selected ? "font-medium" : "text-muted-foreground",
              )}
            >
              {caption(option)}
            </span>
            {sub ? (
              <span className="-mt-1 line-clamp-2 w-full text-[0.6875rem] leading-tight text-muted-foreground">
                {sub(option)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export interface PersonaPickerProps {
  value: PersonaLook;
  onValueChange: (look: PersonaLook) => void;
  labels?: Partial<PersonaCreatorLabels> | undefined;
  className?: string | undefined;
}

/** The five designs, each previewed with the current character; the chosen one is alive. */
function PersonaDesignPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  return (
    <TileGroup
      data-slot="persona-design-picker"
      look={value}
      value={value.design}
      onValueChange={(design) => onValueChange({ ...value, design })}
      options={PERSONA_DESIGNS}
      label={l.design}
      min="6.5rem"
      className={className}
      render={(design, selected) => (
        <Persona look={{ ...value, design }} size={84} frozen={!selected} seed={design.length} />
      )}
      caption={(d) => l.designs[d]}
      sub={(d) => l.designBlurbs[d]}
    />
  );
}

/** The five kinds, in the current design. */
function PersonaKindPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  return (
    <TileGroup
      data-slot="persona-kind-picker"
      look={value}
      value={value.kind}
      onValueChange={(kind) => onValueChange({ ...value, kind })}
      options={PERSONA_KINDS}
      label={l.kind}
      min="6.5rem"
      className={className}
      render={(kind) => <Persona look={{ ...value, kind }} size={84} frozen seed={kind.length} />}
      caption={(k) => l.kinds[k]}
    />
  );
}

export interface PersonaPartPickerProps extends PersonaPickerProps {
  /** Which part of the wardrobe. */
  part: PersonaPartKey;
  /** The values on offer. Default: the ones the look's design draws. */
  options?: readonly string[];
  /** Default: `head` for face, eyes, mouth, hat and faceAcc, `full` for the others. */
  framing?: PersonaFraming;
  /** Preview size, px. */
  size?: number;
}

/** One part of the wardrobe: a tile per asset, each a still of the current character wearing it. */
function PersonaPartPicker({
  part,
  value,
  onValueChange,
  options = PERSONA_SUPPORT[value.design][part],
  framing = HEAD_PARTS.includes(part) ? "head" : "full",
  size = framing === "head" ? 64 : 68,
  labels,
  className,
}: PersonaPartPickerProps) {
  const l = { ...L, ...labels };
  return (
    <TileGroup
      data-slot="persona-part-picker"
      data-part={part}
      look={value}
      value={value[part] as string}
      onValueChange={(next) => onValueChange({ ...value, [part]: next } as PersonaLook)}
      options={options}
      label={l.parts[part]}
      min="4.75rem"
      className={className}
      render={(option) => (
        <Persona look={{ ...value, [part]: option } as PersonaLook} size={size} framing={framing} frozen />
      )}
      caption={(option) => personaValueLabel(part, option, labels)}
    />
  );
}

/** A row of round swatches, one choice each. */
function SwatchGroup<T extends string>({
  value,
  onValueChange,
  options,
  label,
  swatch,
  className,
  ...props
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly T[];
  label: string;
  swatch: (option: T) => React.CSSProperties;
  className?: string | undefined;
  "data-slot": string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onRadioKeys}
      className={cn("flex flex-wrap items-center gap-2", className)}
      {...props}
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option === value}
          aria-label={titleCase(option)}
          title={titleCase(option)}
          tabIndex={option === value ? 0 : -1}
          data-state={option === value ? "checked" : "unchecked"}
          onClick={() => onValueChange(option)}
          className={cn(
            "size-5 shrink-0 cursor-pointer rounded-full outline-none transition-transform duration-fast ease-enter hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "data-[state=checked]:scale-110 data-[state=checked]:outline-2 data-[state=checked]:outline-offset-2 data-[state=checked]:outline-foreground data-[state=checked]:outline-solid",
          )}
          style={{
            boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--foreground) 14%, transparent)",
            ...swatch(option),
          }}
        />
      ))}
    </div>
  );
}

/** The main colour: the theme's accent, then the categorical hues. */
function PersonaColorPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  return (
    <SwatchGroup
      data-slot="persona-color-picker"
      value={value.color}
      onValueChange={(color) => onValueChange({ ...value, color })}
      options={PERSONA_COLORS}
      label={labels?.color ?? L.color}
      className={className}
      swatch={(color) => ({ background: PERSONA_COLOR_VAR[color] })}
    />
  );
}

/** How light the main colour is painted. */
function PersonaTonePicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  return (
    <SwatchGroup
      data-slot="persona-tone-picker"
      value={value.tone}
      onValueChange={(tone) => onValueChange({ ...value, tone })}
      options={PERSONA_TONES}
      label={labels?.tone ?? L.tone}
      className={className}
      swatch={(tone) => ({ ...personaPaletteVars({ ...value, tone }), background: "var(--persona-main)" })}
    />
  );
}

/** The second colour (hat, clothes, held items, patterns), relative to the main one. */
function PersonaSecondaryPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  return (
    <SwatchGroup
      data-slot="persona-secondary-picker"
      value={value.secondary}
      onValueChange={(secondary) => onValueChange({ ...value, secondary })}
      options={PERSONA_SECONDARIES}
      label={labels?.secondary ?? L.secondary}
      className={className}
      swatch={(secondary) => ({
        ...personaPaletteVars({ ...value, secondary }),
        background: "var(--persona-second)",
      })}
    />
  );
}

/** The third colour: eyes on a screen, sparks and effects. */
function PersonaGlowPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  return (
    <SwatchGroup
      data-slot="persona-glow-picker"
      value={value.glow}
      onValueChange={(glow) => onValueChange({ ...value, glow })}
      options={PERSONA_GLOWS}
      label={labels?.glow ?? L.glow}
      className={className}
      swatch={(glow) => ({ ...personaPaletteVars({ ...value, glow }), background: "var(--persona-glow)" })}
    />
  );
}

/** The whole palette: main colour, tone, second colour and glow, one labelled row each. */
function PersonaPalettePicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  const pickers = { value, onValueChange, labels };
  const rows = [
    [l.color, value.color, <PersonaColorPicker key="color" {...pickers} />],
    [l.tone, value.tone, <PersonaTonePicker key="tone" {...pickers} />],
    [l.secondary, value.secondary, <PersonaSecondaryPicker key="secondary" {...pickers} />],
    [l.glow, value.glow, <PersonaGlowPicker key="glow" {...pickers} />],
  ] as const;
  return (
    <div
      data-slot="persona-palette-picker"
      className={cn("grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3", className)}
    >
      {rows.map(([title, current, picker]) => (
        <div key={title} className="contents">
          <span className="flex flex-col leading-tight">
            <span className="text-xs font-semibold tracking-tight">{title}</span>
            <span className="text-[0.6875rem] text-muted-foreground">{titleCase(current)}</span>
          </span>
          {picker}
        </div>
      ))}
    </div>
  );
}

export interface PersonaPresetPickerProps extends PersonaPickerProps {
  /** Default: `PERSONA_PRESETS`. */
  presets?: readonly { name: string; look: PersonaLook }[];
}

/** Ready-made characters as chips: a face and a name. Choosing one replaces the whole look. */
function PersonaPresetPicker({
  value,
  onValueChange,
  presets = PERSONA_PRESETS,
  labels,
  className,
}: PersonaPresetPickerProps) {
  const current = JSON.stringify(value);
  return (
    <div
      role="group"
      aria-label={labels?.presets ?? L.presets}
      data-slot="persona-preset-picker"
      className={cn("flex min-w-0 flex-wrap items-center gap-1.5", className)}
    >
      {presets.map((preset, i) => {
        const on = JSON.stringify(preset.look) === current;
        return (
          <button
            key={preset.name}
            type="button"
            aria-pressed={on}
            onClick={() => onValueChange(preset.look)}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-card py-0.5 ps-0.5 pe-3 text-xs outline-none",
              "transition-colors duration-fast ease-standard hover:border-line-strong focus-visible:ring-[3px] focus-visible:ring-ring/50",
              "aria-pressed:border-foreground aria-pressed:font-medium",
            )}
          >
            <span
              className="grid size-7 place-items-center overflow-hidden rounded-full"
              style={{ background: `color-mix(in oklab, ${PERSONA_COLOR_VAR[preset.look.color]} 18%, var(--muted))` }}
            >
              <Persona look={preset.look} framing="head" size={28} frozen seed={i} />
            </span>
            {preset.name}
          </button>
        );
      })}
    </div>
  );
}

export interface PersonaWardrobeProps extends PersonaPickerProps {
  /** The tabs and their parts. Default: `PERSONA_CREATOR_CATEGORIES` (all thirteen parts). */
  categories?: readonly PersonaCreatorCategory[];
  /** A first tab with the design and the kind. Default true. */
  character?: boolean;
  /** The open tab: a category id, or `character`. */
  tab?: string;
  defaultTab?: string;
  onTabChange?: (tab: string) => void;
}

/**
 * The asset kit: one tab per category, each part of the category as a titled grid of tiles. Only
 * the open tab is rendered.
 */
function PersonaWardrobe({
  value,
  onValueChange,
  categories = PERSONA_CREATOR_CATEGORIES,
  character = true,
  tab,
  defaultTab,
  onTabChange,
  labels,
  className,
}: PersonaWardrobeProps) {
  const l = { ...L, ...labels };
  const support = PERSONA_SUPPORT[value.design];
  const pickers = { value, onValueChange, labels };
  const first = character ? "character" : (categories[0]?.id ?? "");
  return (
    <Tabs
      data-slot="persona-wardrobe"
      {...(tab === undefined ? { defaultValue: defaultTab ?? first } : { value: tab })}
      {...(onTabChange ? { onValueChange: onTabChange } : {})}
      className={cn("min-w-0 gap-4", className)}
      style={colorVar(value)}
    >
      <TabsList variant="ghost" aria-label={l.wardrobe} className="h-auto! w-full flex-wrap justify-start gap-0.5">
        {character ? (
          <TabsTrigger value="character" className="h-8 flex-none px-2">
            {l.character}
          </TabsTrigger>
        ) : null}
        {categories.map((category) => (
          <TabsTrigger key={category.id} value={category.id} className="h-8 flex-none px-2">
            {l.categories[category.id] ?? titleCase(category.id)}
            <span className="text-xs font-normal tabular-nums opacity-60">
              {category.parts.reduce((n, part) => n + support[part].length, 0)}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
      {character ? (
        <TabsContent value="character" className="flex flex-col gap-5">
          <PersonaCreatorGroup title={l.design} hint={l.designHint}>
            <PersonaDesignPicker {...pickers} />
          </PersonaCreatorGroup>
          <PersonaCreatorGroup title={l.kind} hint={l.kindHint}>
            <PersonaKindPicker {...pickers} />
          </PersonaCreatorGroup>
        </TabsContent>
      ) : null}
      {categories.map((category) => (
        <TabsContent key={category.id} value={category.id} className="flex flex-col gap-5">
          {category.parts.map((part) => (
            <PersonaCreatorGroup
              key={part}
              title={l.parts[part]}
              hint={personaValueLabel(part, value[part], labels)}
              action={<span className="text-xs text-muted-foreground tabular-nums">{support[part].length}</span>}
            >
              <PersonaPartPicker part={part} {...pickers} />
            </PersonaCreatorGroup>
          ))}
        </TabsContent>
      ))}
    </Tabs>
  );
}

export interface PersonaPreviewProps extends Omit<React.ComponentProps<"div">, "children"> {
  look: PersonaLook;
  mood: PersonaMood;
  onMoodChange?: (mood: PersonaMood) => void;
  /** Persona size, px. */
  size?: number;
  /** The row of mood buttons. Default true. */
  controls?: boolean;
  labels?: Partial<PersonaCreatorLabels> | undefined;
  /** Accessible name of the persona. */
  name?: string;
}

/** The persona on a lit floor, and a row that plays each mood. */
function PersonaPreview({
  look,
  mood,
  onMoodChange,
  size = 220,
  controls = true,
  labels,
  name,
  className,
  style,
  ...props
}: PersonaPreviewProps) {
  const l = { ...L, ...labels };
  return (
    <div
      data-slot="persona-preview"
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
      style={{
        ...colorVar(look),
        background:
          "radial-gradient(70% 80% at 50% 25%, color-mix(in oklab, var(--persona-color) 16%, var(--card)), color-mix(in oklab, var(--persona-color) 4%, var(--muted)) 80%)",
        ...style,
      }}
      {...props}
    >
      <div className="relative grid flex-1 place-items-center px-4 py-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
          style={{
            background:
              "repeating-linear-gradient(90deg, color-mix(in oklab, var(--foreground) 5%, transparent) 0 1px, transparent 1px 28px)",
            maskImage: "linear-gradient(180deg, transparent, black)",
            WebkitMaskImage: "linear-gradient(180deg, transparent, black)",
          }}
        />
        <Persona
          look={look}
          mood={mood}
          size={size}
          label={name ?? `${l.kinds[look.kind]}, ${l.moods[mood]}`}
          className="relative"
        />
      </div>
      {controls ? (
        <div
          role="radiogroup"
          aria-label={l.stage}
          onKeyDown={onRadioKeys}
          className="flex gap-1 overflow-x-auto border-t border-line-subtle bg-card/60 p-1.5 backdrop-blur-sm [scrollbar-width:none]"
        >
          {PERSONA_MOODS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={m === mood}
              tabIndex={m === mood ? 0 : -1}
              data-state={m === mood ? "checked" : "unchecked"}
              onClick={() => onMoodChange?.(m)}
              className={cn(
                "flex-1 cursor-pointer rounded-(--field-radius) px-1.5 py-1.5 text-xs whitespace-nowrap text-muted-foreground outline-none",
                "transition-colors duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                "data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-xs",
              )}
            >
              {l.moods[m]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export interface PersonaCreatorProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: PersonaLook;
  /** The starting look, and what Reset returns to. */
  defaultValue?: PersonaLook;
  onValueChange?: (look: PersonaLook) => void;
  /** The live stage. Default true. */
  preview?: boolean;
  mood?: PersonaMood;
  onMoodChange?: (mood: PersonaMood) => void;
  /** Ready-made characters above the wardrobe: a list, or false for none. Default `PERSONA_PRESETS`. */
  presets?: readonly { name: string; look: PersonaLook }[] | false;
  /** A Random button: rolls every part the current design draws, and the colours; keeps the design. Default true. */
  random?: boolean;
  /** A Reset button: back to `defaultValue`. Default true. */
  reset?: boolean;
  /** The wardrobe's tabs. Default `PERSONA_CREATOR_CATEGORIES`. */
  categories?: readonly PersonaCreatorCategory[];
  tab?: string;
  defaultTab?: string;
  onTabChange?: (tab: string) => void;
  labels?: Partial<PersonaCreatorLabels>;
}

function PersonaCreator({
  value,
  defaultValue = DEFAULT_PERSONA_LOOK,
  onValueChange,
  preview = true,
  mood: moodProp,
  onMoodChange,
  presets = PERSONA_PRESETS,
  random = true,
  reset = true,
  categories,
  tab,
  defaultTab,
  onTabChange,
  labels,
  className,
  style,
  ...props
}: PersonaCreatorProps) {
  const l = { ...L, ...labels };
  const [own, setOwn] = React.useState(defaultValue);
  const look = value ?? own;
  const set = (next: PersonaLook) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const [ownMood, setOwnMood] = React.useState<PersonaMood>("idle");
  const mood = moodProp ?? ownMood;
  const pickers = { value: look, onValueChange: set, labels };
  const palette = (
    <PersonaPalettePicker
      {...pickers}
      className="rounded-(--card-radius) border border-line-subtle bg-surface-sunken p-3"
    />
  );
  return (
    <div
      data-slot="persona-creator"
      className={cn("@container/persona min-w-0", className)}
      style={{ ...colorVar(look), ...style }}
      {...props}
    >
      <div className={cn("grid min-w-0 gap-5", preview && "@3xl/persona:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        {preview ? (
          <div className="flex min-w-0 flex-col gap-3 @3xl/persona:sticky @3xl/persona:top-(--persona-sticky-top,1rem) @3xl/persona:self-start">
            <PersonaPreview
              look={look}
              mood={mood}
              onMoodChange={(m) => {
                setOwnMood(m);
                onMoodChange?.(m);
              }}
              labels={labels}
              className="min-h-80"
            />
            {palette}
          </div>
        ) : null}
        <div className="flex min-w-0 flex-col gap-4">
          {presets || random || reset ? (
            <div data-slot="persona-creator-toolbar" className="flex min-w-0 flex-wrap items-center gap-2">
              {presets ? <PersonaPresetPicker {...pickers} presets={presets} className="flex-1" /> : null}
              <div className="ms-auto flex shrink-0 items-center gap-1">
                {random ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      set(randomPersonaLook(Math.random, { design: look.design }, PERSONA_SUPPORT[look.design]))
                    }
                  >
                    <Dices />
                    {l.random}
                  </Button>
                ) : null}
                {reset ? (
                  <Button size="sm" variant="ghost" onClick={() => set(defaultValue)}>
                    <RotateCcw />
                    {l.reset}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
          {preview ? null : palette}
          <PersonaWardrobe
            {...pickers}
            {...(categories ? { categories } : {})}
            {...(tab === undefined ? {} : { tab })}
            {...(defaultTab === undefined ? {} : { defaultTab })}
            {...(onTabChange ? { onTabChange } : {})}
          />
        </div>
      </div>
    </div>
  );
}

export {
  PersonaColorPicker,
  PersonaCreator,
  PersonaCreatorGroup,
  PersonaDesignPicker,
  PersonaGlowPicker,
  PersonaKindPicker,
  PersonaPalettePicker,
  PersonaPartPicker,
  PersonaPresetPicker,
  PersonaPreview,
  PersonaSecondaryPicker,
  PersonaTonePicker,
  PersonaWardrobe,
};
