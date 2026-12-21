/**
 * Parameter panel — numeric parameters declared as data, rendered as a dense
 * list of sliders with a typed field: modified values are marked and reset one
 * by one or all at once, and named presets are listed, applied and saved.
 * Values are controlled; `onChange` fires live while dragging or typing
 * arrows, `onCommit` once the gesture ends (slider released, field confirmed).
 *
 * Props: `parameters` (`{ key, label, unit?, min, max, step?, default,
 * description?, group? }[]`), `values`, `onChange(values, key)`,
 * `onCommit(values, key)`, `presets` (`{ id?, name, values }[]`),
 * `onApplyPreset`, `onSavePreset(name, values)`, `title`, `disabled`.
 * Parts: ParameterPanel, ParameterPanelHeader, ParameterPanelTitle,
 * ParameterPanelPresets, ParameterPanelReset, ParameterPanelGroups,
 * ParameterGroup, ParameterField; helpers `parameterDefaults`, `isModified`.
 */
"use client";

import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Slider } from "@/registry/base/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Bookmark, Check, ChevronDown, Info, RotateCcw } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface ParameterDef {
  key: string;
  label: string;
  /** Shown after the value: `mm`, `°`, `%`. */
  unit?: string;
  min: number;
  max: number;
  /** Default: a hundredth of the range, rounded to a power of ten. */
  step?: number;
  default: number;
  /** Behind the info button. */
  description?: string;
  /** Parameters of a group are listed together under its name, groups in order of first appearance. */
  group?: string;
}

export type ParameterValues = Record<string, number>;

export interface ParameterPreset {
  id?: string;
  name: string;
  /** May set only some parameters; the others take their default. */
  values: ParameterValues;
}

/** Every parameter at its default. */
export function parameterDefaults(parameters: readonly ParameterDef[]): ParameterValues {
  return Object.fromEntries(parameters.map((p) => [p.key, p.default]));
}

function stepOf(p: ParameterDef): number {
  if (p.step && p.step > 0) return p.step;
  return 10 ** Math.floor(Math.log10(Math.max((p.max - p.min) / 100, 1e-6)));
}

function decimalsOf(step: number): number {
  const s = String(step);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return s.includes(".") ? (s.split(".")[1]?.length ?? 0) : 0;
}

function snap(p: ParameterDef, value: number): number {
  const step = stepOf(p);
  const clamped = Math.min(p.max, Math.max(p.min, value));
  const snapped = p.min + Math.round((clamped - p.min) / step) * step;
  return Number(Math.min(p.max, snapped).toFixed(decimalsOf(step)));
}

/** Differs from its default (by more than a thousandth of a step). */
export function isModified(p: ParameterDef, value: number | undefined): boolean {
  return value !== undefined && Math.abs(value - p.default) > stepOf(p) / 1000;
}

interface ParameterPanelContextValue {
  parameters: readonly ParameterDef[];
  values: ParameterValues;
  readValue: (key: string) => number;
  change: (next: ParameterValues, key: string | null) => void;
  commit: (next: ParameterValues, key: string | null) => void;
  presets: readonly ParameterPreset[];
  activePreset: ParameterPreset | undefined;
  applyPreset: (preset: ParameterPreset) => void;
  onSavePreset?: (name: string, values: ParameterValues) => void;
  disabled: boolean;
}

const ParameterPanelContext = React.createContext<ParameterPanelContextValue | null>(null);

export function useParameterPanel(): ParameterPanelContextValue {
  const ctx = React.useContext(ParameterPanelContext);
  if (!ctx) throw new Error("useParameterPanel must be used inside <ParameterPanel>");
  return ctx;
}

export interface ParameterPanelProps extends Omit<React.ComponentProps<"div">, "onChange" | "title"> {
  parameters: readonly ParameterDef[];
  /** Missing keys read as their default. */
  values: ParameterValues;
  /** Live, while the value moves. `key` is `null` for a reset of all or a preset. */
  onChange?: (values: ParameterValues, key: string | null) => void;
  /** Once, when the gesture ends. */
  onCommit?: (values: ParameterValues, key: string | null) => void;
  presets?: readonly ParameterPreset[];
  /** Without it, a preset is applied through `onChange` and `onCommit`. */
  onApplyPreset?: (preset: ParameterPreset) => void;
  /** Shows a name field under the presets. */
  onSavePreset?: (name: string, values: ParameterValues) => void;
  /** The header's title. Default `Parameters`. */
  title?: React.ReactNode;
  disabled?: boolean;
}

function ParameterPanel({
  parameters,
  values,
  onChange,
  onCommit,
  presets = [],
  onApplyPreset,
  onSavePreset,
  title,
  disabled = false,
  className,
  children,
  ...props
}: ParameterPanelProps) {
  const defaults = React.useMemo(() => parameterDefaults(parameters), [parameters]);
  const full = React.useMemo(() => ({ ...defaults, ...values }), [defaults, values]);
  const readValue = React.useCallback((key: string) => full[key] ?? 0, [full]);
  const change = React.useCallback((next: ParameterValues, key: string | null) => onChange?.(next, key), [onChange]);
  const commit = React.useCallback((next: ParameterValues, key: string | null) => onCommit?.(next, key), [onCommit]);
  const activePreset = React.useMemo(
    () =>
      presets.find((preset) =>
        parameters.every((p) => !isModified({ ...p, default: preset.values[p.key] ?? p.default }, full[p.key])),
      ),
    [presets, parameters, full],
  );
  const applyPreset = React.useCallback(
    (preset: ParameterPreset) => {
      if (onApplyPreset) return onApplyPreset(preset);
      const next = { ...defaults, ...preset.values };
      onChange?.(next, null);
      onCommit?.(next, null);
    },
    [defaults, onApplyPreset, onChange, onCommit],
  );
  const value = React.useMemo(
    () => ({
      parameters,
      values: full,
      readValue,
      change,
      commit,
      presets,
      activePreset,
      applyPreset,
      onSavePreset,
      disabled,
    }),
    [parameters, full, readValue, change, commit, presets, activePreset, applyPreset, onSavePreset, disabled],
  );
  return (
    <ParameterPanelContext.Provider value={value}>
      <TooltipProvider delayDuration={300}>
        <div
          data-slot="parameter-panel"
          data-disabled={disabled ? "" : undefined}
          className={cn("flex min-w-0 flex-col text-sm", className)}
          {...props}
        >
          {children ?? (
            <>
              <ParameterPanelHeader>
                <ParameterPanelTitle>{title ?? "Parameters"}</ParameterPanelTitle>
                {presets.length > 0 || onSavePreset ? <ParameterPanelPresets /> : null}
                <ParameterPanelReset />
              </ParameterPanelHeader>
              <ParameterPanelGroups />
            </>
          )}
        </div>
      </TooltipProvider>
    </ParameterPanelContext.Provider>
  );
}

function ParameterPanelHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="parameter-panel-header"
      className={cn("flex h-9 items-center gap-1 border-b border-line px-3", className)}
      {...props}
    />
  );
}

function ParameterPanelTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="parameter-panel-title"
      className={cn("mr-auto truncate text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

/** Resets every parameter to its default; shows how many are modified. */
function ParameterPanelReset({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { parameters, values, change, commit, disabled } = useParameterPanel();
  const modified = parameters.filter((p) => isModified(p, values[p.key])).length;
  const reset = () => {
    const next = parameterDefaults(parameters);
    change(next, null);
    commit(next, null);
  };
  return (
    <Button
      data-slot="parameter-panel-reset"
      variant="ghost"
      size="xs"
      disabled={disabled || modified === 0}
      onClick={reset}
      className={cn("text-muted-foreground", className)}
      {...props}
    >
      <RotateCcw />
      Reset{modified > 0 ? ` (${modified})` : ""}
    </Button>
  );
}

/** The named presets: a menu to apply one, and a field to save the current values. */
function ParameterPanelPresets({ className }: { className?: string }) {
  const { presets, activePreset, applyPreset, onSavePreset, values, disabled } = useParameterPanel();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || !onSavePreset) return;
    onSavePreset(trimmed, values);
    setName("");
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          data-slot="parameter-panel-presets"
          variant="ghost"
          size="xs"
          disabled={disabled}
          className={cn("max-w-40 text-muted-foreground", className)}
        >
          <Bookmark />
          <span className="truncate">{activePreset?.name ?? "Custom"}</span>
          <ChevronDown className="opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-1" data-slot="parameter-panel-presets-menu">
        {presets.length > 0 ? (
          <ul className="flex flex-col">
            {presets.map((preset) => (
              <li key={preset.id ?? preset.name}>
                <button
                  type="button"
                  className="flex h-7 w-full items-center gap-2 rounded-(--button-radius) px-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  onClick={() => {
                    applyPreset(preset);
                    setOpen(false);
                  }}
                >
                  <Check className={cn("size-3.5 shrink-0", preset === activePreset ? "opacity-100" : "opacity-0")} />
                  <span className="truncate">{preset.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">No presets yet.</p>
        )}
        {onSavePreset ? (
          <form onSubmit={save} className="mt-1 flex gap-1 border-t border-line p-1 pt-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Save current as…"
              aria-label="Preset name"
              className="h-7 px-2 text-xs md:text-xs"
            />
            <Button type="submit" size="xs" variant="secondary" disabled={!name.trim()}>
              Save
            </Button>
          </form>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/** Every parameter, ungrouped ones first, then each group under its name. */
function ParameterPanelGroups({ className, ...props }: React.ComponentProps<"div">) {
  const { parameters } = useParameterPanel();
  const groups = React.useMemo(() => {
    const map = new Map<string, ParameterDef[]>();
    for (const p of parameters) {
      const name = p.group ?? "";
      map.set(name, [...(map.get(name) ?? []), p]);
    }
    return [...map.entries()].sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : 0));
  }, [parameters]);
  return (
    <div data-slot="parameter-panel-groups" className={cn("flex flex-col py-1", className)} {...props}>
      {groups.map(([name, list]) => (
        <ParameterGroup key={name || "_"} label={name || undefined}>
          {list.map((p) => (
            <ParameterField key={p.key} parameter={p.key} />
          ))}
        </ParameterGroup>
      ))}
    </div>
  );
}

function ParameterGroup({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & { label?: React.ReactNode }) {
  return (
    <section data-slot="parameter-group" className={cn("flex flex-col", className)} {...props}>
      {label ? (
        <h4
          data-slot="parameter-group-label"
          className="px-3 pt-2.5 pb-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
        >
          {label}
        </h4>
      ) : null}
      {children}
    </section>
  );
}

export interface ParameterFieldProps extends React.ComponentProps<"div"> {
  /** The parameter's `key`. */
  parameter: string;
}

/** One parameter: label, modified mark, reset, typed value with its unit, slider. */
function ParameterField({ parameter, className, ...props }: ParameterFieldProps) {
  const { parameters, values, readValue, change, commit, disabled } = useParameterPanel();
  const def = parameters.find((p) => p.key === parameter);
  const id = React.useId();
  const value = readValue(parameter);
  const step = def ? stepOf(def) : 1;
  const decimals = decimalsOf(step);
  const [draft, setDraft] = React.useState<string | null>(null);
  if (!def) return null;
  const modified = isModified(def, value);
  const set = (raw: number, done: boolean) => {
    const next = { ...values, [def.key]: snap(def, raw) };
    change(next, def.key);
    if (done) commit(next, def.key);
  };
  const confirm = () => {
    if (draft === null) return;
    const parsed = Number.parseFloat(draft.replace(",", "."));
    setDraft(null);
    if (Number.isFinite(parsed) && snap(def, parsed) !== value) set(parsed, true);
  };
  return (
    <div
      data-slot="parameter-field"
      data-modified={modified ? "" : undefined}
      className={cn("group/field flex flex-col gap-1.5 px-3 py-1.5 hover:bg-fill-hover/40", className)}
      {...props}
    >
      <div className="flex h-6 items-center gap-1.5">
        <span
          aria-hidden
          data-slot="parameter-field-mark"
          className={cn(
            "size-1.5 shrink-0 rounded-full bg-primary transition-opacity",
            modified ? "opacity-100" : "opacity-0",
          )}
        />
        <label htmlFor={id} className="truncate text-[13px] text-foreground">
          {def.label}
        </label>
        {def.description ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`About ${def.label}`}
                className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground opacity-60 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none [&_svg]:size-3"
              >
                <Info />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-60">
              {def.description}
            </TooltipContent>
          </Tooltip>
        ) : null}
        <span className="ml-auto flex items-center gap-1">
          <Button
            data-slot="parameter-field-reset"
            variant="ghost"
            size="icon-xs"
            aria-label={`Reset ${def.label}`}
            title={`Reset to ${def.default.toFixed(decimals)}${def.unit ? ` ${def.unit}` : ""}`}
            disabled={disabled}
            onClick={() => set(def.default, true)}
            className={cn("text-muted-foreground", modified ? "visible" : "invisible")}
          >
            <RotateCcw />
          </Button>
          <Input
            id={id}
            data-slot="parameter-field-input"
            inputMode="decimal"
            disabled={disabled}
            value={draft ?? value.toFixed(decimals)}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={confirm}
            onKeyDown={(e) => {
              if (e.key === "Enter") confirm();
              else if (e.key === "Escape") setDraft(null);
              else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault();
                setDraft(null);
                set(value + (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1), true);
              }
            }}
            className="h-6 w-16 px-1.5 text-right font-mono text-xs tabular-nums md:text-xs"
          />
          <span className="w-6 truncate text-xs text-muted-foreground">{def.unit ?? ""}</span>
        </span>
      </div>
      <Slider
        min={def.min}
        max={def.max}
        step={step}
        value={[value]}
        disabled={disabled}
        aria-label={def.label}
        onValueChange={([v = value]) => set(v, false)}
        onValueCommit={([v = value]) => commit({ ...values, [def.key]: snap(def, v) }, def.key)}
      />
    </div>
  );
}

export {
  ParameterField,
  ParameterGroup,
  ParameterPanel,
  ParameterPanelGroups,
  ParameterPanelHeader,
  ParameterPanelPresets,
  ParameterPanelReset,
  ParameterPanelTitle,
};
