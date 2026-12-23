"use client";

/**
 * Slider — pick a number or a range by dragging, with an optional value beside the thumb.
 * Props: `value` / `defaultValue` (array), `min`, `max`, `step`, `onValueChange`,
 * `showValue` (`boolean | "hover" | "always"`), `formatValue`, `effect`, `thumbProps`.
 * `aria-label` / `aria-labelledby` name the thumbs (a range adds "minimum" and "maximum",
 * or give `thumbLabels`); a text from `formatValue` is what a screen reader hears.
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
  "data-slot": slot = "slider",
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

  const { className: thumbClassName, "aria-valuetext": valueText, ...restThumbProps } = thumbProps ?? {};

  return (
    <SliderPrimitive
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(value !== undefined ? { value } : {})}
      min={min}
      max={max}
      minStepsBetweenThumbs={minStepsBetweenThumbs}
      orientation={orientation}
      onPointerDown={(event) => {
        markDragging(event);
        onPointerDown?.(event);
      }}
      thumbAlignment="edge"
      format={valueText ? () => valueText : formatValue ? (v: number) => readValue(v) ?? String(v) : undefined}
      onValueChange={(next) => handleValueChange(asArray(next))}
      onValueCommit={(next) => onValueCommit?.(asArray(next))}
      render={renderPart("div", {}, () => ({ "data-slot": slot }))}
      {...effectProps(effect)}
      className={cn(sliderRoot, className)}
      {...props}
    >
      <SliderControl className="contents" render={renderPart("div", {}, () => ({ "data-slot": undefined }))}>
        <SliderTrack
          className={cn("relative flex grow items-center data-[orientation=vertical]:flex-col", sliderHitArea)}
          render={renderPart("div", {}, () => ({ "data-slot": "slider-control" }))}
        >
          <div
            data-slot="slider-track"
            data-orientation={orientation}
            data-disabled={props.disabled ? "" : undefined}
            className={cn(
              sliderTrack,
              isGlass && "border border-line data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
              isDot &&
                "bg-transparent bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_32%,transparent)_1.5px,transparent_1.5px)] bg-size-[8px_8px] bg-center data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
              !isDot && effectClass(effect),
            )}
          >
            <SliderIndicator
              render={renderPart("div", {}, () => ({ "data-slot": "slider-range" }))}
              className={cn(
                sliderRange,
                isDot && "trame-dot",
                isAfterglow && "shadow-[0_0_12px_color-mix(in_oklab,var(--primary)_65%,transparent)]",
              )}
            />
          </div>
          {currentValues.map((thumbVal, index) => (
            <SliderThumb
              key={index}
              aria-label={names[index]}
              aria-labelledby={ariaLabelledby && currentValues.length === 1 ? ariaLabelledby : undefined}
              index={index}
              {...(restThumbProps as React.ComponentProps<typeof SliderThumb>)}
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
            </SliderThumb>
          ))}
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  );
}

export { Slider };
