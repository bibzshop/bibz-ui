"use client";

/**
 * PersonaCreator — pick an agent's character: its design (six art directions, each a real
 * preview), its kind (robot, creature, spirit, orb, humanoid), its eyes and accessory, its
 * colour, with a live stage that plays every mood. Controlled or not; the value is a plain,
 * serialisable `PersonaLook`, ready for `<Persona look={…} />`.
 *
 *   const [look, setLook] = useState(DEFAULT_PERSONA_LOOK);
 *   <PersonaCreator value={look} onValueChange={setLook} />
 *
 * Every part works alone with `value` / `onValueChange`: `PersonaPreview` (the stage and its mood
 * row), `PersonaDesignPicker`, `PersonaKindPicker`, `PersonaEyesPicker`, `PersonaAccessoryPicker`,
 * `PersonaColorPicker`.
 *
 * Props: `value` / `defaultValue` / `onValueChange`, `preview` (the stage, default true; turn it
 * off when the host already shows the persona), `mood` / `onMoodChange` (the stage's mood),
 * `random` (a Random button, default true), `labels`.
 */
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import * as React from "react";

import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_ACCESSORIES,
  PERSONA_COLOR_VAR,
  PERSONA_COLORS,
  PERSONA_DESIGNS,
  PERSONA_EYES,
  PERSONA_KINDS,
  PERSONA_MOODS,
  Persona,
  type PersonaAccessory,
  type PersonaColor,
  type PersonaDesign,
  type PersonaEyes,
  type PersonaKind,
  type PersonaLook,
  type PersonaMood,
  randomPersonaLook,
} from "@/registry/agents/ui/persona/persona";
import { Button } from "@/registry/base/ui/button";
import { Dices } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export const DEFAULT_PERSONA_CREATOR_LABELS = {
  design: "Design",
  designHint: "Each one is drawn its own way.",
  kind: "Kind",
  eyes: "Eyes",
  accessory: "Accessory",
  color: "Colour",
  random: "Random",
  stage: "Mood",
  designs: {
    lowpoly: "Low poly",
    morph: "Morph",
    clay: "Clay",
    paper: "Paper",
    line: "Line",
    bitmap: "Bitmap",
  } as Record<PersonaDesign, string>,
  designBlurbs: {
    lowpoly: "Faceted 3D, turning in the light",
    morph: "A living drop of liquid",
    clay: "Soft, inflated, glossy",
    paper: "Cut paper, stop motion",
    line: "Ink that draws itself",
    bitmap: "The dot-matrix bot",
  } as Record<PersonaDesign, string>,
  kinds: {
    robot: "Robot",
    creature: "Creature",
    spirit: "Spirit",
    orb: "Orb",
    humanoid: "Humanoid",
  } as Record<PersonaKind, string>,
  eyeNames: { round: "Round", dots: "Dots", wide: "Wide", visor: "Visor", cyclops: "Cyclops" } as Record<
    PersonaEyes,
    string
  >,
  accessories: {
    none: "None",
    antenna: "Antenna",
    horns: "Horns",
    halo: "Halo",
    crown: "Crown",
    leaf: "Sprout",
    headphones: "Headphones",
  } as Record<PersonaAccessory, string>,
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
  value,
  onValueChange,
  options,
  label,
  min = "5.5rem",
  render,
  caption,
  sub,
  className,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly T[];
  label: string;
  min?: string;
  render: (option: T, selected: boolean) => React.ReactNode;
  caption: (option: T) => React.ReactNode;
  sub?: (option: T) => React.ReactNode;
  className?: string;
}) {
  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={(v) => onValueChange(v as T)}
      aria-label={label}
      className={cn("grid gap-2", className)}
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}, 1fr))` }}
    >
      {options.map((option) => {
        const selected = option === value;
        return (
          <RadioGroupPrimitive.Item
            key={option}
            value={option}
            data-slot="persona-creator-tile"
            className={cn(
              "group/tile flex min-w-0 flex-col items-center gap-1.5 rounded-(--field-radius) border border-line-subtle p-1.5 pb-2 text-center outline-none",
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
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

export interface PersonaPickerProps {
  value: PersonaLook;
  onValueChange: (look: PersonaLook) => void;
  labels?: Partial<PersonaCreatorLabels> | undefined;
  className?: string;
}

/** The six designs, each previewed with the current kind and traits. */
function PersonaDesignPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  return (
    <TileGroup
      value={value.design}
      onValueChange={(design) => onValueChange({ ...value, design })}
      options={PERSONA_DESIGNS}
      label={l.design}
      min="6.5rem"
      className={className}
      render={(design, selected) => (
        <Persona look={{ ...value, design }} size={76} frozen={!selected} seed={design.length} />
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
      value={value.kind}
      onValueChange={(kind) => onValueChange({ ...value, kind })}
      options={PERSONA_KINDS}
      label={l.kind}
      className={className}
      render={(kind) => <Persona look={{ ...value, kind }} size={60} frozen seed={kind.length} />}
      caption={(k) => l.kinds[k]}
    />
  );
}

function PersonaEyesPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  return (
    <TileGroup
      value={value.eyes}
      onValueChange={(eyes) => onValueChange({ ...value, eyes })}
      options={PERSONA_EYES}
      label={l.eyes}
      min="4.25rem"
      className={className}
      render={(eyes) => <Persona look={{ ...value, eyes }} size={46} framing="head" frozen />}
      caption={(e) => l.eyeNames[e]}
    />
  );
}

function PersonaAccessoryPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  return (
    <TileGroup
      value={value.accessory}
      onValueChange={(accessory) => onValueChange({ ...value, accessory })}
      options={PERSONA_ACCESSORIES}
      label={l.accessory}
      min="4.25rem"
      className={className}
      render={(accessory) => <Persona look={{ ...value, accessory }} size={46} framing="head" frozen />}
      caption={(a) => l.accessories[a]}
    />
  );
}

/** The colours as swatches: the theme's accent, then the categorical hues. */
function PersonaColorPicker({ value, onValueChange, labels, className }: PersonaPickerProps) {
  const l = { ...L, ...labels };
  return (
    <RadioGroupPrimitive.Root
      value={value.color}
      onValueChange={(color) => onValueChange({ ...value, color: color as PersonaColor })}
      aria-label={l.color}
      data-slot="persona-color-picker"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {PERSONA_COLORS.map((color) => (
        <RadioGroupPrimitive.Item
          key={color}
          value={color}
          aria-label={titleCase(color)}
          title={titleCase(color)}
          className={cn(
            "size-6 shrink-0 rounded-full outline-none transition-transform duration-fast ease-enter hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "data-[state=checked]:scale-110 data-[state=checked]:outline-2 data-[state=checked]:outline-offset-2 data-[state=checked]:outline-foreground data-[state=checked]:outline-solid",
          )}
          style={{
            background: PERSONA_COLOR_VAR[color],
            boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--foreground) 14%, transparent)",
          }}
        />
      ))}
    </RadioGroupPrimitive.Root>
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
  labels?: Partial<PersonaCreatorLabels>;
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
      style={
        {
          "--persona-color": PERSONA_COLOR_VAR[look.color],
          background:
            "radial-gradient(70% 80% at 50% 25%, color-mix(in oklab, var(--persona-color) 16%, var(--card)), color-mix(in oklab, var(--persona-color) 4%, var(--muted)) 80%)",
          ...style,
        } as React.CSSProperties
      }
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
        <RadioGroupPrimitive.Root
          value={mood}
          onValueChange={(m) => onMoodChange?.(m as PersonaMood)}
          aria-label={l.stage}
          className="flex gap-1 overflow-x-auto border-t border-line-subtle bg-card/60 p-1.5 backdrop-blur-sm [scrollbar-width:none]"
        >
          {PERSONA_MOODS.map((m) => (
            <RadioGroupPrimitive.Item
              key={m}
              value={m}
              className={cn(
                "flex-1 rounded-(--field-radius) px-2 py-1.5 text-xs whitespace-nowrap text-muted-foreground outline-none",
                "transition-colors duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                "data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-xs",
              )}
            >
              {l.moods[m]}
            </RadioGroupPrimitive.Item>
          ))}
        </RadioGroupPrimitive.Root>
      ) : null}
    </div>
  );
}

export interface PersonaCreatorProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: PersonaLook;
  defaultValue?: PersonaLook;
  onValueChange?: (look: PersonaLook) => void;
  /** The live stage. Default true. */
  preview?: boolean;
  mood?: PersonaMood;
  onMoodChange?: (mood: PersonaMood) => void;
  /** A Random button. Default true. */
  random?: boolean;
  labels?: Partial<PersonaCreatorLabels>;
}

function PersonaCreator({
  value,
  defaultValue = DEFAULT_PERSONA_LOOK,
  onValueChange,
  preview = true,
  mood: moodProp,
  onMoodChange,
  random = true,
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
  return (
    <div
      data-slot="persona-creator"
      className={cn("@container/persona min-w-0", className)}
      style={{ "--persona-color": PERSONA_COLOR_VAR[look.color], ...style } as React.CSSProperties}
      {...props}
    >
      <div className={cn("grid min-w-0 gap-5", preview && "@3xl/persona:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        {preview ? (
          <PersonaPreview
            look={look}
            mood={mood}
            onMoodChange={(m) => {
              setOwnMood(m);
              onMoodChange?.(m);
            }}
            labels={labels}
            className="min-h-80 @3xl/persona:sticky @3xl/persona:top-(--persona-sticky-top,1rem) @3xl/persona:self-start"
          />
        ) : null}
        <div className="flex min-w-0 flex-col gap-5">
          <PersonaCreatorGroup
            title={l.design}
            hint={l.designHint}
            action={
              random ? (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => set(randomPersonaLook(Math.random, { design: look.design }))}
                >
                  <Dices />
                  {l.random}
                </Button>
              ) : null
            }
          >
            <PersonaDesignPicker {...pickers} />
          </PersonaCreatorGroup>
          <PersonaCreatorGroup title={l.kind}>
            <PersonaKindPicker {...pickers} />
          </PersonaCreatorGroup>
          <div className="grid gap-5 @xl/persona:grid-cols-2">
            <PersonaCreatorGroup title={l.eyes}>
              <PersonaEyesPicker {...pickers} />
            </PersonaCreatorGroup>
            <PersonaCreatorGroup title={l.accessory}>
              <PersonaAccessoryPicker {...pickers} />
            </PersonaCreatorGroup>
          </div>
          <PersonaCreatorGroup title={l.color} hint={titleCase(look.color)}>
            <PersonaColorPicker {...pickers} />
          </PersonaCreatorGroup>
        </div>
      </div>
    </div>
  );
}

export {
  PersonaAccessoryPicker,
  PersonaColorPicker,
  PersonaCreator,
  PersonaCreatorGroup,
  PersonaDesignPicker,
  PersonaEyesPicker,
  PersonaKindPicker,
  PersonaPreview,
};
