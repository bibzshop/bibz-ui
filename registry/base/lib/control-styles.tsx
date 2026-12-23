/**
 * The look and the motion of the small controls (Checkbox, RadioGroup, Switch, Slider), shared by
 * the three primitive libraries. Everything follows `data-state` in CSS: checking a box renders
 * nothing more than the box, and a list of checked rows does not replay its marks when it mounts.
 *
 * The box stays 16 px; a pseudo-element takes the pointer from 26 px, and 40 px under a finger.
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

/** The outline of an empty box: the style's own control line, inked until it reads as a control. */
const restBorder =
  "border-[color-mix(in_oklab,var(--line-control),var(--text)_35%)] hover:border-[color-mix(in_oklab,var(--line-control),var(--text)_55%)]";

const box =
  "peer relative inline-grid size-4 shrink-0 cursor-pointer place-items-center border bg-field text-primary-foreground shadow-(--field-shadow) transition-[border-color,background-color,box-shadow,scale] duration-fast ease-standard outline-none before:absolute before:-inset-1.5 pointer-coarse:before:-inset-[13px] active:scale-90 motion-reduced:active:scale-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary";

export const checkboxBox = cn("group/checkbox rounded-sm", restBorder, box);
export const radioBox = cn("group/radio rounded-full data-[state=checked]:shadow-none", restBorder, box);

export const checkboxIndicator = "pointer-events-none grid place-content-center";

const stroke =
  "animate-none! opacity-0 [stroke-dasharray:12]! [stroke-dashoffset:12] transition-[stroke-dashoffset,opacity] duration-fast ease-standard motion-reduced:transition-none";

/** The check and the dash, drawn along their own path as the box fills, faded out when it empties. */
export function CheckboxMark() {
  return (
    <svg
      viewBox="0 0 14 14"
      aria-hidden="true"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M3 7.3 5.8 10.1 11.2 4.2"
        className={cn(
          stroke,
          "group-data-[state=checked]/checkbox:opacity-100 group-data-[state=checked]/checkbox:duration-base group-data-[state=checked]/checkbox:ease-enter group-data-[state=checked]/checkbox:[stroke-dashoffset:0]",
        )}
      />
      <path
        d="M3.2 7H10.8"
        className={cn(
          stroke,
          "group-data-[state=indeterminate]/checkbox:opacity-100 group-data-[state=indeterminate]/checkbox:duration-base group-data-[state=indeterminate]/checkbox:ease-enter group-data-[state=indeterminate]/checkbox:[stroke-dashoffset:0]",
        )}
      />
    </svg>
  );
}

/** The dot of a radio, always there, scaled up when chosen. */
export const radioDot =
  "pointer-events-none block size-1.5 scale-0 rounded-full bg-current transition-[scale] duration-fast ease-standard group-data-[state=checked]/radio:scale-100 group-data-[state=checked]/radio:duration-base group-data-[state=checked]/radio:ease-spring motion-reduced:transition-none";

export const switchTrack =
  "peer relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-input px-px shadow-(--field-shadow) transition-[background-color,border-color,box-shadow] duration-base ease-standard outline-none before:absolute before:-inset-x-1 before:-inset-y-1 pointer-coarse:before:-inset-y-[11px] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:bg-[color-mix(in_oklab,var(--text)_22%,var(--surface-page))] data-[state=unchecked]:hover:bg-[color-mix(in_oklab,var(--text)_30%,var(--surface-page))]";

/** Pressed, the thumb stretches towards the other side before it goes there. */
export const switchPress =
  "[&:active:not(:disabled)_[data-slot=switch-thumb]]:w-5 [&:active:not(:disabled)_[data-slot=switch-thumb][data-state=checked]]:translate-x-3 motion-reduced:[&:active:not(:disabled)_[data-slot=switch-thumb]]:w-4 motion-reduced:[&:active:not(:disabled)_[data-slot=switch-thumb][data-state=checked]]:translate-x-4";

export const switchThumb =
  "pointer-events-none block size-4 rounded-full bg-background shadow-control ring-0 transition-[translate,width] duration-base ease-spring motion-reduced:transition-none data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0";

export const sliderRoot =
  "group/slider relative flex w-full touch-none items-center select-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col data-[orientation=horizontal]:touch-pan-y";

/** On the element that takes the press: 24 px across the track for a pointer, 40 for a finger. */
export const sliderHitArea =
  "before:absolute before:-inset-1 pointer-coarse:before:-inset-3 data-[orientation=horizontal]:before:inset-x-0 data-[orientation=vertical]:before:inset-y-0";

export const sliderTrack =
  "relative grow overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--text)_14%,var(--surface-page))] data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5";

export const sliderRange =
  "absolute bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full";

/** The thumb answers with a halo, not by growing: its value above stays sharp and in place. */
export const sliderThumb =
  "group/thumb relative block size-4 shrink-0 cursor-grab rounded-full border border-primary bg-primary-foreground shadow-control ring-ring/40 transition-[box-shadow,border-color] duration-fast ease-standard outline-none before:absolute before:-inset-1.5 pointer-coarse:before:-inset-[13px] hover:ring-4 focus-visible:ring-4 has-[:focus-visible]:ring-4 active:cursor-grabbing active:ring-[6px] group-data-dragging/slider:focus-within:ring-[6px]";

const sliderValue =
  "pointer-events-none absolute z-10 rounded-[min(var(--overlay-radius),0.375rem)] bg-inverse px-1.5 py-0.5 text-2xs font-medium whitespace-nowrap text-inverse-foreground tabular-nums";

const sliderValueHover =
  "scale-90 opacity-0 transition-[opacity,translate,scale] duration-fast ease-standard motion-reduced:transition-none group-hover/thumb:translate-0 group-hover/thumb:scale-100 group-hover/thumb:opacity-100 group-focus-visible/thumb:translate-0 group-focus-visible/thumb:scale-100 group-focus-visible/thumb:opacity-100 group-has-[:focus-visible]/thumb:translate-0 group-has-[:focus-visible]/thumb:scale-100 group-has-[:focus-visible]/thumb:opacity-100 group-data-dragging/slider:group-focus-within/thumb:translate-0 group-data-dragging/slider:group-focus-within/thumb:scale-100 group-data-dragging/slider:group-focus-within/thumb:opacity-100";

/** The value beside a thumb: always there, or while the thumb is hovered, focused or dragged. */
export function SliderValueBubble({
  mode,
  orientation,
  children,
}: {
  mode: "hover" | "always";
  orientation: "horizontal" | "vertical";
  children: React.ReactNode;
}) {
  const vertical = orientation === "vertical";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute flex",
        vertical ? "inset-y-0 left-full ml-2 items-center" : "inset-x-0 bottom-full mb-1.5 justify-center",
      )}
    >
      <span
        data-slot="slider-value"
        data-mode={mode}
        className={cn(
          sliderValue,
          "static",
          mode === "hover" && [
            sliderValueHover,
            vertical ? "origin-left -translate-x-1" : "origin-bottom translate-y-1",
          ],
        )}
      >
        {children}
      </span>
    </span>
  );
}

/** Marks the slider as dragged on the element itself: no render while the thumb moves. */
export function markDragging(event: React.PointerEvent<HTMLElement>) {
  const root = event.currentTarget;
  root.setAttribute("data-dragging", "");
  const stop = () => {
    root.removeAttribute("data-dragging");
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
  };
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}

/** The accessible names of the thumbs, from the slider's own name. */
export function sliderThumbNames(count: number, label?: string, labels?: readonly string[]) {
  return Array.from({ length: count }, (_, index) => {
    if (labels?.[index]) return labels[index];
    if (count === 1) return label;
    const part = count === 2 ? (index === 0 ? "minimum" : "maximum") : `value ${index + 1} of ${count}`;
    return label ? `${label}, ${part}` : `${part.charAt(0).toUpperCase()}${part.slice(1)}`;
  });
}
