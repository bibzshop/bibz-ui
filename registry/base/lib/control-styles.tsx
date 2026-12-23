/**
 * The look and the motion of the small controls (Checkbox, RadioGroup, Switch, Slider), shared by
 * the three primitive libraries. Everything follows `data-state` in CSS: checking a box renders
 * nothing more than the box, and a list of checked rows does not replay its marks when it mounts.
 *
 * Their shape comes from the form roles (`roles.form.css`): a style decides whether a handle is a
 * ball, a bar or a block. Their targets do not vary: a pseudo-element takes the pointer from 26 px,
 * and 40 px under a finger. Their motion comes from the nerves: `--nerve-pop-scale` says how far a
 * small part may shrink (1 for a style that only knows colour).
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

const box =
  "peer relative inline-grid size-(--check-size) shrink-0 cursor-pointer place-items-center border-(length:--check-line-width) border-(--check-line) bg-(--check-fill) text-primary-foreground shadow-(--check-shadow) press outline-none before:absolute before:-inset-1.5 pointer-coarse:before:-inset-[13px] [--motion-press-scale:max(0.86,calc(1-(1-var(--nerve-pop-scale))*2.5))] motion-reduced:[--motion-press-scale:1] hover:border-[color-mix(in_oklab,var(--check-line),var(--text)_35%)] data-[state=unchecked]:hover:bg-[color-mix(in_oklab,var(--check-fill),var(--text)_6%)] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive! aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:hover:bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_12%)] data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary";

export const checkboxBox = cn("group/checkbox rounded-(--check-radius)", box);
export const radioBox = cn("group/radio rounded-full", box);

export const checkboxIndicator = "pointer-events-none grid place-content-center";

const stroke =
  "animate-none! opacity-0 [stroke-dasharray:12]! [stroke-dashoffset:12] transition-[stroke-dashoffset,opacity] duration-fast ease-standard motion-reduced:transition-none";

/**
 * The check and the dash, drawn along their own path as the box fills while the whole swells to its
 * size; faded out when it empties.
 */
export function CheckboxMark() {
  return (
    <svg
      viewBox="0 0 14 14"
      aria-hidden="true"
      className="size-[calc(var(--check-size)*0.875)] [scale:calc(1-(1-var(--nerve-pop-scale))*3)] transition-[scale] duration-(--nerve-release) ease-(--nerve-ease-release) [stroke-width:var(--check-stroke)] group-data-[state=checked]/checkbox:[scale:1] group-data-[state=indeterminate]/checkbox:[scale:1] motion-reduced:transition-none"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M3 7.3 5.8 10.1 11.2 4.2"
        className={cn(
          stroke,
          "group-data-[state=checked]/checkbox:opacity-100 group-data-[state=checked]/checkbox:duration-(--nerve-lead) group-data-[state=checked]/checkbox:ease-(--nerve-ease-lead) group-data-[state=checked]/checkbox:[stroke-dashoffset:0]",
        )}
      />
      <path
        d="M3.2 7H10.8"
        className={cn(
          stroke,
          "group-data-[state=indeterminate]/checkbox:opacity-100 group-data-[state=indeterminate]/checkbox:duration-(--nerve-lead) group-data-[state=indeterminate]/checkbox:ease-(--nerve-ease-lead) group-data-[state=indeterminate]/checkbox:[stroke-dashoffset:0]",
        )}
      />
    </svg>
  );
}

/** The dot of a radio, always there, scaled up when chosen. */
export const radioDot =
  "pointer-events-none block size-[round(calc(var(--check-size)*0.4),2px)] scale-0 rounded-full bg-current transition-[scale] duration-fast ease-standard group-data-[state=checked]/radio:scale-100 group-data-[state=checked]/radio:duration-(--nerve-release) group-data-[state=checked]/radio:ease-(--nerve-ease-release) motion-reduced:transition-none";

export const switchTrack =
  "peer relative inline-flex h-(--switch-h) w-(--switch-w) shrink-0 cursor-pointer items-center rounded-(--switch-radius) border-(length:--switch-line-width) border-(--switch-line) bg-[image:var(--switch-sheen)] shadow-(--switch-shadow) transition-[background-color,border-color,box-shadow] duration-base ease-standard outline-none before:absolute before:-inset-x-1 before:-inset-y-1 pointer-coarse:before:-inset-y-[11px] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:bg-(--switch-fill-on) data-[state=unchecked]:bg-(--switch-fill) data-[state=unchecked]:hover:bg-[color-mix(in_oklab,var(--switch-fill),var(--text)_9%)] [--switch-inset:calc(var(--switch-pad)-var(--switch-line-width))]";

/** Pressed, the thumb stretches towards the other side and thins, then springs back as it goes there. */
export const switchPress =
  "[&:active:not(:disabled)_[data-slot=switch-thumb]]:[--switch-grow:var(--switch-thumb-stretch)] [&:active:not(:disabled)_[data-slot=switch-thumb]]:[scale:var(--switch-rest)_calc(var(--switch-rest)*var(--nerve-squash))] [&:active:not(:disabled)_[data-slot=switch-thumb]]:duration-(--nerve-press) motion-reduced:[&:active:not(:disabled)_[data-slot=switch-thumb]]:[--switch-grow:0px]";

/**
 * The thumb travels whatever room the track leaves: its place is computed from the sizes, so a style
 * changes them freely. It widens towards the side it is about to go to.
 */
export const switchThumb =
  "pointer-events-none absolute top-1/2 left-(--switch-inset) block h-(--switch-thumb-h) w-[calc(var(--switch-thumb-w)+var(--switch-grow))] -translate-y-1/2 rounded-(--switch-thumb-radius) shadow-(--switch-thumb-shadow) ring-0 [--switch-grow:0px] [--switch-rest:1] [scale:var(--switch-rest)] [transition:translate_var(--nerve-trail)_var(--nerve-ease-trail),width_var(--nerve-trail)_var(--nerve-ease-trail),scale_var(--nerve-trail)_var(--nerve-ease-trail),background-color_var(--motion-duration-fast)_var(--motion-ease-standard)] motion-reduced:transition-none data-[state=checked]:translate-x-[calc(var(--switch-w)-var(--switch-pad)*2-var(--switch-thumb-w)-var(--switch-grow))] data-[state=checked]:bg-(--switch-thumb-fill-on) data-[state=unchecked]:translate-x-0 data-[state=unchecked]:[--switch-rest:var(--switch-thumb-off)] data-[state=unchecked]:bg-(--switch-thumb-fill)";

export const sliderRoot =
  "group/slider relative flex w-full touch-none items-center select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col data-[orientation=horizontal]:touch-pan-y";

/** On the element that takes the press: 24 px across the track for a pointer, 40 for a finger. */
export const sliderHitArea =
  "before:absolute before:-inset-1 pointer-coarse:before:-inset-3 data-[orientation=horizontal]:before:inset-x-0 data-[orientation=vertical]:before:inset-y-0";

/**
 * The track is painted outside the handles, the range between them: with a `--slider-gap` each
 * handle stands in an opening. `--slider-a` and `--slider-b` (set by `sliderCut`) are where the
 * track stops and starts again.
 */
export const sliderTrack =
  "relative grow overflow-hidden rounded-(--slider-track-radius) border-(length:--slider-track-line-width) border-(--slider-track-line) bg-[linear-gradient(var(--slider-way),var(--slider-track-fill)_var(--slider-a,0%),transparent_var(--slider-a,0%)_var(--slider-b,0%),var(--slider-track-fill)_var(--slider-b,0%))] shadow-(--slider-track-shadow) [--slider-way:to_right] data-[orientation=horizontal]:h-(--slider-track) data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-(--slider-track) data-[orientation=vertical]:[--slider-way:to_top] rtl:data-[orientation=horizontal]:[--slider-way:to_left]";

export const sliderRange =
  "absolute bg-(--slider-range-fill) bg-[image:var(--slider-range-sheen)] data-[orientation=horizontal]:h-full data-[orientation=horizontal]:[clip-path:inset(0_var(--slider-cut-end,0px)_0_var(--slider-cut-start,0px))] data-[orientation=vertical]:w-full data-[orientation=vertical]:[clip-path:inset(var(--slider-cut-end,0px)_0_var(--slider-cut-start,0px)_0)] rtl:data-[orientation=horizontal]:[clip-path:inset(0_var(--slider-cut-start,0px)_0_var(--slider-cut-end,0px))]";

/**
 * Where the track opens around the handles. A handle stays inside the track, so its middle is off
 * its value by up to half its width; `rangeAtValue` says the range stops at the value itself (Radix)
 * and not under the handle.
 */
export function sliderCut(
  values: readonly number[],
  min: number,
  max: number,
  rangeAtValue = false,
): React.CSSProperties | undefined {
  if (values.length < 1 || values.length > 2 || max <= min) return undefined;
  const at = values.map((v) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))).sort((a, b) => a - b);
  const off = (pct: number) => `var(--slider-thumb-w) * ${(0.5 - pct / 100).toFixed(4)}`;
  const first = at[0] ?? 0;
  const last = at[at.length - 1] ?? 0;
  const range = at.length === 2;
  return {
    "--slider-a": range ? `calc(${first.toFixed(3)}% + ${off(first)} - var(--slider-gap))` : "0%",
    "--slider-b": `calc(${last.toFixed(3)}% + ${off(last)} + var(--slider-gap))`,
    "--slider-cut-end": rangeAtValue ? `calc(var(--slider-gap) - ${off(last)})` : "var(--slider-gap)",
    "--slider-cut-start": range
      ? rangeAtValue
        ? `calc(var(--slider-gap) + ${off(first)})`
        : "var(--slider-gap)"
      : "0px",
  } as React.CSSProperties;
}

/** The thumb answers with a halo; a style may also grow it (`--slider-thumb-press`), its value above stays still. */
export const sliderThumb =
  "group/thumb relative block shrink-0 cursor-grab rounded-(--slider-thumb-radius) border-(length:--slider-thumb-line-width) border-(--slider-thumb-line) bg-(--slider-thumb-fill) bg-[image:var(--slider-thumb-sheen)] shadow-(--slider-thumb-shadow) ring-primary/15 [transition:box-shadow_var(--motion-duration-fast)_var(--motion-ease-standard),border-color_var(--motion-duration-fast)_var(--motion-ease-standard),scale_var(--nerve-release)_var(--nerve-ease-release)] outline-none before:absolute before:-inset-1.5 pointer-coarse:before:-inset-[13px] group-data-[orientation=horizontal]/slider:h-(--slider-thumb-h) group-data-[orientation=horizontal]/slider:w-(--slider-thumb-w) group-data-[orientation=vertical]/slider:h-(--slider-thumb-w) group-data-[orientation=vertical]/slider:w-(--slider-thumb-h) hover:ring-4 focus-visible:ring-4 focus-visible:ring-ring/45 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/45 active:scale-(--slider-thumb-press) active:cursor-grabbing active:ring-[6px] active:duration-(--nerve-press) motion-reduced:active:scale-100 group-data-dragging/slider:focus-within:ring-[6px]";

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
        "pointer-events-none absolute flex transition-[scale] duration-(--nerve-release) ease-(--nerve-ease-release) group-active/thumb:scale-[calc(1/var(--slider-thumb-press))] group-active/thumb:duration-(--nerve-press)",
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
