/**
 * The editor's pickers, each usable on its own with `value` / `onValueChange`:
 * AgentLookPicker (the parts inventory: a grid of rendered thumbnails per part,
 * with Random), AgentRenderPicker (the paint styles, each a real frozen
 * mascot), AgentColorSwatches, AgentToolsPicker (an allow-list of chips by
 * group), AgentPermissionPicker (mode cards), AgentEffortPicker; AgentStage
 * (the mascot on its floor, with a row that plays each mood and the matching
 * `ActionLoader`); and AgentEditorBlock, the titled panel the sections are
 * made of. Adapted from Maestro (`features/agents/parts.tsx`, `agent-tabs.tsx`,
 * `features/agents-design/designer.tsx`), Leo's own code.
 *
 * UI SDK twin of `parts.tsx` (docs/primitives.md): only AgentPermissionPicker changes, on UI SDK's
 * radio group, with Radix's `data-state` on the mode cards.
 */
import { Radio, RadioGroup as RadioGroupPrimitive } from "@ui-sdk/react/radio";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { AGENT_COLOR_OF_LOOK, agentColorOf } from "@/registry/agents/ui/agent-avatar";
import {
  ACCENT_PRESETS,
  AgentMascot,
  BOT_PART_NAMES,
  BOT_PARTS,
  BOT_RENDERS,
  type BotColor,
  type BotLook,
  type BotPartName,
  type BotRender,
  DEFAULT_BOT_LOOK,
  randomBotLook,
} from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Persona, type PersonaLook, personaColorOf } from "@/registry/agents/ui/persona/persona";
import { ActionLoader, type LoaderAction } from "@/registry/ai/ui/action-loader";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import {
  Bell,
  Brain,
  Coffee,
  Dices,
  Keyboard,
  Moon,
  PartyPopper,
  RotateCcw,
  ShieldAlert,
  TriangleAlert,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn } from "@/registry/core/lib/utils";

import { DEFAULT_AGENT_EDITOR_LABELS } from "./context";
import {
  AGENT_EFFORTS,
  AGENT_PERMISSION_MODES,
  AGENT_STAGE_MOODS,
  type AgentEffort,
  type AgentPermissionMode,
  type AgentStageMood,
  type AgentToolOption,
} from "./types";

const L = DEFAULT_AGENT_EDITOR_LABELS;

/** A titled panel: heading, a hint, an optional action on the right, then the fields. */
function AgentEditorBlock({
  title,
  hint,
  action,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <section
      data-slot="agent-editor-block"
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-(--card-radius) border border-line bg-card surface-card p-4 text-card-foreground @lg/editor:p-5",
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={id} className="m-0 text-sm font-semibold tracking-tight">
            {title}
          </h3>
          {hint ? <p className="m-0 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-1">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** A square tile with a frozen mascot or a swatch, a caption, and a selected state. */
function Tile({
  selected,
  caption,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { selected: boolean; caption: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      data-slot="agent-editor-tile"
      className={cn(
        "group/tile flex min-w-0 flex-col items-center gap-1.5 rounded-(--field-radius) p-1.5 text-center outline-none",
        "transition-colors duration-fast ease-standard focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "relative grid aspect-square w-full place-items-center overflow-hidden rounded-[calc(var(--field-radius)-0.125rem)] border border-line-subtle",
          "transition-[border-color,box-shadow,transform] duration-base ease-enter group-hover/tile:-translate-y-px group-hover/tile:border-line-strong",
          selected &&
            "border-[color-mix(in_oklab,var(--agent-color)_70%,transparent)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--agent-color)_18%,transparent)] group-hover/tile:border-[color-mix(in_oklab,var(--agent-color)_70%,transparent)]",
        )}
        style={{
          background: selected
            ? "radial-gradient(circle at 50% 30%, color-mix(in oklab, var(--agent-color) 20%, var(--card)), color-mix(in oklab, var(--agent-color) 6%, var(--muted)))"
            : "color-mix(in oklab, var(--muted) 60%, var(--card))",
        }}
      >
        {children}
      </span>
      <span
        className={cn(
          "w-full truncate text-2xs leading-none text-muted-foreground",
          selected && "font-medium text-foreground",
        )}
      >
        {caption}
      </span>
    </button>
  );
}

/** Parts whose thumbnail needs the whole bot, not the head. */
const STAGE_PARTS: ReadonlySet<BotPartName> = new Set(["body", "neck", "trait"]);

export interface AgentColorSwatchesProps {
  value: BotColor;
  onValueChange: (color: BotColor) => void;
  /** Accessible name of the group. */
  label?: string;
  size?: "sm" | "default";
  className?: string;
}

/** The look's colours as round swatches: the theme's accent first, then the nine presets. */
function AgentColorSwatches({ value, onValueChange, label, size = "default", className }: AgentColorSwatchesProps) {
  const colors: readonly BotColor[] = ["accent", ...ACCENT_PRESETS];
  return (
    <div
      role="radiogroup"
      aria-label={label ?? L.palette}
      data-slot="agent-color-swatches"
      className={cn("flex flex-wrap items-center", size === "default" && "gap-0.5", className)}
    >
      {colors.map((color) => {
        const selected = value === color;
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={titleCase(color)}
            title={titleCase(color)}
            onClick={() => onValueChange(color)}
            className={cn(
              "group/swatch grid shrink-0 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              size === "sm" ? "size-6" : "size-8",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "rounded-full outline-2 outline-offset-2 outline-transparent transition-transform duration-fast ease-enter group-hover/swatch:scale-110",
                size === "sm" ? "size-4" : "size-6",
                selected && "outline-foreground",
              )}
              style={{
                background: AGENT_COLOR_OF_LOOK[color],
                boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--foreground) 14%, transparent)",
              }}
            />
          </button>
        );
      })}
    </div>
  );
}

export interface AgentLookPickerProps {
  value: BotLook | undefined;
  onValueChange: (look: BotLook) => void;
  /** Accessible name of the thumbnails' mascot. */
  name?: string;
  /** Paint style of the thumbnails. */
  render?: BotRender;
  labels?: Partial<Pick<typeof L, "randomLook" | "classicLook" | "parts">> & {
    lookParts?: Partial<typeof L.lookParts>;
  };
  className?: string;
}

/**
 * The parts inventory: one tab per part (colour, head, eyes…), each a grid of thumbnails that
 * show the bot wearing that choice, plus Random and Classic.
 */
function AgentLookPicker({ value, onValueChange, name, render, labels, className }: AgentLookPickerProps) {
  const look = value ?? DEFAULT_BOT_LOOK;
  const preset = useMotionPreset();
  const parts = { ...L.lookParts, ...labels?.lookParts };
  const [part, setPart] = React.useState<BotPartName | "color">("head");
  const tabs = ["color", ...BOT_PART_NAMES] as const;
  const id = React.useId();
  const set = (key: string, next: string) => onValueChange({ ...look, [key]: next } as BotLook);
  return (
    <div
      data-slot="agent-look-picker"
      className={cn("flex min-w-0 flex-col gap-3", className)}
      style={{ "--agent-color": agentColorOf(look) } as React.CSSProperties}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {parts[part]} · <span className="text-foreground capitalize">{look[part]}</span>
        </span>
        <Button type="button" size="xs" variant="outline" onClick={() => onValueChange(randomBotLook())}>
          <Dices /> {labels?.randomLook ?? L.randomLook}
        </Button>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          aria-label={labels?.classicLook ?? L.classicLook}
          title={labels?.classicLook ?? L.classicLook}
          onClick={() => onValueChange(DEFAULT_BOT_LOOK)}
        >
          <RotateCcw />
        </Button>
      </div>
      <div className="min-w-0 border-b border-line-subtle">
        <div
          role="tablist"
          aria-label={labels?.parts ?? L.parts}
          className="-mx-1 flex min-w-0 gap-0.5 overflow-x-auto ps-1 pe-8 pb-2 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]"
        >
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`${id}-${t}`}
              aria-selected={part === t}
              aria-controls={`${id}-panel`}
              onClick={() => setPart(t)}
              className={cn(
                "relative shrink-0 rounded-full px-2.5 py-1 text-xs whitespace-nowrap text-muted-foreground outline-none",
                "transition-colors duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                part === t && "text-foreground",
              )}
            >
              {part === t ? (
                <motion.span
                  layoutId={`${id}-pill`}
                  className="absolute inset-0 rounded-full bg-accent"
                  transition={preset.spring.snappy}
                />
              ) : null}
              <span className="relative">{parts[t]}</span>
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={part}
          id={`${id}-panel`}
          role="radiogroup"
          aria-labelledby={`${id}-${part}`}
          variants={preset.variants.exit}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1"
        >
          {part === "color"
            ? (["accent", ...ACCENT_PRESETS] as const).map((color) => (
                <Tile
                  key={color}
                  selected={look.color === color}
                  caption={titleCase(color)}
                  onClick={() => set("color", color)}
                >
                  <span
                    className="size-7 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent)]"
                    style={{ background: AGENT_COLOR_OF_LOOK[color] }}
                  />
                </Tile>
              ))
            : (BOT_PARTS[part] as readonly string[]).map((choice, i) => {
                const stage = STAGE_PARTS.has(part);
                return (
                  <Tile
                    key={choice}
                    selected={look[part] === choice}
                    caption={titleCase(choice)}
                    onClick={() => set(part, choice)}
                  >
                    <AgentMascot
                      look={{ ...look, [part]: choice } as BotLook}
                      mood="idle"
                      framing={stage ? "stage" : "head"}
                      size={stage ? 20 : 36}
                      frozen
                      seed={i}
                      {...(render ? { render } : {})}
                      {...(name && look[part] === choice ? { label: name } : {})}
                    />
                  </Tile>
                );
              })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export interface AgentRenderPickerProps {
  value: BotRender | undefined;
  onValueChange: (render: BotRender) => void;
  look?: BotLook;
  labels?: Partial<typeof L.renders> & { renderStyle?: string };
  className?: string;
}

/** The paint styles, each a tile with the real mascot drawn in it, frozen. */
function AgentRenderPicker({
  value,
  onValueChange,
  look = DEFAULT_BOT_LOOK,
  labels,
  className,
}: AgentRenderPickerProps) {
  const words = { ...L.renders, ...labels };
  const current = value ?? "dots";
  return (
    <div
      role="radiogroup"
      aria-label={labels?.renderStyle ?? L.renderStyle}
      data-slot="agent-render-picker"
      className={cn("grid grid-cols-3 gap-1 @lg/section:grid-cols-6", className)}
      style={{ "--agent-color": agentColorOf(look) } as React.CSSProperties}
    >
      {BOT_RENDERS.map((render, i) => (
        <Tile key={render} selected={current === render} caption={words[render]} onClick={() => onValueChange(render)}>
          <AgentMascot look={look} mood="idle" framing="head" size={40} frozen seed={i} render={render} />
        </Tile>
      ))}
    </div>
  );
}

/** The mascot's mood, its work mode, and the loader action for each stage mood. */
const STAGE: Record<
  AgentStageMood,
  {
    mood: "idle" | "working" | "attention" | "celebrating" | "error" | "sleeping";
    work?: "thinking" | "typing";
    action?: LoaderAction;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  idle: { mood: "idle", icon: Coffee },
  thinking: { mood: "working", work: "thinking", action: "think", icon: Brain },
  typing: { mood: "working", work: "typing", action: "write", icon: Keyboard },
  attention: { mood: "attention", action: "tool", icon: Bell },
  celebrating: { mood: "celebrating", action: "success", icon: PartyPopper },
  error: { mood: "error", action: "error", icon: TriangleAlert },
  sleeping: { mood: "sleeping", icon: Moon },
};

export interface AgentStageProps extends Omit<React.ComponentProps<"div">, "children"> {
  look?: BotLook;
  /** Drawn instead of the mascot, in its own design. */
  persona?: PersonaLook;
  render?: BotRender;
  /** The mood being played. */
  mood: AgentStageMood;
  onMoodChange?: (mood: AgentStageMood) => void;
  /** Accessible name of the mascot. */
  name?: string;
  labels?: Partial<Pick<typeof L, "stage">> & {
    moods?: Partial<typeof L.moods>;
    moodActivity?: Partial<typeof L.moodActivity>;
  };
  /** Head height of the mascot, px. */
  size?: number;
  /** Shows the row of mood buttons. Default true. */
  controls?: boolean;
}

/** The mascot in full on a lit floor, the loader of its mood under it, and a row to play each mood. */
function AgentStage({
  look = DEFAULT_BOT_LOOK,
  persona,
  render,
  mood,
  onMoodChange,
  name,
  labels,
  size = 96,
  controls = true,
  className,
  style,
  ...props
}: AgentStageProps) {
  const preset = useMotionPreset();
  const pill = React.useId();
  const moods = { ...L.moods, ...labels?.moods };
  const activity = { ...L.moodActivity, ...labels?.moodActivity };
  const play = STAGE[mood];
  return (
    <div
      data-slot="agent-stage"
      data-mood={mood}
      className={cn(
        "@container/stage relative flex min-w-0 flex-col overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
      style={
        {
          "--agent-color": persona ? personaColorOf(persona) : agentColorOf(look),
          background:
            "radial-gradient(70% 85% at 50% 18%, color-mix(in oklab, var(--agent-color) 15%, var(--card)), color-mix(in oklab, var(--agent-color) 4%, var(--muted)) 78%)",
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      <div className="relative grid min-h-60 place-items-center px-4 pt-8 pb-14">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
          style={{
            background:
              "linear-gradient(180deg, transparent, color-mix(in oklab, var(--agent-color) 7%, transparent)), repeating-linear-gradient(90deg, color-mix(in oklab, var(--foreground) 5%, transparent) 0 1px, transparent 1px 28px)",
            maskImage: "linear-gradient(180deg, transparent, black 60%)",
            WebkitMaskImage: "linear-gradient(180deg, transparent, black 60%)",
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-11 left-1/2 h-5 w-56 -translate-x-1/2 rounded-[50%] blur-lg"
          style={{ background: "color-mix(in oklab, var(--agent-color) 30%, transparent)" }}
        />
        {persona ? (
          <Persona
            look={persona}
            mood={play.mood}
            {...(play.work ? { work: play.work } : {})}
            size={Math.round(size * 2.1)}
            {...(name ? { label: name } : {})}
            className="relative -mb-4"
          />
        ) : (
          <AgentMascot
            look={look}
            mood={play.mood}
            {...(play.work ? { work: play.work } : {})}
            framing="stage"
            size={size}
            background
            {...(render ? { render } : {})}
            {...(name ? { label: name } : {})}
            className="relative"
          />
        )}
        <div className="absolute inset-x-0 bottom-4 flex justify-center px-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mood}
              variants={preset.variants.exit}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex h-7 max-w-full items-center rounded-full border border-line-subtle bg-card/80 surface-card px-3 text-xs shadow-xs backdrop-blur-sm"
            >
              {play.action ? (
                <ActionLoader action={play.action} size="sm" label={activity[mood]} />
              ) : (
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <play.icon className="size-3.5" />
                  {activity[mood]}
                </span>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {controls ? (
        <div
          role="radiogroup"
          aria-label={labels?.stage ?? L.stage}
          className="flex gap-1 overflow-x-auto border-t border-line-subtle bg-card/60 surface-card p-1.5 backdrop-blur-sm [scrollbar-width:none]"
        >
          {AGENT_STAGE_MOODS.map((m) => {
            const Icon = STAGE[m].icon;
            const on = m === mood;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={moods[m]}
                title={moods[m]}
                onClick={() => onMoodChange?.(m)}
                className={cn(
                  "relative inline-flex min-w-8 flex-1 items-center justify-center gap-1.5 rounded-(--field-radius) px-1.5 py-1.5 text-xs whitespace-nowrap text-muted-foreground outline-none",
                  "transition-colors duration-fast hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  on && "text-foreground",
                )}
              >
                {on ? (
                  <motion.span
                    layoutId={pill}
                    className="absolute inset-0 rounded-(--field-radius) border border-line bg-background shadow-xs"
                    transition={preset.spring.snappy}
                  />
                ) : null}
                <Icon className="relative size-3.5 shrink-0" />
                <span className="relative hidden @lg/stage:inline">{moods[m]}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export interface AgentToolsPickerProps {
  value: readonly string[];
  onValueChange: (tools: string[]) => void;
  options: readonly AgentToolOption[];
  labels?: Partial<Pick<typeof L, "tools" | "allTools" | "noTools" | "toolsCount" | "risky" | "emptyList">>;
  className?: string;
}

/** An allow-list: chips grouped by `group`, with All / None and a count. */
function AgentToolsPicker({ value, onValueChange, options, labels, className }: AgentToolsPickerProps) {
  const l = { ...L, ...labels };
  const chosen = new Set(value);
  const groups = new Map<string, AgentToolOption[]>();
  for (const option of options) groups.set(option.group ?? "", [...(groups.get(option.group ?? "") ?? []), option]);
  const toggle = (tool: string) => onValueChange(chosen.has(tool) ? value.filter((v) => v !== tool) : [...value, tool]);
  if (options.length === 0) return <p className={cn("m-0 text-sm text-muted-foreground", className)}>{l.emptyList}</p>;
  return (
    <div data-slot="agent-tools-picker" className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {l.toolsCount(options.filter((o) => chosen.has(o.value)).length, options.length)}
        </span>
        <span className="ms-auto flex gap-1">
          <Button type="button" size="xs" variant="ghost" onClick={() => onValueChange(options.map((o) => o.value))}>
            {l.allTools}
          </Button>
          <Button type="button" size="xs" variant="ghost" onClick={() => onValueChange([])}>
            {l.noTools}
          </Button>
        </span>
      </div>
      {[...groups].map(([group, tools]) => (
        <div key={group || "_"} role="group" aria-label={group || l.tools} className="flex flex-col gap-1.5">
          {group ? <span className="text-xs font-medium text-muted-foreground">{group}</span> : null}
          <div className="flex flex-wrap gap-1.5">
            {tools.map((tool) => (
              <ToggleChip
                key={tool.value}
                pressed={chosen.has(tool.value)}
                tone={tool.risky ? "warning" : "accent"}
                title={tool.description ?? (tool.risky ? l.risky : undefined)}
                icon={tool.risky ? <ShieldAlert aria-label={l.risky} /> : undefined}
                className="font-mono"
                onClick={() => toggle(tool.value)}
              >
                {tool.label}
              </ToggleChip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface AgentPermissionPickerProps {
  value: AgentPermissionMode;
  onValueChange: (mode: AgentPermissionMode) => void;
  modes?: readonly AgentPermissionMode[];
  labels?: Partial<typeof L.modes> & { permissions?: string };
  className?: string;
}

/** Radix's `data-state` from the library's `checked` state. */
const checkedState = (state: { checked: boolean }) => ({ "data-state": state.checked ? "checked" : "unchecked" });

/** The approval modes as radio cards: a ring, a title, one line. The last one is the dangerous one. */
function AgentPermissionPicker({
  value,
  onValueChange,
  modes = AGENT_PERMISSION_MODES,
  labels,
  className,
}: AgentPermissionPickerProps) {
  const words = { ...L.modes, ...labels };
  return (
    <RadioGroupPrimitive
      render={renderPart("div", {}, () => ({ "data-slot": "agent-permission-picker" }))}
      aria-label={labels?.permissions ?? L.permissions}
      value={value}
      onValueChange={(next) => next && onValueChange(next as AgentPermissionMode)}
      className={cn("grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2", className)}
    >
      {modes.map((mode) => {
        const danger = mode === "bypassPermissions";
        return (
          <Radio
            key={mode}
            value={mode}
            render={renderPart("button", {}, (state: { checked: boolean }) => ({
              ...checkedState(state),
              "data-slot": undefined,
            }))}
            data-danger={danger || undefined}
            className={cn(
              "group/mode flex items-start gap-2.5 rounded-(--field-radius) border border-line bg-transparent p-3 text-start outline-none",
              "transition-colors duration-fast ease-standard hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50",
              "data-[state=checked]:border-primary data-[state=checked]:bg-primary/8",
              "data-danger:data-[state=checked]:border-destructive data-danger:data-[state=checked]:bg-destructive/8",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 size-3.5 shrink-0 rounded-full border border-line-strong transition-[border-width]",
                "group-data-[state=checked]/mode:border-4 group-data-[state=checked]/mode:border-primary",
                danger && "group-data-[state=checked]/mode:border-destructive",
              )}
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={cn("text-sm font-medium", danger && "group-data-[state=checked]/mode:text-destructive")}>
                {words[mode].title}
              </span>
              <span className="text-xs text-muted-foreground">{words[mode].detail}</span>
            </span>
          </Radio>
        );
      })}
    </RadioGroupPrimitive>
  );
}

export interface AgentEffortPickerProps {
  value: AgentEffort;
  onValueChange: (effort: AgentEffort) => void;
  efforts?: readonly AgentEffort[];
  labels?: Partial<typeof L.efforts> & { effort?: string };
  className?: string;
}

function AgentEffortPicker({
  value,
  onValueChange,
  efforts = AGENT_EFFORTS,
  labels,
  className,
}: AgentEffortPickerProps) {
  const words = { ...L.efforts, ...labels };
  return (
    <SegmentedControl
      label={labels?.effort ?? L.effort}
      value={value}
      onValueChange={onValueChange}
      options={efforts.map((effort) => ({ value: effort, label: words[effort] }))}
      {...(className ? { className } : {})}
    />
  );
}

export {
  AgentColorSwatches,
  AgentEditorBlock,
  AgentEffortPicker,
  AgentLookPicker,
  AgentPermissionPicker,
  AgentRenderPicker,
  AgentStage,
  AgentToolsPicker,
};
