/**
 * The editor's pickers, each usable on its own with `value` / `onValueChange`:
 * AgentLookPicker (the mascot designer), AgentToolsPicker (an allow-list of
 * chips by group), AgentPermissionPicker (mode cards), AgentEffortPicker; and
 * AgentEditorBlock, the titled panel the sections are made of. Adapted from
 * Maestro (`features/agents/parts.tsx`: Pill, ModeCard, Banner;
 * `agent-tabs.tsx`: Block; `features/agents-design/designer.tsx`), Leo's own code.
 */
import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import {
  AgentMascot,
  BOT_PART_NAMES,
  BOT_PARTS,
  type BotLook,
  DEFAULT_BOT_LOOK,
  randomBotLook,
  ACCENT_PRESETS,
} from "@/registry/agents/ui/agent-mascot/agent-mascot";
import { Button } from "@/registry/base/ui/button";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { Dices, RotateCcw, ShieldAlert } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

import { DEFAULT_AGENT_EDITOR_LABELS } from "./context";
import {
  AGENT_EFFORTS,
  AGENT_PERMISSION_MODES,
  type AgentEffort,
  type AgentPermissionMode,
  type AgentToolOption,
} from "./types";

const L = DEFAULT_AGENT_EDITOR_LABELS;

/** A titled panel: heading, a hint, then the fields. */
function AgentEditorBlock({
  title,
  hint,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & { title: React.ReactNode; hint?: React.ReactNode }) {
  const id = React.useId();
  return (
    <section
      data-slot="agent-editor-block"
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-(--card-radius) border border-line bg-card p-4 text-card-foreground",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-0.5">
        <h3 id={id} className="m-0 text-sm font-medium">
          {title}
        </h3>
        {hint ? <p className="m-0 text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export interface AgentLookPickerProps {
  value: BotLook | undefined;
  onValueChange: (look: BotLook) => void;
  /** Accessible name of the preview mascot. */
  name?: string;
  labels?: Partial<Pick<typeof L, "randomLook" | "classicLook">> & { lookParts?: Partial<typeof L.lookParts> };
  className?: string;
}

/** The mascot designer: a live preview, "Random", "Classic" and one select per part. */
function AgentLookPicker({ value, onValueChange, name, labels, className }: AgentLookPickerProps) {
  const look = value ?? DEFAULT_BOT_LOOK;
  const parts = { ...L.lookParts, ...labels?.lookParts };
  const id = React.useId();
  const set = (part: string, next: string) => onValueChange({ ...look, [part]: next } as BotLook);
  return (
    <div data-slot="agent-look-picker" className={cn("@container/look", className)}>
      <div className="flex flex-col gap-4 @md/look:flex-row @md/look:items-start">
        <div className="flex shrink-0 flex-col items-center gap-2">
          <div className="grid size-36 place-items-center rounded-(--card-radius) border border-line bg-muted">
            <AgentMascot look={look} mood="idle" size={64} {...(name ? { label: name } : {})} />
          </div>
          <div className="flex gap-1">
            <Button type="button" size="xs" variant="outline" onClick={() => onValueChange(randomBotLook())}>
              <Dices /> {labels?.randomLook ?? L.randomLook}
            </Button>
            <Button type="button" size="xs" variant="ghost" onClick={() => onValueChange(DEFAULT_BOT_LOOK)}>
              <RotateCcw /> {labels?.classicLook ?? L.classicLook}
            </Button>
          </div>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-3 gap-y-2 *:[&_[data-slot=native-select-wrapper]]:w-full">
          {(["color", ...BOT_PART_NAMES] as const).map((part) => {
            const choices: readonly string[] = part === "color" ? ["accent", ...ACCENT_PRESETS] : BOT_PARTS[part];
            return (
              <label key={part} htmlFor={`${id}-${part}`} className="flex min-w-0 flex-col gap-1 text-xs">
                <span className="text-muted-foreground">{parts[part]}</span>
                <NativeSelect
                  id={`${id}-${part}`}
                  size="sm"
                  className="w-full"
                  value={look[part]}
                  onChange={(event) => set(part, event.target.value)}
                >
                  {choices.map((choice) => (
                    <NativeSelectOption key={choice} value={choice}>
                      {titleCase(choice)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
            );
          })}
        </div>
      </div>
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
    <RadioGroupPrimitive.Root
      data-slot="agent-permission-picker"
      aria-label={labels?.permissions ?? L.permissions}
      value={value}
      onValueChange={(next) => onValueChange(next as AgentPermissionMode)}
      className={cn("grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2", className)}
    >
      {modes.map((mode) => {
        const danger = mode === "bypassPermissions";
        return (
          <RadioGroupPrimitive.Item
            key={mode}
            value={mode}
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
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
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

export { AgentEditorBlock, AgentLookPicker, AgentToolsPicker, AgentPermissionPicker, AgentEffortPicker };
