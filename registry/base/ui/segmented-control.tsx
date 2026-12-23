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
import * as React from "react";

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
  const containerRef = React.useRef<HTMLFieldSetElement | null>(null);
  const buttonRefs = React.useRef(new Map<string, HTMLButtonElement>());
  const [indicator, setIndicator] = React.useState<{ left: number; right: number; forward: boolean } | null>(null);

  const measure = React.useCallback(() => {
    const activeBtn = buttonRefs.current.get(value);
    if (!activeBtn) {
      setIndicator(null);
      return;
    }
    const left = activeBtn.offsetLeft;
    const width = activeBtn.offsetWidth;
    const container = containerRef.current;
    if (width > 0 && container) {
      setIndicator((previous) => ({
        left,
        right: container.clientWidth - left - width,
        forward: previous !== null && left > previous.left,
      }));
    }
  }, [value]);

  React.useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  const isPills = variant === "pills";

  return (
    <fieldset
      ref={containerRef}
      aria-label={label}
      disabled={disabled}
      data-slot="segmented-control"
      data-variant={variant}
      data-value={value}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "relative m-0 max-w-full min-w-0 shrink-0 items-center gap-px overflow-x-auto p-0.5 transition-[border-color,box-shadow,background-color] duration-fast ease-standard [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        variant === "default" && "rounded-(--button-radius) border-0 bg-muted",
        variant === "outline" && "rounded-(--button-radius) border border-line bg-transparent",
        variant === "pills" && "rounded-pill border-0 bg-muted",
        stretch ? "flex w-full" : "inline-flex",
        size === "sm" ? "h-7" : "h-8",
        effectClass(effect),
        className,
      )}
    >
      {indicator ? (
        <span
          aria-hidden="true"
          data-slot="segmented-control-indicator"
          className={cn(
            "pointer-events-none absolute top-0.5 bottom-0.5 bg-thumb shadow-(--button-shadow) transition-[left,right] duration-base ease-spring motion-reduced:transition-none",
            isPills ? "rounded-pill" : "rounded-[calc(var(--button-radius)-2px)]",
            variant === "outline" && "border border-line-strong/50",
          )}
          style={{
            left: `${indicator.left}px`,
            right: `${indicator.right}px`,
            transitionDelay: indicator.forward
              ? "calc(var(--motion-duration-base) * 0.3), 0s"
              : "0s, calc(var(--motion-duration-base) * 0.3)",
          }}
        />
      ) : null}
      {options.map((option) => {
        const active = option.value === value;
        const blocked = option.unavailable !== undefined;
        return (
          <button
            key={option.value}
            ref={(el) => {
              if (el) buttonRefs.current.set(option.value, el);
              else buttonRefs.current.delete(option.value);
            }}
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
              "relative z-10 inline-flex h-full shrink-0 cursor-pointer items-center justify-center gap-1 border-0 bg-transparent leading-none font-medium outline-none",
              isPills ? "rounded-pill" : "rounded-[calc(var(--button-radius)-2px)]",
              "text-muted-foreground transition-colors duration-fast ease-standard",
              "hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              "aria-pressed:text-foreground",
              !indicator && "aria-pressed:bg-thumb aria-pressed:shadow-(--button-shadow)",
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
