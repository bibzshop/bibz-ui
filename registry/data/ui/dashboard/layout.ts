/**
 * The dashboard grid, as arithmetic — pure, so it is tested apart from the view
 * and the grid library.
 *
 * A tile is a cell `{ i, x, y, w, h }` in grid units on a 12 / 8 / 4 / 2-column
 * grid (by container width). What the user arranged on a breakpoint is kept for
 * that breakpoint; a widget with no saved cell there takes the first free spot
 * that fits its default size, in list order.
 */
import type { DashboardBreakpoint, DashboardGridItem, DashboardWidget } from "./types";

export type Catalogue = readonly DashboardWidget[];
export type Breakpoint = DashboardBreakpoint;

/** Columns per breakpoint. */
export const COLS: Readonly<Record<Breakpoint, number>> = { lg: 12, md: 8, sm: 4, xs: 2 };

/**
 * Minimum CONTAINER width (px) of each breakpoint — the grid sits beside the sidebar, so
 * these are content widths, not viewport widths.
 */
const BREAKPOINTS: Readonly<Record<Breakpoint, number>> = {
  lg: 1040,
  md: 760,
  sm: 480,
  xs: 0,
};

/** One grid row, px; tiles span `h` rows plus the gaps between them. */
export const ROW_HEIGHT = 56;
/** Gap between tiles, px (the grid library wants a number — matches `gap-4`). */
export const GAP = 16;

export function breakpointFor(width: number): Breakpoint {
  if (width >= BREAKPOINTS.lg) return "lg";
  if (width >= BREAKPOINTS.md) return "md";
  if (width >= BREAKPOINTS.sm) return "sm";
  return "xs";
}

/** A cell with the bounds the grid enforces while resizing. */
export interface Cell extends DashboardGridItem {
  readonly minW: number;
  readonly minH: number;
  readonly maxW: number;
  readonly maxH: number;
}

/** Default width per size, per breakpoint. */
const WIDTH: Readonly<Record<Breakpoint, Readonly<Record<DashboardWidget["size"], number>>>> = {
  lg: { sm: 3, md: 6, lg: 12 },
  md: { sm: 4, md: 4, lg: 8 },
  sm: { sm: 2, md: 4, lg: 4 },
  xs: { sm: 2, md: 2, lg: 2 },
};

interface Shape {
  /** Default height, rows. */
  readonly h: number;
  readonly minH: number;
  /** Narrowest it still reads, in lg columns (scaled down on smaller grids). */
  readonly minW: number;
}

const KIND_SHAPE: Readonly<Record<string, Shape>> = {
  stat: { h: 3, minH: 2, minW: 2 },
  progress: { h: 3, minH: 2, minW: 3 },
  list: { h: 5, minH: 3, minW: 3 },
  chart: { h: 4, minH: 3, minW: 3 },
  heatmap: { h: 4, minH: 3, minW: 4 },
  timeline: { h: 3, minH: 2, minW: 4 },
  spotlight: { h: 5, minH: 3, minW: 3 },
  custom: { h: 4, minH: 3, minW: 3 },
};

const FALLBACK_SHAPE: Shape = { h: 3, minH: 2, minW: 3 };
const MAX_H = 10;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The default cell size and its bounds for `widget` on `bp`. */
export function sizeOf(
  widget: Pick<DashboardWidget, "key" | "kind" | "size" | "rows">,
  bp: Breakpoint,
): Omit<Cell, "i" | "x" | "y"> {
  const cols = COLS[bp];
  const shape = KIND_SHAPE[widget.kind] ?? FALLBACK_SHAPE;
  const minW = clamp(Math.round((shape.minW * cols) / 12), 1, cols);
  return {
    w: clamp(WIDTH[bp][widget.size], minW, cols),
    h: clamp(widget.rows ?? shape.h, shape.minH, MAX_H),
    minW,
    minH: shape.minH,
    maxW: cols,
    maxH: MAX_H,
  };
}

const overlaps = (a: DashboardGridItem, b: DashboardGridItem) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The top-most, then left-most spot where a `w × h` tile fits among `cells`. */
export function firstFit(
  cells: readonly DashboardGridItem[],
  w: number,
  h: number,
  cols: number,
): { x: number; y: number } {
  const width = Math.min(w, cols);
  const bottom = cells.reduce((m, c) => Math.max(m, c.y + c.h), 0);
  for (let y = 0; y <= bottom; y++) {
    for (let x = 0; x + width <= cols; x++) {
      const probe = { i: "", x, y, w: width, h };
      if (!cells.some((c) => overlaps(c, probe))) return { x, y };
    }
  }
  return { x: 0, y: bottom };
}

/**
 * The cells of the visible widgets on `bp`: saved placements first (re-bounded — a
 * size rule may have tightened since), then every widget without one at its first fit.
 */
export function placeAll(widgets: Catalogue, saved: readonly DashboardGridItem[] | undefined, bp: Breakpoint): Cell[] {
  const cols = COLS[bp];
  const visible = widgets.filter((w) => !w.hidden);
  const byKey = new Map(visible.map((w) => [w.key, w]));
  const cells: Cell[] = [];
  for (const s of saved ?? []) {
    const widget = byKey.get(s.i);
    if (!widget || cells.some((c) => c.i === s.i)) continue;
    const size = sizeOf(widget, bp);
    const w = clamp(s.w, size.minW, cols);
    cells.push({
      ...size,
      i: s.i,
      w,
      h: clamp(s.h, size.minH, size.maxH),
      x: clamp(s.x, 0, cols - w),
      y: Math.max(0, s.y),
    });
  }
  for (const widget of visible) {
    if (cells.some((c) => c.i === widget.key)) continue;
    const size = sizeOf(widget, bp);
    cells.push({ ...size, i: widget.key, ...firstFit(cells, size.w, size.h, cols) });
  }
  return cells;
}

/** Cells pulled up into the free space above them, top to bottom; `first` wins a shared row. */
function settle(cells: readonly Cell[], first: string): Cell[] {
  const order = [...cells].sort((a, b) => a.y - b.y || Number(b.i === first) - Number(a.i === first) || a.x - b.x);
  const placed: Cell[] = [];
  for (const cell of order) {
    let y = 0;
    for (const p of placed) {
      if (cell.x < p.x + p.w && p.x < cell.x + cell.w) y = Math.max(y, p.y + p.h);
    }
    placed.push({ ...cell, y });
  }
  return cells.map((c) => placed.find((p) => p.i === c.i) ?? c);
}

/**
 * One keyboard step: `key` moves by a column or past its neighbour above / below, or grows
 * by a cell. Returns the same array when nothing can change.
 */
export function nudge(
  cells: Cell[],
  key: string,
  step: { readonly x?: number; readonly y?: number; readonly w?: number; readonly h?: number },
  bp: Breakpoint,
): Cell[] {
  const cell = cells.find((c) => c.i === key);
  if (!cell) return cells;
  const cols = COLS[bp];
  const put = (next: Cell) =>
    settle(
      cells.map((c) => (c.i === key ? next : c)),
      key,
    );
  const moved = (next: Cell[]) =>
    next.some((c, i) => {
      const o = cells[i];
      return o !== undefined && (o.x !== c.x || o.y !== c.y || o.w !== c.w || o.h !== c.h);
    });
  if (step.y) {
    // A single row changes nothing once tiles settle: go on until it passes a neighbour.
    const bottom = cells.reduce((m, c) => Math.max(m, c.y + c.h), 0);
    for (let y = cell.y + step.y; y >= 0 && y <= bottom; y += step.y) {
      const next = put({ ...cell, y });
      if (moved(next)) return next;
    }
    return cells;
  }
  const w = clamp(cell.w + (step.w ?? 0), cell.minW, Math.min(cell.maxW, cols - cell.x));
  const h = clamp(cell.h + (step.h ?? 0), cell.minH, cell.maxH);
  const next = put({ ...cell, w, h, x: clamp(cell.x + (step.x ?? 0), 0, cols - w) });
  return moved(next) ? next : cells;
}

/** What the server stores of a cell: the placement only, no bounds. */
export function strip(cells: readonly DashboardGridItem[]): DashboardGridItem[] {
  return cells.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }));
}
