"use client";
/**
 * DashboardGrid — widget tiles on a draggable, resizable grid (react-grid-layout
 * v2): 12 / 8 / 4 / 2 columns by container width, each tile sized by its kind.
 * Purely presentational: the caller passes the widgets, each tile's state
 * (`tiles[key]`: loading, ready with its payload, empty, error) and the saved
 * layout, and gets the new layout back from `onLayoutChange` to persist.
 * Import `dashboard.css` once (grid motion, drop well, resize handles).
 *
 *   <DashboardGrid widgets={widgets} tiles={tiles} editing={editing} onLayoutChange={save} />
 */
import * as React from "react";
import { type Layout, ReactGridLayout, useContainerWidth } from "react-grid-layout";
import { Button } from "@/registry/base/ui/button";
import { GripVertical, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { type Breakpoint, breakpointFor, COLS, GAP, placeAll, ROW_HEIGHT, strip } from "./layout";
import type { DashboardGridItem, DashboardGridLayout, DashboardWidget } from "./types";
import {
  type TileState,
  WidgetTile,
  type WidgetTileDensity,
  type WidgetTileLabels,
  type WidgetTileVariant,
} from "./widget-tile";

export interface DashboardGridProps {
  readonly widgets: readonly DashboardWidget[];
  /** Each tile's state, by widget key. Missing = loading. */
  readonly tiles?: Readonly<Record<string, TileState | undefined>>;
  /** Bodies of `custom` widgets, by key. */
  readonly custom?: Readonly<Record<string, React.ReactNode>>;
  /** Saved placements per breakpoint; widgets without one take the first free spot. */
  readonly defaultLayout?: DashboardGridLayout;
  readonly onLayoutChange?: (layout: DashboardGridLayout) => void;
  /** Drag and resize on. */
  readonly editing?: boolean;
  /** While editing, each tile shows a remove button. */
  readonly onRemove?: (key: string) => void;
  readonly onRetry?: (key: string) => void;
  readonly onReroll?: (key: string) => void;
  /** Pinned clock for relative times (tests, previews). */
  readonly now?: Date;
  /** Material effect applied to every widget tile. Default `"inherit"`. */
  readonly effect?: EffectProp;
  /** Surface variant applied to every widget tile. Default `"default"`. */
  readonly variant?: WidgetTileVariant;
  /** Spacing density applied to every widget tile. Default `"comfortable"`. */
  readonly density?: WidgetTileDensity;
  readonly labels?: Partial<WidgetTileLabels & { remove: (title: string) => string; move: (title: string) => string }>;
  readonly className?: string;
}

const sameCells = (a: readonly DashboardGridItem[], b: readonly DashboardGridItem[]) =>
  a.length === b.length &&
  a.every((c) => {
    const o = b.find((x) => x.i === c.i);
    return o !== undefined && o.x === c.x && o.y === c.y && o.w === c.w && o.h === c.h;
  });

/** A touch-first pointer: drag by the grip only, so scrolling never moves a tile. */
function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = React.useState(false);
  React.useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(pointer: coarse)");
    const read = () => setCoarse(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);
  return coarse;
}

export function DashboardGrid({
  widgets,
  tiles = {},
  custom = {},
  defaultLayout = {},
  onLayoutChange,
  editing = false,
  onRemove,
  onRetry,
  onReroll,
  now,
  effect = "inherit",
  variant = "default",
  density = "comfortable",
  labels,
  className,
}: DashboardGridProps) {
  const [grid, setGrid] = React.useState<DashboardGridLayout>(defaultLayout);
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });
  const coarse = useCoarsePointer();
  const bp: Breakpoint = breakpointFor(width);
  const gripOnly = bp === "xs" || coarse;
  const byKey = React.useMemo(() => new Map(widgets.map((w) => [w.key, w])), [widgets]);
  const cells = React.useMemo(() => placeAll(widgets, grid[bp], bp), [widgets, grid, bp]);
  const removeLabel = labels?.remove ?? ((title: string) => `Remove ${title}`);
  const moveLabel = labels?.move ?? ((title: string) => `Move ${title}`);

  const handleLayoutChange = (next: Layout) => {
    if (!editing) return;
    const placed = strip(next);
    if (sameCells(placed, cells)) return;
    const updated = { ...grid, [bp]: placed };
    setGrid(updated);
    onLayoutChange?.(updated);
  };

  return (
    <div
      ref={containerRef}
      data-slot="dashboard-grid"
      data-density={density}
      data-variant={variant}
      className={cn("min-w-0", className)}
    >
      {mounted ? (
        <ReactGridLayout
          width={width}
          layout={cells}
          gridConfig={{ cols: COLS[bp], rowHeight: ROW_HEIGHT, margin: [GAP, GAP], containerPadding: [0, 0] }}
          dragConfig={{
            enabled: editing,
            bounded: false,
            threshold: 4,
            cancel: ".dash-no-drag, input, textarea, select, button:not(.dash-grip)",
            allowMobileScroll: gripOnly,
            ...(gripOnly ? { handle: ".dash-grip" } : {}),
          }}
          resizeConfig={{ enabled: editing, handles: ["se", "e", "s"] }}
          onLayoutChange={handleLayoutChange}
          className={cn(editing && "dash-editing", editing && gripOnly && "dash-grip-only")}
        >
          {cells.map((cell, i) => {
            const w = byKey.get(cell.i);
            if (!w) return null;
            return (
              <div key={cell.i} data-cell={cell.i}>
                <div className="dash-tile *:h-full">
                  <WidgetTile
                    widget={w}
                    index={i}
                    now={now}
                    state={tiles[w.key]}
                    editing={editing}
                    effect={effect}
                    variant={variant}
                    density={density}
                    labels={labels}
                    onRetry={onRetry ? () => onRetry(w.key) : undefined}
                    onReroll={onReroll ? () => onReroll(w.key) : undefined}
                    actions={
                      editing ? (
                        <div className="flex shrink-0 items-center gap-0.5">
                          {gripOnly ? (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="dash-grip cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
                              aria-label={moveLabel(w.title)}
                            >
                              <GripVertical />
                            </Button>
                          ) : null}
                          {onRemove ? (
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="dash-no-drag"
                              onClick={() => onRemove(w.key)}
                              aria-label={removeLabel(w.title)}
                            >
                              <X />
                            </Button>
                          ) : null}
                        </div>
                      ) : undefined
                    }
                  >
                    {custom[w.key]}
                  </WidgetTile>
                </div>
              </div>
            );
          })}
        </ReactGridLayout>
      ) : null}
    </div>
  );
}
