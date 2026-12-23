"use client";

/**
 * MultiSelect — several values from a list: toggle chips, or a search combobox for long lists. Short lists are toggle chips; long
 * ones (or free entry) a search field with removable chips over a popover list.
 * A chosen value no longer in `options` stays shown and removable: it is never
 * cleared without the user asking.
 *
 * Props: `label` (required accessible name), `options` (`value`, `label`,
 * `disabled`), `value`, `onValueChange`, `mode` (`auto` | `chips` | `combobox`;
 * auto = chips up to 8 options), `allowCustom` (Enter adds a typed value),
 * `placeholder`, `emptyLabel`, `addLabel(value)`, `removeLabel(label)`, `size`
 * (`sm` | `default` | `lg`), `name` (one hidden input per value), `id` (goes to the
 * search input, for `<label for>`), `aria-invalid`, `aria-describedby`.
 */

import { useCommandState } from "cmdk";
import * as React from "react";

import {
  type FieldSize,
  fieldBlockRadius,
  fieldList,
  fieldListEdges,
  fieldListNote,
  fieldMinHeight,
  fieldOption,
  fieldOptionCheck,
  fieldPane,
  fieldSearchFrame,
  fieldSearchInput,
} from "@/registry/base/lib/field-styles";
import { Command, CommandEmpty, CommandItem, CommandList } from "@/registry/base/ui/command";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { Check, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  label: string;
  options: readonly MultiSelectOption[];
  value: readonly string[];
  onValueChange(value: string[]): void;
  mode?: "auto" | "chips" | "combobox";
  allowCustom?: boolean;
  placeholder?: string;
  emptyLabel?: string;
  addLabel?: (value: string) => string;
  removeLabel?: (label: string) => string;
  disabled?: boolean;
  /** Height of the empty field, or of the chips, on the scale shared by every control. */
  size?: FieldSize;
  /** One hidden input per chosen value, for native forms. */
  name?: string;
  id?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

/** Options beyond which the list becomes a combobox. */
export const MULTI_SELECT_CHIPS_MAX = 8;

function MultiSelect(props: MultiSelectProps) {
  const { mode = "auto", options, allowCustom = false } = props;
  const combobox = mode === "combobox" || (mode === "auto" && (options.length > MULTI_SELECT_CHIPS_MAX || allowCustom));
  return (
    <>
      {combobox ? <ComboboxMultiSelect {...props} /> : <ChipsMultiSelect {...props} />}
      {props.name
        ? props.value.map((entry) => (
            <input key={entry} type="hidden" name={props.name} disabled={props.disabled} value={entry} />
          ))
        : null}
    </>
  );
}

/** The label of `value`, or the value itself when it is not (or no longer) an option. Shared with Combobox. */
export const labelOf = (options: readonly MultiSelectOption[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

/** Options whose label contains `query`, case-insensitive. Shared with Combobox. */
export const filterOptions = <T extends MultiSelectOption>(options: readonly T[], query: string): T[] => {
  const typed = query.trim().toLowerCase();
  return typed === "" ? [...options] : options.filter((option) => option.label.toLowerCase().includes(typed));
};

/** The field frame of the search modes (multi-select, combobox, tags-input): an input's look around chips and a search. */
export const searchFieldFrameClassName = cn(fieldSearchFrame, fieldBlockRadius, "min-h-9 flex-wrap py-1");

/** The cross of a chip: 20 px to the eye, 24 to the pointer, more to the finger. Shared with TagsInput. */
export const chipRemoveClassName =
  "relative inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[max(0px,calc(min(var(--badge-radius),max(3px,var(--field-radius)-5px))-2px))] text-current opacity-60 outline-none transition-[background-color,opacity] duration-fast after:absolute after:-inset-0.5 hover:bg-foreground/10 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-1.5";

/** A removable value chip inside a search field. Shared with TagsInput. */
function MultiSelectChip({
  children,
  removeLabel,
  onRemove,
  disabled,
  className,
  ...props
}: React.ComponentProps<"span"> & { removeLabel: string; onRemove(): void; disabled?: boolean }) {
  return (
    <span
      data-slot="multi-select-chip"
      className={cn(
        "inline-flex h-6 max-w-full items-center gap-0.5 rounded-[min(var(--badge-radius),max(3px,calc(var(--field-radius)-5px)))] bg-selected ps-2 pe-0.5 text-xs font-medium text-selected-foreground",
        className,
      )}
      {...props}
    >
      <span className="truncate">{children}</span>
      <button
        type="button"
        aria-label={removeLabel}
        disabled={disabled}
        onClick={onRemove}
        className={chipRemoveClassName}
      >
        <X className="size-3" aria-hidden />
      </button>
    </span>
  );
}

/**
 * A plain input that drives the surrounding cmdk `Command` (arrows, Enter) with
 * the combobox ARIA. Unlike cmdk's own input it keeps the `id` and labels it is
 * given, so `<label htmlFor>` and `FormControl` work. Shared with Combobox and TagsInput.
 */
function SearchFieldInput({
  open,
  listRef,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<"input">, "onChange"> & {
  open: boolean;
  listRef: React.RefObject<HTMLElement | null>;
  onValueChange(value: string): void;
}) {
  const highlighted = useCommandState((state) => state.value);
  const [ids, setIds] = React.useState<{ list?: string; active?: string }>({});
  React.useEffect(() => {
    const list = open ? listRef.current : null;
    const active = list?.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]')?.id;
    setIds({ list: list?.id, active: highlighted === undefined ? undefined : active });
  }, [open, highlighted, listRef]);
  return (
    <input
      type="text"
      role="combobox"
      aria-expanded={open}
      aria-autocomplete="list"
      aria-controls={ids.list}
      aria-activedescendant={ids.active}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      onChange={(event) => onValueChange(event.target.value)}
      {...props}
    />
  );
}

/** A list option with a check when chosen. Shared with Combobox. */
function MultiSelectItem({
  selected,
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandItem> & { selected: boolean }) {
  return (
    <CommandItem
      aria-checked={selected}
      data-checked={selected || undefined}
      className={cn(fieldOption, className)}
      {...props}
    >
      <span className="min-w-0 truncate">{children}</span>
      {selected ? (
        <span data-slot="multi-select-check" className={fieldOptionCheck}>
          <Check aria-hidden />
        </span>
      ) : null}
    </CommandItem>
  );
}

function ChipsMultiSelect({
  label,
  options,
  value,
  onValueChange,
  disabled = false,
  effect,
  className,
  "aria-describedby": describedBy,
}: MultiSelectProps) {
  const known = new Set(options.map((option) => option.value));
  const all = [...options, ...value.filter((v) => !known.has(v)).map((v) => ({ value: v, label: v, disabled: false }))];
  const toggle = (entry: string) =>
    onValueChange(value.includes(entry) ? value.filter((v) => v !== entry) : [...value, entry]);
  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={describedBy}
      data-slot="multi-select"
      className={cn("flex flex-wrap gap-1", className)}
    >
      {all.map((option) => (
        <ToggleChip
          key={option.value}
          pressed={value.includes(option.value)}
          tone="accent"
          effect={effect}
          disabled={disabled || option.disabled === true}
          data-value={option.value}
          onClick={() => toggle(option.value)}
        >
          {option.label}
        </ToggleChip>
      ))}
    </div>
  );
}

function ComboboxMultiSelect({
  label,
  options,
  value,
  onValueChange,
  allowCustom = false,
  placeholder = "Search…",
  emptyLabel = "No results.",
  addLabel = (entry) => `Press Enter to add "${entry}"`,
  removeLabel = (entry) => `Remove ${entry}`,
  disabled = false,
  size = "default",
  id,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
  effect,
  className,
}: MultiSelectProps) {
  const anchor = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const listRef = React.useCallback((node: HTMLDivElement | null) => {
    list.current = node;
    return fieldListEdges(node);
  }, []);
  const [highlight, setHighlight] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const known = new Set(options.map((option) => option.value));
  // Chosen values outside the list join the items so they stay visible and removable.
  const items = [
    ...options,
    ...value.filter((v) => !known.has(v)).map((v) => ({ value: v, label: v, disabled: false })),
  ];
  const typed = query.trim();
  const matches = filterOptions(items, typed);

  const search = (next: string) => {
    setQuery(next);
    // While typing, Enter picks the first match.
    setHighlight(filterOptions(items, next).find((item) => !item.disabled)?.value ?? "");
  };
  const toggle = (entry: string) =>
    onValueChange(value.includes(entry) ? value.filter((v) => v !== entry) : [...value, entry]);
  const addCustom = () => {
    const match = options.find((o) => o.value === typed || o.label.toLowerCase() === typed.toLowerCase());
    const entry = match?.value ?? typed;
    if (!value.includes(entry)) onValueChange([...value, entry]);
    setQuery("");
  };

  return (
    <Command
      shouldFilter={false}
      loop
      value={highlight}
      onValueChange={setHighlight}
      // Behaviour only: the frame inside draws the surface.
      data-fx-aware={undefined}
      data-fx-surface={undefined}
      className="h-auto overflow-visible bg-transparent"
    >
      <Popover open={open && !disabled} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div
            ref={anchor}
            data-slot="multi-select"
            data-size={size}
            data-state={open && !disabled ? "open" : "closed"}
            data-field=""
            {...effectProps(effect)}
            className={cn(
              searchFieldFrameClassName,
              fieldMinHeight[size],
              size === "sm" && "py-0.5",
              effectClass(effect),
              className,
            )}
            onClick={(event) => {
              if (event.target === event.currentTarget) event.currentTarget.querySelector("input")?.focus();
            }}
          >
            {value.map((entry) => (
              <MultiSelectChip
                key={entry}
                removeLabel={removeLabel(labelOf(options, entry))}
                disabled={disabled}
                onRemove={() => toggle(entry)}
              >
                {labelOf(options, entry)}
              </MultiSelectChip>
            ))}
            <SearchFieldInput
              id={id}
              open={open && !disabled}
              listRef={list}
              aria-label={label}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              placeholder={value.length > 0 ? undefined : placeholder}
              disabled={disabled}
              value={query}
              onValueChange={(next) => {
                search(next);
                setOpen(true);
              }}
              onClick={() => setOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && allowCustom && typed !== "" && matches.length === 0) {
                  event.preventDefault();
                  addCustom();
                } else if (event.key === "Backspace" && query === "" && value.length > 0) {
                  onValueChange(value.slice(0, -1));
                } else if (event.key === "Escape") {
                  setOpen(false);
                } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
                  setOpen(true);
                }
              }}
              className={cn(fieldSearchInput, "min-w-16")}
            />
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          effect={effect}
          className={fieldPane}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault();
          }}
        >
          <CommandList ref={listRef} className={fieldList} aria-label={label}>
            <CommandEmpty className={fieldListNote}>
              {allowCustom && typed !== "" ? addLabel(typed) : emptyLabel}
            </CommandEmpty>
            {matches.map((item) => (
              <MultiSelectItem
                key={item.value}
                value={item.value}
                disabled={item.disabled}
                selected={value.includes(item.value)}
                onSelect={() => {
                  toggle(item.value);
                  setQuery("");
                }}
              >
                {item.label}
              </MultiSelectItem>
            ))}
          </CommandList>
        </PopoverContent>
      </Popover>
    </Command>
  );
}

export { MultiSelect, MultiSelectChip, MultiSelectItem, SearchFieldInput };
