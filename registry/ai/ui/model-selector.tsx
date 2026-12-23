"use client";

/**
 * Model selector — picks the model a conversation runs on. The trigger is a compact pill for a
 * composer's toolbar: the provider's colour dot, the model's name, the effort, a chevron. It opens
 * a searchable list grouped by provider (or `group`): each row has its dot, name, description,
 * and badges (fast, reasoning, vision, context size, your own), the active one a check. A keyboard
 * shortcut opens it (`mod+/` by default); on a phone it is a sheet from the bottom.
 * Props: `models`, `selectedModelId`, `onSelectModel(id | undefined)`, `defaultOption` (label +
 * description, or `false`), `efforts` / `selectedEffort` / `onSelectEffort` (a reasoning-effort
 * row; a model's `efforts` lists the levels it supports), `compact`, `iconOnly`, `shortcut`,
 * `searchable`, `open` / `onOpenChange`, `effect`, `labels`.
 * A model: `id`, `name`, `description`, `provider`, `group`, `tone` (the dot's colour role),
 * `contextTokens`, `fast`, `reasoning`, `vision`, `badges`, `icon`, `efforts`, `disabled`.
 * The effort section follows Maestro's model menu (`apps/web/src/features/session/chat/model-menu.tsx`).
 */
import type * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { Badge } from "@/registry/base/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/registry/base/ui/command";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/registry/base/ui/drawer";
import { Kbd } from "@/registry/base/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { BrainIcon, Check, ChevronDown, EyeIcon, Gauge, Sparkles, ZapIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, useActiveEffect } from "@/registry/core/lib/utils";

/** A colour role for a provider's dot. */
export type ModelTone =
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "destructive"
  | "muted"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";

export interface ModelOption {
  readonly id: string;
  readonly name: string;
  /** Shown muted under the name: what it is good at, the provider's model id, a price… */
  readonly description?: string | undefined;
  readonly contextTokens?: number | null | undefined;
  /** Who serves it ("Anthropic", "Local"…): the heading it sits under when no `group`, and its dot. */
  readonly provider?: string | undefined;
  /** The heading the model sits under; the provider by default. */
  readonly group?: string | undefined;
  /** The dot's colour; derived from the provider otherwise. */
  readonly tone?: ModelTone | undefined;
  /** Replaces the dot (a provider logo). */
  readonly icon?: React.ReactNode;
  readonly fast?: boolean | undefined;
  readonly reasoning?: boolean | undefined;
  readonly vision?: boolean | undefined;
  /** More badges ("New", "Beta"). */
  readonly badges?: readonly string[] | undefined;
  /** The effort ids this model supports; undefined = all. */
  readonly efforts?: readonly string[] | undefined;
  readonly disabled?: boolean | undefined;
}

export interface EffortOption {
  readonly id: string;
  readonly label: string;
  /** Shown muted at the right: a token budget, a key… */
  readonly description?: string | undefined;
}

export interface ModelSelectorLabels {
  readonly trigger: string;
  readonly heading: string;
  readonly available: (count: number) => string;
  readonly active: string;
  readonly effort: string;
  readonly search: string;
  readonly empty: string;
  readonly fast: string;
  readonly reasoning: string;
  readonly vision: string;
  readonly context: (tokens: string) => string;
}

const defaultLabels: ModelSelectorLabels = {
  trigger: "Choose a model",
  heading: "Models",
  available: (n) => `${n} available`,
  active: "Active",
  effort: "Reasoning effort",
  search: "Search models…",
  empty: "No model matches.",
  fast: "Fast",
  reasoning: "Reasoning",
  vision: "Vision",
  context: (tokens) => `${tokens} context`,
};

export interface ModelSelectorProps {
  readonly models?: readonly ModelOption[] | undefined;
  /** Undefined = no choice; the default row is the active one. */
  readonly selectedModelId?: string | undefined;
  /** `undefined` clears the choice (the default row). */
  readonly onSelectModel?: ((modelId: string | undefined) => void) | undefined;
  /** The row that clears the choice; `false` hides it. */
  readonly defaultOption?: { readonly label: string; readonly description?: string } | false | undefined;
  readonly labels?: Partial<ModelSelectorLabels> | undefined;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
  /** A borderless pill for a composer's toolbar. */
  readonly compact?: boolean | undefined;
  /** Only the provider's dot, in a round button. */
  readonly iconOnly?: boolean | undefined;
  /** Reasoning-effort levels; with them the menu gains an effort section. */
  readonly efforts?: readonly EffortOption[] | undefined;
  readonly selectedEffort?: string | undefined;
  readonly onSelectEffort?: ((effortId: string) => void) | undefined;
  /** Opens the list from anywhere: `mod+/` by default (`mod` is ⌘ on a Mac, Ctrl elsewhere); `false` for none. */
  readonly shortcut?: string | false | undefined;
  /** A search field above the list; on by default from six models. */
  readonly searchable?: boolean | undefined;
  readonly open?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  /** The panel's material; defaults to the page's effect. */
  readonly effect?: EffectProp | undefined;
  readonly align?: "start" | "center" | "end" | undefined;
  readonly side?: "top" | "bottom" | undefined;
}

const KNOWN_TONES: Readonly<Record<string, ModelTone>> = {
  anthropic: "chart-1",
  openai: "success",
  google: "info",
  gemini: "info",
  mistral: "warning",
  meta: "chart-2",
  xai: "muted",
  local: "muted",
  hosted: "primary",
};
const TONE_CYCLE: readonly ModelTone[] = ["chart-1", "info", "success", "chart-2", "warning", "chart-4", "primary"];

function toneVar(tone: ModelTone): string {
  return tone === "muted" ? "var(--muted-foreground)" : `var(--${tone})`;
}

/** A model's dot colour: its `tone`, a known provider's, or one picked from the provider's name. */
export function modelTone(model: Pick<ModelOption, "tone" | "provider" | "group"> | undefined): ModelTone {
  if (model?.tone) return model.tone;
  const key = (model?.provider ?? model?.group ?? "").trim().toLowerCase();
  if (key === "") return "primary";
  const known = KNOWN_TONES[key];
  if (known) return known;
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONE_CYCLE[hash % TONE_CYCLE.length] ?? "primary";
}

function formatContext(tokens: number | null | undefined): string | null {
  if (!tokens) return null;
  if (tokens >= 1_000_000) return `${Number((tokens / 1_000_000).toFixed(1))}M`;
  if (tokens >= 1000) return `${Math.round(tokens / 1000)}k`;
  return `${tokens}`;
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "");

// With several selectors on a page, the shortcut opens the one mounted last.
const shortcutOwners: symbol[] = [];

function parseShortcut(shortcut: string) {
  const parts = shortcut.toLowerCase().split("+");
  const key = parts.at(-1) ?? "";
  return {
    key,
    mod: parts.includes("mod"),
    shift: parts.includes("shift"),
    alt: parts.includes("alt"),
    label: [
      parts.includes("mod") ? (IS_MAC ? "⌘" : "Ctrl") : null,
      parts.includes("shift") ? "⇧" : null,
      parts.includes("alt") ? (IS_MAC ? "⌥" : "Alt") : null,
      key.length === 1 ? key.toUpperCase() : key,
    ]
      .filter(Boolean)
      .join(IS_MAC ? "" : "+"),
  };
}

/** The provider's dot, or the model's own icon. */
function ModelMark({ model, className }: { model: ModelOption | undefined; className?: string }) {
  if (model?.icon) {
    return (
      <span aria-hidden className={cn("flex size-4 shrink-0 items-center justify-center [&_svg]:size-4", className)}>
        {model.icon}
      </span>
    );
  }
  const tone = toneVar(modelTone(model));
  return (
    <span
      aria-hidden
      data-slot="model-selector-dot"
      className={cn("relative flex size-4 shrink-0 items-center justify-center", className)}
      style={{ "--tone": tone } as React.CSSProperties}
    >
      <span className="size-2 rounded-full bg-(--tone)" />
    </span>
  );
}

/** What a model can do, as a quiet icon: three coloured pills on every row would drown the names. */
function Capability({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span title={label} className="flex size-4 items-center justify-center [&_svg]:size-3.5">
      {children}
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function ModelSelector({
  models = [],
  selectedModelId,
  onSelectModel,
  defaultOption = { label: "Default model", description: "The one the assistant normally uses" },
  labels,
  disabled = false,
  className,
  compact = false,
  iconOnly = false,
  efforts,
  selectedEffort,
  onSelectEffort,
  shortcut = "mod+/",
  searchable,
  open: openProp,
  onOpenChange,
  effect,
  align = "start",
  side,
}: ModelSelectorProps) {
  const l = { ...defaultLabels, ...labels };
  const fx = useActiveEffect(effect);
  const isMobile = useIsMobile();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );
  // No `?? models[0]` fallback: with no choice the default model runs, which is
  // not necessarily the list's first row — labelling that row "Active" would
  // report a model the turn never used.
  const currentModel = models.find((m) => m.id === selectedModelId);
  const keys = useMemo(() => (shortcut ? parseShortcut(shortcut) : undefined), [shortcut]);

  useEffect(() => {
    if (!keys || disabled) return;
    const owner = Symbol("model-selector");
    shortcutOwners.push(owner);
    const onKey = (event: KeyboardEvent) => {
      if (shortcutOwners.at(-1) !== owner) return;
      const mod = IS_MAC ? event.metaKey : event.ctrlKey;
      // A symbol may need Shift on some layouts (`/` on AZERTY): Shift only counts when asked for.
      const shiftOk = keys.shift ? event.shiftKey : !/^[a-z0-9]$/.test(keys.key) || !event.shiftKey;
      if (mod !== keys.mod || !shiftOk || event.altKey !== keys.alt) return;
      if (event.key.toLowerCase() !== keys.key) return;
      event.preventDefault();
      setOpen(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      shortcutOwners.splice(shortcutOwners.indexOf(owner), 1);
    };
  }, [keys, disabled, open, setOpen]);

  if (models.length === 0) {
    return null;
  }

  const currentName = currentModel?.name ?? (defaultOption ? defaultOption.label : l.trigger);
  const currentEffort = efforts?.find((e) => e.id === selectedEffort);
  const supportsEffort = (id: string) => !currentModel?.efforts || currentModel.efforts.includes(id);
  const groups: { title: string | undefined; models: ModelOption[] }[] = [];
  for (const model of models) {
    const title = model.group ?? model.provider;
    const last = groups.at(-1);
    if (last && last.title === title) last.models.push(model);
    else groups.push({ title, models: [model] });
  }
  const showSearch = searchable ?? models.length > 5;
  const title = currentEffort ? `${currentName} · ${currentEffort.label}` : currentName;

  const pick = (id: string | undefined) => {
    onSelectModel?.(id);
    setOpen(false);
  };

  const trigger = iconOnly ? (
    <button
      type="button"
      disabled={disabled}
      data-slot="model-selector-trigger"
      className={cn(
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--prompt-control-radius,var(--button-radius))] text-muted-foreground outline-none press hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground pointer-coarse:size-10",
        className,
      )}
      title={keys ? `${title} (${keys.label})` : title}
      aria-label={`${l.trigger}: ${title}`}
    >
      {currentModel ? <ModelMark model={currentModel} /> : <Sparkles className="size-4" />}
    </button>
  ) : (
    <button
      type="button"
      disabled={disabled}
      data-slot="model-selector-trigger"
      className={cn(
        "group/model inline-flex h-8 min-w-0 max-w-full shrink cursor-pointer items-center gap-1.5 rounded-[var(--prompt-control-radius,var(--button-radius))] border border-transparent pr-1.5 pl-1.5 text-[0.8125rem] text-foreground outline-none press [font-weight:var(--button-weight)]",
        "hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground pointer-coarse:h-10",
        !compact &&
          "border-input bg-control-outline pr-2 pl-2 shadow-(--button-shadow) hover:border-line-strong hover:bg-control-outline-hover",
        className,
      )}
      title={keys ? `${l.trigger} (${keys.label})` : l.trigger}
      aria-label={`${l.trigger}: ${title}`}
    >
      {currentModel ? (
        <ModelMark model={currentModel} />
      ) : (
        <Sparkles className="size-3.5 shrink-0 text-muted-foreground" />
      )}
      {/* In a narrow composer the dot says enough. */}
      <span className="min-w-0 truncate @max-[22rem]/prompt:sr-only">{currentName}</span>
      {currentEffort ? (
        <span
          data-slot="model-selector-effort"
          className="hidden shrink-0 items-center gap-1 font-normal text-muted-foreground @[22rem]:flex sm:flex"
        >
          <span aria-hidden>·</span>
          {currentEffort.label}
        </span>
      ) : null}
      <ChevronDown className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-base ease-enter group-data-[state=open]/model:rotate-180" />
    </button>
  );

  const panel = (
    <Command
      loop
      data-slot="model-selector-content"
      // The pane may be shorter than its content: only the list gives way.
      className="h-auto min-h-0 flex-1 rounded-none bg-transparent"
      defaultValue={currentModel?.id ?? (defaultOption ? "__default" : undefined)}
    >
      {showSearch ? (
        <CommandInput placeholder={l.search} className="text-base sm:text-sm" />
      ) : isMobile ? null : (
        <div className="flex shrink-0 items-center justify-between px-3 pt-3 pb-1 text-muted-foreground text-xs">
          <span className="font-medium text-foreground">{l.heading}</span>
          <span>{l.available(models.length)}</span>
        </div>
      )}
      <CommandList className="max-h-[min(22rem,55dvh)] min-h-0 p-1">
        <CommandEmpty>{l.empty}</CommandEmpty>
        {defaultOption ? (
          <>
            <CommandGroup className="p-0">
              <CommandItem
                value="__default"
                keywords={[defaultOption.label]}
                onSelect={() => pick(undefined)}
                data-active={currentModel === undefined || undefined}
                className="items-start gap-2.5 py-2 pointer-coarse:min-h-12"
              >
                <Sparkles className="mt-0.5" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{defaultOption.label}</span>
                  {defaultOption.description ? (
                    <span className="truncate text-muted-foreground text-xs">{defaultOption.description}</span>
                  ) : null}
                </span>
                <Check aria-hidden className={cn("mt-0.5 text-primary", currentModel !== undefined && "invisible")} />
              </CommandItem>
            </CommandGroup>
            <CommandSeparator className="-mx-1 my-1" />
          </>
        ) : null}
        {groups.map((group, index) => (
          <CommandGroup
            key={`${group.title ?? "models"}-${index}`}
            heading={group.title}
            data-slot="model-selector-group"
            className="p-0 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1"
          >
            {group.models.map((model) => {
              const isSelected = model.id === currentModel?.id;
              const context = formatContext(model.contextTokens);
              return (
                <CommandItem
                  key={model.id}
                  value={model.id}
                  keywords={[model.name, model.description ?? "", model.provider ?? "", model.group ?? ""]}
                  data-slot="model-selector-item"
                  data-active={isSelected || undefined}
                  disabled={model.disabled}
                  onSelect={() => pick(model.id)}
                  className="items-start gap-2.5 py-2 pointer-coarse:min-h-12"
                >
                  <ModelMark model={model} className="mt-0.5" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium">{model.name}</span>
                      {model.badges?.map((badge) => (
                        <Badge key={badge} variant="secondary" size="sm">
                          {badge}
                        </Badge>
                      ))}
                    </span>
                    {model.description || context ? (
                      <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
                        {model.description ? <span className="truncate">{model.description}</span> : null}
                        {model.description && context ? <span aria-hidden>·</span> : null}
                        {context ? <span className="shrink-0 tabular-nums">{l.context(context)}</span> : null}
                      </span>
                    ) : null}
                  </span>
                  {model.fast || model.reasoning || model.vision ? (
                    <span className="mt-0.5 flex shrink-0 items-center gap-0.5 text-muted-foreground">
                      {model.fast ? (
                        <Capability label={l.fast}>
                          <ZapIcon />
                        </Capability>
                      ) : null}
                      {model.reasoning ? (
                        <Capability label={l.reasoning}>
                          <BrainIcon />
                        </Capability>
                      ) : null}
                      {model.vision ? (
                        <Capability label={l.vision}>
                          <EyeIcon />
                        </Capability>
                      ) : null}
                    </span>
                  ) : null}
                  {/* Its place is kept, so the icons of every row stand in one column. */}
                  <Check
                    aria-label={isSelected ? l.active : undefined}
                    aria-hidden={!isSelected}
                    className={cn("mt-0.5 text-primary", !isSelected && "invisible")}
                  />
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
      {efforts && efforts.length > 0 ? (
        <div data-slot="model-selector-efforts" className="shrink-0 border-line border-t p-3 pt-2.5">
          <div className="mb-2 flex items-center gap-1.5 text-muted-foreground text-xs">
            <Gauge className="size-3.5" />
            {l.effort}
          </div>
          <SegmentedControl
            stretch
            label={l.effort}
            value={selectedEffort ?? ""}
            onValueChange={(id) => onSelectEffort?.(id)}
            options={efforts.map((effort) => ({
              value: effort.id,
              label: effort.label,
              ...(effort.description ? { title: effort.description } : {}),
              disabled: !supportsEffort(effort.id),
            }))}
          />
        </div>
      ) : null}
      {keys && !isMobile ? (
        <div className="flex h-9 shrink-0 items-center justify-between border-line border-t px-3 text-muted-foreground text-xs">
          <span>{l.trigger}</span>
          <Kbd>{keys.label}</Kbd>
        </div>
      ) : null}
    </Command>
  );

  if (isMobile) {
    return (
      <>
        <span className="contents" onClickCapture={() => !disabled && setOpen(true)}>
          {trigger}
        </span>
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent data-slot="model-selector-sheet" className={cn(fx === "glass" && effectClass("glass"))}>
            <DrawerHeader className="pb-1 text-left">
              <DrawerTitle>{l.heading}</DrawerTitle>
              <DrawerDescription>{l.available(models.length)}</DrawerDescription>
            </DrawerHeader>
            <div className="flex min-h-0 flex-col overflow-hidden pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              {panel}
            </div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        sideOffset={8}
        collisionPadding={8}
        className={cn(
          "flex w-80 max-w-[calc(100vw-1rem)] flex-col overflow-hidden p-0",
          fx === "glass" && effectClass("glass"),
        )}
      >
        {panel}
      </PopoverContent>
    </Popover>
  );
}
