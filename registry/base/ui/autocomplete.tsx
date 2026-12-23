"use client";

/**
 * Autocomplete — free text with suggestions: the value is what is typed, and a
 * suggestion only fills it in (unlike `combobox`, whose value must be an option).
 * Typing or ArrowDown opens the list; arrows move the highlight, Enter fills in the
 * highlighted suggestion (with none highlighted it leaves the text and lets a form
 * submit), Escape closes and keeps the text.
 *
 * Props: `items` (strings, or `{ value, label, disabled }`: `value` is the text
 * filled in, `label` what the list shows), `value` / `defaultValue` /
 * `onValueChange` (`string`), `onSearchChange(text)` for suggestions fetched by the
 * app (local filtering turns off), `loading`, `label` (accessible name when no
 * visible label points at it), `placeholder`, `emptyLabel`, `name`, `disabled`, `id`.
 *
 * Parts, for a custom layout: Autocomplete, AutocompleteInput, AutocompleteContent,
 * AutocompleteItem, AutocompleteEmpty. Without children it renders
 * `<AutocompleteInput /><AutocompleteContent />`.
 *
 *   <Autocomplete label="City" items={cities} value={city} onValueChange={setCity} />
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import {
  type FieldSize,
  fieldHeight,
  fieldList,
  fieldListEdges,
  fieldListNote,
  fieldOption,
  fieldPane,
  fieldSearchFrame,
  fieldSearchInput,
} from "@/registry/base/lib/field-styles";
import { Command, CommandEmpty, CommandItem, CommandList } from "@/registry/base/ui/command";
import { filterOptions, SearchFieldInput } from "@/registry/base/ui/multi-select";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface AutocompleteOption {
  /** The text filled in when chosen. */
  value: string;
  /** What the list shows and filtering matches (default: `value`). */
  label?: string;
  disabled?: boolean;
}

export interface AutocompleteProps {
  items: readonly (string | AutocompleteOption)[];
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  /** Called on every keystroke; giving it turns local filtering off (the app filters, e.g. on the server). */
  onSearchChange?(text: string): void;
  loading?: boolean;
  loadingLabel?: React.ReactNode;
  /** Accessible name of the field when no `<label for>` names it. */
  label?: string;
  placeholder?: string;
  emptyLabel?: React.ReactNode;
  disabled?: boolean;
  /** Height, on the scale shared by every control. */
  size?: FieldSize;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  name?: string;
  id?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  className?: string;
  children?: React.ReactNode;
}

type Suggestion = { value: string; label: string; disabled?: boolean };

const toSuggestion = (item: string | AutocompleteOption): Suggestion =>
  typeof item === "string" ? { value: item, label: item } : { ...item, label: item.label ?? item.value };

/** No suggestion highlighted: a value no item has, so cmdk neither selects nor auto-selects one. */
const NONE = "\u0000";

interface AutocompleteContextValue extends AutocompleteProps {
  value: string;
  setText(text: string): void;
  open: boolean;
  setOpen(open: boolean): void;
  matches: Suggestion[];
  pick(value: string): void;
  highlighted: boolean;
  anchor: React.RefObject<HTMLDivElement | null>;
  list: React.RefObject<HTMLDivElement | null>;
}

const AutocompleteContext = React.createContext<AutocompleteContextValue | null>(null);

function useAutocomplete() {
  const context = React.useContext(AutocompleteContext);
  if (!context) throw new Error("Autocomplete parts must be inside <Autocomplete>.");
  return context;
}

function Autocomplete(props: AutocompleteProps) {
  const { items, value: valueProp, defaultValue = "", onValueChange, onSearchChange, disabled, children } = props;
  const [value, setValue] = useControllableState<string>({ value: valueProp, defaultValue, onChange: onValueChange });
  const [open, setOpen] = React.useState(false);
  const anchor = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);

  const suggestions = items.map(toSuggestion);
  const matches = onSearchChange ? suggestions : filterOptions(suggestions, value);

  // Nothing is highlighted until the arrows (or the pointer) move to a suggestion.
  const signature = `${open}|${value}|${matches.map((item) => item.value).join("\u0001")}`;
  const [highlight, setHighlight] = React.useState({ signature: "", value: NONE });
  const current = highlight.signature === signature ? highlight.value : NONE;
  if (highlight.signature !== signature) setHighlight({ signature, value: NONE });

  const context: AutocompleteContextValue = {
    ...props,
    value,
    setText: (text) => {
      setValue(text);
      setOpen(true);
      onSearchChange?.(text);
    },
    open: open && !disabled,
    setOpen,
    matches,
    pick: (next) => {
      setValue(next);
      setOpen(false);
    },
    highlighted: current !== NONE,
    anchor,
    list,
  };

  return (
    <AutocompleteContext.Provider value={context}>
      <Command
        data-slot="autocomplete"
        shouldFilter={false}
        loop
        value={current}
        onValueChange={(next) => setHighlight({ signature, value: next })}
        // Behaviour only: the frame inside draws the surface.
        data-fx-aware={undefined}
        data-fx-surface={undefined}
        className="h-auto overflow-visible bg-transparent"
      >
        <Popover open={context.open} onOpenChange={setOpen}>
          {children ?? (
            <>
              <AutocompleteInput className={props.className} />
              <AutocompleteContent />
            </>
          )}
        </Popover>
      </Command>
      {props.name ? <input type="hidden" name={props.name} disabled={disabled} value={value} /> : null}
    </AutocompleteContext.Provider>
  );
}

function AutocompleteInput({
  className,
  effect: effectProp,
  ...props
}: React.ComponentProps<"div"> & { effect?: EffectProp }) {
  const ctx = useAutocomplete();
  const effect = effectProp ?? ctx.effect;
  const { label, placeholder, disabled, value, setText, open, setOpen, highlighted, anchor, list } = ctx;
  return (
    <PopoverAnchor asChild>
      <div
        ref={anchor}
        data-slot="autocomplete-input"
        data-size={ctx.size ?? "default"}
        data-field=""
        data-state={open ? "open" : "closed"}
        {...effectProps(effect)}
        className={cn(fieldSearchFrame, fieldHeight[ctx.size ?? "default"], effectClass(effect), className)}
        {...props}
      >
        <SearchFieldInput
          id={ctx.id}
          open={open}
          listRef={list}
          aria-label={ctx["aria-labelledby"] ? undefined : label}
          aria-labelledby={ctx["aria-labelledby"]}
          aria-describedby={ctx["aria-describedby"]}
          aria-invalid={ctx["aria-invalid"]}
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          onValueChange={setText}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) setOpen(true);
            else if (event.key === "Home" || event.key === "End") event.stopPropagation();
            else if (event.key === "Enter" && !(open && highlighted)) {
              // Nothing to fill in: keep the text, close, and let a surrounding form submit.
              event.stopPropagation();
              setOpen(false);
            }
          }}
          className={fieldSearchInput}
        />
      </div>
    </PopoverAnchor>
  );
}

function AutocompleteContent({
  className,
  children,
  onMouseDown,
  ...props
}: React.ComponentProps<typeof PopoverContent>) {
  const { matches, anchor, list, effect } = useAutocomplete();
  const listRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      list.current = node;
      return fieldListEdges(node);
    },
    [list],
  );
  return (
    <PopoverContent
      align="start"
      effect={effect}
      className={cn(fieldPane, className)}
      onOpenAutoFocus={(event) => event.preventDefault()}
      onInteractOutside={(event) => {
        if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault();
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        // Keeps focus in the field while a suggestion is clicked.
        event.preventDefault();
      }}
      {...props}
    >
      <CommandList ref={listRef} data-slot="autocomplete-content" className={fieldList}>
        {children ?? (
          <>
            <AutocompleteEmpty />
            {matches.map((item) => (
              <AutocompleteItem key={item.value} value={item.value} disabled={item.disabled}>
                {item.label}
              </AutocompleteItem>
            ))}
          </>
        )}
      </CommandList>
    </PopoverContent>
  );
}

/** One suggestion; choosing it fills the field with `value`. */
function AutocompleteItem({
  value,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CommandItem>, "value" | "onSelect"> & { value: string }) {
  const { pick } = useAutocomplete();
  return (
    <CommandItem
      data-slot="autocomplete-item"
      value={value}
      onSelect={() => pick(value)}
      className={cn(fieldOption, "pr-2", className)}
      {...props}
    >
      {typeof (children ?? value) === "string" ? (
        <span className="min-w-0 truncate">{children ?? value}</span>
      ) : (
        children
      )}
    </CommandItem>
  );
}

function AutocompleteEmpty({ className, children, ...props }: React.ComponentProps<typeof CommandEmpty>) {
  const { loading, loadingLabel = "Loading…", emptyLabel = "No suggestions." } = useAutocomplete();
  return (
    <CommandEmpty data-slot="autocomplete-empty" className={cn(fieldListNote, className)} {...props}>
      {children ?? (loading ? loadingLabel : emptyLabel)}
    </CommandEmpty>
  );
}

export { Autocomplete, AutocompleteContent, AutocompleteEmpty, AutocompleteInput, AutocompleteItem };
