"use client";

/**
 * MediaGrid — four editorial collection layouts over one data shape:
 * `"bento"` (asymmetric magazine spans), `"masonry"` (variable-ratio waterfall),
 * `"cards"` (uniform responsive card grid), and `"list"` (scannable compact rows).
 *
 * Supports selection checkboxes, click-to-open, custom actions/card renderers,
 * theme effects, and optional `SandAway` disintegration when removing/archiving
 * items (`dissolvingIds`).
 *
 * Props: `items`, `layout`, `columns`, `gap`, `aspectRatio`, `variant`,
 * `selectable`, `selectedIds`, `onToggleSelect`, `onItemClick`, `getSpan`,
 * `renderActions`, `renderCard`, `emptyState`, `dissolvingIds`,
 * `onDissolveComplete`, `effect`.
 */
import type * as React from "react";

import { ArrowUpRight, Check } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { SandAway } from "@/registry/motion/ui/sand-away";

export type MediaGridLayout = "bento" | "masonry" | "cards" | "list";
export type MediaGridGap = "sm" | "md" | "lg";
export type MediaGridVariant = "default" | "bordered" | "elevated";
export type BentoSpan = "hero" | "wide" | "tall" | "sm";

export interface MediaGridItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly image?: string;
  readonly alt?: string;
  readonly badge?: string;
  readonly meta?: string;
  readonly tags?: readonly string[];
  /** Explicit bento span override when `layout="bento"`. */
  readonly span?: BentoSpan;
  /** CSS aspect-ratio used in `"masonry"` (e.g. `"3 / 4"`, `"16 / 10"`). */
  readonly aspectRatio?: string;
}

export interface MediaGridProps<T extends MediaGridItem = MediaGridItem> extends React.ComponentPropsWithoutRef<"div"> {
  items: readonly T[];
  /** Visual layout mode. Default `"bento"`. */
  layout?: MediaGridLayout;
  /** Responsive column count hint for `"cards"` and `"masonry"`. Default `4`. */
  columns?: 2 | 3 | 4;
  /** Spacing rhythm between items. Default `"md"`. */
  gap?: MediaGridGap;
  /** Default image aspect-ratio override for `"cards"` / `"masonry"` (e.g. `"4 / 3"`, `"16 / 9"`). */
  aspectRatio?: string;
  /** Card framing treatment. Default `"default"`. */
  variant?: MediaGridVariant;
  /** Custom empty-state content when `items` is empty. */
  emptyState?: React.ReactNode;
  selectable?: boolean;
  selectedIds?: ReadonlySet<string>;
  onToggleSelect?: (id: string) => void;
  onItemClick?: (item: T, index: number) => void;
  /** Override automatic editorial bento span assignment. */
  getSpan?: (item: T, index: number) => BentoSpan;
  /** Inline action buttons rendered per item (e.g. archive, bookmark, menu). */
  renderActions?: (item: T, index: number) => React.ReactNode;
  /** Replace the default tile presentation while keeping grid layout & SandAway wrapper. */
  renderCard?: (item: T, ctx: { index: number; layout: MediaGridLayout; selected: boolean }) => React.ReactNode;
  /** Ids currently dissolving with `SandAway` (e.g. before removing from state). */
  dissolvingIds?: ReadonlySet<string>;
  /** Fires when a dissolving item's sand animation finishes. */
  onDissolveComplete?: (id: string) => void;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

const BENTO_RHYTHM: readonly BentoSpan[] = ["hero", "sm", "tall", "wide", "sm", "sm", "wide", "sm"];
const MASONRY_RATIOS: readonly string[] = ["4 / 5", "16 / 10", "1 / 1", "3 / 4", "4 / 3", "2 / 3"];

function resolveSpan<T extends MediaGridItem>(
  item: T,
  index: number,
  getSpan?: (item: T, index: number) => BentoSpan,
): BentoSpan {
  if (getSpan) return getSpan(item, index);
  if (item.span) return item.span;
  return BENTO_RHYTHM[index % BENTO_RHYTHM.length] ?? "sm";
}

const SPAN_CLASS: Record<BentoSpan, string> = {
  hero: "sm:col-span-2 sm:row-span-2",
  wide: "sm:col-span-2 sm:row-span-1",
  tall: "sm:col-span-1 sm:row-span-2",
  sm: "sm:col-span-1 sm:row-span-1",
};

const CARD_COLS: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
};

const MASONRY_COLS: Record<2 | 3 | 4, string> = {
  2: "columns-1 sm:columns-2",
  3: "columns-1 sm:columns-2 lg:columns-3",
  4: "columns-1 sm:columns-2 lg:columns-3 xl:columns-4",
};

const GRID_GAP: Record<MediaGridGap, string> = {
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-5",
};

const MASONRY_GAP: Record<MediaGridGap, string> = {
  sm: "gap-2 space-y-2",
  md: "gap-3 space-y-3",
  lg: "gap-5 space-y-5",
};

const LIST_GAP: Record<MediaGridGap, string> = {
  sm: "gap-1.5",
  md: "gap-2",
  lg: "gap-3",
};

const VARIANT_SURFACE: Record<MediaGridVariant, string> = {
  default: "border border-line surface-raised bg-surface-raised shadow-(--card-shadow)",
  bordered: "border border-line-strong surface-raised bg-surface-raised shadow-none",
  elevated: "border border-line/70 surface-raised bg-surface-raised shadow-overlay",
};

const SCRIM_PILL =
  "border border-inverse-foreground/20 bg-inverse/60 text-inverse-foreground backdrop-blur-md dark:border-foreground/20 dark:bg-background/65 dark:text-foreground";

function SelectToggle({
  selected,
  label,
  onClick,
  overlay = false,
}: {
  selected: boolean;
  label: string;
  onClick: () => void;
  overlay?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors press",
        overlay && "backdrop-blur-md",
        selected
          ? "border-primary bg-primary text-primary-foreground opacity-100"
          : overlay
            ? "border-inverse-foreground/30 bg-inverse/55 text-inverse-foreground/90 opacity-85 hover:opacity-100 dark:border-foreground/30 dark:bg-background/60 dark:text-foreground/90"
            : "border-line bg-background text-muted-foreground hover:border-foreground/40",
      )}
    >
      <Check className={cn("size-3.5", !selected && "opacity-35")} />
    </button>
  );
}

/** The keyboard path of a clickable card: the click bubbles to the card's own handler. */
function CardTitleButton({ active, children }: { active: boolean; children: React.ReactNode }) {
  if (!active) return children;
  return (
    <button
      type="button"
      className="cursor-pointer rounded-xs text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {children}
    </button>
  );
}

export function MediaGrid<T extends MediaGridItem = MediaGridItem>({
  items,
  layout = "bento",
  columns = 4,
  gap = "md",
  aspectRatio,
  variant = "default",
  emptyState,
  selectable = false,
  selectedIds,
  onToggleSelect,
  onItemClick,
  getSpan,
  renderActions,
  renderCard,
  dissolvingIds,
  onDissolveComplete,
  effect = "inherit",
  className,
  ...props
}: MediaGridProps<T>) {
  if (items.length === 0) {
    return (
      <div
        data-slot="media-grid"
        data-layout={layout}
        data-variant={variant}
        {...effectProps(effect)}
        className={cn(
          "flex min-h-48 items-center justify-center rounded-(--card-radius) border border-dashed border-line surface-sunken bg-surface-sunken/40 p-8 text-sm text-muted-foreground",
          effectClass(effect),
          className,
        )}
      >
        {emptyState ?? "No matching items."}
      </div>
    );
  }

  const wrapItem = (item: T, wrapperClass: string, content: React.ReactNode) => {
    const isDissolving = dissolvingIds?.has(item.id) ?? false;
    if (!dissolvingIds) {
      return (
        <div key={item.id} data-slot="media-grid-item" className={wrapperClass}>
          {content}
        </div>
      );
    }
    return (
      <SandAway
        key={item.id}
        dissolved={isDissolving}
        direction="right"
        duration={0.85}
        grainSize={3}
        onComplete={(state) => {
          if (state === "dissolved") onDissolveComplete?.(item.id);
        }}
        className={wrapperClass}
      >
        {content}
      </SandAway>
    );
  };

  if (layout === "list") {
    return (
      <div
        data-slot="media-grid"
        data-layout="list"
        data-variant={variant}
        data-gap={gap}
        className={cn("flex flex-col", LIST_GAP[gap], className)}
        {...props}
      >
        {items.map((item, idx) => {
          const selected = selectedIds?.has(item.id) ?? false;
          const inner = renderCard ? (
            renderCard(item, { index: idx, layout, selected })
          ) : (
            <div
              onClick={() => onItemClick?.(item, idx)}
              {...effectProps(effect)}
              className={cn(
                "group/row flex items-center gap-3 rounded-(--card-radius) p-2.5 transition-[border-color,box-shadow] duration-base ease-standard hover:border-foreground/20",
                VARIANT_SURFACE[variant],
                effectClass(effect),
                onItemClick && "cursor-pointer",
                selected && "border-primary/60 ring-2 ring-primary/25",
              )}
            >
              {selectable && onToggleSelect ? (
                <SelectToggle
                  selected={selected}
                  label={selected ? `Deselect ${item.title}` : `Select ${item.title}`}
                  onClick={() => onToggleSelect(item.id)}
                />
              ) : null}

              {item.image ? (
                <div className="size-12 shrink-0 overflow-hidden rounded-[calc(var(--card-radius)-4px)] border border-line/70 surface-sunken bg-surface-sunken">
                  <img
                    src={item.image}
                    alt={item.alt ?? item.title}
                    className="size-full object-cover transition-transform duration-slow group-hover/row:scale-105"
                  />
                </div>
              ) : null}

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-foreground">
                    <CardTitleButton active={!!onItemClick}>{item.title}</CardTitleButton>
                  </span>
                  {item.badge ? (
                    <span className="shrink-0 rounded-full border border-line surface-sunken bg-surface-sunken px-2 py-0.5 font-mono text-2xs text-muted-foreground">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                {item.subtitle ? <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p> : null}
              </div>

              {item.tags && item.tags.length > 0 ? (
                <div className="hidden items-center gap-1 md:flex">
                  {item.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              {item.meta ? (
                <span className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:inline">{item.meta}</span>
              ) : null}

              {renderActions ? (
                <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  {renderActions(item, idx)}
                </div>
              ) : onItemClick ? (
                <ArrowUpRight className="size-4 shrink-0 text-subtle-foreground transition-[transform,color] duration-fast group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-foreground motion-reduced:transition-none" />
              ) : null}
            </div>
          );
          return wrapItem(item, "w-full", inner);
        })}
      </div>
    );
  }

  if (layout === "bento") {
    return (
      <div
        data-slot="media-grid"
        data-layout="bento"
        data-variant={variant}
        data-gap={gap}
        className={cn(
          "grid grid-flow-dense grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-[210px]",
          GRID_GAP[gap],
          className,
        )}
        {...props}
      >
        {items.map((item, idx) => {
          const span = resolveSpan(item, idx, getSpan);
          const selected = selectedIds?.has(item.id) ?? false;
          const isLarge = span === "hero" || span === "wide";
          const inner = renderCard ? (
            renderCard(item, { index: idx, layout, selected })
          ) : (
            <article
              onClick={() => onItemClick?.(item, idx)}
              {...effectProps(effect)}
              className={cn(
                "group/tile relative flex size-full flex-col justify-between overflow-hidden rounded-(--card-radius) transition-[border-color,box-shadow,transform] duration-base ease-standard lift",
                VARIANT_SURFACE[variant],
                effectClass(effect),
                onItemClick && "cursor-pointer",
                selected && "border-primary ring-2 ring-primary/40",
              )}
            >
              {item.image ? (
                <>
                  <img
                    src={item.image}
                    alt={item.alt ?? item.title}
                    className="pointer-events-none absolute inset-0 size-full object-cover transition-transform duration-slower ease-enter group-hover/tile:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-inverse/88 via-inverse/28 to-inverse/15 dark:from-background/88 dark:via-background/28 dark:to-background/15"
                  />
                </>
              ) : null}

              <div className="relative z-10 flex items-start justify-between gap-2 p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.badge ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-2xs font-medium",
                        item.image ? SCRIM_PILL : "border border-line surface-sunken bg-surface-sunken text-foreground",
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  {renderActions ? renderActions(item, idx) : null}
                  {selectable && onToggleSelect ? (
                    <SelectToggle
                      overlay={!!item.image}
                      selected={selected}
                      label={selected ? `Deselect ${item.title}` : `Select ${item.title}`}
                      onClick={() => onToggleSelect(item.id)}
                    />
                  ) : null}
                </div>
              </div>

              <div className="relative z-10 flex flex-col gap-1 p-3.5">
                <h3
                  className={cn(
                    "font-semibold tracking-tight",
                    isLarge ? "text-base sm:text-lg" : "text-sm",
                    item.image ? "text-inverse-foreground dark:text-foreground" : "text-foreground",
                  )}
                >
                  <CardTitleButton active={!!onItemClick}>{item.title}</CardTitleButton>
                </h3>
                {item.subtitle ? (
                  <p
                    className={cn(
                      isLarge ? "line-clamp-2 text-xs sm:text-sm" : "line-clamp-1 text-xs",
                      item.image ? "text-inverse-foreground/80 dark:text-foreground/80" : "text-muted-foreground",
                    )}
                  >
                    {item.subtitle}
                  </p>
                ) : null}
                {item.meta ? (
                  <span
                    className={cn(
                      "mt-0.5 font-mono text-2xs",
                      item.image ? "text-inverse-foreground/65 dark:text-foreground/65" : "text-muted-foreground",
                    )}
                  >
                    {item.meta}
                  </span>
                ) : null}
              </div>
            </article>
          );

          return wrapItem(item, cn("min-h-0 size-full", SPAN_CLASS[span]), inner);
        })}
      </div>
    );
  }

  if (layout === "masonry") {
    return (
      <div
        data-slot="media-grid"
        data-layout="masonry"
        data-variant={variant}
        data-gap={gap}
        className={cn(MASONRY_COLS[columns], MASONRY_GAP[gap], className)}
        {...props}
      >
        {items.map((item, idx) => {
          const selected = selectedIds?.has(item.id) ?? false;
          const ratio = item.aspectRatio ?? aspectRatio ?? MASONRY_RATIOS[idx % MASONRY_RATIOS.length];
          const inner = renderCard ? (
            renderCard(item, { index: idx, layout, selected })
          ) : (
            <article
              onClick={() => onItemClick?.(item, idx)}
              {...effectProps(effect)}
              className={cn(
                "group/tile relative overflow-hidden rounded-(--card-radius) transition-[border-color,box-shadow,transform] duration-base ease-standard lift",
                VARIANT_SURFACE[variant],
                effectClass(effect),
                onItemClick && "cursor-pointer",
                selected && "border-primary ring-2 ring-primary/40",
              )}
            >
              {item.image ? (
                <div
                  className="relative w-full overflow-hidden surface-sunken bg-surface-sunken"
                  style={{ aspectRatio: ratio }}
                >
                  <img
                    src={item.image}
                    alt={item.alt ?? item.title}
                    className="size-full object-cover transition-transform duration-slower ease-enter group-hover/tile:scale-105"
                  />
                  <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                    {item.badge ? (
                      <span className={cn("rounded-full px-2 py-0.5 font-mono text-2xs font-medium", SCRIM_PILL)}>
                        {item.badge}
                      </span>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {renderActions ? renderActions(item, idx) : null}
                      {selectable && onToggleSelect ? (
                        <SelectToggle
                          overlay
                          selected={selected}
                          label={selected ? `Deselect ${item.title}` : `Select ${item.title}`}
                          onClick={() => onToggleSelect(item.id)}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
              <div className="flex flex-col gap-1 p-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    <CardTitleButton active={!!onItemClick}>{item.title}</CardTitleButton>
                  </h3>
                  {item.meta ? (
                    <span className="shrink-0 font-mono text-2xs text-muted-foreground">{item.meta}</span>
                  ) : null}
                </div>
                {item.subtitle ? <p className="line-clamp-2 text-xs text-muted-foreground">{item.subtitle}</p> : null}
              </div>
            </article>
          );
          return wrapItem(item, "break-inside-avoid", inner);
        })}
      </div>
    );
  }

  // layout === "cards"
  return (
    <div
      data-slot="media-grid"
      data-layout="cards"
      data-variant={variant}
      data-gap={gap}
      className={cn("grid", GRID_GAP[gap], CARD_COLS[columns], className)}
      {...props}
    >
      {items.map((item, idx) => {
        const selected = selectedIds?.has(item.id) ?? false;
        const inner = renderCard ? (
          renderCard(item, { index: idx, layout, selected })
        ) : (
          <article
            onClick={() => onItemClick?.(item, idx)}
            {...effectProps(effect)}
            className={cn(
              "group/tile flex h-full flex-col overflow-hidden rounded-(--card-radius) transition-[border-color,box-shadow,transform] duration-base ease-standard lift",
              VARIANT_SURFACE[variant],
              effectClass(effect),
              onItemClick && "cursor-pointer",
              selected && "border-primary ring-2 ring-primary/40",
            )}
          >
            {item.image ? (
              <div
                className="relative w-full overflow-hidden surface-sunken bg-surface-sunken"
                style={{ aspectRatio: item.aspectRatio ?? aspectRatio ?? "16 / 10" }}
              >
                <img
                  src={item.image}
                  alt={item.alt ?? item.title}
                  className="size-full object-cover transition-transform duration-slower ease-enter group-hover/tile:scale-105"
                />
                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                  {item.badge ? (
                    <span className={cn("rounded-full px-2 py-0.5 font-mono text-2xs font-medium", SCRIM_PILL)}>
                      {item.badge}
                    </span>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {renderActions ? renderActions(item, idx) : null}
                    {selectable && onToggleSelect ? (
                      <SelectToggle
                        overlay
                        selected={selected}
                        label={selected ? `Deselect ${item.title}` : `Select ${item.title}`}
                        onClick={() => onToggleSelect(item.id)}
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
            <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
              <div className="flex flex-col gap-1">
                <h3 className="truncate text-sm font-semibold text-foreground">
                  <CardTitleButton active={!!onItemClick}>{item.title}</CardTitleButton>
                </h3>
                {item.subtitle ? <p className="line-clamp-2 text-xs text-muted-foreground">{item.subtitle}</p> : null}
              </div>
              {item.meta || (item.tags && item.tags.length > 0) ? (
                <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-2">
                  <div className="flex flex-wrap gap-1">
                    {(item.tags ?? []).slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-2xs text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {item.meta ? (
                    <span className="shrink-0 font-mono text-2xs text-muted-foreground">{item.meta}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </article>
        );
        return wrapItem(item, "h-full", inner);
      })}
    </div>
  );
}
