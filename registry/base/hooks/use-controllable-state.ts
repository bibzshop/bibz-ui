/**
 * useControllableState — one state that is either controlled (`value` given) or
 * uncontrolled (`defaultValue`), with a single `onChange` either way.
 * Shared by the form primitives (combobox, date-picker, tags-input, rating…).
 */
import * as React from "react";

export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T | undefined;
  defaultValue: T;
  onChange?: ((value: T) => void) | undefined;
}): [T, (next: T | ((previous: T) => T)) => void] {
  const [inner, setInner] = React.useState<T>(defaultValue);
  const current = value !== undefined ? value : inner;
  const latest = React.useRef(current);
  latest.current = current;
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  const set = React.useCallback((next: T | ((previous: T) => T)) => {
    const resolved = typeof next === "function" ? (next as (previous: T) => T)(latest.current) : next;
    if (Object.is(resolved, latest.current)) return;
    latest.current = resolved;
    // Kept in step even when controlled, so a parent that clears to `undefined` sees the cleared value.
    setInner(resolved);
    onChangeRef.current?.(resolved);
  }, []);
  return [current, set];
}
