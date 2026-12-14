"use client";

/**
 * AccordionGallery — expanding editorial panels with parallax imagery,
 * collapsed-panel 3D perspective tilt that flattens on open, optional
 * grayscale-to-color focus, horizontal or vertical orientation, and keyboard
 * navigation. Built on `motion/react` with `useMotionPreset()`.
 *
 * Works standalone or plugged into `DataView`.
 *
 * Props: `items`, `orientation`, `trigger`, `activeId`, `defaultActiveId`,
 * `onActiveChange`, `onSelect`, `expandRatio`, `parallax`, `tilt`, `grayscale`,
 * `gap`, `height`, `selectedIds`, `onToggleSelect`, `renderOverlay`, `effect`.
 */
import { motion } from "motion/react";
import * as React from "react";

import { ArrowUpRight, Check } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

export interface AccordionGalleryItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly image: string;
  readonly alt?: string;
  readonly badge?: string;
  readonly meta?: string;
}

export interface AccordionGalleryProps<T extends AccordionGalleryItem = AccordionGalleryItem>
  extends Omit<React.ComponentPropsWithoutRef<"div">, "onSelect"> {
  items: readonly T[];
  /** Axis along which panels expand. Default `"horizontal"`. */
  orientation?: "horizontal" | "vertical";
  /** Expand panels on `"hover"` (with focus/click fallback) or `"click"`. Default `"hover"`. */
  trigger?: "hover" | "click";
  /** Controlled active panel id. */
  activeId?: string | null;
  /** Uncontrolled initial active panel id (defaults to the first item). */
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** Fires when the active panel is clicked or activated with Enter. */
  onSelect?: (item: T, index: number) => void;
  /** Flex-grow weight of the expanded panel relative to collapsed panels (`1`). Default `4.2`. */
  expandRatio?: number;
  /** Internal image parallax drift and subtle zoom during expansion. Default `true`. */
  parallax?: boolean;
  /** Optional 3D perspective tilt (degrees) on collapsed panels that flattens when open. Default `0`. */
  tilt?: number;
  /** Desaturate collapsed panels and bring the active panel into full color. Default `true`. */
  grayscale?: boolean;
  /** Gap between panels in px. Default `10`. */
  gap?: number;
  /** Container height in px or CSS length. Default `420` (ignored when `aspectRatio` is set unless explicit). */
  height?: number | string;
  /** Optional responsive CSS aspect-ratio (e.g. `"16 / 9"`, `"21 / 9"`). */
  aspectRatio?: string;
  /** Panel framing style. Default `"default"`. */
  variant?: "default" | "bordered" | "elevated";
  /** Optional selection set for DataView integration. */
  selectedIds?: ReadonlySet<string>;
  onToggleSelect?: (id: string) => void;
  /** Optional custom overlay content per panel. */
  renderOverlay?: (item: T, active: boolean) => React.ReactNode;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

export function AccordionGallery<T extends AccordionGalleryItem = AccordionGalleryItem>({
  items,
  orientation = "horizontal",
  trigger = "hover",
  activeId: controlledActiveId,
  defaultActiveId,
  onActiveChange,
  onSelect,
  expandRatio = 4.2,
  parallax = true,
  tilt = 0,
  grayscale = true,
  gap = 10,
  height = 420,
  aspectRatio,
  variant = "default",
  selectedIds,
  onToggleSelect,
  renderOverlay,
  effect = "inherit",
  className,
  style,
  ...props
}: AccordionGalleryProps<T>) {
  const m = useMotionPreset();
  const resolvedEffect = useActiveEffect(effect);
  const isControlled = controlledActiveId !== undefined;
  const [internalId, setInternalId] = React.useState<string | null>(() => defaultActiveId ?? items[0]?.id ?? null);
  const activeId = isControlled ? controlledActiveId : internalId;

  // Keep a valid active panel when items change (e.g. filters applied in DataView).
  React.useEffect(() => {
    if (isControlled) return;
    if (items.length === 0) {
      setInternalId(null);
      return;
    }
    if (!activeId || !items.some((i) => i.id === activeId)) {
      setInternalId(items[0]?.id ?? null);
    }
  }, [items, activeId, isControlled]);

  const setActive = React.useCallback(
    (id: string | null) => {
      if (!isControlled) setInternalId(id);
      onActiveChange?.(id);
    },
    [isControlled, onActiveChange],
  );

  const activeIndex = React.useMemo(() => items.findIndex((item) => item.id === activeId), [items, activeId]);

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (items.length === 0) return;
    const prevKey = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
    const nextKey = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
    if (e.key === nextKey || e.key === prevKey) {
      e.preventDefault();
      const cur = Math.max(activeIndex, 0);
      const next = (cur + (e.key === nextKey ? 1 : -1) + items.length) % items.length;
      const target = items[next];
      if (target) setActive(target.id);
    } else if (e.key === "Home") {
      e.preventDefault();
      const first = items[0];
      if (first) setActive(first.id);
    } else if (e.key === "End") {
      e.preventDefault();
      const last = items[items.length - 1];
      if (last) setActive(last.id);
    } else if (e.key === "Enter" && activeIndex >= 0) {
      const target = items[activeIndex];
      if (target && onSelect) {
        e.preventDefault();
        onSelect(target, activeIndex);
      }
    }
  };

  const transition = React.useMemo(
    () =>
      m.reduced
        ? { duration: Math.min(0.16, m.duration.fast) }
        : {
            duration: Math.max(0.42, m.duration.slower * 1.15),
            ease: m.ease.emphasized,
          },
    [m],
  );

  if (items.length === 0) {
    return (
      <div
        data-slot="accordion-gallery"
        className={cn(
          "flex items-center justify-center rounded-(--card-radius) border border-dashed border-line bg-surface-sunken/40 surface-sunken p-10 text-sm text-muted-foreground",
          className,
        )}
        style={{ height, ...style }}
      >
        No items to display.
      </div>
    );
  }

  const isHorizontal = orientation === "horizontal";
  const panelFrame =
    variant === "bordered"
      ? "border-line-strong shadow-none"
      : variant === "elevated"
        ? "border-line/70 shadow-overlay"
        : "border-line shadow-(--card-shadow)";
  const scrimPill =
    "border-inverse-foreground/20 bg-inverse/55 text-inverse-foreground/95 dark:border-foreground/20 dark:bg-background/60 dark:text-foreground/95";

  return (
    <div
      data-slot="accordion-gallery"
      data-orientation={orientation}
      data-variant={variant}
      {...effectProps(effect)}
      tabIndex={0}
      role="listbox"
      aria-label="Accordion gallery"
      aria-orientation={orientation}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex w-full rounded-(--card-radius) outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        tilt > 0 ? "overflow-visible py-1" : "overflow-hidden",
        isHorizontal ? "flex-row" : "flex-col",
        effectClass(effect),
        className,
      )}
      style={{
        gap,
        ...(aspectRatio ? { aspectRatio } : { height }),
        perspective: tilt > 0 ? "1200px" : undefined,
        ...style,
      }}
      {...props}
    >
      {items.map((item, idx) => {
        const isActive = item.id === activeId;
        const isSelected = selectedIds?.has(item.id) ?? false;
        const rel = activeIndex >= 0 ? idx - activeIndex : 0;
        const tiltAngle =
          m.reduced || isActive || tilt <= 0 ? 0 : Math.max(-tilt, Math.min(tilt, rel < 0 ? tilt : -tilt));

        return (
          <motion.div
            key={item.id}
            role="option"
            aria-selected={isActive}
            data-slot="accordion-gallery-panel"
            data-active={isActive ? "true" : "false"}
            data-selected={isSelected ? "true" : "false"}
            animate={{
              flexGrow: isActive ? expandRatio : 1,
              rotateY: isHorizontal ? tiltAngle : 0,
              rotateX: !isHorizontal ? -tiltAngle * 0.6 : 0,
            }}
            transition={transition}
            onPointerEnter={() => {
              if (trigger === "hover") setActive(item.id);
            }}
            onClick={() => {
              if (!isActive) {
                setActive(item.id);
              } else {
                onSelect?.(item, idx);
              }
            }}
            className={cn(
              "group/panel isolate relative flex min-h-0 min-w-0 flex-1 basis-0 cursor-pointer overflow-hidden rounded-(--card-radius) border bg-surface-raised surface-raised select-none transition-[border-color,box-shadow] duration-base ease-standard will-change-[flex-grow]",
              panelFrame,
              isActive ? "border-primary/45" : "hover:border-line-strong",
              isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              resolvedEffect === "afterglow" &&
                isActive &&
                "shadow-[0_0_28px_-8px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
            )}
            style={tilt > 0 ? { transformStyle: "preserve-3d" } : undefined}
          >
            {/* Background media overscanned past all edges so parallax shift never reveals side bars */}
            <motion.img
              src={item.image}
              alt={item.alt ?? item.title}
              draggable={false}
              animate={{
                scale: m.reduced ? 1 : isActive ? (parallax ? 1.02 : 1) : parallax ? 1.08 : 1.02,
                x: m.reduced || !parallax || !isHorizontal ? 0 : isActive ? 0 : rel < 0 ? -10 : 10,
                y: m.reduced || !parallax || isHorizontal ? 0 : isActive ? 0 : rel < 0 ? -8 : 8,
                filter: grayscale && !isActive ? "grayscale(0.75) brightness(0.84)" : "grayscale(0) brightness(1)",
              }}
              transition={transition}
              className="pointer-events-none absolute -inset-4 h-[calc(100%+2rem)] w-[calc(100%+2rem)] max-w-none object-cover"
            />

            {/* Soft bottom caption scrim — keeps imagery vivid edge-to-edge without heavy dark side bars */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 transition-opacity duration-base",
                isActive
                  ? "bg-gradient-to-t from-inverse/78 via-inverse/18 to-transparent opacity-100 dark:from-background/82 dark:via-background/18 dark:to-transparent"
                  : "bg-gradient-to-t from-inverse/72 via-inverse/16 to-transparent opacity-90 dark:from-background/76 dark:via-background/16 dark:to-transparent",
              )}
            />

            {/* Crisp hairline inner sheen for clean panel borders */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-inverse-foreground/10 dark:ring-foreground/10"
            />

            {/* Top bar: index / badge + optional selection toggle */}
            <div className="relative z-10 flex w-full flex-col justify-between p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex h-5 items-center rounded-full border px-2 font-mono text-[10px] font-medium backdrop-blur-md",
                      scrimPill,
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  {item.badge && isActive ? (
                    <motion.span
                      initial={m.reduced ? false : { opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: m.duration.fast }}
                      className="inline-flex h-5 items-center rounded-full bg-primary/90 px-2 text-[10px] font-medium text-primary-foreground backdrop-blur-md"
                    >
                      {item.badge}
                    </motion.span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  {onToggleSelect ? (
                    <button
                      type="button"
                      aria-label={isSelected ? `Deselect ${item.title}` : `Select ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(item.id);
                      }}
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full border backdrop-blur-md transition-colors press",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : cn(scrimPill, "hover:bg-inverse/75 dark:hover:bg-background/80"),
                      )}
                    >
                      <Check className={cn("size-3.5", !isSelected && "opacity-40")} />
                    </button>
                  ) : null}

                  {isActive && onSelect ? (
                    <button
                      type="button"
                      aria-label={`Open ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(item, idx);
                      }}
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border backdrop-blur-md transition-colors press hover:bg-inverse/75 dark:hover:bg-background/80",
                        scrimPill,
                      )}
                    >
                      <ArrowUpRight className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Footer: custom overlay or responsive caption */}
              {renderOverlay ? (
                renderOverlay(item, isActive)
              ) : (
                <div className="relative flex items-end justify-between gap-2 overflow-hidden">
                  {isActive ? (
                    <motion.div
                      key="expanded-caption"
                      initial={m.reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: m.duration.base, ease: m.ease.enter }}
                      className={cn(
                        "flex min-w-0 flex-col gap-0.5",
                        resolvedEffect === "glass" &&
                          "rounded-(--overlay-radius) border border-inverse-foreground/18 bg-inverse/42 px-3.5 py-2.5 backdrop-blur-xl dark:border-foreground/18 dark:bg-background/46",
                      )}
                    >
                      <h3 className="truncate text-base font-semibold tracking-tight text-inverse-foreground sm:text-lg dark:text-foreground">
                        {item.title}
                      </h3>
                      {item.subtitle ? (
                        <p className="line-clamp-2 max-w-md text-xs text-inverse-foreground/80 sm:text-sm dark:text-foreground/80">
                          {item.subtitle}
                        </p>
                      ) : null}
                      {item.meta ? (
                        <span className="mt-1 font-mono text-[11px] text-inverse-foreground/65 dark:text-foreground/65">
                          {item.meta}
                        </span>
                      ) : null}
                    </motion.div>
                  ) : isHorizontal ? (
                    <span
                      className="mx-auto mb-1 truncate text-xs font-medium tracking-wide text-inverse-foreground/85 dark:text-foreground/85"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", maxHeight: "65%" }}
                    >
                      {item.title}
                    </span>
                  ) : (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-inverse-foreground/90 dark:text-foreground/90">
                        {item.title}
                      </span>
                      {item.meta ? (
                        <span className="shrink-0 font-mono text-[10px] text-inverse-foreground/65 dark:text-foreground/65">
                          {item.meta}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
