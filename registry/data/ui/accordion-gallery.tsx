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
  /** 3D perspective tilt (degrees) on collapsed panels that flattens when open. Default `10`. */
  tilt?: number;
  /** Desaturate collapsed panels and bring the active panel into full color. Default `true`. */
  grayscale?: boolean;
  /** Gap between panels in px. Default `10`. */
  gap?: number;
  /** Container height in px or CSS length. Default `420`. */
  height?: number | string;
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
  tilt = 10,
  grayscale = true,
  gap = 10,
  height = 420,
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
  const [internalId, setInternalId] = React.useState<string | null>(
    () => defaultActiveId ?? items[0]?.id ?? null,
  );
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

  const activeIndex = React.useMemo(
    () => items.findIndex((item) => item.id === activeId),
    [items, activeId],
  );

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
          "flex items-center justify-center rounded-(--card-radius) border border-dashed border-line bg-surface-sunken/40 p-10 text-sm text-muted-foreground",
          className,
        )}
        style={{ height, ...style }}
      >
        No items to display.
      </div>
    );
  }

  const isHorizontal = orientation === "horizontal";

  return (
    <div
      data-slot="accordion-gallery"
      data-orientation={orientation}
      {...effectProps(effect)}
      tabIndex={0}
      role="listbox"
      aria-label="Accordion gallery"
      aria-orientation={orientation}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex w-full overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        isHorizontal ? "flex-row" : "flex-col",
        effectClass(effect),
        className,
      )}
      style={{
        gap,
        height,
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
          m.reduced || isActive || tilt <= 0
            ? 0
            : Math.max(-tilt, Math.min(tilt, rel < 0 ? tilt : -tilt));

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
              "group/panel relative flex min-h-0 min-w-0 flex-1 basis-0 cursor-pointer overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken shadow-(--card-shadow) select-none",
              isActive && "border-primary/45",
              isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              resolvedEffect === "afterglow" &&
                isActive &&
                "shadow-[0_0_28px_-8px_color-mix(in_oklab,var(--primary)_55%,transparent)]",
            )}
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Background media with internal parallax + grayscale-to-color transition */}
            <motion.img
              src={item.image}
              alt={item.alt ?? item.title}
              draggable={false}
              animate={{
                scale: m.reduced ? 1 : isActive ? (parallax ? 1.04 : 1) : parallax ? 1.16 : 1.04,
                x: m.reduced || !parallax || !isHorizontal ? 0 : isActive ? 0 : rel < 0 ? -14 : 14,
                y: m.reduced || !parallax || isHorizontal ? 0 : isActive ? 0 : rel < 0 ? -10 : 10,
                filter: grayscale && !isActive ? "grayscale(0.85) brightness(0.72)" : "grayscale(0) brightness(1)",
              }}
              transition={transition}
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />

            {/* Bottom & edge contrast scrim */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 transition-opacity duration-base",
                isActive
                  ? "bg-gradient-to-t from-black/82 via-black/22 to-black/10 opacity-100"
                  : "bg-gradient-to-t from-black/78 via-black/35 to-black/20 opacity-90",
              )}
            />

            {/* Top bar: index / badge + optional selection toggle */}
            <div className="relative z-10 flex w-full flex-col justify-between p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-5 items-center rounded-full border border-white/20 bg-black/45 px-2 font-mono text-[10px] font-medium text-white/90 backdrop-blur-md">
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
                          : "border-white/25 bg-black/45 text-white/80 hover:bg-black/65",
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
                      className="flex size-7 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-colors press hover:bg-white/20"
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
                      className="flex min-w-0 flex-col gap-0.5"
                    >
                      <h3 className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">
                        {item.title}
                      </h3>
                      {item.subtitle ? (
                        <p className="line-clamp-2 max-w-md text-xs text-white/75 sm:text-sm">
                          {item.subtitle}
                        </p>
                      ) : null}
                      {item.meta ? (
                        <span className="mt-1 font-mono text-[11px] text-white/65">{item.meta}</span>
                      ) : null}
                    </motion.div>
                  ) : isHorizontal ? (
                    <span
                      className="mx-auto mb-1 truncate text-xs font-medium tracking-wide text-white/80"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", maxHeight: "65%" }}
                    >
                      {item.title}
                    </span>
                  ) : (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-white/85">{item.title}</span>
                      {item.meta ? (
                        <span className="shrink-0 font-mono text-[10px] text-white/60">{item.meta}</span>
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
