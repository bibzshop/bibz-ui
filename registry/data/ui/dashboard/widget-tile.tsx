"use client";

/**
 * WidgetTile — a data-driven dashboard tile, composed from the `DashboardTile` parts:
 * the widget's title (and description) in the header, and one of four bodies —
 * loading (a skeleton shaped like its kind), ready, empty or error (with Retry).
 * Every state keeps the same size, so a failing widget never reflows the page.
 * Lists, progress, timelines and spotlights scroll inside the tile when they
 * overflow; stats, charts and heatmaps fit it.
 */
import type * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { ArrowUpRightIcon, DicesIcon, RotateCwIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  DashboardTile,
  DashboardTileActions,
  DashboardTileContent,
  type DashboardTileDensity,
  DashboardTileDescription,
  DashboardTileHeader,
  DashboardTileTitle,
  type DashboardTileVariant,
} from "./dashboard-tile";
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

/** The tile surfaces; `default` (= `card`) and `flat` (= `inset`) are the former names. */
export type WidgetTileVariant = DashboardTileVariant | "default" | "flat";
export type WidgetTileDensity = DashboardTileDensity;

export const tileVariant = (v: WidgetTileVariant): DashboardTileVariant =>
  v === "default" ? "card" : v === "flat" ? "inset" : v;

/** Kinds that size themselves to the tile; the others scroll when they overflow. */
const FITS: ReadonlySet<string> = new Set(["stat", "chart", "heatmap"]);

export interface WidgetTileProps {
  readonly widget: DashboardWidget;
  /** Entry cascade position. */
  readonly index?: number | undefined;
  readonly state?: TileState | undefined;
  readonly onRetry?: (() => void) | undefined;
  /** Shows a dice button in the header. */
  readonly onReroll?: (() => void) | undefined;
  /** Editing the layout: the title is not a link. */
  readonly editing?: boolean | undefined;
  /** Material effect modifier. Default `"inherit"`. */
  readonly effect?: EffectProp | undefined;
  /** Tile surface. Default `"card"`. */
  readonly variant?: WidgetTileVariant | undefined;
  /** Inner spacing. Default `"comfortable"`. */
  readonly density?: WidgetTileDensity | undefined;
  /** Header actions (shown instead of the reroll button). */
  readonly actions?: React.ReactNode;
  /** A `custom` tile's body. */
  readonly children?: React.ReactNode;
  readonly labels?: Partial<WidgetTileLabels> | undefined;
  readonly now?: Date | undefined;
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
  variant = "card",
  density = "comfortable",
  actions,
  children,
  now,
  labels,
  className,
}: WidgetTileProps) {
  const t = { ...WIDGET_TILE_LABELS, ...labels };
  const titleId = `widget-${widget.key.replace(/\W/g, "-")}`;
  const action =
    actions ??
    (onReroll ? (
      <Button variant="ghost" size="icon-xs" onClick={onReroll} aria-label={t.reroll} title={t.reroll}>
        <DicesIcon />
      </Button>
    ) : null);

  return (
    <DashboardTile
      role="group"
      aria-labelledby={titleId}
      data-widget={widget.key}
      data-kind={widget.kind}
      variant={tileVariant(variant)}
      density={density}
      effect={effect}
      accent={widget.accent}
      className={cn("animate-enter", className)}
      style={{ "--stagger": index } as React.CSSProperties}
    >
      <DashboardTileHeader>
        <DashboardTileTitle id={titleId}>
          {widget.href && !editing ? (
            <Link
              href={widget.href}
              className="dash-no-drag inline-flex max-w-full cursor-pointer items-center gap-1 underline-offset-4 hover:underline"
            >
              <span className="truncate">{widget.title}</span>
              <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
          ) : (
            widget.title
          )}
        </DashboardTileTitle>
        {widget.description ? <DashboardTileDescription>{widget.description}</DashboardTileDescription> : null}
        {action ? <DashboardTileActions>{action}</DashboardTileActions> : null}
      </DashboardTileHeader>
      <DashboardTileContent scroll={!FITS.has(widget.kind)}>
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
      </DashboardTileContent>
    </DashboardTile>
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
