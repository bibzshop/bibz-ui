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
import * as React from "react";
import { Command as CommandPrimitive } from "cmdk";

import { Command, CommandEmpty, CommandItem, CommandList } from "@/registry/base/ui/command";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { Check, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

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
  className?: string;
}

/** Options beyond which the list becomes a combobox. */
export const MULTI_SELECT_CHIPS_MAX = 8;

function MultiSelect(props: MultiSelectProps) {
  const { mode = "auto", options, allowCustom = false } = props;
  const combobox = mode === "combobox" || (mode === "auto" && (options.length > MULTI_SELECT_CHIPS_MAX || allowCustom));
  return combobox ? <ComboboxMultiSelect {...props} /> : <ChipsMultiSelect {...props} />;
}

const labelOf = (options: readonly MultiSelectOption[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

function ChipsMultiSelect({ label, options, value, onValueChange, disabled = false, className }: MultiSelectProps) {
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
  const matches = items.filter((item) => item.label.toLowerCase().includes(typed.toLowerCase()));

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
            className={cn(
              "flex min-h-9 w-full flex-wrap items-center gap-1 rounded-(--field-radius) border border-input bg-field px-1.5 py-1 shadow-(--field-shadow) transition-[color,box-shadow]",
              "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
              disabled && "pointer-events-none opacity-50",
              className,
            )}
          >
            {value.map((entry) => (
              <span
                key={entry}
                className="inline-flex h-6 items-center gap-1 rounded-(--badge-radius) bg-selected ps-2 pe-0.5 text-xs text-selected-foreground"
              >
                {labelOf(options, entry)}
                <button
                  type="button"
                  aria-label={removeLabel(labelOf(options, entry))}
                  disabled={disabled}
                  onClick={() => toggle(entry)}
                  className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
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
              <CommandItem
                key={item.value}
                value={item.value}
                disabled={item.disabled}
                onSelect={() => {
                  toggle(item.value);
                  setQuery("");
                }}
                className="justify-between"
              >
                <span className="truncate">{item.label}</span>
                {value.includes(item.value) ? <Check className="size-3.5 text-primary" aria-hidden /> : null}
              </CommandItem>
            ))}
          </CommandList>
        </PopoverContent>
      </Popover>
    </Command>
  );
}

export { MultiSelect };
