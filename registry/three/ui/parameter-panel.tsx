/**
 * Parameter panel — parameters declared as data, rendered as a dense list:
 * numbers as a slider with a typed field, `bool` as a switch, `text` as a
 * field, `select` as a choice. Modified values are marked and reset one
 * by one or all at once, and named presets are listed, applied and saved.
 * Values are controlled; `onChange` fires live while dragging or typing
 * arrows, `onCommit` once the gesture ends (slider released, field confirmed).
 *
 * Props: `parameters` (`{ key, label, unit?, min, max, step?, default,
 * description?, group? }` for numbers; `{ type: "bool" | "text" | "select", … }`),
 * `values`, `onChange(values, key)`,
 * `onCommit(values, key)`, `presets` (`{ id?, name, values }[]`),
 * `onApplyPreset`, `onSavePreset(name, values)`, `title`, `disabled`, `labels`
 * (every text, to translate), `locale` (digits shown).
 * Parts: ParameterPanel, ParameterPanelHeader, ParameterPanelTitle,
 * ParameterPanelPresets, ParameterPanelReset, ParameterPanelGroups,
 * ParameterGroup, ParameterField; helpers `parameterDefaults`, `parameterValue`,
 * `isModified`, `numberRange`, `snapParameter`.
 */
"use client";

import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Bookmark, Check, ChevronDown, Info, RotateCcw } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

interface ParameterBase {
  key: string;
  label: string;
  /** Behind the info button. */
  description?: string;
  /** Parameters of a group are listed together under its name, groups in order of first appearance. */
  group?: string;
}

/** A number on a slider with a typed field (the default type). */
export interface NumberParameter extends ParameterBase {
  type?: "number";
  /** Shown after the value: `mm`, `°`, `%`. */
  unit?: string;
  min: number;
  max: number;
  /** Default: a hundredth of the range, rounded to a power of ten. */
  step?: number;
  default: number;
}

/** On or off, on a switch. */
export interface BoolParameter extends ParameterBase {
  type: "bool";
  default: boolean;
}

/** Free text (an engraving, a label). */
export interface TextParameter extends ParameterBase {
  type: "text";
  default: string;
  placeholder?: string;
  maxLength?: number;
}

/** One choice among a few. */
export interface SelectParameter extends ParameterBase {
  type: "select";
  options: readonly (string | { value: string; label?: string })[];
  default: string;
}

export type ParameterDef = NumberParameter | BoolParameter | TextParameter | SelectParameter;
export type ParameterValue = number | boolean | string;
export type ParameterValues = Record<string, ParameterValue>;

export interface ParameterPreset {
  id?: string;
  name: string;
  /** May set only some parameters; the others take their default. */
  values: ParameterValues;
}

const isNumber = (p: ParameterDef): p is NumberParameter => p.type === undefined || p.type === "number";
const optionValue = (o: SelectParameter["options"][number]) => (typeof o === "string" ? o : o.value);
const optionLabel = (o: SelectParameter["options"][number]) => (typeof o === "string" ? o : (o.label ?? o.value));

const warned = new Set<string>();
function warnOnce(key: string, message: string) {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[parameter-panel] ${message}`);
}

/**
 * A number parameter as the panel uses it. `min > max` is swapped (with a
 * warning); a bound or default that is not a finite number makes the field
 * unusable (`usable: false`, shown disabled with a dash, with a warning).
 */
export function numberRange(p: NumberParameter): {
  min: number;
  max: number;
  step: number;
  decimals: number;
  usable: boolean;
} {
  if (![p.min, p.max, p.default].every(Number.isFinite)) {
    warnOnce(`${p.key}:nan`, `"${p.key}": min, max and default must be finite numbers; the field is disabled.`);
    return { min: 0, max: 1, step: 1, decimals: 0, usable: false };
  }
  let { min, max } = p;
  if (min > max) {
    warnOnce(`${p.key}:order`, `"${p.key}": min (${p.min}) is above max (${p.max}); they are swapped.`);
    [min, max] = [max, min];
  }
  const step =
    p.step && p.step > 0 && Number.isFinite(p.step)
      ? p.step
      : 10 ** Math.floor(Math.log10(Math.max((max - min) / 100, 1e-6)));
  const decimals = Math.max(decimalsOf(step), decimalsOf(min), decimalsOf(p.default));
  return { min, max, step, decimals, usable: true };
}

function decimalsOf(n: number): number {
  const s = String(n);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  return s.includes(".") ? (s.split(".")[1]?.length ?? 0) : 0;
}

/** Clamped to the range and set on the grid of `min + k × step`. */
export function snapParameter(p: NumberParameter, value: number): number {
  const { min, max, step, decimals } = numberRange(p);
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  return Number(Math.min(max, snapped).toFixed(decimals));
}

/** The value a parameter shows: `value` when it fits the parameter's type (and options), else the default. */
export function parameterValue(p: ParameterDef, value: ParameterValue | undefined): ParameterValue {
  if (p.type === "bool") return typeof value === "boolean" ? value : p.default;
  if (p.type === "text") return typeof value === "string" ? value : p.default;
  if (p.type === "select")
    return typeof value === "string" && p.options.some((o) => optionValue(o) === value) ? value : p.default;
  return typeof value === "number" && Number.isFinite(value) ? value : p.default;
}

/** Every parameter at its default. */
export function parameterDefaults(parameters: readonly ParameterDef[]): ParameterValues {
  return Object.fromEntries(parameters.map((p) => [p.key, p.default]));
}

/** Differs from its default (a number by more than a thousandth of a step). */
export function isModified(p: ParameterDef, value: ParameterValue | undefined): boolean {
  if (value === undefined) return false;
  const v = parameterValue(p, value);
  if (isNumber(p)) {
    const { step, usable } = numberRange(p);
    return usable && Math.abs((v as number) - p.default) > step / 1000;
  }
  return v !== p.default;
}

/** Every text the panel shows or reads to screen readers; pass `labels` to translate (any subset). */
export interface ParameterPanelLabels {
  title: string;
  /** The reset-all button, with how many values are modified. */
  resetAll: (modified: number) => string;
  /** The presets button's name (its tooltip and screen readers). */
  presets: string;
  /** The presets button when no preset matches the values. */
  custom: string;
  noPresets: string;
  saveAs: string;
  presetName: string;
  save: string;
  /** Accessible name of a field's reset button. */
  resetField: (label: string) => string;
  /** Its tooltip: the default, as shown (unit included). */
  resetTo: (value: string) => string;
  /** Accessible name of a field's info button. */
  about: (label: string) => string;
}

export const PARAMETER_PANEL_LABELS: ParameterPanelLabels = {
  title: "Parameters",
  resetAll: (modified) => (modified > 0 ? `Reset (${modified})` : "Reset"),
  presets: "Presets",
  custom: "Custom",
  noPresets: "No presets yet.",
  saveAs: "Save current as…",
  presetName: "Preset name",
  save: "Save",
  resetField: (label) => `Reset ${label}`,
  resetTo: (value) => `Reset to ${value}`,
  about: (label) => `About ${label}`,
};

const formats = new Map<string, Intl.NumberFormat>();

/** A number as the field shows it, in `locale`'s digits (no grouping). */
export function formatParameterNumber(value: number, decimals: number, locale = "en-US"): string {
  const key = `${locale}|${decimals}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: false,
    });
    formats.set(key, format);
  }
  return format.format(value);
}

/** What a person typed (`2,5`, `2.5`, `−1`) → a number, or `NaN`. */
export function parseParameterNumber(text: string): number {
  return Number.parseFloat(
    text
      .trim()
      .replace(/\u2212/g, "-")
      .replace(/\s/g, "")
      .replace(",", "."),
  );
}

interface ParameterPanelContextValue {
  labels: ParameterPanelLabels;
  locale: string;
  parameters: readonly ParameterDef[];
  values: ParameterValues;
  readValue: (key: string) => ParameterValue | undefined;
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
  /** The header's title. Default `labels.title`. */
  title?: React.ReactNode;
  disabled?: boolean;
  /** The panel's texts, any subset (see `PARAMETER_PANEL_LABELS`). */
  labels?: Partial<ParameterPanelLabels>;
  /** Digits of the numbers shown (`"fr"` writes 2,5). Typing accepts a comma or a point either way. Default `en-US`. */
  locale?: string;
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
  labels: labelsProp,
  locale = "en-US",
  className,
  children,
  ...props
}: ParameterPanelProps) {
  const defaults = React.useMemo(() => parameterDefaults(parameters), [parameters]);
  const full = React.useMemo(
    () => Object.fromEntries(parameters.map((p) => [p.key, parameterValue(p, values[p.key])])),
    [parameters, values],
  );
  const readValue = React.useCallback((key: string) => full[key], [full]);
  const change = React.useCallback((next: ParameterValues, key: string | null) => onChange?.(next, key), [onChange]);
  const commit = React.useCallback((next: ParameterValues, key: string | null) => onCommit?.(next, key), [onCommit]);
  const activePreset = React.useMemo(
    () =>
      presets.find((preset) =>
        parameters.every(
          (p) => !isModified({ ...p, default: parameterValue(p, preset.values[p.key]) } as ParameterDef, full[p.key]),
        ),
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
  const labels = React.useMemo(() => ({ ...PARAMETER_PANEL_LABELS, ...labelsProp }), [labelsProp]);
  const value = React.useMemo(
    () => ({
      labels,
      locale,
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
    [
      labels,
      locale,
      parameters,
      full,
      readValue,
      change,
      commit,
      presets,
      activePreset,
      applyPreset,
      onSavePreset,
      disabled,
    ],
  );
  return (
    <ParameterPanelContext.Provider value={value}>
      <TooltipProvider delayDuration={300}>
        <div
          data-slot="parameter-panel"
          data-disabled={disabled ? "" : undefined}
          className={cn("@container/panel flex min-w-0 flex-col text-sm", className)}
          {...props}
        >
          {children ?? (
            <>
              <ParameterPanelHeader>
                <ParameterPanelTitle>{title ?? labels.title}</ParameterPanelTitle>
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
      className={cn("flex h-11 items-center gap-1 border-b border-line pr-1.5 pl-3", className)}
      {...props}
    />
  );
}

function ParameterPanelTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="parameter-panel-title"
      className={cn("mr-auto max-w-[55%] shrink-0 truncate text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

/** Resets every parameter to its default; shows how many are modified. */
function ParameterPanelReset({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { parameters, values, change, commit, disabled, labels } = useParameterPanel();
  const modified = parameters.filter((p) => isModified(p, values[p.key])).length;
  const reset = () => {
    const next = parameterDefaults(parameters);
    change(next, null);
    commit(next, null);
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          data-slot="parameter-panel-reset"
          variant="ghost"
          size="xs"
          disabled={disabled || modified === 0}
          onClick={reset}
          aria-label={labels.resetAll(modified)}
          className={cn("shrink-0 text-muted-foreground", className)}
          {...props}
        >
          <RotateCcw />
          {/* Narrow panel: the icon and the count; the words from 24rem. */}
          <span className="hidden @sm/panel:inline">{labels.resetAll(modified)}</span>
          {modified > 0 ? <span className="tabular-nums @sm/panel:hidden">{modified}</span> : null}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="@sm/panel:hidden">
        {labels.resetAll(modified)}
      </TooltipContent>
    </Tooltip>
  );
}

/** The named presets: a menu to apply one, and a field to save the current values. */
function ParameterPanelPresets({ className }: { className?: string }) {
  const { presets, activePreset, applyPreset, onSavePreset, values, disabled, labels } = useParameterPanel();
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
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              data-slot="parameter-panel-presets"
              variant="ghost"
              size="xs"
              disabled={disabled}
              aria-label={`${labels.presets}: ${activePreset?.name ?? labels.custom}`}
              className={cn("min-w-0 max-w-40 shrink text-muted-foreground", className)}
            >
              <Bookmark />
              {/* Narrow panel: the icon only, the preset's name in the tooltip; the name from 24rem. */}
              <span className="hidden truncate @sm/panel:inline">{activePreset?.name ?? labels.custom}</span>
              <ChevronDown className="opacity-60" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {labels.presets}: {activePreset?.name ?? labels.custom}
        </TooltipContent>
      </Tooltip>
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
          <p className="px-2 py-1.5 text-xs text-muted-foreground">{labels.noPresets}</p>
        )}
        {onSavePreset ? (
          <form onSubmit={save} className="mt-1 flex gap-1 border-t border-line p-1 pt-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={labels.saveAs}
              aria-label={labels.presetName}
              className="h-7 px-2 text-xs md:text-xs"
            />
            <Button type="submit" size="xs" variant="secondary" disabled={!name.trim()}>
              {labels.save}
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
    <div data-slot="parameter-panel-groups" className={cn("flex flex-col pt-1.5 pb-3", className)} {...props}>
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
        <h4 data-slot="parameter-group-label" className="px-3 pt-4 pb-1 text-xs text-muted-foreground">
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

/** One parameter: label, modified mark, reset, and its control (slider and field, switch, text or choice). */
function ParameterField({ parameter, ...props }: ParameterFieldProps) {
  const panel = useParameterPanel();
  const def = panel.parameters.find((p) => p.key === parameter);
  const latest = React.useRef(panel);
  React.useLayoutEffect(() => {
    latest.current = panel;
  });
  const send = React.useCallback(
    (next: ParameterValue, done: boolean) => {
      const { values, change, commit } = latest.current;
      const all = { ...values, [parameter]: next };
      change(all, parameter);
      if (done) commit(all, parameter);
    },
    [parameter],
  );
  if (!def) return null;
  return (
    <FieldRow
      def={def}
      value={parameterValue(def, panel.values[def.key])}
      disabled={panel.disabled}
      labels={panel.labels}
      locale={panel.locale}
      send={send}
      {...props}
    />
  );
}

/** A field as drawn: while one value moves, the others do not render. */
const FieldRow = React.memo(function FieldRow({
  def,
  value,
  disabled,
  labels,
  locale,
  send,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  def: ParameterDef;
  value: ParameterValue;
  disabled: boolean;
  labels: ParameterPanelLabels;
  locale: string;
  send: Send;
}) {
  const id = React.useId();
  const shownDefault = isNumber(def)
    ? `${formatParameterNumber(def.default, numberRange(def).decimals, locale)}${def.unit ? ` ${def.unit}` : ""}`
    : def.type === "select"
      ? optionLabel(def.options.find((o) => optionValue(o) === def.default) ?? def.default)
      : String(def.default);
  const modified = isModified(def, value);
  const reset = () => send(def.default, true);
  const usable = isNumber(def) ? numberRange(def).usable : true;
  return (
    <div
      data-slot="parameter-field"
      data-type={def.type ?? "number"}
      data-modified={modified ? "" : undefined}
      className={cn("group/field relative flex flex-col gap-1.5 px-3 py-1.5", className)}
      {...props}
    >
      <div className="flex h-6 items-center gap-1.5">
        <span
          aria-hidden
          data-slot="parameter-field-mark"
          className={cn(
            // In the margin: the label keeps the left edge of its slider.
            "absolute top-4 left-1 size-1 rounded-full bg-primary transition-[opacity,scale] duration-(--motion-fast)",
            modified ? "opacity-100" : "scale-0 opacity-0",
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
                aria-label={labels.about(def.label)}
                className="-m-1 inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-subtle-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3"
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
            aria-label={labels.resetField(def.label)}
            title={labels.resetTo(shownDefault)}
            disabled={disabled || !usable}
            onClick={reset}
            className={cn("text-muted-foreground", modified ? "visible" : "invisible")}
          >
            <RotateCcw />
          </Button>
          {def.type === "bool" ? (
            <Switch
              id={id}
              data-slot="parameter-field-switch"
              checked={value as boolean}
              disabled={disabled}
              onCheckedChange={(checked) => send(checked, true)}
            />
          ) : def.type === "select" ? (
            <NativeSelect
              id={id}
              data-slot="parameter-field-select"
              size="sm"
              disabled={disabled}
              value={value as string}
              onChange={(e) => send(e.target.value, true)}
              className="h-7 max-w-40 py-0.5 text-xs data-[size=sm]:h-7"
            >
              {def.options.map((o) => (
                <NativeSelectOption key={optionValue(o)} value={optionValue(o)}>
                  {optionLabel(o)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          ) : isNumber(def) ? (
            <NumberInput
              id={id}
              def={def}
              value={value as number}
              disabled={disabled || !usable}
              locale={locale}
              send={send}
            />
          ) : null}
        </span>
      </div>
      {def.type === "text" ? (
        <TextInput id={id} def={def} value={value as string} disabled={disabled} send={send} />
      ) : isNumber(def) && usable ? (
        <NumberSlider def={def} value={value as number} disabled={disabled} send={send} />
      ) : null}
    </div>
  );
});

type Send = (next: ParameterValue, done: boolean) => void;

function NumberInput({
  id,
  def,
  value,
  disabled,
  locale,
  send,
}: {
  id: string;
  def: NumberParameter;
  value: number;
  disabled: boolean;
  locale: string;
  send: Send;
}) {
  const { step, decimals, usable } = numberRange(def);
  const [draft, setDraft] = React.useState<string | null>(null);
  const confirm = () => {
    if (draft === null) return;
    const parsed = parseParameterNumber(draft);
    setDraft(null);
    if (Number.isFinite(parsed) && snapParameter(def, parsed) !== value) send(snapParameter(def, parsed), true);
  };
  return (
    <>
      <Input
        id={id}
        data-slot="parameter-field-input"
        inputMode="decimal"
        disabled={disabled}
        value={usable ? (draft ?? formatParameterNumber(value, decimals, locale)) : "–"}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={confirm}
        onKeyDown={(e) => {
          if (e.key === "Enter") confirm();
          else if (e.key === "Escape") setDraft(null);
          else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            setDraft(null);
            send(snapParameter(def, value + (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1)), true);
          }
        }}
        className="h-6 w-16 px-1.5 text-right font-mono text-xs tabular-nums md:text-xs"
      />
      <span className="w-6 truncate text-xs text-muted-foreground">{def.unit ?? ""}</span>
    </>
  );
}

function NumberSlider({
  def,
  value,
  disabled,
  send,
}: {
  def: NumberParameter;
  value: number;
  disabled: boolean;
  send: Send;
}) {
  const { min, max, step } = numberRange(def);
  return (
    <Slider
      min={min}
      max={max}
      step={step}
      value={[value]}
      disabled={disabled}
      aria-label={def.label}
      onValueChange={([v = value]) => send(snapParameter(def, v), false)}
      onValueCommit={([v = value]) => send(snapParameter(def, v), true)}
    />
  );
}

/** Live on every keystroke, committed on Enter or when the field is left. */
function TextInput({
  id,
  def,
  value,
  disabled,
  send,
}: {
  id: string;
  def: TextParameter;
  value: string;
  disabled: boolean;
  send: Send;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const confirm = () => {
    if (draft === null) return;
    setDraft(null);
    send(draft, true);
  };
  return (
    <Input
      id={id}
      data-slot="parameter-field-text"
      disabled={disabled}
      value={draft ?? value}
      placeholder={def.placeholder}
      maxLength={def.maxLength}
      onChange={(e) => {
        setDraft(e.target.value);
        send(e.target.value, false);
      }}
      onBlur={confirm}
      onKeyDown={(e) => {
        if (e.key === "Enter") confirm();
        else if (e.key === "Escape") {
          setDraft(null);
          send(value, false);
        }
      }}
      className="h-7 px-2 text-xs md:text-xs"
    />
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
