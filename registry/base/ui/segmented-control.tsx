"use client";

/**
 * SegmentedControl — one choice among a few values, all visible, with an animated sliding thumb and variants.
 *
 * Props: `label` (the group's accessible name), `options` (`value`, `label`,
 * `icon`, `title`, `unavailable` reason, `disabled`, `indicator` dot), `value`,
 * `onValueChange`, `size` (`sm` | `md`), `variant` (`default` | `outline` | `pills`),
 * `iconOnly`, `stretch`, `disabled`, `effect`.
 * Each segment is a real button with `aria-pressed`.
 */
import type * as React from "react";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type SegmentedControlVariant = "default" | "outline" | "pills";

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
  /** Visual framing (`default` | `outline` | `pills`). */
  variant?: SegmentedControlVariant;
  disabled?: boolean;
  /** Icons only: the label moves to the tooltip and to screen readers. */
  iconOnly?: boolean;
  /** Full width, segments of equal width. */
  stretch?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

function SegmentedControl<V extends string>({
  label,
  options,
  value,
  onValueChange,
  size = "md",
  variant = "default",
  disabled = false,
  iconOnly = false,
  stretch = false,
  effect,
  className,
}: SegmentedControlProps<V>) {
  const isPills = variant === "pills";

  return (
    <fieldset
      aria-label={label}
      disabled={disabled}
      data-slot="segmented-control"
      data-variant={variant}
      data-value={value}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "group/segmented relative m-0 max-w-full min-w-0 shrink-0 items-center gap-(--tray-gap) overflow-x-auto p-[max(0px,calc(var(--tray-pad)-1px))] transition-[border-color,box-shadow,background-color] duration-fast ease-standard [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        variant === "default" &&
          "rounded-(--tray-radius) border border-(--tray-line) bg-(--tray-fill) shadow-(--tray-shadow)",
        variant === "outline" && "rounded-(--tray-radius) border border-line bg-transparent",
        variant === "pills" && "rounded-pill border border-(--tray-line) bg-(--tray-fill) shadow-(--tray-shadow)",
        stretch ? "flex w-full" : "inline-flex",
        size === "sm" ? "h-7" : "h-8",
        effectClass(effect),
        className,
      )}
    >
      <SelectionMark
        data-slot="segmented-control-indicator"
        active='button[aria-pressed="true"]'
        className={cn(
          "border border-(--mark-line) bg-(--mark-fill) bg-[image:var(--mark-sheen)] shadow-(--mark-shadow)",
          isPills ? "rounded-pill" : "rounded-(--mark-radius)",
        )}
      />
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
              "group/segment relative z-10 inline-flex h-full shrink-0 cursor-pointer items-center justify-center gap-1 border-0 bg-transparent leading-none font-medium outline-none",
              isPills ? "rounded-pill" : "rounded-(--mark-radius)",
              "text-muted-foreground transition-colors duration-fast ease-standard",
              "hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              "aria-pressed:text-(--mark-text)",
              // Until the mark is placed (server render), the chosen segment wears its look.
              "not-group-data-indicator/segmented:aria-pressed:bg-(--mark-fill) not-group-data-indicator/segmented:aria-pressed:shadow-(--mark-shadow)",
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
                className={cn(
                  "pointer-events-none size-1.5 shrink-0 rounded-full bg-primary transition-colors duration-fast group-aria-pressed/segment:bg-current",
                  // Beside the text, it reads as part of it; alone, the icon wears it on its shoulder.
                  iconOnly ? "absolute top-1/2 left-1/2 -mt-2.5 ml-1" : "ms-0.5",
                )}
              />
            ) : null}
          </button>
        );
      })}
    </fieldset>
  );
}

export { SegmentedControl };
