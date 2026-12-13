"use client";

/**
 * Slider — pick a number or a range by dragging, with optional floating value pill and material effects.
 * Props: `value` / `defaultValue` (array), `min`, `max`, `step`, `onValueChange`,
 * `effect`, `showValue` (`boolean | "hover" | "always"`), `formatValue`, `thumbProps`.
 *
 * UI SDK twin of `slider.tsx` (docs/primitives.md): same props, parts and classes (Radix's array values,
 * `onValueCommit`, `data-orientation`, `data-disabled`). UI SDK positions thumbs in `SliderTrack`, so that is an inner box (`data-slot="slider-control"`)
 * around the visible track and the thumbs; the thumb's focus ring follows its inner range input
 * (`:has(:focus-visible)`), and `thumbProps["aria-valuetext"]` becomes the slider's `format`.
 * `inverted` and `dir` are not supported (the page's direction applies); thumbs never cross.
 */
import {
  SliderControl,
  SliderIndicator,
  Slider as SliderPrimitive,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface SliderProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "dir" | "onChange"> {
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  minStepsBetweenThumbs?: number;
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  inverted?: boolean;
  dir?: "ltr" | "rtl";
  name?: string;
  form?: string;
  "data-slot"?: string;
  thumbProps?: React.ComponentProps<"span">;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
  /** Floating value pill above the active thumb: `true` or `"hover"` on hover/focus/drag, `"always"` permanently. */
  showValue?: boolean | "hover" | "always";
  /** Optional value formatter for the floating pill. */
  formatValue?: (value: number) => React.ReactNode;
}

const asArray = (value: number | readonly number[]) => (typeof value === "number" ? [value] : [...value]);

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  orientation = "horizontal",
  effect,
  showValue = false,
  formatValue,
  thumbProps,
  onValueChange,
  onValueCommit,
  minStepsBetweenThumbs,
  inverted: _inverted,
  dir: _dir,
  "data-slot": slot = "slider",
  ...props
}: SliderProps) {
  const [innerValues, setInnerValues] = React.useState<number[]>(() =>
    Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max],
  );
  const currentValues = Array.isArray(value) ? value : innerValues;

  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = React.useState<number | null>(null);
  const [draggingIndex, setDraggingIndex] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (draggingIndex === null) return;
    const clear = () => setDraggingIndex(null);
    window.addEventListener("pointerup", clear, { once: true });
    window.addEventListener("pointercancel", clear, { once: true });
    return () => {
      window.removeEventListener("pointerup", clear);
      window.removeEventListener("pointercancel", clear);
    };
  }, [draggingIndex]);

  const handleValueChange = (next: number[]) => {
    if (value === undefined) setInnerValues(next);
    onValueChange?.(next);
  };

  const handleValueCommit = (next: number[]) => {
    setDraggingIndex(null);
    onValueCommit?.(next);
  };

  const pillMode = showValue === true ? "hover" : showValue;
  const isDot = effect === "dot";
  const isAfterglow = effect === "afterglow";
  const isGlass = effect === "glass";

  const {
    className: thumbClassName,
    onPointerEnter: thumbOnPointerEnter,
    onPointerLeave: thumbOnPointerLeave,
    onPointerDown: thumbOnPointerDown,
    onFocus: thumbOnFocus,
    onBlur: thumbOnBlur,
    "aria-valuetext": valueText,
    ...restThumbProps
  } = thumbProps ?? {};

  return (
    <SliderPrimitive
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(value !== undefined ? { value } : {})}
      min={min}
      max={max}
      minStepsBetweenThumbs={minStepsBetweenThumbs}
      orientation={orientation}
      thumbAlignment="edge"
      format={valueText === undefined ? undefined : () => valueText}
      onValueChange={(next) => handleValueChange(asArray(next))}
      onValueCommit={(next) => handleValueCommit(asArray(next))}
      render={renderPart("div", {}, () => ({ "data-slot": slot }))}
      {...effectProps(effect)}
      className={cn(
        "relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col",
        className,
      )}
      {...props}
    >
      <SliderControl className="contents" render={renderPart("div", {}, () => ({ "data-slot": undefined }))}>
        <SliderTrack
          className="relative flex grow items-center data-[orientation=vertical]:flex-col"
          render={renderPart("div", {}, () => ({ "data-slot": "slider-control" }))}
        >
          <div
            data-slot="slider-track"
            data-orientation={orientation}
            data-disabled={props.disabled ? "" : undefined}
            className={cn(
              "relative grow overflow-hidden rounded-full bg-muted data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5",
              isGlass && "border border-line data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
              isDot &&
                "bg-transparent bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_32%,transparent)_1.5px,transparent_1.5px)] bg-size-[8px_8px] bg-center data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
              !isDot && effectClass(effect),
            )}
          >
            <SliderIndicator
              render={renderPart("div", {}, () => ({ "data-slot": "slider-range" }))}
              className={cn(
                "absolute bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full",
                isDot && "trame-dot",
                isAfterglow && "shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_65%,transparent)]",
              )}
            />
          </div>
          {currentValues.map((thumbVal, index) => {
            const isPillVisible =
              pillMode === "always" ||
              (pillMode === "hover" && (hoveredIndex === index || focusedIndex === index || draggingIndex === index));

            return (
              <SliderThumb
                key={index}
                index={index}
                {...(restThumbProps as React.ComponentProps<typeof SliderThumb>)}
                onPointerEnter={(event) => {
                  setHoveredIndex(index);
                  thumbOnPointerEnter?.(event);
                }}
                onPointerLeave={(event) => {
                  setHoveredIndex((prev) => (prev === index ? null : prev));
                  thumbOnPointerLeave?.(event);
                }}
                onPointerDown={(event) => {
                  setDraggingIndex(index);
                  thumbOnPointerDown?.(event);
                }}
                onFocus={(event) => {
                  setFocusedIndex(index);
                  thumbOnFocus?.(event);
                }}
                onBlur={(event) => {
                  setFocusedIndex((prev) => (prev === index ? null : prev));
                  thumbOnBlur?.(event);
                }}
                className={cn(
                  "relative block size-4 shrink-0 cursor-grab rounded-full border border-primary bg-primary-foreground shadow-control ring-ring/50 transition-[transform,color,box-shadow,border-color] duration-base ease-spring hover:scale-115 hover:ring-4 focus-visible:scale-115 focus-visible:ring-4 focus-visible:outline-hidden active:scale-125 active:cursor-grabbing motion-reduced:hover:scale-100 motion-reduced:focus-visible:scale-100 motion-reduced:active:scale-100 disabled:pointer-events-none disabled:opacity-50",
                  isAfterglow && "shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_60%,transparent)]",
                  "has-[:focus-visible]:scale-115 has-[:focus-visible]:ring-4 motion-reduced:has-[:focus-visible]:scale-100",
                  thumbClassName,
                )}
              >
                {pillMode ? (
                  <span
                    data-slot="slider-value"
                    data-visible={isPillVisible ? "true" : "false"}
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute z-10 inline-flex items-center justify-center rounded-(--badge-radius) bg-inverse px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap text-inverse-foreground tabular-nums shadow-overlay transition-[opacity,transform] duration-base ease-spring motion-reduced:transition-none",
                      orientation === "vertical"
                        ? "top-1/2 left-6 origin-left -translate-y-1/2"
                        : "-top-8 left-1/2 origin-bottom -translate-x-1/2",
                      isPillVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-1 scale-75 opacity-0",
                    )}
                  >
                    {formatValue ? formatValue(thumbVal) : thumbVal}
                  </span>
                ) : null}
              </SliderThumb>
            );
          })}
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  );
}

export { Slider };
