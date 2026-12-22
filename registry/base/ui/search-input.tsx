"use client";

/**
 * SearchInput — a search field: icon, clear button, optional shortcut hint
 * (which also focuses the field) and loading state; `onSearch` is debounced.
 *
 * Props: the native input's, plus `value` / `defaultValue` / `onValueChange`
 * (every keystroke), `onSearch(query)` (after `debounce` ms, default 300;
 * Enter and clear call it at once), `loading`, `shortcut` (key names for
 * `KbdShortcut`, e.g. `["mod", "K"]` or `["/"]`; set `shortcutFocus={false}` to
 * show it without binding it), `clearLabel`, `size` (`sm` | `default` | `lg`).
 * While `loading`, the spinner takes the icon's place, so nothing moves.
 *
 *   <SearchInput aria-label="Search issues" shortcut={["mod", "K"]} onSearch={setQuery} loading={isFetching} />
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import type { FieldSize } from "@/registry/base/lib/field-styles";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/base/ui/input-group";
import { detectPlatform, KbdShortcut } from "@/registry/base/ui/kbd";
import { Spinner } from "@/registry/base/ui/spinner";
import { Search, X } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";

export interface SearchInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "type" | "size"> {
  /** Height, on the scale shared by every control: 32, 36 or 40 px. */
  size?: FieldSize;
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  onSearch?(query: string): void;
  debounce?: number;
  loading?: boolean;
  shortcut?: readonly string[];
  shortcutFocus?: boolean;
  clearLabel?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Does `event` press `keys` (`mod` = ⌘ on a Mac, Ctrl elsewhere)? */
function matches(event: KeyboardEvent, keys: readonly string[]) {
  const mac = detectPlatform() === "mac";
  const names = keys.map((k) => k.toLowerCase());
  const key = names.at(-1);
  const wants = (m: string) => names.includes(m);
  const ctrl = wants("ctrl") || (wants("mod") && !mac);
  const meta = wants("meta") || (wants("mod") && mac);
  return (
    event.key.toLowerCase() === key &&
    event.ctrlKey === ctrl &&
    event.metaKey === meta &&
    event.altKey === wants("alt") &&
    (event.shiftKey === wants("shift") || key === "?")
  );
}

const ARIA_KEYS: Record<string, string> = { ctrl: "Control", alt: "Alt", shift: "Shift", meta: "Meta" };
const ariaShortcut = (keys: readonly string[]) =>
  keys
    .map((k) => {
      const key = k.toLowerCase();
      if (key === "mod") return detectPlatform() === "mac" ? "Meta" : "Control";
      return ARIA_KEYS[key] ?? (k.length === 1 ? k.toUpperCase() : k);
    })
    .join("+");

function SearchInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSearch,
  debounce = 300,
  loading = false,
  size,
  shortcut,
  shortcutFocus = true,
  clearLabel = "Clear search",
  effect,
  placeholder = "Search…",
  className,
  disabled,
  onKeyDown,
  ref,
  ...props
}: SearchInputProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const input = React.useRef<HTMLInputElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const onSearchRef = React.useRef(onSearch);
  onSearchRef.current = onSearch;

  React.useEffect(() => () => clearTimeout(timer.current), []);

  React.useEffect(() => {
    if (!shortcut?.length || !shortcutFocus) return;
    const onKey = (event: KeyboardEvent) => {
      if (!matches(event, shortcut)) return;
      const bare = !event.metaKey && !event.ctrlKey && !event.altKey;
      if (bare && isEditable(event.target)) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, shortcutFocus]);

  const searchNow = (query: string) => {
    clearTimeout(timer.current);
    onSearchRef.current?.(query);
  };
  const change = (next: string) => {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearchRef.current?.(next), debounce);
  };
  const clear = () => {
    setValue("");
    searchNow("");
    input.current?.focus();
  };

  return (
    <InputGroup
      data-slot="search-input"
      data-disabled={disabled || undefined}
      size={size}
      effect={effect}
      className={className}
    >
      <InputGroupAddon>
        {loading ? <Spinner data-slot="search-input-loading" className="size-4" /> : <Search aria-hidden />}
      </InputGroupAddon>
      <InputGroupInput
        ref={(node) => {
          input.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        type="search"
        role="searchbox"
        autoComplete="off"
        enterKeyHint="search"
        aria-keyshortcuts={shortcut && shortcutFocus ? ariaShortcut(shortcut) : undefined}
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Enter") searchNow(value);
          else if (event.key === "Escape" && value !== "") {
            event.preventDefault();
            clear();
          }
        }}
        className="[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {value !== "" && !disabled ? (
          <InputGroupButton size="icon-xs" aria-label={clearLabel} onClick={clear}>
            <X aria-hidden />
          </InputGroupButton>
        ) : shortcut?.length ? (
          <KbdShortcut data-slot="search-input-shortcut" keys={shortcut} aria-hidden className="max-sm:hidden" />
        ) : null}
      </InputGroupAddon>
    </InputGroup>
  );
}

export { SearchInput };
