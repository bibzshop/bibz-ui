"use client";
/**
 * DashboardGrid — dashboard tiles on a 12 / 8 / 4 / 2-column grid (react-grid-layout v2,
 * columns by container width), each tile sized by its kind. Purely presentational: the
 * caller passes the widgets, each tile's state (`tiles[key]`), the saved layout, and gets
 * the new layout back from `onLayoutChange` to persist. Import `dashboard.css` once.
 *
 * `interaction` picks what the user may do: `static` (view only), `reorder` (drag, sizes
 * fixed), `resize` (resize, places fixed) or `free` (both). `editing={false}` locks any of
 * them (a "Customize" toggle); without `interaction`, `editing` alone means `free`.
 * Tiles drag by their header (`dragFrom="tile"`: anywhere but controls), so a tile's body
 * stays scrollable and clickable. `renderTile` draws any tile from the `DashboardTile` parts.
 *
 *   <DashboardGrid widgets={widgets} tiles={tiles} interaction="reorder" onLayoutChange={save} />
 */
import * as React from "react";
import { type Layout, ReactGridLayout, useContainerWidth } from "react-grid-layout";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { DashboardCellProvider, type DashboardCellState } from "./dashboard-tile";
import { type Breakpoint, breakpointFor, COLS, GAP, placeAll, ROW_HEIGHT, strip } from "./layout";
import type { DashboardGridItem, DashboardGridLayout, DashboardWidget } from "./types";
import {
  type TileState,
  WidgetTile,
  type WidgetTileDensity,
  type WidgetTileLabels,
  type WidgetTileVariant,
} from "./widget-tile";

export type DashboardInteraction = "static" | "reorder" | "resize" | "free";

export interface DashboardGridProps {
  readonly widgets: readonly DashboardWidget[];
  /** Each tile's state, by widget key. Missing = loading. */
  readonly tiles?: Readonly<Record<string, TileState | undefined>>;
  /** Bodies of `custom` widgets, by key (inside the standard header). */
  readonly custom?: Readonly<Record<string, React.ReactNode>>;
  /** A whole tile, built from the `DashboardTile` parts; return `undefined` for the default. */
  readonly renderTile?: (widget: DashboardWidget, state: TileState | undefined) => React.ReactNode;
  /** Saved placements per breakpoint; widgets without one take the first free spot. */
  readonly defaultLayout?: DashboardGridLayout;
  readonly onLayoutChange?: (layout: DashboardGridLayout) => void;
  /** What the user may do. Default `"free"` when `editing` is set, else `"static"`. */
  readonly interaction?: DashboardInteraction;
  /** `false` locks the grid whatever `interaction` says; `true` alone means `"free"`. */
  readonly editing?: boolean;
  /** Where a drag starts: the tile's header (default) or anywhere on it but its controls. */
  readonly dragFrom?: "header" | "tile";
  /** While editable, each tile shows a remove button. */
  readonly onRemove?: (key: string) => void;
  readonly onRetry?: (key: string) => void;
  readonly onReroll?: (key: string) => void;
  /** Pinned clock for relative times (tests, previews). */
  readonly now?: Date;
  /** Material effect applied to every widget tile. Default `"inherit"`. */
  readonly effect?: EffectProp;
  /** Tile surface: `card` (default), `elevated`, `inset` or `plain`. */
  readonly variant?: WidgetTileVariant;
  /** Inner spacing of every tile. Default `"comfortable"`. */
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

/** A touch-first pointer drags by the header only, so scrolling never moves a tile. */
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
  renderTile,
  defaultLayout = {},
  onLayoutChange,
  interaction,
  editing,
  dragFrom = "header",
  onRemove,
  onRetry,
  onReroll,
  now,
  effect = "inherit",
  variant = "card",
  density = "comfortable",
  labels,
  className,
}: DashboardGridProps) {
  const [grid, setGrid] = React.useState<DashboardGridLayout>(defaultLayout);
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });
  const coarse = useCoarsePointer();
  const bp: Breakpoint = breakpointFor(width);
  const mode: DashboardInteraction = interaction ?? (editing ? "free" : "static");
  const live = mode !== "static" && editing !== false;
  const canDrag = live && (mode === "reorder" || mode === "free");
  const canResize = live && (mode === "resize" || mode === "free");
  const fromHeader = dragFrom === "header" || coarse || bp === "xs";
  const byKey = React.useMemo(() => new Map(widgets.map((w) => [w.key, w])), [widgets]);
  const cells = React.useMemo(() => placeAll(widgets, grid[bp], bp), [widgets, grid, bp]);
  const removeLabel = labels?.remove ?? ((title: string) => `Remove ${title}`);
  const moveLabel = labels?.move ?? ((title: string) => `Move ${title}`);

  const handleLayoutChange = (next: Layout) => {
    if (!live) return;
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
      data-interaction={mode}
      data-editing={live ? "" : undefined}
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
            enabled: canDrag,
            bounded: false,
            threshold: 4,
            cancel: ".dash-no-drag, input, textarea, select, button, [role=slider]",
            allowMobileScroll: fromHeader,
            ...(fromHeader ? { handle: ".dash-handle" } : {}),
          }}
          resizeConfig={{ enabled: canResize, handles: ["se", "e", "s"] }}
          onLayoutChange={handleLayoutChange}
          className={cn(
            live && "dash-editing",
            canDrag && (fromHeader ? "dash-drag-header" : "dash-drag-tile"),
            canResize && "dash-resizable",
          )}
        >
          {cells.map((cell, i) => {
            const w = byKey.get(cell.i);
            if (!w) return null;
            const state: DashboardCellState = {
              editing: live,
              draggable: canDrag,
              onRemove: live && onRemove ? () => onRemove(w.key) : undefined,
              removeLabel: removeLabel(w.title),
              moveLabel: moveLabel(w.title),
            };
            return (
              <div key={cell.i} data-cell={cell.i}>
                <DashboardCellProvider value={state}>
                  <div className="dash-tile">
                    {renderTile?.(w, tiles[w.key]) ?? (
                      <WidgetTile
                        widget={w}
                        index={i}
                        now={now}
                        state={tiles[w.key]}
                        editing={live}
                        effect={effect}
                        variant={variant}
                        density={density}
                        labels={labels}
                        onRetry={onRetry ? () => onRetry(w.key) : undefined}
                        onReroll={onReroll ? () => onReroll(w.key) : undefined}
                      >
                        {custom[w.key]}
                      </WidgetTile>
                    )}
                  </div>
                </DashboardCellProvider>
              </div>
            );
          })}
        </ReactGridLayout>
      ) : null}
    </div>
  );
}
