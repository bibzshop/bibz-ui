"use client";
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { GripVertical, X } from "@/registry/core/lib/icons";
/**
 * DashboardTile — the parts of one dashboard tile, to compose any content on the grid:
 *
 *   <DashboardTile variant="card" density="comfortable">
 *     <DashboardTileHeader>
 *       <DashboardTileTitle>Deploys</DashboardTileTitle>
 *       <DashboardTileDescription>Last 24 hours</DashboardTileDescription>
 *       <DashboardTileActions>…buttons…</DashboardTileActions>
 *     </DashboardTileHeader>
 *     <DashboardTileContent>…scrolls when it overflows…</DashboardTileContent>
 *     <DashboardTileFooter>…</DashboardTileFooter>
 *   </DashboardTile>
 *
 * `DashboardTile`: `variant` (`card` | `elevated` | `inset` | `plain`), `density`
 * (`comfortable` | `compact`), `effect`, `accent` (any CSS colour, read by the data kinds).
 * `DashboardTileContent`: `scroll` (default true) — overflow scrolls inside the tile.
 * Inside `DashboardGrid` the header is the drag handle and gets the edit controls
 * (grip, remove) while the grid is editable. Every part takes `className` and `asChild`.
 */
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type DashboardTileVariant = "card" | "elevated" | "inset" | "plain";
export type DashboardTileDensity = "compact" | "comfortable";

/** What the grid tells the tile it sits in. Absent outside a grid. */
export interface DashboardCellState {
  /** The grid is editable: show the edit controls. */
  readonly editing: boolean;
  /** The tile can be moved: the header is the handle and shows a grip. */
  readonly draggable: boolean;
  /** Arrow keys on the grip: move, or resize with Shift. */
  readonly onGripKeyDown?: ((e: React.KeyboardEvent) => void) | undefined;
  readonly onRemove?: (() => void) | undefined;
  readonly removeLabel: string;
  readonly moveLabel: string;
}

const DashboardCellContext = React.createContext<DashboardCellState | null>(null);

/** Set by `DashboardGrid` around each tile. */
export const DashboardCellProvider = DashboardCellContext.Provider;

export function useDashboardCell(): DashboardCellState | null {
  return React.useContext(DashboardCellContext);
}

const VARIANT: Record<DashboardTileVariant, string> = {
  card: "rounded-(--card-radius) border bg-card text-card-foreground shadow-(--card-shadow) surface-card",
  elevated:
    "rounded-(--card-radius) border border-line bg-surface-raised text-card-foreground shadow-raised surface-raised",
  inset: "rounded-(--card-radius) border border-line-subtle bg-surface-sunken text-foreground surface-sunken",
  plain: "border-t border-line bg-transparent text-foreground [--tile-px:0rem]",
};

const DENSITY: Record<DashboardTileDensity, string> = {
  comfortable: "[--tile-gap:0.75rem] [--tile-px:1.25rem] [--tile-py:1rem]",
  compact: "[--tile-gap:0.5rem] [--tile-px:0.875rem] [--tile-py:0.75rem]",
};

export interface DashboardTileProps extends React.ComponentProps<"div"> {
  readonly asChild?: boolean;
  /** Surface. Default `"card"`. */
  readonly variant?: DashboardTileVariant;
  /** Inner spacing. Default `"comfortable"`. */
  readonly density?: DashboardTileDensity;
  /**
   * A material effect for this tile. By default a tile wears the style's card surface and,
   * not being a control, none of the global effect's hover cues.
   */
  readonly effect?: EffectProp | undefined;
  /** Any CSS colour; the data kinds draw in it (`--dash-accent`). Default the primary. */
  readonly accent?: string | undefined;
}

function DashboardTile({
  asChild = false,
  variant = "card",
  density = "comfortable",
  effect,
  accent,
  className,
  style,
  ...props
}: DashboardTileProps) {
  const cell = useDashboardCell();
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="dashboard-tile"
      data-variant={variant}
      data-density={density}
      data-editing={cell?.editing ? "" : undefined}
      data-fx-surface=""
      {...(effect && effect !== "inherit" ? effectProps(effect) : {})}
      className={cn(
        "group/tile relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden",
        "transition-[border-color,box-shadow] duration-base ease-standard",
        DENSITY[density],
        VARIANT[variant],
        effectClass(effect),
        className,
      )}
      style={accent ? ({ "--dash-accent": accent, ...style } as React.CSSProperties) : style}
      {...props}
    />
  );
}

/** The tile's top row: title and description on the left, actions on the right. */
function DashboardTileHeader({
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { readonly asChild?: boolean }) {
  const cell = useDashboardCell();
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="dashboard-tile-header"
      className={cn(
        "grid shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-y-0.5 px-(--tile-px) pt-(--tile-py) pb-(--tile-gap)",
        cell?.draggable && "dash-handle cursor-grab select-none active:cursor-grabbing",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {children}
          {cell?.editing ? <DashboardTileEditControls cell={cell} /> : null}
        </>
      )}
    </Comp>
  );
}

function DashboardTileTitle({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"h3"> & { readonly asChild?: boolean }) {
  const Comp = asChild ? Slot : "h3";
  return (
    <Comp
      data-slot="dashboard-tile-title"
      className={cn(
        "type-display col-start-1 row-start-1 m-0 min-w-0 truncate text-sm leading-6 font-medium",
        className,
      )}
      {...props}
    />
  );
}

function DashboardTileDescription({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"p"> & { readonly asChild?: boolean }) {
  const Comp = asChild ? Slot : "p";
  return (
    <Comp
      data-slot="dashboard-tile-description"
      className={cn("col-start-1 row-start-2 m-0 min-w-0 truncate text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

/** Buttons and menus at the header's end. Clicks here never start a drag. */
function DashboardTileActions({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"div"> & { readonly asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="dashboard-tile-actions"
      className={cn(
        "dash-no-drag col-start-2 row-start-1 flex h-6 shrink-0 cursor-auto items-center gap-0.5 pl-2",
        className,
      )}
      {...props}
    />
  );
}

/** The body. Scrolls inside the tile when its content is taller (a thin bar, faded edges). */
function DashboardTileContent({
  asChild = false,
  scroll = true,
  className,
  ...props
}: React.ComponentProps<"div"> & { readonly asChild?: boolean; readonly scroll?: boolean }) {
  const Comp = asChild ? Slot : "div";
  const [node, setNode] = React.useState<HTMLDivElement | null>(null);
  const [overflows, setOverflows] = React.useState(false);
  // Reachable by keyboard only while there is something to scroll.
  React.useEffect(() => {
    if (!scroll || !node || typeof ResizeObserver === "undefined") return;
    const read = () => setOverflows(node.scrollHeight > node.clientHeight + 1);
    const ro = new ResizeObserver(read);
    ro.observe(node);
    for (const child of node.children) ro.observe(child);
    return () => ro.disconnect();
  }, [scroll, node]);
  return (
    <Comp
      ref={setNode}
      tabIndex={scroll && overflows ? 0 : undefined}
      data-slot="dashboard-tile-content"
      data-scroll={scroll ? "" : undefined}
      className={cn(
        "@container relative flex min-h-0 flex-1 flex-col px-(--tile-px) pb-(--tile-py) first:pt-(--tile-py) outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        scroll && "dash-scroll overflow-y-auto",
        className,
      )}
      {...props}
    />
  );
}

function DashboardTileFooter({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"div"> & { readonly asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="dashboard-tile-footer"
      className={cn(
        "flex shrink-0 items-center gap-2 border-t border-line-subtle px-(--tile-px) py-(--tile-gap) text-xs text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Grip and remove, at the header's end while the grid is editable. */
function DashboardTileEditControls({ cell }: { readonly cell: DashboardCellState }) {
  return (
    <div
      data-slot="dashboard-tile-edit"
      className="col-start-3 row-start-1 -mr-1.5 flex h-6 shrink-0 animate-enter items-center pl-1"
    >
      {cell.draggable ? (
        <button
          type="button"
          aria-label={cell.moveLabel}
          aria-roledescription="draggable"
          aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
          title={cell.moveLabel}
          onKeyDown={cell.onGripKeyDown}
          className="dash-grip flex size-6 cursor-[inherit] items-center justify-center rounded-sm text-subtle-foreground outline-none transition-colors duration-fast hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GripVertical className="size-4" />
        </button>
      ) : null}
      {cell.onRemove ? (
        <Button
          variant="ghost"
          size="icon-xs"
          className="dash-no-drag text-muted-foreground hover:text-foreground"
          onClick={cell.onRemove}
          aria-label={cell.removeLabel}
          title={cell.removeLabel}
        >
          <X />
        </Button>
      ) : null}
    </div>
  );
}

export {
  DashboardTile,
  DashboardTileActions,
  DashboardTileContent,
  DashboardTileDescription,
  DashboardTileFooter,
  DashboardTileHeader,
  DashboardTileTitle,
};
