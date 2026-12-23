"use client";

/**
 * Combobox — one value from a list you can search: the single-value sibling of
 * `multi-select` (same field, same list, same filtering), on `popover` + `command`.
 *
 * Props: `options` (`value`, `label`, `disabled`), `value` / `defaultValue` /
 * `onValueChange` (`string | null`), `label` (accessible name when no visible
 * label points at it), `placeholder`, `emptyLabel`, `clearable` (default true),
 * `loading` + `onSearchChange(query)` for options fetched by the app (local
 * filtering turns off), `onCreate(query)` to offer "Create …" for a typed
 * value, `name` (a hidden input for native forms), `size` (`sm` | `default` | `lg`), `disabled`.
 *
 * Parts, for a custom layout: Combobox, ComboboxInput, ComboboxContent,
 * ComboboxItem, ComboboxEmpty, ComboboxLoading, ComboboxCreate; `useCombobox()`
 * reads the state (query, matches, select). Without children it renders
 * `<ComboboxInput /><ComboboxContent />`.
 *
 *   <Combobox label="Framework" options={frameworks} value={value} onValueChange={setValue} />
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import {
  type FieldSize,
  fieldButton,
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
import {
  filterOptions,
  labelOf,
  MultiSelectItem,
  type MultiSelectOption,
  SearchFieldInput,
} from "@/registry/base/ui/multi-select";
import { Popover, PopoverAnchor, PopoverContent } from "@/registry/base/ui/popover";
import { Spinner } from "@/registry/base/ui/spinner";
import { ChevronDown, Plus, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type ComboboxOption = MultiSelectOption;

export interface ComboboxProps {
  options: readonly ComboboxOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?(value: string | null): void;
  /** Accessible name of the search field when no `<label for>` names it. */
  label?: string;
  placeholder?: string;
  emptyLabel?: React.ReactNode;
  loading?: boolean;
  loadingLabel?: React.ReactNode;
  /** Called on every keystroke; giving it turns local filtering off (the app filters, e.g. on the server). */
  onSearchChange?(query: string): void;
  /** Offers "Create …" for a typed value that matches no option. */
  onCreate?(query: string): void;
  createLabel?: (query: string) => React.ReactNode;
  clearable?: boolean;
  clearLabel?: string;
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

interface ComboboxContextValue extends ComboboxProps {
  value: string | null;
  open: boolean;
  setOpen(open: boolean): void;
  /** What the user typed since the list opened; empty shows every option. */
  query: string;
  setQuery(query: string): void;
  typing: boolean;
  matches: ComboboxOption[];
  selectedLabel: string;
  select(value: string | null, label?: string): void;
  anchor: React.RefObject<HTMLDivElement | null>;
  list: React.RefObject<HTMLDivElement | null>;
}

const ComboboxContext = React.createContext<ComboboxContextValue | null>(null);

function useCombobox() {
  const context = React.useContext(ComboboxContext);
  if (!context) throw new Error("Combobox parts must be inside <Combobox>.");
  return context;
}

function Combobox(props: ComboboxProps) {
  const { options, value: valueProp, defaultValue = null, onValueChange, onSearchChange, disabled, children } = props;
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [open, setOpenState] = React.useState(false);
  const [query, setQueryState] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  // Labels of values picked from custom items or async results that are no longer in `options`.
  const [picked, setPicked] = React.useState<Record<string, string>>({});
  const anchor = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);

  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) {
      setTyping(false);
      setQueryState("");
    }
  };
  const setQuery = (next: string) => {
    setQueryState(next);
    setTyping(true);
    setOpenState(true);
    onSearchChange?.(next);
  };
  const select = (next: string | null, label?: string) => {
    if (next !== null && label) setPicked((all) => ({ ...all, [next]: label }));
    setValue(next);
    setOpen(false);
  };

  const filter = typing ? query : "";
  const matches = onSearchChange ? [...options] : filterOptions(options, filter);
  const selectedLabel = value === null ? "" : (picked[value] ?? labelOf(options, value));

  // The highlighted option: the chosen one on opening, the first match while typing.
  const firstMatch = matches.find((option) => !option.disabled)?.value;
  const signature = `${open}|${typing}|${query}|${matches.map((option) => option.value).join("\u0000")}`;
  const [highlight, setHighlight] = React.useState({ signature: "", value: "" });
  let highlighted = highlight.value;
  if (highlight.signature !== signature) {
    const chosen = !typing && value !== null && matches.some((option) => option.value === value) ? value : undefined;
    highlighted = chosen ?? firstMatch ?? (props.onCreate && query.trim() ? `create:${query.trim()}` : "");
    setHighlight({ signature, value: highlighted });
  }

  const context: ComboboxContextValue = {
    ...props,
    value,
    open: open && !disabled,
    setOpen,
    query,
    setQuery,
    typing,
    matches,
    selectedLabel,
    select,
    anchor,
    list,
  };

  return (
    <ComboboxContext.Provider value={context}>
      <Command
        shouldFilter={false}
        loop
        value={highlighted}
        onValueChange={(next) => setHighlight({ signature, value: next })}
        // Behaviour only: the frame inside draws the surface.
        data-fx-aware={undefined}
        data-fx-surface={undefined}
        className="h-auto overflow-visible bg-transparent"
      >
        <Popover open={context.open} onOpenChange={setOpen}>
          {children ?? (
            <>
              <ComboboxInput className={props.className} />
              <ComboboxContent />
            </>
          )}
        </Popover>
      </Command>
      {props.name ? <input type="hidden" name={props.name} disabled={disabled} value={value ?? ""} /> : null}
    </ComboboxContext.Provider>
  );
}

function ComboboxInput({
  className,
  effect: effectProp,
  ...props
}: React.ComponentProps<"div"> & { effect?: EffectProp }) {
  const ctx = useCombobox();
  const effect = effectProp ?? ctx.effect;
  const {
    label,
    placeholder = "Search…",
    disabled,
    size = "default",
    loading,
    clearable = true,
    clearLabel = "Clear",
    value,
    open,
    setOpen,
    typing,
    query,
    setQuery,
    selectedLabel,
    select,
    anchor,
    list,
  } = ctx;
  return (
    <PopoverAnchor asChild>
      <div
        ref={anchor}
        data-slot="combobox-input"
        data-state={open ? "open" : "closed"}
        data-size={size}
        data-field=""
        {...effectProps(effect)}
        className={cn(
          "group/combobox",
          fieldSearchFrame,
          fieldHeight[size],
          "gap-0.5 pe-2",
          effectClass(effect),
          className,
        )}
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
          value={typing ? query : selectedLabel}
          onValueChange={setQuery}
          onFocus={(event) => event.currentTarget.select()}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) setOpen(true);
          }}
          className={fieldSearchInput}
        />
        {loading ? <Spinner data-slot="combobox-loading-indicator" className="mx-1 text-muted-foreground" /> : null}
        {clearable && value !== null && !disabled ? (
          <button
            type="button"
            data-slot="combobox-clear"
            aria-label={clearLabel}
            onClick={() => select(null)}
            className={fieldButton}
          >
            <X aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          data-slot="combobox-trigger"
          disabled={disabled}
          onClick={() => setOpen(!open)}
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none"
        >
          <ChevronDown className="size-4 transition-[rotate] duration-(--nerve-trail) ease-(--nerve-ease-trail) motion-reduced:transition-none group-data-[state=open]/combobox:rotate-180" />
        </button>
      </div>
    </PopoverAnchor>
  );
}

function ComboboxContent({ className, children, ...props }: React.ComponentProps<typeof PopoverContent>) {
  const { matches, value, select, anchor, list, effect } = useCombobox();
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
      {...props}
    >
      <CommandList ref={listRef} data-slot="combobox-content" className={fieldList}>
        {children ?? (
          <>
            <ComboboxLoading />
            <ComboboxEmpty />
            {matches.map((option) => (
              <MultiSelectItem
                key={option.value}
                data-slot="combobox-item"
                value={option.value}
                disabled={option.disabled}
                selected={option.value === value}
                onSelect={() => select(option.value, option.label)}
              >
                {option.label}
              </MultiSelectItem>
            ))}
            <ComboboxCreate />
          </>
        )}
      </CommandList>
    </PopoverContent>
  );
}

/** One option. `label` is what the field shows once chosen (default: the text of `children`). */
function ComboboxItem({
  value: itemValue,
  label,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CommandItem>, "value" | "onSelect"> & { value: string; label?: string }) {
  const { value, select } = useCombobox();
  return (
    <MultiSelectItem
      data-slot="combobox-item"
      value={itemValue}
      selected={itemValue === value}
      onSelect={() => select(itemValue, label ?? (typeof children === "string" ? children : itemValue))}
      {...props}
    >
      {children ?? label ?? itemValue}
    </MultiSelectItem>
  );
}

function ComboboxEmpty({ className, children, ...props }: React.ComponentProps<typeof CommandEmpty>) {
  const { loading, emptyLabel = "No results." } = useCombobox();
  if (loading) return null;
  return (
    <CommandEmpty data-slot="combobox-empty" className={cn(fieldListNote, className)} {...props}>
      {children ?? emptyLabel}
    </CommandEmpty>
  );
}

function ComboboxLoading({ className, children, ...props }: React.ComponentProps<"div">) {
  const { loading, loadingLabel = "Loading…" } = useCombobox();
  if (!loading) return null;
  return (
    <div data-slot="combobox-loading" role="status" className={cn(fieldListNote, className)} {...props}>
      <Spinner aria-hidden />
      {children ?? loadingLabel}
    </div>
  );
}

/** "Create …" for a typed value no option matches; shown only with `onCreate`. */
function ComboboxCreate({ className, ...props }: Omit<React.ComponentProps<typeof CommandItem>, "value" | "onSelect">) {
  const {
    onCreate,
    createLabel = (query) => `Create "${query}"`,
    typing,
    query,
    options,
    loading,
    select,
  } = useCombobox();
  const typed = query.trim();
  const exists = options.some((option) => option.label.toLowerCase() === typed.toLowerCase());
  if (!onCreate || !typing || typed === "" || exists || loading) return null;
  return (
    <CommandItem
      data-slot="combobox-create"
      value={`create:${typed}`}
      className={cn(fieldOption, className)}
      onSelect={() => {
        onCreate(typed);
        select(typed, typed);
      }}
      {...props}
    >
      <Plus aria-hidden />
      <span className="truncate">{createLabel(typed)}</span>
    </CommandItem>
  );
}

export {
  Combobox,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxLoading,
  useCombobox,
};
