/**
 * SegmentedControl — one choice among a few values, all visible.
 *
 * Props: `label` (the group's accessible name), `options` (`value`, `label`,
 * `icon`, `title`, `unavailable` reason, `disabled`, `indicator` dot), `value`,
 * `onValueChange`, `size` (`sm` | `md`), `iconOnly`, `stretch`, `disabled`.
 * Each segment is a real button with `aria-pressed`.
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

export interface SegmentedOption<V extends string> {
  value: V;
  label: string;
  icon?: React.ReactNode;
  /** Tooltip; the label (or the unavailability reason) by default. */
  title?: string;
  /** Why the segment cannot be chosen: it stays visible and focusable, dimmed, and says why. */
  unavailable?: string;
  /** Truly disabled: no click, no focus. */
  disabled?: boolean;
  /** An accent dot on the segment: something is waiting there. */
  indicator?: boolean;
}

export interface SegmentedControlProps<V extends string> {
  /** Accessible name of the group. */
  label: string;
  options: ReadonlyArray<SegmentedOption<NoInfer<V>>>;
  value: V;
  onValueChange(value: NoInfer<V>): void;
  /** `sm`: 28 px high (headers); `md`: 32 px (settings, toolbars). */
  size?: "sm" | "md";
  disabled?: boolean;
  /** Icons only: the label moves to the tooltip and to screen readers. */
  iconOnly?: boolean;
  /** Full width, segments of equal width. */
  stretch?: boolean;
  className?: string;
}

function SegmentedControl<V extends string>({
  label,
  options,
  value,
  onValueChange,
  size = "md",
  disabled = false,
  iconOnly = false,
  stretch = false,
  className,
}: SegmentedControlProps<V>) {
  return (
    <fieldset
      aria-label={label}
      disabled={disabled}
      data-slot="segmented-control"
      data-value={value}
      className={cn(
        "m-0 max-w-full min-w-0 shrink-0 items-center gap-px overflow-x-auto rounded-(--button-radius) border-0 bg-muted p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        stretch ? "flex w-full" : "inline-flex",
        size === "sm" ? "h-7" : "h-8",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        const blocked = option.unavailable !== undefined;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-disabled={blocked ? true : undefined}
            disabled={disabled || option.disabled === true}
            aria-label={iconOnly ? option.label : undefined}
            title={option.unavailable ?? option.title ?? (iconOnly ? option.label : undefined)}
            data-value={option.value}
            onClick={() => {
              if (!blocked && !active) onValueChange(option.value);
            }}
            className={cn(
              "relative inline-flex h-full shrink-0 cursor-pointer items-center justify-center gap-1 rounded-[calc(var(--button-radius)-2px)] border-0 bg-transparent leading-none outline-none",
              "text-muted-foreground transition-colors duration-fast ease-standard",
              "hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
              "aria-pressed:bg-thumb aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:shadow-(--button-shadow)",
              "[&_svg]:size-3.5 [&_svg]:shrink-0",
              iconOnly ? (size === "sm" ? "w-6" : "w-7") : "px-2.5 text-xs",
              stretch && "flex-1",
              blocked && "cursor-not-allowed opacity-50 hover:text-muted-foreground",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {option.icon}
            {iconOnly ? null : <span className="truncate">{option.label}</span>}
            {option.indicator === true ? (
              <span
                aria-hidden
                className="pointer-events-none absolute top-0.5 right-0.5 size-1.5 rounded-full bg-primary"
              />
            ) : null}
          </button>
        );
      })}
    </fieldset>
  );
}

export { SegmentedControl };
