"use client";

/**
 * Slider — pick a number or a range by dragging, with an optional value beside the thumb.
 * Props: `value` / `defaultValue` (array), `min`, `max`, `step`, `onValueChange`,
 * `showValue` (`boolean | "hover" | "always"`), `formatValue`, `effect`, `thumbProps`.
 * `aria-label` / `aria-labelledby` name the thumbs (a range adds "minimum" and "maximum",
 * or give `thumbLabels`); a text from `formatValue` is what a screen reader hears.
 *
 * Base UI twin of `slider.tsx` (docs/primitives.md): same props, parts and classes (Radix's array values,
 * `onValueCommit`, `data-orientation`, `data-disabled`). Base UI places thumbs inside `Slider.Control`, so the track and thumbs sit in an inner box
 * (`data-slot="slider-control"`); the thumb's focus ring follows its inner range input (`:has(:focus-visible)`).
 * `inverted` and `dir` are not supported (the page's direction applies).
 */
import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import * as React from "react";

import {
  markDragging,
  SliderValueBubble,
  sliderHitArea,
  sliderRange,
  sliderRoot,
  sliderThumb,
  sliderThumbNames,
  sliderTrack,
} from "@/registry/base/lib/control-styles";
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
  thumbProps?: React.ComponentProps<"span">;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
  /** The value beside the thumb: `true` or `"hover"` while it is hovered, focused or dragged, `"always"` permanently. */
  showValue?: boolean | "hover" | "always";
  /** The text of the value ("$40", "3 h"); also read by screen readers when it is a string. */
  formatValue?: (value: number) => React.ReactNode;
  /** Accessible names of the thumbs, in order, when the default ones do not fit. */
  thumbLabels?: readonly string[];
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
  thumbLabels,
  onPointerDown,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  onValueChange,
  onValueCommit,
  minStepsBetweenThumbs,
  inverted: _inverted,
  dir: _dir,
  ...props
}: SliderProps) {
  const [innerValues, setInnerValues] = React.useState<number[]>(() =>
    Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max],
  );
  const currentValues = Array.isArray(value) ? value : innerValues;

  const handleValueChange = (next: number[]) => {
    if (value === undefined) setInnerValues(next);
    onValueChange?.(next);
  };

  const valueMode = showValue === true ? "hover" : showValue;
  const names = sliderThumbNames(currentValues.length, ariaLabel, thumbLabels);
  const readValue = (thumb: number) => {
    const text = formatValue?.(thumb);
    return typeof text === "string" ? text : undefined;
  };
  const isDot = effect === "dot";
  const isAfterglow = effect === "afterglow";
  const isGlass = effect === "glass";

  const { className: thumbClassName, ...restThumbProps } = thumbProps ?? {};

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(value !== undefined ? { value } : {})}
      min={min}
      max={max}
      minStepsBetweenValues={minStepsBetweenThumbs}
      orientation={orientation}
      onPointerDown={(event) => {
        markDragging(event);
        onPointerDown?.(event);
      }}
      thumbAlignment="edge"
      thumbCollisionBehavior="swap"
      onValueChange={(next) => handleValueChange(asArray(next))}
      onValueCommitted={(next) => onValueCommit?.(asArray(next))}
      {...effectProps(effect)}
      className={cn(sliderRoot, className)}
      {...(props as SliderPrimitive.Root.Props)}
    >
      <SliderPrimitive.Control
        data-slot="slider-control"
        className={cn("relative flex grow items-center data-[orientation=vertical]:flex-col", sliderHitArea)}
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className={cn(
            sliderTrack,
            isGlass && "border border-line data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
            isDot &&
              "bg-transparent bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_32%,transparent)_1.5px,transparent_1.5px)] bg-size-[8px_8px] bg-center data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
            !isDot && effectClass(effect),
          )}
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className={cn(
              sliderRange,
              isDot && "trame-dot",
              isAfterglow && "shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_65%,transparent)]",
            )}
          />
        </SliderPrimitive.Track>
        {currentValues.map((thumbVal, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            aria-label={names[index]}
            aria-labelledby={ariaLabelledby && currentValues.length === 1 ? ariaLabelledby : undefined}
            aria-valuetext={readValue(thumbVal)}
            index={index}
            {...(restThumbProps as SliderPrimitive.Thumb.Props)}
            className={cn(
              sliderThumb,
              isAfterglow && "shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_60%,transparent)]",
              thumbClassName,
            )}
          >
            {valueMode ? (
              <SliderValueBubble mode={valueMode} orientation={orientation}>
                {formatValue ? formatValue(thumbVal) : thumbVal}
              </SliderValueBubble>
            ) : null}
          </SliderPrimitive.Thumb>
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
