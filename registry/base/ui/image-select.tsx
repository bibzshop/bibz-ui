"use client";

/**
 * ImageSelect — visual image picker and media card selector for forms, covers,
 * themes, and templates. Supports single or multi-select with optional `max`
 * cap, keyboard arrow grid navigation, animated spring selection ring and
 * checkmark pill, and effect-aware styling (`glass` frosted footer, live
 * `<DitherImage>` thumbnails under `dither`, luminous border under `afterglow`).
 * `indicator="notch"` carves the indicator into a corner instead: the card's
 * outline wraps around the ball (`indicatorPosition` picks the corner).
 *
 * Props: `options`, `value`, `defaultValue`, `onValueChange`, `multiple`,
 * `max`, `columns`, `aspectRatio`, `indicator`, `indicatorPosition`, `effect`,
 * `disabled`, `name`, `className`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import {
  SelectNotchEdge,
  SelectNotchIndicator,
  type SelectNotchPosition,
  selectNotchMask,
} from "@/registry/base/lib/select-notch";
import { Check } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { DitherImage } from "@/registry/fx/ui/dither-image";

export interface ImageSelectOption {
  /** Unique option value submitted or returned in `onValueChange`. */
  value: string;
  /** Preview image URL or inline SVG/data URI. */
  src: string;
  /** Accessible alternative text (defaults to `label`). */
  alt?: string;
  /** Primary card title. */
  label: string;
  /** Optional secondary line below the title. */
  description?: string;
  /** Optional corner badge rendered above the media. */
  badge?: React.ReactNode;
  /** Disable selecting this individual option. */
  disabled?: boolean;
}

export type ImageSelectAspectRatio = "square" | "video" | "portrait";
export type ImageSelectColumns = 2 | 3 | 4;
export type ImageSelectIndicator = "check" | "notch";

export interface ImageSelectProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue"> {
  /** Selectable visual media options. */
  options: readonly ImageSelectOption[];
  /** Controlled selection (`string` in single mode, `string[]` when `multiple` is true). */
  value?: string | string[];
  /** Initial uncontrolled selection. */
  defaultValue?: string | string[];
  /** Callback invoked when selection changes. */
  onValueChange?: (value: string | string[]) => void;
  /** Enable multi-selection. Default `false`. */
  multiple?: boolean;
  /** Maximum number of selected items when `multiple` is `true`. */
  max?: number;
  /** Responsive grid column count on desktop. Default `3`. */
  columns?: ImageSelectColumns;
  /** Media preview aspect ratio. Default `"video"`. */
  aspectRatio?: ImageSelectAspectRatio;
  /** `"check"`: a pill over the image; `"notch"`: a ball carved into a corner. Default `"check"`. */
  indicator?: ImageSelectIndicator;
  /** The corner the notch carves. Default `"top-right"`. */
  indicatorPosition?: SelectNotchPosition;
  /** Material effect finish resolved via `useActiveEffect(effect)`. Default `"inherit"`. */
  effect?: EffectProp;
  /** Disable all options. Default `false`. */
  disabled?: boolean;
  /** Optional HTML form input name; renders hidden inputs for native form submission. */
  name?: string;
}

/** At most this many columns, fewer when the group itself is narrow. */
const COLUMN_CLASSES: Record<ImageSelectColumns, string> = {
  2: "grid-cols-[repeat(auto-fill,minmax(min(100%,max(9rem,calc((100%-0.75rem)/2))),1fr))]",
  3: "grid-cols-[repeat(auto-fill,minmax(min(100%,max(9rem,calc((100%-1.5rem)/3))),1fr))]",
  4: "grid-cols-[repeat(auto-fill,minmax(min(100%,max(9rem,calc((100%-2.25rem)/4))),1fr))]",
};

const ASPECT_CLASSES: Record<ImageSelectAspectRatio, string> = {
  square: "aspect-square",
  video: "aspect-video",
  portrait: "aspect-[3/4]",
};

function normalizeSelection(raw: string | string[] | undefined, multiple: boolean): string[] {
  if (raw === undefined) return [];
  if (Array.isArray(raw)) return multiple ? raw : raw.slice(0, 1);
  return raw ? [raw] : [];
}

export function ImageSelect({
  options,
  value,
  defaultValue,
  onValueChange,
  multiple = false,
  max,
  columns = 3,
  aspectRatio = "video",
  indicator = "check",
  indicatorPosition = "top-right",
  effect = "inherit",
  disabled = false,
  name,
  className,
  "aria-label": ariaLabel = "Image selection",
  ...props
}: ImageSelectProps) {
  const m = useMotionPreset();
  const resolvedEffect = useActiveEffect(effect);
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const [internal, setInternal] = React.useState<string[]>(() => normalizeSelection(defaultValue, multiple));
  const selected = value !== undefined ? normalizeSelection(value, multiple) : internal;
  const selectedSet = React.useMemo(() => new Set(selected), [selected]);

  const [focusedIndex, setFocusedIndex] = React.useState<number>(() => {
    const firstSelected = options.findIndex((o) => selectedSet.has(o.value) && !o.disabled);
    if (firstSelected >= 0) return firstSelected;
    const firstEnabled = options.findIndex((o) => !o.disabled);
    return Math.max(0, firstEnabled);
  });

  const isGlass = resolvedEffect === "glass";
  const isDither = resolvedEffect === "dither";
  const isAfterglow = resolvedEffect === "afterglow";
  const notch = indicator === "notch";
  const reachedMax = multiple && max !== undefined && max > 0 && selected.length >= max;

  const commit = React.useCallback(
    (next: string[]) => {
      if (value === undefined) setInternal(next);
      onValueChange?.(multiple ? next : (next[0] ?? ""));
    },
    [value, multiple, onValueChange],
  );

  const toggleOption = React.useCallback(
    (opt: ImageSelectOption) => {
      if (disabled || opt.disabled) return;
      if (multiple) {
        if (selectedSet.has(opt.value)) {
          commit(selected.filter((v) => v !== opt.value));
        } else {
          if (max !== undefined && max > 0 && selected.length >= max) return;
          commit([...selected, opt.value]);
        }
      } else {
        commit([opt.value]);
      }
    },
    [disabled, multiple, selectedSet, selected, max, commit],
  );

  const moveFocus = React.useCallback(
    (startIndex: number, delta: number) => {
      const len = options.length;
      if (len === 0) return;
      let cursor = startIndex;
      for (let step = 0; step < len; step += 1) {
        cursor = (cursor + delta + len) % len;
        const candidate = options[cursor];
        if (candidate && !candidate.disabled) {
          setFocusedIndex(cursor);
          itemRefs.current[cursor]?.focus();
          return;
        }
      }
    },
    [options],
  );

  const focusEdge = React.useCallback(
    (fromEnd: boolean) => {
      const indices = options.map((_, i) => i);
      if (fromEnd) indices.reverse();
      for (const idx of indices) {
        if (!options[idx]?.disabled) {
          setFocusedIndex(idx);
          itemRefs.current[idx]?.focus();
          return;
        }
      }
    },
    [options],
  );

  /** The columns really shown: fewer on a narrow screen. */
  const rowLength = () => {
    const top = itemRefs.current[0]?.offsetTop;
    return Math.max(1, itemRefs.current.filter((item) => item && item.offsetTop === top).length);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number, opt: ImageSelectOption) => {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        moveFocus(idx, 1);
        break;
      case "ArrowLeft":
        event.preventDefault();
        moveFocus(idx, -1);
        break;
      case "ArrowDown":
        event.preventDefault();
        moveFocus(idx, rowLength());
        break;
      case "ArrowUp":
        event.preventDefault();
        moveFocus(idx, -rowLength());
        break;
      case "Home":
        event.preventDefault();
        focusEdge(false);
        break;
      case "End":
        event.preventDefault();
        focusEdge(true);
        break;
      case " ":
      case "Enter":
        event.preventDefault();
        toggleOption(opt);
        break;
      default:
        break;
    }
  };

  return (
    <div
      data-slot="image-select"
      data-multiple={multiple ? "true" : "false"}
      data-columns={columns}
      role="listbox"
      aria-multiselectable={multiple || undefined}
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={cn("grid w-full gap-3", COLUMN_CLASSES[columns], className)}
      {...props}
    >
      {name
        ? selected.map((val) => <input key={val} type="hidden" name={name} disabled={disabled} value={val} />)
        : null}

      {options.map((opt, idx) => {
        const isSelected = selectedSet.has(opt.value);
        const isDisabled = disabled || Boolean(opt.disabled) || (reachedMax && !isSelected);
        const tabIndex = idx === focusedIndex ? 0 : -1;

        const content = (
          <>
            {/* Media preview */}
            <div
              className={cn(
                "relative w-full overflow-hidden bg-surface-sunken surface-sunken",
                ASPECT_CLASSES[aspectRatio],
              )}
            >
              <div
                className={cn(
                  "size-full",
                  !m.reduced && "transition-transform duration-slow ease-enter group-hover:scale-[1.04]",
                )}
              >
                {isDither ? (
                  <DitherImage
                    src={opt.src}
                    alt={opt.alt ?? opt.label}
                    active
                    mode="dot"
                    tone="duotone"
                    cellSize={4}
                    className="size-full rounded-none border-0"
                  />
                ) : (
                  <img
                    src={opt.src}
                    alt={opt.alt ?? opt.label}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className="block size-full object-cover"
                  />
                )}
              </div>

              {/* Optional badge, in the corner the indicator leaves free. */}
              {opt.badge ? (
                <span
                  className={cn(
                    "pointer-events-none absolute top-2.5 z-10",
                    notch && indicatorPosition === "top-left" ? "right-2.5" : "left-2.5",
                  )}
                >
                  <span
                    data-slot="image-select-badge"
                    // Solid: the words must read on any picture, bright or dark.
                    className="inline-flex h-5 items-center rounded-(--badge-radius) bg-background px-2 text-2xs font-medium text-foreground shadow-xs"
                  >
                    {opt.badge}
                  </span>
                </span>
              ) : null}

              {/* Animated spring checkmark pill */}
              {notch ? null : (
                <div className="pointer-events-none absolute top-2.5 right-2.5 z-20">
                  <AnimatePresence mode="wait">
                    {isSelected ? (
                      <motion.span
                        key="checked"
                        data-slot="image-select-check"
                        initial={{ opacity: 0, scale: m.reduced ? 1 : 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: m.reduced ? 1 : 0.6 }}
                        transition={m.spring.snappy}
                        className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
                      >
                        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                      </motion.span>
                    ) : (
                      <span
                        key="unchecked"
                        aria-hidden="true"
                        className="fx-glass inline-flex size-6 items-center justify-center rounded-full border border-line-strong opacity-60 transition-opacity group-hover:opacity-100"
                      />
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Frosted glass floating caption footer when resolved effect is "glass" */}
              {isGlass ? (
                <div className="absolute inset-x-2 bottom-2 z-10">
                  <div
                    data-slot="image-select-caption"
                    className="fx-glass flex flex-col rounded-[max(0px,calc(var(--card-radius)-8px))] border border-line bg-[color-mix(in_oklab,var(--background)_84%,transparent)]! px-2.5 py-2"
                  >
                    <span className="truncate text-sm leading-5 font-medium text-foreground">{opt.label}</span>
                    {opt.description ? (
                      <span className="line-clamp-1 text-xs text-muted-foreground">{opt.description}</span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Standard crisp hairline caption footer (non-glass) */}
            {!isGlass ? (
              <div
                data-slot="image-select-caption"
                className="flex flex-1 flex-col border-t border-line/70 px-3 py-2.5"
              >
                <span className="truncate text-sm leading-5 font-medium text-foreground">{opt.label}</span>
                {opt.description ? (
                  <span className="line-clamp-1 text-xs text-muted-foreground">{opt.description}</span>
                ) : null}
              </div>
            ) : null}
          </>
        );

        const surfaceClass = cn(
          "relative flex w-full flex-col overflow-hidden rounded-(--card-radius) border-line bg-surface-raised surface-raised text-start transition-[border-color,box-shadow] duration-fast ease-standard hover:border-line-strong",
          effectClass(resolvedEffect),
          isSelected && "border-primary hover:border-primary",
          isAfterglow &&
            (isSelected
              ? "border-primary shadow-[0_0_0_2px_color-mix(in_oklab,var(--primary)_28%,transparent),0_0_28px_-4px_color-mix(in_oklab,var(--primary)_56%,transparent)]"
              : "hover:border-primary/70"),
        );

        return (
          <button
            key={opt.value}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            role="option"
            aria-selected={isSelected}
            aria-disabled={isDisabled || undefined}
            disabled={isDisabled}
            tabIndex={tabIndex}
            data-slot="image-select-card"
            data-state={isSelected ? "checked" : "unchecked"}
            data-indicator={indicator}
            {...(notch ? {} : effectProps(effect))}
            onFocus={() => setFocusedIndex(idx)}
            onClick={() => toggleOption(opt)}
            onKeyDown={(event) => handleKeyDown(event, idx, opt)}
            className={cn(
              "group outline-none transition-[border-color,box-shadow,scale] duration-fast ease-standard active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 motion-reduced:active:scale-100",
              notch
                ? "relative flex w-full flex-col text-start"
                : cn(surfaceClass, "border focus-visible:ring-2 focus-visible:ring-ring"),
            )}
          >
            {notch ? (
              <>
                <div
                  data-slot="image-select-surface"
                  {...effectProps(effect)}
                  style={selectNotchMask(indicatorPosition)}
                  className={cn(surfaceClass, "flex-1 group-focus-visible:border-ring")}
                >
                  {content}
                  <SelectNotchEdge position={indicatorPosition} className="group-focus-visible:[--notch-w:2px]" />
                  <AnimatePresence>
                    {isSelected ? (
                      <motion.span
                        key="selection-ring"
                        aria-hidden="true"
                        data-slot="image-select-ring"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={m.transition.fast}
                        className="pointer-events-none absolute inset-0 z-30 rounded-[inherit]"
                      >
                        <SelectNotchEdge position={indicatorPosition} className="border-primary [--notch-w:2px]" />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </div>
                <SelectNotchIndicator
                  position={indicatorPosition}
                  selected={isSelected}
                  className="group-hover:border-primary/60 group-focus-visible:ring-2 group-focus-visible:ring-ring"
                />
              </>
            ) : (
              <>
                <AnimatePresence>
                  {isSelected ? (
                    <motion.span
                      key="selection-ring"
                      aria-hidden="true"
                      data-slot="image-select-ring"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={m.transition.fast}
                      // The second pixel of the outline, against the card's own border: concentric, no gap.
                      className="pointer-events-none absolute inset-0 z-20 rounded-[max(0px,calc(var(--card-radius)-1px))] border border-primary"
                    />
                  ) : null}
                </AnimatePresence>
                {content}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
