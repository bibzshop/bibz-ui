"use client";

/**
 * FilterBar — the conditions a list is filtered by, as chips: a field, an operator, a
 * value. "Filter" opens the fields, then the value; every part of a chip edits in place.
 *
 * The bar is a toolbar: one tab stop, arrow keys between the parts, Delete or Backspace
 * removes the chip under the focus.
 *
 * Props: `fields` (`{ id, label, type, options?, operators?, unit?, icon? }`, type `text` |
 * `number` | `date` | `select` | `boolean`), `value` / `defaultValue` / `onValueChange`
 * (`FilterCondition[]`), `views` (a slot before the chips, for `FilterBarViews`),
 * `children` (after them: a count, a sort), `labels`, `locale`, `disabled`.
 *
 *   <FilterBar fields={FIELDS} value={filters} onValueChange={setFilters} />
 *   const rows = filterItems(items, filters, FIELDS);
 */
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { fieldOption, fieldOptionCheck } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/registry/base/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Check, ChevronDown, ChevronLeft, Layers, ListFilter, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  createFilterId,
  describeCondition,
  FILTER_BAR_LABELS,
  FILTER_OPERATORS,
  type FilterBarLabels,
  type FilterCondition,
  type FilterField,
  type FilterOperator,
  type FilterValue,
  formatFilterValue,
  isFilterComplete,
  operatorLabel,
  sameFilters,
  takesNoValue,
  valueForOperator,
} from "./filter-model";

const FilterDateEditor = React.lazy(() => import("./filter-bar-date"));

interface FilterBarContextValue {
  fields: readonly FilterField<never>[];
  filters: readonly FilterCondition[];
  setFilters: (next: (previous: readonly FilterCondition[]) => readonly FilterCondition[]) => void;
  labels: FilterBarLabels;
  locale: string;
  disabled: boolean;
}

const FilterBarContext = React.createContext<FilterBarContextValue | null>(null);

/** The conditions and their setter, for a part of your own inside the bar. */
export function useFilterBar(): FilterBarContextValue {
  const context = React.useContext(FilterBarContext);
  if (!context) throw new Error("useFilterBar must be used inside <FilterBar>");
  return context;
}

const operatorsOf = (field: FilterField<never>): readonly FilterOperator[] =>
  field.operators?.length ? field.operators : FILTER_OPERATORS[field.type];

/* ── value editors ─────────────────────────────────────────────────────── */

type OnEdit = (value: FilterValue, done: boolean) => void;

interface EditorProps {
  field: FilterField<never>;
  operator: FilterOperator;
  value: FilterValue;
  onChange: OnEdit;
  /** Backspace in an empty search goes back to the fields. */
  onBack?: (() => void) | undefined;
}

/** A pickable list. Short ones hide the search but keep its input: it holds the focus and the arrow keys. */
function OptionList({
  label,
  options,
  picked,
  onPick,
  onBack,
  empty,
}: {
  label: string;
  options: readonly { value: string; label: string; icon?: React.ReactNode }[];
  picked?: readonly string[];
  onPick: (value: string) => void;
  onBack?: (() => void) | undefined;
  empty: string;
}) {
  const [search, setSearch] = React.useState("");
  const short = options.length <= 6;
  return (
    <Command label={label} className={cn(short && "**:data-[slot=command-input-wrapper]:sr-only")}>
      <CommandInput
        autoFocus
        value={search}
        onValueChange={setSearch}
        placeholder={label}
        inputMode={short ? "none" : undefined}
        onKeyDown={(event) => {
          if (event.key !== "Backspace" || search || !onBack) return;
          event.preventDefault();
          onBack();
        }}
      />
      <CommandList className="max-h-72 p-1" label={label}>
        <CommandEmpty className="px-2 py-3 text-sm text-muted-foreground">{empty}</CommandEmpty>
        {options.map((option) => {
          const on = picked?.includes(option.value);
          return (
            <CommandItem
              key={option.value}
              value={option.value}
              keywords={[option.label]}
              onSelect={() => onPick(option.value)}
              data-checked={on || undefined}
              className={fieldOption}
            >
              {option.icon}
              <span className="truncate">{option.label}</span>
              {on && (
                <span className={fieldOptionCheck}>
                  <Check aria-hidden />
                  <span className="sr-only">, selected</span>
                </span>
              )}
            </CommandItem>
          );
        })}
      </CommandList>
    </Command>
  );
}

function TextEditor({ field, value, onChange }: EditorProps) {
  const { labels } = useFilterBar();
  return (
    <form
      className="flex gap-2 p-2"
      onSubmit={(event) => {
        event.preventDefault();
        const text = String(new FormData(event.currentTarget).get("value") ?? "").trim();
        if (text) onChange(text, true);
      }}
    >
      <Input
        autoFocus
        size="sm"
        name="value"
        autoComplete="off"
        aria-label={labels.valueOf(field.label)}
        placeholder={field.placeholder}
        defaultValue={typeof value === "string" ? value : ""}
      />
      <Button type="submit" size="sm">
        {labels.apply}
      </Button>
    </form>
  );
}

function NumberEditor({ field, operator, value, onChange }: EditorProps) {
  const { labels } = useFilterBar();
  const between = operator === "between";
  const initial = Array.isArray(value) ? value : [value, null];
  const [invalid, setInvalid] = React.useState(false);
  const input = (name: string, label: string, start: unknown, first: boolean) => (
    <Input
      autoFocus={first}
      size="sm"
      name={name}
      inputMode="decimal"
      autoComplete="off"
      aria-label={label}
      aria-invalid={invalid || undefined}
      placeholder={between ? label : field.placeholder}
      defaultValue={start === null || start === undefined ? "" : String(start)}
      onChange={() => setInvalid(false)}
      className="tabular-nums"
    />
  );
  return (
    <form
      className="flex items-center gap-2 p-2"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        // A comma is a decimal point on many keyboards.
        const read = (name: string) => {
          const text = String(data.get(name) ?? "")
            .trim()
            .replace(",", ".");
          return text === "" ? Number.NaN : Number(text);
        };
        const a = read("a");
        const b = between ? read("b") : 0;
        if (Number.isNaN(a) || Number.isNaN(b)) setInvalid(true);
        else onChange(between ? [Math.min(a, b), Math.max(a, b)] : a, true);
      }}
    >
      {input("a", between ? labels.from : labels.valueOf(field.label), initial[0], true)}
      {between && input("b", labels.to, initial[1], false)}
      {field.unit && <span className="shrink-0 text-sm text-muted-foreground">{field.unit}</span>}
      <Button type="submit" size="sm">
        {labels.apply}
      </Button>
    </form>
  );
}

function ValueEditor(props: EditorProps) {
  const { labels, locale } = useFilterBar();
  const { field, operator, value, onChange, onBack } = props;
  switch (field.type) {
    case "select": {
      const picked = Array.isArray(value) ? (value as readonly string[]) : [];
      return (
        <OptionList
          label={field.label}
          options={field.options ?? []}
          picked={picked}
          empty={labels.noOption}
          onBack={onBack}
          onPick={(v) => onChange(picked.includes(v) ? picked.filter((p) => p !== v) : [...picked, v], false)}
        />
      );
    }
    case "boolean":
      return (
        <OptionList
          label={field.label}
          options={[
            { value: "yes", label: labels.yes },
            { value: "no", label: labels.no },
          ]}
          picked={value === true ? ["yes"] : value === false ? ["no"] : []}
          empty={labels.noOption}
          onBack={onBack}
          onPick={(v) => onChange(v === "yes", true)}
        />
      );
    case "date":
      return (
        // The calendar's own size, so the pane does not grow when it arrives.
        <React.Suspense fallback={<div className="h-72 w-62" />}>
          <FilterDateEditor between={operator === "between"} value={value} locale={locale} onChange={onChange} />
        </React.Suspense>
      );
    case "number":
      return <NumberEditor {...props} />;
    default:
      return <TextEditor {...props} />;
  }
}

const paneWidth = (field?: FilterField<never>) => (field?.type === "date" ? "w-auto" : "w-64");

/* ── a chip ────────────────────────────────────────────────────────────── */

const segment =
  "relative inline-flex cursor-pointer items-center gap-1 px-2 whitespace-nowrap outline-none transition-colors duration-fast hover:bg-accent hover:text-accent-foreground focus-visible:z-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[state=open]:bg-accent disabled:pointer-events-none first:rounded-s-[inherit] last:rounded-e-[inherit] pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0";

function FilterChip({
  field,
  condition,
  fresh,
  onRemove,
}: {
  field: FilterField<never>;
  condition: FilterCondition;
  fresh: boolean;
  onRemove: (condition: FilterCondition) => void;
}) {
  const { labels, locale, setFilters, disabled } = useFilterBar();
  const [open, setOpen] = React.useState(false);
  const operators = operatorsOf(field);
  const sentence = describeCondition(field, condition, labels, locale);
  const text = formatFilterValue(field, condition, labels, locale);
  const operator = operatorLabel(condition.operator, condition.value, labels);
  const update = (patch: Partial<FilterCondition>) =>
    setFilters((list) => list.map((c) => (c.id === condition.id ? { ...c, ...patch } : c)));

  return (
    <div
      role="group"
      aria-label={sentence}
      data-slot="filter-chip"
      data-filter-id={condition.id}
      data-incomplete={!isFilterComplete(condition) || undefined}
      className={cn(
        "inline-flex h-7 max-w-full min-w-0 items-stretch divide-x divide-line rounded-(--button-radius) border border-line bg-field text-xs data-incomplete:border-dashed",
        disabled && "opacity-50",
        fresh && "animate-enter motion-reduced:animate-none",
      )}
    >
      <span className="inline-flex shrink-0 items-center gap-1.5 px-2 font-medium [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
        {field.icon}
        {field.label}
      </span>
      {operators.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              data-slot="filter-chip-operator"
              aria-label={`${labels.operatorOf(field.label)}: ${operator}`}
              className={cn(segment, "shrink-0 text-muted-foreground")}
            >
              {operator}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-40">
            <DropdownMenuRadioGroup
              value={condition.operator}
              onValueChange={(next) => {
                const to = next as FilterOperator;
                update({ operator: to, value: valueForOperator(condition.value, condition.operator, to) });
              }}
            >
              {operators.map((o) => (
                <DropdownMenuRadioItem key={o} value={o}>
                  {operatorLabel(o, condition.value, labels)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="inline-flex shrink-0 items-center px-2 text-muted-foreground">{operator}</span>
      )}
      {!takesNoValue(condition.operator) && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              data-slot="filter-chip-value"
              aria-label={`${labels.valueOf(field.label)}: ${text}`}
              className={cn(
                segment,
                "min-w-0 font-medium",
                !isFilterComplete(condition) && "font-normal text-muted-foreground",
              )}
            >
              <span className="max-w-48 truncate tabular-nums">{text}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label={labels.valueOf(field.label)}
            className={cn("p-0", paneWidth(field))}
          >
            <ValueEditor
              field={field}
              operator={condition.operator}
              value={condition.value}
              onChange={(value, done) => {
                update({ value });
                if (done) setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      )}
      <button
        type="button"
        disabled={disabled}
        data-slot="filter-chip-remove"
        aria-label={labels.remove(sentence)}
        onClick={() => onRemove(condition)}
        className={cn(segment, "w-7 shrink-0 justify-center px-0 text-muted-foreground")}
      >
        <X aria-hidden />
      </button>
    </div>
  );
}

/* ── the Filter button ─────────────────────────────────────────────────── */

function FilterAdd({ onAdded }: { onAdded: (condition: FilterCondition) => void }) {
  const { fields, labels, setFilters, disabled } = useFilterBar();
  const [open, setOpen] = React.useState(false);
  const [fieldId, setFieldId] = React.useState<string>();
  const [draft, setDraft] = React.useState<{ id: string; value: FilterValue }>({ id: "", value: null });
  const field = fields.find((f) => f.id === fieldId);
  // The first operator that takes a value: "is empty" is one click away, on the chip.
  const operator = field && (operatorsOf(field).find((o) => !takesNoValue(o)) ?? operatorsOf(field)[0]);

  const start = () => {
    setFieldId(undefined);
    setDraft({ id: createFilterId(), value: null });
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) start();
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled || !fields.length}
          data-slot="filter-bar-add"
          className="relative h-7 px-2 text-xs text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0 [&_svg]:size-3.5!"
        >
          <ListFilter aria-hidden />
          {labels.add}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={field ? field.label : labels.search}
        className={cn("p-0", paneWidth(field))}
      >
        {field && operator ? (
          <>
            <div className="flex h-9 items-center gap-1 border-b border-line px-1 text-xs">
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={labels.back}
                onClick={() => {
                  start();
                }}
              >
                <ChevronLeft />
              </Button>
              <span className="font-medium">{field.label}</span>
              <span className="text-muted-foreground">{operatorLabel(operator, draft.value, labels)}</span>
            </div>
            <ValueEditor
              key={field.id}
              field={field}
              operator={operator}
              value={draft.value}
              onBack={start}
              onChange={(value, done) => {
                const condition: FilterCondition = { id: draft.id, field: field.id, operator, value };
                const isNew = !isFilterComplete({ ...condition, value: draft.value });
                setDraft({ ...draft, value });
                setFilters((list) => {
                  const rest = list.filter((c) => c.id !== condition.id);
                  if (!isFilterComplete(condition)) return rest;
                  return rest.length === list.length
                    ? [...list, condition]
                    : list.map((c) => (c.id === condition.id ? condition : c));
                });
                if (isNew) onAdded(condition);
                if (done) setOpen(false);
              }}
            />
          </>
        ) : (
          <OptionList
            label={labels.search}
            options={fields.map((f) => ({ value: f.id, label: f.label, icon: f.icon }))}
            empty={labels.noField}
            onPick={setFieldId}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

/* ── saved views ───────────────────────────────────────────────────────── */

export interface FilterView {
  id: string;
  label: string;
  filters: readonly FilterCondition[];
}

export interface FilterBarViewsProps {
  views: readonly FilterView[];
  /** Called with a name when the current filters are to be kept. Without it, views are read-only. */
  onSave?: (label: string, filters: readonly FilterCondition[]) => void;
  /** Called after a view was applied; `null` is "All items". */
  onViewChange?: (view: FilterView | null) => void;
  className?: string;
}

/** Saved sets of conditions, for the `views` slot. The view in use is the one whose filters are the current ones. */
export function FilterBarViews({ views, onSave, onViewChange, className }: FilterBarViewsProps) {
  const { filters, setFilters, labels, disabled } = useFilterBar();
  const [saving, setSaving] = React.useState(false);
  const active = views.find((view) => sameFilters(view.filters, filters));
  const unsaved = filters.length > 0 && !active;
  const text = active?.label ?? (unsaved ? labels.unsaved : labels.allItems);
  return (
    <div data-slot="filter-bar-views" className={cn("inline-flex items-center gap-1", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            aria-label={`${labels.views}: ${text}`}
            className="relative h-7 px-2 text-xs pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5 [&_svg]:size-3.5!"
          >
            <Layers aria-hidden className="text-muted-foreground" />
            <span className="max-w-40 truncate">{text}</span>
            <ChevronDown aria-hidden className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-48">
          <DropdownMenuRadioGroup
            value={active?.id ?? (unsaved ? "" : "all")}
            onValueChange={(id) => {
              const view = views.find((v) => v.id === id) ?? null;
              setFilters(() => (view ? view.filters.map((c) => ({ ...c, id: createFilterId() })) : []));
              onViewChange?.(view);
            }}
          >
            <DropdownMenuRadioItem value="all">{labels.allItems}</DropdownMenuRadioItem>
            {views.map((view) => (
              <DropdownMenuRadioItem key={view.id} value={view.id}>
                {view.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {onSave && unsaved && (
        <Popover open={saving} onOpenChange={setSaving}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" disabled={disabled} className="h-7 px-2 text-xs text-muted-foreground">
              {labels.saveView}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" aria-label={labels.saveView} className="w-64 p-2">
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
                if (!name) return;
                onSave(name, filters.filter(isFilterComplete));
                setSaving(false);
              }}
            >
              <Input
                autoFocus
                size="sm"
                name="name"
                autoComplete="off"
                aria-label={labels.viewName}
                placeholder={labels.viewName}
              />
              <Button type="submit" size="sm">
                {labels.save}
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

/* ── the bar ───────────────────────────────────────────────────────────── */

export interface FilterBarProps<T = unknown> extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  fields: readonly FilterField<T>[];
  value?: readonly FilterCondition[];
  defaultValue?: readonly FilterCondition[];
  onValueChange?: (filters: FilterCondition[]) => void;
  /** Before the chips: `<FilterBarViews />`, or a switcher of your own. */
  views?: React.ReactNode;
  labels?: Partial<FilterBarLabels>;
  /** For dates and numbers in the chips and the calendar. Default `en-US`. */
  locale?: string;
  disabled?: boolean;
}

const NONE: readonly FilterCondition[] = [];

function FilterBar<T>({
  fields,
  value,
  defaultValue = NONE,
  onValueChange,
  views,
  labels: labelsProp,
  locale = "en-US",
  disabled = false,
  className,
  children,
  onKeyDown,
  onFocus,
  ref,
  ...props
}: FilterBarProps<T>) {
  const [filters, setFilters] = useControllableState<readonly FilterCondition[]>({
    value,
    defaultValue,
    onChange: onValueChange && ((next) => onValueChange([...next])),
  });
  const labels = React.useMemo(() => ({ ...FILTER_BAR_LABELS, ...labelsProp }), [labelsProp]);
  const [said, setSaid] = React.useState("");
  const [fresh, setFresh] = React.useState<string>();
  const root = React.useRef<HTMLDivElement | null>(null);
  React.useImperativeHandle(ref, () => root.current as HTMLDivElement);
  /** The chip to focus once the list has been redrawn, `""` for the Filter button. */
  const focusNext = React.useRef<string | null>(null);

  /* One tab stop for the whole bar, on the button last used. */
  const stop = React.useRef<HTMLElement | null>(null);
  const stops = () => [...(root.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
  // After every render: chips come and go, and a removed one may have held the stop.
  React.useLayoutEffect(() => {
    if (focusNext.current !== null) {
      const chip = focusNext.current && root.current?.querySelector(`[data-filter-id="${focusNext.current}"]`);
      const target = (chip || root.current)?.querySelector<HTMLElement>(chip ? "button" : "[data-slot=filter-bar-add]");
      focusNext.current = null;
      target?.focus();
    }
    const all = stops();
    if (!stop.current || !all.includes(stop.current)) stop.current = all[0] ?? null;
    for (const button of all) button.tabIndex = button === stop.current ? 0 : -1;
  });

  const say = (kind: "added" | "removed", condition: FilterCondition) => {
    const field = fields.find((f) => f.id === condition.field);
    if (field) setSaid(labels[kind](describeCondition(field as FilterField, condition, labels, locale)));
  };
  const remove = (condition: FilterCondition) => {
    const at = filters.findIndex((c) => c.id === condition.id);
    focusNext.current = (filters[at + 1] ?? filters[at - 1])?.id ?? "";
    say("removed", condition);
    setFilters((list) => list.filter((c) => c.id !== condition.id));
  };

  return (
    <FilterBarContext
      value={{ fields: fields as readonly FilterField<never>[], filters, setFilters, labels, locale, disabled }}
    >
      <div
        role="toolbar"
        aria-label={labels.bar}
        data-slot="filter-bar"
        className={cn("flex flex-wrap items-center gap-1.5 pointer-coarse:gap-y-3", className)}
        {...props}
        ref={root}
        onFocus={(event) => {
          onFocus?.(event);
          const button = event.target.closest<HTMLElement>("button");
          if (!button || !root.current?.contains(button)) return;
          if (stop.current) stop.current.tabIndex = -1;
          button.tabIndex = 0;
          stop.current = button;
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          const target = event.target as HTMLElement;
          // Menus and editors are portalled: their keys bubble here through React, and are not for the bar.
          if (event.defaultPrevented || !root.current?.contains(target) || target.tagName !== "BUTTON") return;
          if (event.metaKey || event.ctrlKey || event.altKey) return;
          if (event.key === "Delete" || event.key === "Backspace") {
            const id = target.closest<HTMLElement>("[data-filter-id]")?.dataset.filterId;
            const condition = filters.find((c) => c.id === id);
            if (!condition) return;
            event.preventDefault();
            remove(condition);
            return;
          }
          const all = stops();
          const rtl = getComputedStyle(root.current).direction === "rtl";
          const at = all.indexOf(target);
          const to =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? all.length - 1
                : event.key === (rtl ? "ArrowLeft" : "ArrowRight")
                  ? Math.min(at + 1, all.length - 1)
                  : event.key === (rtl ? "ArrowRight" : "ArrowLeft")
                    ? Math.max(at - 1, 0)
                    : -1;
          if (to < 0) return;
          event.preventDefault();
          all[to]?.focus();
        }}
      >
        {views && (
          <>
            {views}
            <span aria-hidden className="mx-1 h-4 w-px bg-line max-sm:hidden" />
          </>
        )}
        {filters.map((condition) => {
          const field = fields.find((f) => f.id === condition.field);
          return field ? (
            <FilterChip
              key={condition.id}
              field={field as FilterField<never>}
              condition={condition}
              fresh={condition.id === fresh}
              onRemove={remove}
            />
          ) : null;
        })}
        <FilterAdd
          onAdded={(condition) => {
            setFresh(condition.id);
            say("added", condition);
          }}
        />
        {filters.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            data-slot="filter-bar-clear"
            className="relative h-7 px-2 text-xs text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5"
            onClick={() => {
              focusNext.current = "";
              setSaid(labels.cleared);
              setFilters(() => []);
            }}
          >
            {labels.clear}
          </Button>
        )}
        {children}
        <span role="status" className="sr-only">
          {said}
        </span>
      </div>
    </FilterBarContext>
  );
}

export {
  describeCondition,
  FILTER_BAR_LABELS,
  FILTER_OPERATORS,
  type FilterBarLabels,
  type FilterCondition,
  type FilterField,
  type FilterFieldType,
  type FilterOperator,
  type FilterOption,
  type FilterValue,
  filterItems,
  isFilterComplete,
} from "./filter-model";
export { FilterBar };
