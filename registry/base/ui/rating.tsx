"use client";

/**
 * Rating — a score in stars (or any icon), as a radio group: arrows change it,
 * Home/End jump, clicking the current value clears it. Half steps optional.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (0 = none), `max` (default
 * 5), `allowHalf`, `readOnly` (an image with a label, no controls),
 * `disabled`, `clearable` (default true), `icon` (an icon component, default
 * `Star`), `size` (`sm` | `default` | `lg`), `label` (the group's accessible
 * name), `getValueLabel(value, max)`, `name` (hidden input).
 * The lit colour is `--warning`; change it with a class on `Rating`
 * (e.g. `**:data-[slot=rating-fill]:text-primary`).
 *
 *   <Rating label="Your rating" value={stars} onValueChange={setStars} allowHalf />
 */
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Star } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const SIZES = { sm: "size-4", default: "size-5", lg: "size-7" } as const;
/** Room around each star: 24 px to press, 40 on touch. */
const HIT = {
  sm: "p-1 pointer-coarse:p-3",
  default: "p-0.5 pointer-coarse:p-2.5",
  lg: "p-0.5 pointer-coarse:p-1.5",
} as const;

export interface RatingProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: number;
  defaultValue?: number;
  onValueChange?(value: number): void;
  max?: number;
  allowHalf?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  size?: keyof typeof SIZES;
  label?: string;
  getValueLabel?(value: number, max: number): string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  name?: string;
}

const defaultValueLabel = (value: number, max: number) => `${value} out of ${max}`;

function Rating({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  allowHalf = false,
  readOnly = false,
  disabled = false,
  clearable = true,
  icon: Icon = Star,
  size = "default",
  label = "Rating",
  getValueLabel = defaultValueLabel,
  effect,
  name,
  className,
  ...props
}: RatingProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [hover, setHover] = React.useState<number | null>(null);
  const group = React.useRef<HTMLDivElement>(null);
  const step = allowHalf ? 0.5 : 1;
  const steps = Array.from({ length: max / step }, (_, i) => (i + 1) * step);
  const interactive = !readOnly && !disabled;
  const shown = hover ?? value;
  // The radio that takes Tab: the checked one, else the first.
  const tabStop = steps.includes(value) ? value : step;

  const focusStep = (next: number) =>
    group.current?.querySelector<HTMLElement>(`[data-slot="rating-item"][data-value="${next}"]`)?.focus();
  const choose = (next: number) => setValue(clearable && next === value ? 0 : next);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      Home: step,
      End: max,
    };
    const target = keys[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = Math.min(max, Math.max(step, target));
    setValue(next);
    focusStep(next);
  };

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role is "img" or "radiogroup", both named by aria-label
    <div
      ref={group}
      data-slot="rating"
      data-readonly={readOnly || undefined}
      data-disabled={disabled || undefined}
      role={readOnly ? "img" : "radiogroup"}
      aria-label={readOnly ? `${label}: ${getValueLabel(value, max)}` : label}
      aria-disabled={disabled || undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      onPointerLeave={() => setHover(null)}
      // Bare stars have no surface: only an effect asked for draws one.
      {...(effect ? effectProps(effect) : {})}
      className={cn(
        "inline-flex items-center rounded-(--field-radius)",
        readOnly && "gap-0.5",
        effect && "px-1 py-0.5",
        disabled && "opacity-50",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {Array.from({ length: max }, (_, index) => {
        const star = index + 1;
        const fill = shown >= star ? 100 : shown >= star - 0.5 ? 50 : 0;
        return (
          <span
            key={star}
            data-slot="rating-star"
            className={cn(
              "relative inline-flex shrink-0 transition-[scale] duration-(--nerve-release) ease-(--nerve-ease-release) motion-reduced:transition-none",
              interactive &&
                "hover:scale-110 active:scale-90 active:duration-(--nerve-press) motion-reduced:hover:scale-100 motion-reduced:active:scale-100",
              !readOnly && HIT[size],
            )}
          >
            <span aria-hidden className={cn("relative", SIZES[size])}>
              <Icon className={cn("text-muted-foreground/50", SIZES[size])} />
              <span
                data-slot="rating-fill"
                className="pointer-events-none absolute inset-y-0 start-0 overflow-hidden text-(--warning)"
                style={{ width: `${fill}%` }}
              >
                <Icon className={cn("fill-current", SIZES[size])} />
              </span>
            </span>
            {readOnly
              ? null
              : (allowHalf ? [star - 0.5, star] : [star]).map((itemValue) => (
                  <button
                    key={itemValue}
                    type="button"
                    role="radio"
                    data-slot="rating-item"
                    data-value={itemValue}
                    aria-checked={value === itemValue}
                    aria-label={getValueLabel(itemValue, max)}
                    tabIndex={interactive && itemValue === tabStop ? 0 : -1}
                    disabled={disabled}
                    onClick={() => choose(itemValue)}
                    onPointerEnter={() => interactive && setHover(itemValue)}
                    className={cn(
                      "absolute inset-y-0 cursor-pointer rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed",
                      allowHalf ? (itemValue === star ? "start-1/2 end-0" : "start-0 end-1/2") : "inset-x-0",
                    )}
                  />
                ))}
          </span>
        );
      })}
      {name ? <input type="hidden" name={name} disabled={disabled} value={value} /> : null}
    </div>
  );
}

export { Rating };
