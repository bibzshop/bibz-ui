"use client";
/**
 * DataTable — a profile-driven data grid on TanStack Table: typed cells
 * (text, number, date, boolean, enum, image, graph) with inline editing,
 * sorting, enum filters with chips, global search, column visibility and
 * resizing, row tinting, selection with a bulk bar, a detail sheet and
 * pagination. Client mode (`data`) or server mode (`fetcher`, one GridQuery
 * per change, race-guarded). Edits and deletes are optimistic and roll back
 * when `onUpdate` / `onDelete` throw.
 *
 * Filters per column from the profile: `filter: "multi"` (faceted, with
 * counts), `"range"` (number or date), `"text"`; active ones show as chips with
 * "Clear all". `views` / `defaultViews` add saved views (filters, sort, search,
 * columns), `enableDensity` a density switch, `getSubRows` tree rows. Rich
 * cells (progress, sparkline, avatars…) come from the `data-cells` item through
 * `overrides.cell`, on the raw value, so sort and filters keep working.
 *
 * Long lists: `maxHeight` scrolls the rows under a sticky header; `pagination={false}`
 * shows every row, and above 200 rendered rows (or with `virtualize`) only the
 * rows in view are mounted (TanStack Virtual). `reorderableColumns` adds a grip to
 * each header that drags the column. Virtual rows, column drag and the detail
 * sheet are loaded when a table asks for them, not with the table.
 *
 * Keyboard: Tab reaches the editable cells, arrows move between them, Enter or F2
 * edits, Escape gives up; on clickable rows the arrows move, Enter opens and Space
 * selects. Shift-click on a box selects the range. Shift + left / right on a
 * header resizes its column.
 *
 *   <DataTable profile={defineGrid<Row>({ id: "people", columns: {…} })} data={rows} searchable selectable />
 *
 * Layout (widths, visibility, colour column) comes in through `initialState`
 * and goes out through `onStateChange`, for the caller to persist.
 */
import * as React from "react";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DataTableFilterChips } from "./filters";
import { type GridOverrides, gridConfig } from "./grid-config";
import { GridBody } from "./internal/body";
import { BulkBar } from "./internal/bulk-bar";
import { GridEmpty, GridError, GridSkeleton } from "./internal/empty";
import { useGridEngine } from "./internal/engine";
import { GridHeader } from "./internal/header";
import { GridPagination } from "./internal/pagination";
import type { ReorderProvider as Reorder } from "./internal/reorder";
import { GridToolbar } from "./internal/toolbar";
import type { VirtualGridBody as VirtualBody, VirtualOptions } from "./internal/virtual-body";
import { DATA_TABLE_LABELS, type DataTableLabels, DataTableLabelsContext, DataTableLocaleContext } from "./labels";
import type {
  DataTableState,
  DataTableView,
  DataTableViewState,
  GridFilterValue,
  GridProfile,
  GridQuery,
  Paginated,
} from "./types";
import { DataTableDensity, DataTableViews } from "./view-options";

// Loaded on demand: a plain table pays for none of them.
const VirtualGridBody = React.lazy(() =>
  import("./internal/virtual-body").then((m) => ({ default: m.VirtualGridBody })),
) as unknown as typeof VirtualBody;
const ReorderProvider = React.lazy(() =>
  import("./internal/reorder").then((m) => ({ default: m.ReorderProvider })),
) as unknown as typeof Reorder;
const DetailSheet = React.lazy(() => import("./internal/detail-sheet").then((m) => ({ default: m.DetailSheet })));

export type DataTableVariant = "default" | "bordered" | "striped" | "minimal";

export interface DataTableProps<T> {
  profile: GridProfile<T>;
  /** Client mode: every row, sorted, filtered and paged here. */
  data?: T[];
  /**
   * Server mode: loads one page for a query. `signal` aborts when a newer
   * query supersedes this one, or on unmount.
   */
  fetcher?: (q: GridQuery, opts: { readonly signal: AbortSignal }) => Promise<Paginated<T>>;
  /** Client mode: the rows are on their way. Shows skeleton rows, or dims the ones there. */
  loading?: boolean;
  /** What the table is called for a screen reader. Default: the profile's id. */
  label?: string;
  /** The locale of dates and numbers. Default: the reader's own. */
  locale?: string;
  getRowId?: (row: T) => string;
  overrides?: GridOverrides<T>;
  selectable?: boolean;
  searchable?: boolean;
  enableColumnVisibility?: boolean;
  /** Offer the "Color rows by" menu (needs an enum column). Default true. */
  enableRowColor?: boolean;
  pageSizeOptions?: number[];
  /** Toolbar actions, right-aligned. */
  actions?: React.ReactNode;
  onRowClick?: (row: T) => void;
  onUpdate?: (id: string, field: string, value: unknown, row: T) => Promise<void>;
  onDelete?: (ids: string[]) => Promise<void>;
  /** Extra actions on the selection, next to Delete. `clear` drops the selection. */
  bulkActions?: (ids: string[], clear: () => void) => React.ReactNode;
  onRefresh?: () => void;
  /** Bump to re-fetch in server mode. */
  refreshKey?: number;
  /** Layout to start from (widths, visibility, colour column). */
  initialState?: Partial<DataTableState>;
  /** Called when the user changes the layout; persist it and pass it back as `initialState`. */
  onStateChange?: (state: DataTableState) => void;
  labels?: Partial<DataTableLabels>;
  /** False: every row on one page, no pager (client mode). Default true. */
  pagination?: boolean;
  /** Scroll the rows in a box this tall, under a sticky header. Default: as tall as its rows. */
  maxHeight?: number | string;
  /**
   * Mount only the rows in view. Default: on above 200 rendered rows. `height`
   * is the scroll box's max height (default "36rem").
   */
  virtualize?: boolean | (VirtualOptions & { height?: number | string });
  /** Drag columns by a grip in their header. The order goes out in `onStateChange`. */
  reorderableColumns?: boolean;
  /** A density switch (compact / comfortable) in the toolbar; the choice goes out in `onStateChange`. */
  enableDensity?: boolean;
  /**
   * Tree rows: a row's children. Rows get a chevron and an indent in the first
   * column, the header an expand-all button; a filter keeps the parents of a
   * matching child, selecting a parent selects its children.
   */
  getSubRows?: (row: T) => T[] | undefined;
  /** Tree rows open at mount: `true` = all, or `{ [rowId]: true }`. */
  defaultExpanded?: true | Record<string, boolean>;
  /** Saved views (controlled). Storage is the app's: persist what `onViewsChange` hands out. */
  views?: readonly DataTableView[];
  /** Saved views (uncontrolled start). Either this or `views` shows the views menu. */
  defaultViews?: readonly DataTableView[];
  onViewsChange?: (views: DataTableView[]) => void;
  /** The applied view's id (controlled); `null` = none. */
  activeView?: string | null;
  defaultActiveView?: string | null;
  onActiveViewChange?: (id: string | null) => void;
  /** Visual framing and row styling variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** Material effect modifier applied to the table frame, bulk bar, and saved views pill. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];
const VIRTUAL_THRESHOLD = 200;
const NO_ROWS: never[] = [];

/** The edits of one row the caller's data does not hold yet: what is on screen, and what each cell held before. */
interface RowPatch<T> {
  readonly values: Partial<T>;
  readonly before: Partial<T>;
}

/** The same cell value, also when the caller builds a new date or list at each render. */
const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

export function DataTable<T>(props: DataTableProps<T>) {
  const labels = React.useMemo(() => ({ ...DATA_TABLE_LABELS, ...props.labels }), [props.labels]);
  return (
    <DataTableLabelsContext.Provider value={labels}>
      <DataTableLocaleContext.Provider value={props.locale}>
        <DataGrid {...props} labels={labels} />
      </DataTableLocaleContext.Provider>
    </DataTableLabelsContext.Provider>
  );
}

function DataGrid<T>(props: DataTableProps<T> & { labels: DataTableLabels }) {
  const {
    profile,
    data: staticData = NO_ROWS as T[],
    fetcher,
    loading: rowsLoading = false,
    label,
    overrides = {},
    selectable = false,
    searchable = false,
    enableColumnVisibility = false,
    enableRowColor = true,
    pageSizeOptions = DEFAULT_PAGE_SIZES,
    initialState,
    onStateChange,
    labels,
    actions,
    onRowClick,
    onUpdate,
    onDelete,
    bulkActions,
    onRefresh,
    refreshKey,
    pagination = true,
    virtualize,
    maxHeight,
    reorderableColumns = false,
    enableDensity = false,
    getSubRows,
    defaultExpanded,
    onViewsChange,
    onActiveViewChange,
    variant = "default",
    effect = "inherit",
    className,
  } = props;

  // Stable identity, always-latest implementation — callers pass an inline
  // arrow, and this feeds TanStack's `getRowId` + the row memo.
  const getRowIdRef = React.useRef(props.getRowId);
  getRowIdRef.current = props.getRowId;
  const getRowId = React.useCallback((row: T) => getRowIdRef.current?.(row) ?? (row as { id: string }).id, []);

  // Memoized on the profile ALONE. `overrides` carries React nodes and is
  // re-created by callers on state changes; folding it in here would rebuild
  // every TanStack ColumnDef on each of those renders.
  const config = React.useMemo(() => gridConfig(profile), [profile]);
  const manual = !!fetcher;

  // --- data + optimistic overlay ---
  const [serverRows, setServerRows] = React.useState<T[]>(NO_ROWS);
  const [total, setTotal] = React.useState(0);
  const [fetching, setFetching] = React.useState(manual);
  const [error, setError] = React.useState<string | null>(null);
  const [patch, setPatch] = React.useState<Record<string, RowPatch<T>>>({});
  /** Rows deleted on screen, as they were then. */
  const [removed, setRemoved] = React.useState<ReadonlyMap<string, T | undefined>>(new Map());
  // Edits and deletes still on their way (`id field`, `id`): fresh rows must not undo them on screen.
  const pending = React.useRef(new Set<string>());
  // A tree's children come from the caller.
  const getSubRowsRef = React.useRef(getSubRows);
  getSubRowsRef.current = getSubRows;
  const staticRef = React.useRef(staticData);
  staticRef.current = staticData;
  /** A row as the caller holds it, without the edits on screen. */
  const callerRow = React.useCallback(
    (id: string) => {
      const find = (list: readonly T[]): T | undefined => {
        for (const row of list) {
          if (getRowId(row) === id) return row;
          const found = find(getSubRowsRef.current?.(row) ?? NO_ROWS);
          if (found) return found;
        }
        return undefined;
      };
      return find(staticRef.current);
    },
    [getRowId],
  );
  /**
   * Drops the optimistic values that are no longer in flight and that the rows overtook. A fetched page
   * overtakes them all. The caller's `data` only where it moved: an inline array is new at each render and
   * may hold the old value still.
   */
  const settle = React.useCallback(
    (fetched: boolean) => {
      setPatch((all) => {
        const next: Record<string, RowPatch<T>> = {};
        let dropped = false;
        for (const [id, { values, before }] of Object.entries(all)) {
          const row = fetched ? undefined : callerRow(id);
          const fields = (Object.keys(values) as (keyof T & string)[]).filter(
            (field) => pending.current.has(`${id} ${field}`) || (row && sameValue(row[field], before[field])),
          );
          if (fields.length < Object.keys(values).length) dropped = true;
          if (!fields.length) continue;
          const pick = (from: Partial<T>) => Object.fromEntries(fields.map((f) => [f, from[f]])) as Partial<T>;
          next[id] = { values: pick(values), before: pick(before) };
        }
        return dropped ? next : all;
      });
      setRemoved((all) => {
        const kept = [...all].filter(([id, before]) => {
          if (pending.current.has(id)) return true;
          const row = fetched ? undefined : callerRow(id);
          return (
            row &&
            before &&
            config.columns.every(({ id: field }) => sameValue(row[field as keyof T], before[field as keyof T]))
          );
        });
        return kept.length < all.size ? new Map(kept) : all;
      });
    },
    [callerRow, config],
  );
  const [query, setQuery] = React.useState<GridQuery | null>(null);

  // Only the LATEST request may land. Typing a search fires one request per
  // keystroke; a slow early answer arriving after a fast later one would
  // otherwise overwrite it. Each request aborts its predecessor, and an answer
  // whose request is no longer current is dropped even if it beat the abort.
  const inflight = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => inflight.current?.abort(), []);

  const doFetch = React.useCallback(
    async (q: GridQuery) => {
      inflight.current?.abort();
      const controller = new AbortController();
      inflight.current = controller;
      const current = () => inflight.current === controller;
      setFetching(true);
      setError(null);
      try {
        if (!fetcher) return;
        const res = await fetcher(q, { signal: controller.signal });
        if (!current()) return;
        setServerRows(res.rows);
        setTotal(res.total);
        settle(true);
      } catch (e) {
        if (!current()) return; // superseded or unmounted — an abort is not an error
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (current()) {
          inflight.current = null;
          setFetching(false);
        }
      }
    },
    [fetcher, settle],
  );

  // ONE fetch per mount: the engine publishes the real query on its own mount
  // effect, so firing a placeholder request while `query` is null would just
  // duplicate it. `refreshKey` re-runs it on purpose.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey is the re-fetch trigger
  React.useEffect(() => {
    if (manual && query) void doFetch(query);
  }, [manual, query, refreshKey, doFetch]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: new rows are the trigger
  React.useEffect(() => {
    if (!manual) settle(false);
  }, [staticData, manual, settle]);

  const overlay = React.useCallback(
    (list: T[]): T[] => {
      if (!removed.size && !Object.keys(patch).length) return list;
      return list
        .filter((r) => !removed.has(getRowId(r)))
        .map((r) => {
          const p = patch[getRowId(r)]?.values;
          return p ? { ...r, ...p } : r;
        });
    },
    [patch, removed, getRowId],
  );
  const source = manual ? serverRows : staticData;
  const sourceRef = React.useRef(source);
  sourceRef.current = source;
  const rows = React.useMemo(() => overlay(source), [overlay, source]);
  // A tree's children get the same optimistic pass.
  const subRows = React.useCallback(
    (row: T) => {
      const children = getSubRowsRef.current?.(row);
      return children && overlay(children);
    },
    [overlay],
  );

  const [colorColumn, setColorColumn] = React.useState(initialState?.colorColumn ?? "");
  const colorColumnRef = React.useRef(colorColumn);
  const onStateChangeRef = React.useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const engine = useGridEngine<T>({
    config,
    data: rows,
    getRowId,
    manual,
    rowCount: manual ? total : undefined,
    selectable,
    onQueryChange: manual ? setQuery : undefined,
    initialState,
    onLayoutChange: (layout) => onStateChangeRef.current?.({ ...layout, colorColumn: colorColumnRef.current }),
    paginate: pagination || manual,
    getSubRows: getSubRows ? subRows : undefined,
    defaultExpanded,
  });
  const tree = !!getSubRows;

  const dropPatch = React.useCallback((id: string, field: string) => {
    setPatch((p) => {
      const entry = p[id];
      if (!entry) return p;
      const values = { ...entry.values };
      delete values[field as keyof T];
      const next = { ...p };
      if (Object.keys(values).length === 0) delete next[id];
      else next[id] = { ...entry, values };
      return next;
    });
  }, []);

  const handleEdit = React.useCallback(
    async (id: string, field: string, value: unknown, row: T) => {
      const key = `${id} ${field}`;
      const before = sourceRef.current;
      pending.current.add(key);
      setPatch((p) => {
        const entry = p[id];
        // Edited twice: what the caller holds is still the value before the first edit.
        const held = entry && field in entry.values ? entry.before[field as keyof T] : row[field as keyof T];
        return {
          ...p,
          [id]: {
            values: { ...entry?.values, [field]: value } as Partial<T>,
            before: { ...entry?.before, [field]: held } as Partial<T>,
          },
        };
      });
      try {
        await onUpdate?.(id, field, value, row);
        pending.current.delete(key);
        // The rows may have moved on meanwhile: then they say what the cell holds now.
        if (!manual) settle(false);
        else if (sourceRef.current !== before) dropPatch(id, field);
        // No refetch here on purpose — the optimistic overlay already shows the
        // committed value, and a page-wide GET per cell edit is pure waste. The
        // overlay retires on the next real fetch (sort/filter/page/refreshKey).
      } catch (e) {
        dropPatch(id, field); // rollback
        throw e;
      } finally {
        pending.current.delete(key);
      }
    },
    [onUpdate, dropPatch, settle, manual],
  );

  const rowSelection = engine.table.getState().rowSelection;
  // `row.id` IS getRowId(row.original) — TanStack is fed getRowId by the engine.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the table is one stable object; rowSelection is the change signal
  const selected = React.useMemo(
    // Flat: in a tree, `rows` stops at the top level and would count a ticked branch as one.
    () => engine.table.getSelectedRowModel().flatRows.map((r) => r.id),
    [engine.table, rowSelection],
  );
  const handleBulkDelete = React.useCallback(async () => {
    const ids = selected;
    for (const id of ids) pending.current.add(id);
    setRemoved((all) => new Map([...all, ...ids.map((id) => [id, callerRow(id)] as const)]));
    try {
      await onDelete?.(ids);
      for (const id of ids) pending.current.delete(id);
      if (!manual) settle(false);
      engine.table.resetRowSelection();
      onRefresh?.();
    } catch {
      setRemoved((all) => {
        const next = new Map(all);
        for (const i of ids) next.delete(i);
        return next;
      }); // reinstate
    } finally {
      for (const id of ids) pending.current.delete(id);
    }
  }, [selected, onDelete, onRefresh, engine.table, callerRow, settle, manual]);

  // The row outlives `open`, so the sheet does not empty itself while it slides away.
  const [detail, setDetailState] = React.useState<{ row: T; open: boolean } | null>(null);
  const setDetail = React.useCallback((row: T) => setDetailState({ row, open: true }), []);
  const rowClick = overrides.rowDetail ? setDetail : onRowClick;

  const columnFilters = engine.table.getState().columnFilters;

  const handleSetColorColumn = (col: string) => {
    setColorColumn(col);
    colorColumnRef.current = col;
    const { columnSizing, columnVisibility, columnOrder } = engine.table.getState();
    onStateChange?.({
      widths: columnSizing,
      visibility: columnVisibility,
      order: columnOrder,
      colorColumn: col,
      density: engine.density,
    });
  };

  // --- saved views: the list and the active id, each controlled or not ---
  const [innerViews, setInnerViews] = React.useState<readonly DataTableView[]>(props.defaultViews ?? []);
  const views = props.views ?? innerViews;
  const withViews = props.views !== undefined || props.defaultViews !== undefined;
  const setViews = (next: DataTableView[]) => {
    if (props.views === undefined) setInnerViews(next);
    onViewsChange?.(next);
  };
  const [innerActive, setInnerActive] = React.useState<string | null>(props.defaultActiveView ?? null);
  const activeView = props.activeView !== undefined ? props.activeView : innerActive;
  const sorting = engine.table.getState().sorting;
  const captureView = (): DataTableViewState => {
    const st = engine.table.getState();
    return {
      search: engine.globalFilter,
      filters: Object.fromEntries(st.columnFilters.map((f) => [f.id, f.value as GridFilterValue])),
      sort: st.sorting[0] ? { id: st.sorting[0].id, desc: st.sorting[0].desc } : null,
      visibility: st.columnVisibility,
      order: st.columnOrder,
      density: engine.density,
    };
  };
  const applyView = (state: DataTableViewState) => {
    const { table } = engine;
    engine.setGlobalFilter(state.search ?? "");
    table.setColumnFilters(Object.entries(state.filters ?? {}).map(([id, value]) => ({ id, value })));
    const sort = state.sort !== undefined ? state.sort : config.defaultSort;
    table.setSorting(sort ? [{ id: sort.id, desc: sort.desc }] : []);
    if (state.visibility) table.setColumnVisibility({ ...state.visibility });
    if (state.order) table.setColumnOrder([...state.order]);
    if (state.density) engine.setDensity(state.density);
    table.setPageIndex(0);
  };
  // A controlled change of the active view applies it, once per id.
  const applied = React.useRef<string | null | undefined>(undefined);
  // biome-ignore lint/correctness/useExhaustiveDependencies: applies on a change of the id only
  React.useEffect(() => {
    if (applied.current === activeView) return;
    const first = applied.current === undefined;
    applied.current = activeView;
    const view = views.find((v) => v.id === activeView);
    if (view) applyView(view.state);
    else if (!first) applyView({});
  }, [activeView]);
  const selectView = (id: string | null) => {
    const view = views.find((v) => v.id === id);
    applied.current = id;
    applyView(view?.state ?? {});
    if (props.activeView === undefined) setInnerActive(id);
    onActiveViewChange?.(id);
  };
  const current = views.find((v) => v.id === activeView);
  const viewModified =
    !!current &&
    JSON.stringify([
      current.state.search ?? "",
      current.state.filters ?? {},
      current.state.sort ?? config.defaultSort ?? null,
    ]) !==
      JSON.stringify([
        engine.globalFilter,
        Object.fromEntries(columnFilters.map((f) => [f.id, f.value])),
        sorting[0] ? { id: sorting[0].id, desc: sorting[0].desc } : null,
      ]);

  // "Nothing matches" (a search or filter narrows the rows) reads differently from
  // "there is nothing yet", and offers the way back.
  const filtered = Boolean(engine.globalFilter) || columnFilters.length > 0;
  const clearFilters = React.useCallback(() => {
    engine.setGlobalFilter("");
    engine.table.resetColumnFilters();
  }, [engine]);

  const visibleCols =
    engine.table.getVisibleLeafColumns().length + (selectable ? 1 : 0) + (overrides.rowActions ? 1 : 0);

  // State, not a ref: the body's virtualizer must re-render once the box exists.
  const [scrollBox, setScrollBox] = React.useState<HTMLDivElement | null>(null);
  const rendered = engine.table.getRowModel().rows.length;
  const virtual = virtualize === undefined ? rendered > VIRTUAL_THRESHOLD : virtualize !== false;
  const virtualOptions = typeof virtualize === "object" ? virtualize : {};
  const boxHeight = maxHeight ?? (virtual ? (virtualOptions.height ?? "36rem") : undefined);
  const loading = manual ? fetching : rowsLoading;

  const bodyProps = {
    table: engine.table,
    columns: config.columns,
    selectable,
    density: engine.density,
    tree,
    cellOverrides: overrides.cell,
    onRowClick: rowClick,
    onEdit: onUpdate ? handleEdit : undefined,
    rowActions: overrides.rowActions,
    colorColumn,
    config,
  };
  const header = (
    <GridHeader
      table={engine.table}
      selectable={selectable}
      sticky={boxHeight !== undefined}
      reorderable={reorderableColumns}
      tree={tree}
      actions={!!overrides.rowActions}
    />
  );
  // Around the header alone: when the drag code arrives, only the header mounts again. The box keeps
  // its scroll and a cell its edit.
  const head = reorderableColumns ? (
    <React.Suspense fallback={header}>
      <ReorderProvider table={engine.table} columns={config.columns}>
        {header}
      </ReorderProvider>
    </React.Suspense>
  ) : (
    header
  );
  const skeleton = (
    <tbody>
      <GridSkeleton
        cols={visibleCols}
        rows={pagination || manual ? Math.min(10, engine.table.getState().pagination.pageSize) : 8}
        density={engine.density}
      />
    </tbody>
  );
  // Rows already there stay while the next ones load: only a first load has nothing to show.
  const body = error ? (
    <tbody>
      <GridError
        colSpan={visibleCols}
        title={labels.errorTitle}
        message={error}
        retryLabel={labels.retry}
        onRetry={query ? () => void doFetch(query) : undefined}
      />
    </tbody>
  ) : loading && rows.length === 0 ? (
    skeleton
  ) : rendered === 0 ? (
    <tbody>
      <GridEmpty
        colSpan={visibleCols}
        message={labels.empty}
        labels={labels}
        filtered={filtered}
        onClearFilters={clearFilters}
      />
    </tbody>
  ) : virtual ? (
    <React.Suspense fallback={skeleton}>
      <VirtualGridBody
        {...bodyProps}
        scrollElement={scrollBox}
        overscan={virtualOptions.overscan}
        estimateRowHeight={virtualOptions.estimateRowHeight}
      />
    </React.Suspense>
  ) : (
    <GridBody {...bodyProps} />
  );
  // One box scrolls both ways, so the header and the first column can stick. Virtual rows need
  // a fixed layout: widths stay still while the rows change.
  const grid = (
    <div
      ref={setScrollBox}
      data-slot="table-container"
      onScroll={(e) => {
        const box = e.currentTarget;
        if (box.scrollLeft > 0) box.dataset.scrolled = "";
        else delete box.dataset.scrolled;
      }}
      className="group/grid relative w-full overflow-auto overscroll-x-contain"
      style={boxHeight === undefined ? undefined : { maxHeight: boxHeight }}
    >
      <table
        data-slot="table"
        aria-label={label ?? profile.id}
        aria-busy={loading || undefined}
        aria-rowcount={virtual ? rendered + 1 : undefined}
        className={cn("caption-bottom text-sm", virtual ? "table-fixed" : "w-full")}
        style={virtual ? { width: engine.table.getTotalSize() + (selectable ? 36 : 0), minWidth: "100%" } : undefined}
      >
        {head}
        {body}
      </table>
    </div>
  );

  return (
    <div
      data-slot="data-table"
      data-variant={variant}
      className={cn("@container flex w-full min-w-0 grow flex-col gap-3", className)}
    >
      <GridToolbar
        table={engine.table}
        columns={config.columns}
        searchable={searchable}
        searchPlaceholder={labels.search}
        globalFilter={engine.globalFilter}
        setGlobalFilter={engine.setGlobalFilter}
        enableColumnVisibility={enableColumnVisibility}
        colorColumn={colorColumn}
        setColorColumn={enableRowColor ? handleSetColorColumn : undefined}
        ownColor={!!config.rowColor}
        start={
          withViews ? (
            <DataTableViews
              views={views}
              activeId={activeView}
              modified={viewModified}
              effect={effect}
              onSelect={selectView}
              onSave={(name) => {
                const id = `view-${Date.now().toString(36)}`;
                setViews([...views, { id, name, state: captureView() }]);
                applied.current = id;
                if (props.activeView === undefined) setInnerActive(id);
                onActiveViewChange?.(id);
              }}
              onUpdate={(id) => setViews(views.map((v) => (v.id === id ? { ...v, state: captureView() } : v)))}
              onDelete={(id) => {
                setViews(views.filter((v) => v.id !== id));
                if (id === activeView) selectView(null);
              }}
            />
          ) : undefined
        }
        end={enableDensity ? <DataTableDensity value={engine.density} onValueChange={engine.setDensity} /> : undefined}
      >
        {actions}
      </GridToolbar>

      <DataTableFilterChips
        table={engine.table}
        columns={config.columns}
        search={searchable ? engine.globalFilter : undefined}
        onClearSearch={() => engine.setGlobalFilter("")}
      />

      <div
        data-slot="data-table-frame"
        {...effectProps(effect)}
        className={cn(
          "relative overflow-hidden text-card-foreground transition-[border-color,box-shadow] duration-base ease-standard",
          variant === "minimal"
            ? "rounded-none border-0 bg-transparent shadow-none"
            : "rounded-(--card-radius) border border-line bg-card shadow-raised surface-card",
          variant === "bordered" &&
            "[&_th]:border-r [&_th]:border-line/70 [&_th:last-child]:border-r-0 [&_td]:border-r [&_td]:border-line/70 [&_td:last-child]:border-r-0",
          variant === "striped" && "[&_tbody_tr:nth-child(even)]:bg-surface-sunken/45",
          effectClass(effect),
        )}
      >
        {loading && rows.length > 0 && (
          <div
            data-slot="data-table-progress"
            role="status"
            className="absolute inset-x-0 top-0 z-30 h-0.5 animate-in overflow-hidden fade-in-0 delay-150 fill-mode-backwards"
          >
            <div className="h-full w-1/2 animate-shimmer bg-primary motion-reduced:w-full motion-reduced:animate-none" />
            <span className="sr-only">{labels.loading}</span>
          </div>
        )}
        {grid}
      </div>

      {selectable && (
        <BulkBar
          count={selected.length}
          effect={effect}
          onDelete={() => void handleBulkDelete()}
          canDelete={!!onDelete && !!profile.ops?.delete}
          onClear={() => engine.table.resetRowSelection()}
        >
          {bulkActions?.(selected, () => engine.table.resetRowSelection())}
        </BulkBar>
      )}

      {pagination || manual ? (
        <GridPagination
          table={engine.table}
          // Client mode counts what the search and filters leave.
          total={manual ? total : engine.table.getFilteredRowModel().rows.length}
          pageSizeOptions={pageSizeOptions}
          loading={loading}
        />
      ) : (
        <div className="px-1 text-xs text-muted-foreground tabular-nums">{labels.rows(rendered)}</div>
      )}

      {overrides.rowDetail && (
        <React.Suspense fallback={null}>
          <DetailSheet
            open={!!detail?.open}
            onOpenChange={(open) => !open && setDetailState((d) => d && { ...d, open })}
            title={labels.details}
          >
            {detail && overrides.rowDetail(detail.row)}
          </DetailSheet>
        </React.Suspense>
      )}
    </div>
  );
}
