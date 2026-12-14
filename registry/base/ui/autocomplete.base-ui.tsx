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
 *
 * Base UI twin of `autocomplete.tsx` (docs/primitives.md): Autocomplete, filtered
 * here (`filterOptions`) so both libraries suggest the same; the look and the
 * `data-slot`s of the `popover` + `command` version, with cmdk's `data-selected`.
 * Unlike Radix, arrow keys reach a disabled suggestion (Base UI's choice); it still can't be chosen.
 */
import { Autocomplete as AutocompletePrimitive } from "@base-ui/react/autocomplete";
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { filterOptions, searchFieldFrameClassName } from "@/registry/base/ui/multi-select";
import { openState, renderPart } from "@/registry/core/lib/render-part";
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

interface AutocompleteContextValue extends AutocompleteProps {
  value: string;
  matches: Suggestion[];
  open: boolean;
  anchor: React.RefObject<HTMLDivElement | null>;
}

const AutocompleteContext = React.createContext<AutocompleteContextValue | null>(null);

function useAutocomplete() {
  const context = React.useContext(AutocompleteContext);
  if (!context) throw new Error("Autocomplete parts must be inside <Autocomplete>.");
  return context;
}

function Autocomplete(props: AutocompleteProps) {
  const { items, value: valueProp, defaultValue = "", onValueChange, onSearchChange, disabled, name, children } = props;
  const [value, setValue] = useControllableState<string>({ value: valueProp, defaultValue, onChange: onValueChange });
  const anchor = React.useRef<HTMLDivElement>(null);
  const suggestions = items.map(toSuggestion);
  const matches = onSearchChange ? suggestions : filterOptions(suggestions, value);
  return (
    <AutocompleteContext.Provider value={{ ...props, value, matches, open: false, anchor }}>
      <AutocompletePrimitive.Root
        items={matches.map((item) => item.value)}
        filter={null}
        value={value}
        onValueChange={(next, details) => {
          setValue(next);
          if (details.reason === "input-change") onSearchChange?.(next);
        }}
        disabled={disabled}
        name={name}
      >
        <div
          data-slot="autocomplete"
          data-fx-surface=""
          className={cn(
            "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover surface-overlay text-popover-foreground",
            "h-auto overflow-visible bg-transparent",
          )}
        >
          {children ?? (
            <>
              <AutocompleteInput />
              <AutocompleteContent />
            </>
          )}
        </div>
      </AutocompletePrimitive.Root>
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
  return (
    <AutocompletePrimitive.InputGroup
      ref={ctx.anchor}
      data-slot="autocomplete-input"
      {...effectProps(effect)}
      className={cn(
        searchFieldFrameClassName,
        "h-9 flex-nowrap",
        ctx.disabled && "pointer-events-none opacity-50",
        effectClass(effect),
        className,
      )}
      render={renderPart("div", {}, openState)}
      {...props}
    >
      <AutocompletePrimitive.Input
        id={ctx.id}
        aria-label={ctx["aria-labelledby"] ? undefined : ctx.label}
        aria-labelledby={ctx["aria-labelledby"]}
        aria-describedby={ctx["aria-describedby"]}
        aria-invalid={ctx["aria-invalid"]}
        placeholder={ctx.placeholder}
        className="h-7 min-w-0 flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-muted-foreground md:text-sm"
      />
    </AutocompletePrimitive.InputGroup>
  );
}

function AutocompleteContent({ className, style, children, ...props }: React.ComponentProps<"div">) {
  const { matches, effect } = useAutocomplete();
  return (
    <AutocompletePrimitive.Portal>
      <AutocompletePrimitive.Positioner className="z-50" align="start" sideOffset={4}>
        <AutocompletePrimitive.Popup
          data-slot="popover-content"
          data-fx-surface=""
          {...effectProps(effect)}
          className={cn(
            "z-50 w-72 max-w-[calc(100vw-1rem)] origin-(--radix-popover-content-transform-origin) rounded-(--overlay-radius) border bg-popover p-4 text-popover-foreground shadow-(--overlay-shadow) surface-overlay outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            effectClass(effect),
            "w-(--radix-popover-trigger-width) p-1",
            className,
          )}
          style={
            {
              "--radix-popover-content-transform-origin": "var(--transform-origin)",
              "--radix-popover-content-available-height": "var(--available-height)",
              "--radix-popover-trigger-width": "var(--anchor-width)",
              "--radix-popper-anchor-width": "var(--anchor-width)",
              ...style,
            } as React.CSSProperties
          }
          render={renderPart("div", {}, openState)}
          {...props}
        >
          <AutocompletePrimitive.List
            data-slot="autocomplete-content"
            className={cn("max-h-[300px] scroll-py-1 overflow-x-hidden overflow-y-auto")}
          >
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
          </AutocompletePrimitive.List>
        </AutocompletePrimitive.Popup>
      </AutocompletePrimitive.Positioner>
    </AutocompletePrimitive.Portal>
  );
}

/** One suggestion; choosing it fills the field with `value`. */
function AutocompleteItem({
  value,
  disabled,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { value: string; disabled?: boolean }) {
  return (
    <AutocompletePrimitive.Item
      value={value}
      disabled={disabled}
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        "truncate",
        className,
      )}
      render={renderPart("div", {}, (state: { highlighted: boolean; disabled: boolean }) => ({
        "data-slot": "autocomplete-item",
        "data-selected": String(state.highlighted),
        "data-disabled": String(state.disabled),
      }))}
      {...props}
    >
      {children ?? value}
    </AutocompletePrimitive.Item>
  );
}

function AutocompleteEmpty({ className, children, ...props }: React.ComponentProps<"div">) {
  const { loading, loadingLabel = "Loading…", emptyLabel = "No suggestions.", matches } = useAutocomplete();
  if (matches.length > 0) return null;
  return (
    <AutocompletePrimitive.Empty
      className={cn("py-6 text-center text-sm", "px-2 py-1.5 text-sm text-muted-foreground", className)}
      data-slot="autocomplete-empty"
      {...props}
    >
      {children ?? (loading ? loadingLabel : emptyLabel)}
    </AutocompletePrimitive.Empty>
  );
}

export { Autocomplete, AutocompleteContent, AutocompleteEmpty, AutocompleteInput, AutocompleteItem };
