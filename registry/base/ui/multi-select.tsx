/**
 * MultiSelect — several values from a list: toggle chips, or a search combobox for long lists. Short lists are toggle chips; long
 * ones (or free entry) a search field with removable chips over a popover list.
 * A chosen value no longer in `options` stays shown and removable: it is never
 * cleared without the user asking.
 *
 * Props: `label` (required accessible name), `options` (`value`, `label`,
 * `disabled`), `value`, `onValueChange`, `mode` (`auto` | `chips` | `combobox`;
 * auto = chips up to 8 options), `allowCustom` (Enter adds a typed value),
 * `placeholder`, `emptyLabel`, `addLabel(value)`, `removeLabel(label)`.
 */

import { Command as CommandPrimitive, useCommandState } from "cmdk";
import * as React from "react";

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
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

/** Options beyond which the list becomes a combobox. */
export const MULTI_SELECT_CHIPS_MAX = 8;

function MultiSelect(props: MultiSelectProps) {
  const { mode = "auto", options, allowCustom = false } = props;
  const combobox = mode === "combobox" || (mode === "auto" && (options.length > MULTI_SELECT_CHIPS_MAX || allowCustom));
  return combobox ? <ComboboxMultiSelect {...props} /> : <ChipsMultiSelect {...props} />;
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
export const searchFieldFrameClassName = cn(
  "flex min-h-9 w-full flex-wrap items-center gap-1 rounded-(--field-radius) border border-input bg-field px-1.5 py-1 shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard hover:border-line-strong",
  "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
  "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
);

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
        "inline-flex h-6 max-w-full items-center gap-1 rounded-(--badge-radius) bg-selected ps-2 pe-0.5 text-xs text-selected-foreground",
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
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-current opacity-70 outline-none hover:bg-accent hover:opacity-100 hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
    <CommandItem className={cn("justify-between", className)} {...props}>
      <span className="truncate">{children}</span>
      {selected ? <Check className="size-3.5 text-primary" aria-hidden /> : null}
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
}: MultiSelectProps) {
  const known = new Set(options.map((option) => option.value));
  const all = [...options, ...value.filter((v) => !known.has(v)).map((v) => ({ value: v, label: v, disabled: false }))];
  const toggle = (entry: string) =>
    onValueChange(value.includes(entry) ? value.filter((v) => v !== entry) : [...value, entry]);
  return (
    <div role="group" aria-label={label} data-slot="multi-select" className={cn("flex flex-wrap gap-1", className)}>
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
  effect,
  className,
}: MultiSelectProps) {
  const anchor = React.useRef<HTMLDivElement>(null);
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

  const toggle = (entry: string) =>
    onValueChange(value.includes(entry) ? value.filter((v) => v !== entry) : [...value, entry]);
  const addCustom = () => {
    const match = options.find((o) => o.value === typed || o.label.toLowerCase() === typed.toLowerCase());
    const entry = match?.value ?? typed;
    if (!value.includes(entry)) onValueChange([...value, entry]);
    setQuery("");
  };

  return (
    <Command shouldFilter={false} loop className="h-auto overflow-visible bg-transparent">
      <Popover open={open && !disabled} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div
            ref={anchor}
            data-slot="multi-select"
            {...effectProps(effect)}
            className={cn(
              searchFieldFrameClassName,
              disabled && "pointer-events-none opacity-50",
              effectClass(effect),
              className,
            )}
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
            <CommandPrimitive.Input
              aria-label={label}
              placeholder={placeholder}
              disabled={disabled}
              value={query}
              onValueChange={(next) => {
                setQuery(next);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && allowCustom && typed !== "" && matches.length === 0) {
                  event.preventDefault();
                  addCustom();
                } else if (event.key === "Backspace" && query === "" && value.length > 0) {
                  onValueChange(value.slice(0, -1));
                } else if (event.key === "Escape") {
                  setOpen(false);
                }
              }}
              className="h-7 min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          effect={effect}
          className="w-(--radix-popover-trigger-width) p-1"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault();
          }}
        >
          <CommandList>
            <CommandEmpty className="px-2 py-1.5 text-sm text-muted-foreground">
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
