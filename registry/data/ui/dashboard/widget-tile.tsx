"use client";

/**
 * WidgetTile — one dashboard tile: a `Card`, the title in the style's display
 * face, an accent mark (`widget.accent`, default the primary), and one of four
 * bodies — loading (a skeleton shaped like its kind), ready, empty or error
 * (with Retry). Every state keeps the same size, so a failing widget never
 * reflows the page. The tile fills its grid cell and lifts under the pointer.
 */
import type * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { ArrowUpRightIcon, DicesIcon, RotateCwIcon } from "@/registry/core/lib/icons";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { ChartWidget, ListWidget, ProgressWidget, StatWidget } from "./kinds-basic";
import { HeatmapWidget, SpotlightWidget, TimelineWidget } from "./kinds-rich";
import { DashboardLink as Link } from "./link";
import type { DashboardWidget, WidgetData, WidgetKind } from "./types";

/** What a tile is showing. `custom` tiles render their own body (`children`). */
export type TileState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly data: WidgetData }
  | { readonly status: "empty"; readonly message: string }
  | { readonly status: "error"; readonly timedOut: boolean };

export interface WidgetTileLabels {
  readonly reroll: string;
  readonly empty: string;
  readonly error: string;
  readonly timedOut: string;
  readonly retry: string;
  readonly loading: string;
}

export const WIDGET_TILE_LABELS: WidgetTileLabels = {
  reroll: "Shuffle",
  empty: "Nothing to show yet.",
  error: "This widget couldn't load.",
  timedOut: "This widget took too long to answer.",
  retry: "Retry",
  loading: "Loading",
};

export type WidgetTileVariant = "default" | "elevated" | "flat";
export type WidgetTileDensity = "compact" | "comfortable";

export interface WidgetTileProps {
  readonly widget: DashboardWidget;
  /** Entry cascade position. */
  readonly index?: number | undefined;
  readonly state?: TileState | undefined;
  readonly onRetry?: (() => void) | undefined;
  /** Shows a dice button in the header. */
  readonly onReroll?: (() => void) | undefined;
  /** Editing the layout: no lift, no header link. */
  readonly editing?: boolean | undefined;
  /** Material effect modifier. Default `"inherit"`. */
  readonly effect?: EffectProp | undefined;
  /** Card surface style. Default `"default"`. */
  readonly variant?: WidgetTileVariant | undefined;
  /** Internal spacing density. Default `"comfortable"`. */
  readonly density?: WidgetTileDensity | undefined;
  /** Header actions (shown instead of the reroll button). */
  readonly actions?: React.ReactNode;
  /** A `custom` tile's body. */
  readonly children?: React.ReactNode;
  readonly labels?: Partial<WidgetTileLabels> | undefined;
  readonly now?: Date | undefined;
  /** Extra classes for the grid's item wrapper needs (span, height). */
  readonly className?: string | undefined;
}

export function WidgetTile({
  widget,
  index = 0,
  state,
  onRetry,
  onReroll,
  editing = false,
  effect = "inherit",
  variant = "default",
  density = "comfortable",
  actions,
  children,
  now,
  labels,
  className,
}: WidgetTileProps) {
  const t = { ...WIDGET_TILE_LABELS, ...labels };
  const titleId = `widget-${widget.key.replace(/\W/g, "-")}`;
  const isCompact = density === "compact";

  return (
    <Card
      aria-labelledby={titleId}
      data-slot="widget-tile"
      data-widget={widget.key}
      data-variant={variant}
      data-density={density}
      {...effectProps(effect)}
      className={cn(
        "group/tile relative h-full overflow-hidden transition-[border-color,box-shadow,transform] duration-base ease-standard animate-enter",
        isCompact ? "gap-2.5 py-3.5" : "gap-4 py-5",
        variant === "elevated" && "shadow-overlay border-line/70",
        variant === "flat" && "shadow-none surface-sunken bg-surface-sunken/40 border-line/80",
        !editing && "lift",
        effectClass(effect),
        className,
      )}
      style={{ "--dash-accent": widget.accent, "--stagger": index } as React.CSSProperties}
    >
      {/* The app's light along the top edge, brighter while the tile is under the pointer. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[color-mix(in_oklab,var(--dash-accent,var(--primary))_28%,transparent)] opacity-0 transition-opacity duration-base ease-standard group-hover/tile:opacity-100"
      />
      <header className={cn("relative flex items-center gap-2", isCompact ? "px-3.5" : "px-5")}>
        <span aria-hidden className="relative size-2 shrink-0">
          <span className="absolute -inset-1 rounded-xs bg-[color-mix(in_oklab,var(--dash-accent,var(--primary))_16%,transparent)] opacity-0 transition-[opacity,scale] duration-base ease-enter group-hover/tile:scale-125 group-hover/tile:opacity-100" />
          <span className="absolute inset-0 rounded-xs bg-[color:var(--dash-accent,var(--primary))] transition-[scale] duration-base ease-spring group-hover/tile:scale-125" />
        </span>
        <h2 id={titleId} className="type-display min-w-0 flex-1 truncate text-sm">
          {widget.href && !editing ? (
            <Link
              href={widget.href}
              className="group inline-flex items-center gap-1 hover:underline underline-offset-4"
            >
              {widget.title}
              <ArrowUpRightIcon
                aria-hidden
                className="size-3.5 text-muted-foreground transition-opacity duration-fast ease-standard group-hover:opacity-100 md:opacity-0"
              />
            </Link>
          ) : (
            widget.title
          )}
        </h2>
        {actions ??
          (onReroll ? (
            <Button variant="ghost" size="icon-xs" onClick={onReroll} aria-label={t.reroll} title={t.reroll}>
              <DicesIcon />
            </Button>
          ) : null)}
      </header>
      <div className={cn("relative flex min-h-0 flex-1 flex-col @container", isCompact ? "px-3.5" : "px-5")}>
        {widget.kind === "custom" ? (
          children
        ) : !state || state.status === "loading" ? (
          <WidgetSkeleton kind={widget.kind} label={t.loading} />
        ) : state.status === "error" ? (
          <ErrorBody message={state.timedOut ? t.timedOut : t.error} retry={t.retry} onRetry={onRetry} />
        ) : state.status === "empty" ? (
          <EmptyBody message={state.message} />
        ) : (
          <WidgetBody kind={widget.kind} data={state.data} now={now} emptyMessage={t.empty} />
        )}
      </div>
    </Card>
  );
}

/** The payload, by kind. `data` must match `kind`. */
export function WidgetBody({
  kind,
  data,
  now,
  emptyMessage = WIDGET_TILE_LABELS.empty,
}: {
  readonly kind: WidgetKind;
  readonly data: WidgetData;
  readonly now?: Date | undefined;
  readonly emptyMessage?: string | undefined;
}) {
  if (isEmpty(kind, data)) {
    return <EmptyBody message={data.empty ?? emptyMessage} />;
  }
  switch (kind) {
    case "stat":
      return <StatWidget data={data as never} />;
    case "list":
      return <ListWidget data={data as never} now={now} />;
    case "progress":
      return <ProgressWidget data={data as never} />;
    case "chart":
      return <ChartWidget data={data as never} />;
    case "heatmap":
      return <HeatmapWidget data={data as never} />;
    case "timeline":
      return <TimelineWidget data={data as never} />;
    case "spotlight":
      return <SpotlightWidget data={data as never} />;
  }
}

/** A payload with nothing in it is an empty state, whatever its kind. */
export function isEmpty(kind: WidgetKind, data: WidgetData): boolean {
  const d = data as unknown as Record<string, unknown>;
  switch (kind) {
    case "stat":
    case "list":
    case "progress":
      return (d.items as unknown[]).length === 0;
    case "chart":
      return (d.series as unknown[]).length === 0;
    case "heatmap":
      return (d.days as unknown[]).length === 0;
    case "timeline":
      return (d.blocks as unknown[]).length === 0 && d.gaps !== true;
    case "spotlight":
      return false;
  }
}

export function EmptyBody({ message }: { readonly message: string }) {
  return (
    <div className="flex min-h-24 flex-1 items-center justify-center rounded-md px-4 py-6 text-center">
      <p className="animate-enter text-sm text-balance text-muted-foreground">{message}</p>
    </div>
  );
}

function ErrorBody({
  message,
  retry,
  onRetry,
}: {
  readonly message: string;
  readonly retry: string;
  readonly onRetry?: (() => void) | undefined;
}) {
  return (
    <div role="alert" className="flex min-h-24 flex-1 flex-col items-start justify-center gap-2">
      <p className="text-sm text-destructive">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCwIcon />
          {retry}
        </Button>
      ) : null}
    </div>
  );
}

/** A role skeleton bone; the sweep that crosses it lives on the skeleton (one per tile). */
const bone = "rounded-md bg-muted";

/** A role skeleton shaped like what is coming, so the tile does not jump on arrival. */
export function WidgetSkeleton({
  kind,
  label = WIDGET_TILE_LABELS.loading,
}: {
  readonly kind: WidgetKind;
  readonly label?: string;
}) {
  const body = (() => {
    switch (kind) {
      case "stat":
        return (
          <>
            <div className={cn(bone, "h-3 w-20")} />
            <div className={cn(bone, "h-9 w-28")} />
          </>
        );
      case "progress":
        return [0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className={cn(bone, "h-3 w-24")} />
            <div className={cn(bone, "h-3 w-full rounded-pill")} />
          </div>
        ));
      case "chart":
        return <div className={cn(bone, "h-36 w-full")} />;
      case "heatmap":
        return <div className={cn(bone, "h-24 w-full")} />;
      case "timeline":
        return <div className={cn(bone, "h-10 w-full")} />;
      case "spotlight":
        return (
          <div className="flex gap-4">
            <div className={cn(bone, "aspect-[2/3] w-24")} />
            <div className="flex flex-1 flex-col gap-2">
              <div className={cn(bone, "h-3 w-16")} />
              <div className={cn(bone, "h-5 w-3/4")} />
              <div className={cn(bone, "h-3 w-full")} />
            </div>
          </div>
        );
      default:
        return [0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className={cn(bone, "size-2 rounded-full")} />
            <div className={cn(bone, "h-3 flex-1")} />
            <div className={cn(bone, "h-3 w-10")} />
          </div>
        ));
    }
  })();
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      data-testid={`skeleton-${kind}`}
      className="relative flex flex-col gap-3 overflow-hidden"
    >
      {body}
      {/* One highlight sweeping the whole skeleton, over the bones. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-background/50 to-transparent"
      />
    </div>
  );
}
