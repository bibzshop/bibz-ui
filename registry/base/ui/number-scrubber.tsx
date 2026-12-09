"use client";

/**
 * NumberScrubber — Hairline-inspired horizontal drag-to-scrub numeric input.
 * Drag the label or handle left/right to scrub smoothly (`Shift` = 10× coarse,
 * `Alt` = 0.1× precision), click the value or double-click anywhere to type
 * directly, or use arrow keys. Shows an animated progress fill when `min` and
 * `max` are bounded, tabular numerals, optional `prefix`/`suffix`/`unit`, and
 * material surface effects (`effect`).
 *
 * Props: `value` / `defaultValue` / `onValueChange`, `min`, `max`, `step`,
 * `sensitivity` (px per step), `label`, `prefix`, `suffix`, `unit`, `precision`,
 * `showProgress`, `size` (`sm` | `default` | `lg`), `effect` (`ComponentEffect`),
 * `disabled`, `name`, `id`.
 *
 *   <NumberScrubber label="Width" value={width} onValueChange={setWidth} min={64} max={640} unit="px" />
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { addExact, clamp, decimalsOf, normalizeNumber, parseDecimal } from "@/registry/base/lib/number-math";
import { MoveHorizontal } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export type NumberScrubberSize = "sm" | "default" | "lg";

const SIZE_CLASS: Record<NumberScrubberSize, string> = {
  sm: "h-8 text-xs px-2.5",
  default: "h-9 text-sm px-3",
  lg: "h-10 text-sm px-3.5",
};

export interface NumberScrubberProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "prefix"> {
  value?: number;
  defaultValue?: number;
  onValueChange?(value: number): void;
  min?: number;
  max?: number;
  step?: number;
  /** Horizontal pixels of pointer movement per single step. Default `4`. */
  sensitivity?: number;
  /** Visible inline label & drag handle inside the scrubber control. */
  label?: string;
  /** Leading adornment before the number (e.g. `"€"`, `"$"`). */
  prefix?: React.ReactNode;
  /** Trailing adornment after the number. Falls back to `unit`. */
  suffix?: React.ReactNode;
  /** Convenience shorthand for a trailing unit label (`"px"`, `"%"`, `"ms"`, `"€"`). */
  unit?: string;
  /** Override decimal precision for display. Defaults to the step's decimal places. */
  precision?: number;
  /** BCP 47 locale for number formatting. */
  locale?: string;
  /** Custom formatter for the displayed value. */
  formatValue?(value: number): string;
  /** Render a hairline progress bar fill behind the value when `min` and `max` are set. Default `true`. */
  showProgress?: boolean;
  /** Control height preset. */
  size?: NumberScrubberSize;
  /** Material surface modifier (`glass`, `dither`, `afterglow`, `grainient`, `dot`). */
  effect?: ComponentEffect;
  disabled?: boolean;
  name?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

function roundTo(n: number, decimals: number): number {
  const safe = Math.min(Math.max(decimals, 0), 10);
  return Number(n.toFixed(safe));
}

function NumberScrubber({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  min,
  max,
  step = 1,
  sensitivity = 4,
  label,
  prefix,
  suffix,
  unit,
  precision,
  locale,
  formatValue,
  showProgress = true,
  size = "default",
  effect,
  disabled = false,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  ...rest
}: NumberScrubberProps) {
  const m = useMotionPreset();
  const [value, setValue] = useControllableState<number>({
    value: valueProp,
    defaultValue: clamp(defaultValue, min, max),
    onChange: onValueChange,
  });

  const [scrubbing, setScrubbing] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [stepDir, setStepDir] = React.useState<1 | -1>(1);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const dragRef = React.useRef<{
    pointerId: number;
    startX: number;
    startValue: number;
    moved: boolean;
    clickedValue: boolean;
  } | null>(null);

  const baseDecimals = precision ?? decimalsOf(step);
  const trailing = suffix ?? unit;

  const formatted = React.useMemo(() => {
    if (formatValue) return formatValue(value);
    const displayDecimals = Math.max(baseDecimals, decimalsOf(value));
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: baseDecimals,
      maximumFractionDigits: Math.min(displayDecimals, 4),
    }).format(value);
  }, [formatValue, value, baseDecimals, locale]);

  const bounded = min !== undefined && max !== undefined && max > min;
  const progressRatio = bounded ? clamp((value - min) / (max - min), 0, 1) : 0;

  React.useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const enterEdit = (initialText?: string) => {
    if (disabled) return;
    setDraft(initialText ?? String(value));
    setEditing(true);
  };

  const commitDraft = () => {
    setEditing(false);
    const parsed = parseDecimal(draft);
    if (parsed === undefined) return;
    const normalized = normalizeNumber(parsed, { step: undefined, min, max });
    const rounded = roundTo(normalized, Math.max(baseDecimals, decimalsOf(parsed)));
    if (rounded !== value) {
      setStepDir(rounded > value ? 1 : -1);
      setValue(rounded);
    }
  };

  const nudge = (direction: 1 | -1, multiplier = 1) => {
    if (disabled) return;
    const delta = roundTo(direction * step * multiplier, baseDecimals + (multiplier < 1 ? 2 : 0));
    const next = clamp(addExact(value, delta), min, max);
    if (next !== value) {
      setStepDir(direction);
      setValue(next);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || editing || event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    const clickedValue = Boolean(target?.closest('[data-slot="number-scrubber-value"]'));
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startValue: value,
      moved: false,
      clickedValue,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignored in non-browser environments (e.g. happy-dom).
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < 3) return;
    if (!drag.moved) {
      drag.moved = true;
      setScrubbing(true);
    }
    const multiplier = event.shiftKey ? 10 : event.altKey ? 0.1 : 1;
    const steps = Math.trunc(dx / Math.max(1, sensitivity));
    const precisionDigits = baseDecimals + (event.altKey ? 1 : 0);
    const rawNext = roundTo(drag.startValue + steps * step * multiplier, precisionDigits);
    const next = clamp(rawNext, min, max);
    if (next !== value) {
      setStepDir(next > value ? 1 : -1);
      setValue(next);
    }
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setScrubbing(false);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignored in non-browser environments.
    }
    if (!cancelled && !drag.moved && drag.clickedValue) {
      enterEdit();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || editing) return;
    const multiplier = event.shiftKey ? 10 : event.altKey ? 0.1 : 1;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      nudge(1, multiplier);
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      nudge(-1, multiplier);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      nudge(1, 10);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      nudge(-1, 10);
    } else if (event.key === "Home" && min !== undefined) {
      event.preventDefault();
      setStepDir(-1);
      setValue(min);
    } else if (event.key === "End" && max !== undefined) {
      event.preventDefault();
      setStepDir(1);
      setValue(max);
    } else if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      enterEdit();
    } else if (/^[\d.,-]$/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      enterEdit(event.key);
    }
  };

  const accessibleName = ariaLabel ?? label ?? "Number";

  return (
    <div
      id={id}
      role="spinbutton"
      tabIndex={disabled || editing ? -1 : 0}
      aria-label={accessibleName}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={`${prefix ? `${String(prefix)}` : ""}${formatted}${trailing ? ` ${String(trailing)}` : ""}`}
      aria-disabled={disabled || undefined}
      aria-invalid={ariaInvalid}
      data-slot="number-scrubber"
      data-scrubbing={scrubbing ? "true" : undefined}
      data-editing={editing ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerCancel={(e) => endPointer(e, true)}
      onDoubleClick={() => enterEdit()}
      onKeyDown={handleKeyDown}
      {...effectProps(effect)}
      className={cn(
        "group/scrubber relative isolate flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-(--field-radius) border border-input bg-field shadow-(--field-shadow) select-none outline-none transition-[border-color,box-shadow,background-color]",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "data-[scrubbing=true]:border-primary/70 data-[scrubbing=true]:ring-[3px] data-[scrubbing=true]:ring-primary/20",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        !disabled && !editing && "cursor-ew-resize touch-none",
        disabled && "pointer-events-none cursor-not-allowed opacity-50",
        SIZE_CLASS[size],
        effectClass(effect),
        className,
      )}
      {...rest}
    >
      {/* Animated hairline progress fill behind value when min & max are provided */}
      {bounded && showProgress ? (
        <motion.div
          aria-hidden
          data-slot="number-scrubber-fill"
          initial={false}
          animate={{ width: `${(progressRatio * 100).toFixed(2)}%` }}
          transition={scrubbing ? { duration: 0.03, ease: "linear" } : m.spring.snappy}
          className={cn(
            "pointer-events-none absolute inset-y-0 start-0 -z-10 border-e transition-colors",
            scrubbing
              ? "border-primary/60 bg-primary/18"
              : "border-primary/30 bg-primary/10 group-hover/scrubber:bg-primary/14",
          )}
        />
      ) : null}

      {/* Left: Drag handle & inline label */}
      <div
        data-slot="number-scrubber-handle"
        className="flex min-w-0 items-center gap-1.5 text-muted-foreground transition-colors group-hover/scrubber:text-foreground group-data-[scrubbing=true]/scrubber:text-primary"
      >
        <MoveHorizontal
          className={cn(
            "size-3.5 shrink-0 opacity-60 transition-all group-hover/scrubber:opacity-100",
            scrubbing && "scale-110 opacity-100 text-primary",
          )}
          aria-hidden
        />
        {label ? <span className="truncate text-xs font-medium">{label}</span> : null}
      </div>

      {/* Right: Prefix + Value (rolling readout or inline text input) + Suffix/Unit */}
      <div
        data-slot="number-scrubber-value"
        className={cn(
          "ms-auto flex shrink-0 items-center gap-1 font-mono tabular-nums",
          !disabled && !editing && "cursor-text",
        )}
      >
        {prefix ? (
          <span className="text-xs text-muted-foreground select-none" aria-hidden>
            {prefix}
          </span>
        ) : null}

        {editing ? (
          <input
            ref={inputRef}
            type="text"
            inputMode={baseDecimals > 0 ? "decimal" : "numeric"}
            aria-label={accessibleName}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                commitDraft();
              } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                setEditing(false);
              }
            }}
            className="h-6 w-16 rounded-xs border border-primary/50 bg-background/90 px-1 text-end font-mono text-foreground tabular-nums outline-none"
          />
        ) : (
          <span className="relative inline-flex h-5 items-center overflow-hidden font-medium text-foreground">
            {scrubbing ? (
              <span className="leading-none tabular-nums">{formatted}</span>
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={formatted}
                  initial={{ opacity: 0.35, y: m.reduced ? 0 : stepDir * 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: m.reduced ? 0 : -stepDir * 5 }}
                  transition={{ duration: m.duration.instant }}
                  className="block leading-none tabular-nums"
                >
                  {formatted}
                </motion.span>
              </AnimatePresence>
            )}
          </span>
        )}

        {trailing ? (
          <span className="text-xs text-muted-foreground select-none" aria-hidden>
            {trailing}
          </span>
        ) : null}
      </div>

      {name ? <input type="hidden" name={name} value={String(value)} /> : null}
    </div>
  );
}

export { NumberScrubber };
