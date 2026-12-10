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
 * Long lists: `pagination={false}` shows every row, and above 200 rendered rows
 * (or with `virtualize`) only the rows in view are mounted (TanStack Virtual)
 * under a sticky header, in a box of `virtualize.height`. `reorderableColumns`
 * adds a grip to each header that drags the column (dnd-kit, as the kanban).
 *
 *   <DataTable profile={defineGrid<Row>({ id: "people", columns: {…} })} data={rows} searchable selectable />
 *
 * Layout (widths, visibility, colour column) comes in through `initialState`
 * and goes out through `onStateChange`, for the caller to persist.
 */
import { DragDropProvider } from "@dnd-kit/react";
import * as React from "react";
import { Table } from "@/registry/base/ui/table";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { accessibilityPlugins, reorder } from "@/registry/data/ui/sortable";
import { type GridOverrides, gridConfig } from "./grid-config";
import { BulkBar } from "./internal/bulk-bar";
import { DetailSheet } from "./internal/detail-sheet";
import { GridEmpty, GridError, GridSkeleton } from "./internal/empty";
import { useGridEngine } from "./internal/engine";
import { GridHeader } from "./internal/header";
import { GridBody, VirtualGridBody, type VirtualOptions } from "./internal/body";
import { GridPagination } from "./internal/pagination";
import { GridToolbar } from "./internal/toolbar";
import { DataTableFilterChips } from "./filters";
import { DATA_TABLE_LABELS, type DataTableLabels, DataTableLabelsContext } from "./labels";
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

export function DataTable<T>(props: DataTableProps<T>) {
  const labels = React.useMemo(() => ({ ...DATA_TABLE_LABELS, ...props.labels }), [props.labels]);
  return (
    <DataTableLabelsContext.Provider value={labels}>
      <DataGrid {...props} labels={labels} />
    </DataTableLabelsContext.Provider>
  );
}

function DataGrid<T>(props: DataTableProps<T> & { labels: DataTableLabels }) {
  const {
    profile,
    data: staticData,
    fetcher,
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
  const [serverRows, setServerRows] = React.useState<T[]>(staticData ?? []);
  const [total, setTotal] = React.useState<number>(staticData?.length ?? 0);
  const [loading, setLoading] = React.useState(manual);
  const [error, setError] = React.useState<string | null>(null);
  const [patch, setPatch] = React.useState<Record<string, Partial<T>>>({});
  const [removed, setRemoved] = React.useState<Set<string>>(new Set());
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
      setLoading(true);
      setError(null);
      try {
        if (!fetcher) return;
        const res = await fetcher(q, { signal: controller.signal });
        if (!current()) return;
        // Fresh server rows are authoritative — retire the optimistic overlay so
        // it can never mask a value the server normalized or rejected.
        setServerRows(res.rows);
        setTotal(res.total);
        setPatch({});
      } catch (e) {
        if (!current()) return; // superseded or unmounted — an abort is not an error
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (current()) {
          inflight.current = null;
          setLoading(false);
        }
      }
    },
    [fetcher],
  );

  // ONE fetch per mount: the engine publishes the real query on its own mount
  // effect, so firing a placeholder request while `query` is null would just
  // duplicate it. `refreshKey` re-runs it on purpose.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey is the re-fetch trigger
  React.useEffect(() => {
    if (manual && query) void doFetch(query);
  }, [manual, query, refreshKey, doFetch]);
  React.useEffect(() => {
    if (!manual && staticData) {
      setServerRows(staticData);
      setTotal(staticData.length);
    }
  }, [manual, staticData]);

  const rows = React.useMemo(() => {
    return serverRows
      .filter((r) => !removed.has(getRowId(r)))
      .map((r) => {
        const p = patch[getRowId(r)];
        return p ? { ...r, ...p } : r;
      });
  }, [serverRows, patch, removed, getRowId]);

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
    getSubRows,
    defaultExpanded,
  });
  const tree = !!getSubRows;

  const dropPatch = React.useCallback((id: string, field: string) => {
    setPatch((p) => {
      const entry = p[id];
      if (!entry) return p;
      const rest = { ...entry };
      delete (rest as Record<string, unknown>)[field];
      const next = { ...p };
      if (Object.keys(rest).length === 0) delete next[id];
      else next[id] = rest;
      return next;
    });
  }, []);

  const handleEdit = React.useCallback(
    async (id: string, field: string, value: unknown, row: T) => {
      setPatch((p) => ({ ...p, [id]: { ...(p[id] ?? {}), [field]: value } }));
      try {
        await onUpdate?.(id, field, value, row);
        // No refetch here on purpose — the optimistic overlay already shows the
        // committed value, and a page-wide GET per cell edit is pure waste. The
        // overlay retires on the next real fetch (sort/filter/page/refreshKey).
      } catch (e) {
        dropPatch(id, field); // rollback
        throw e;
      }
    },
    [onUpdate, dropPatch],
  );

  const rowSelection = engine.table.getState().rowSelection;
  // `row.id` IS getRowId(row.original) — TanStack is fed getRowId by the engine.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the table is one stable object; rowSelection is the change signal
  const selected = React.useMemo(
    () => engine.table.getSelectedRowModel().rows.map((r) => r.id),
    [engine.table, rowSelection],
  );
  const handleBulkDelete = React.useCallback(async () => {
    const ids = selected;
    setRemoved((s) => new Set([...s, ...ids]));
    try {
      await onDelete?.(ids);
      engine.table.resetRowSelection();
      onRefresh?.();
    } catch {
      setRemoved((s) => {
        const next = new Set(s);
        for (const i of ids) next.delete(i);
        return next;
      }); // reinstate
    }
  }, [selected, onDelete, onRefresh, engine.table]);

  const [detailRow, setDetailRow] = React.useState<T | null>(null);
  const rowClick = overrides.rowDetail ? (row: T) => setDetailRow(row) : onRowClick;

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

  const columnPlugins = React.useMemo(() => {
    const name = (id: string | number) => config.columns.find((c) => c.id === id)?.label ?? String(id);
    return accessibilityPlugins(
      {
        dragstart: ({ operation: { source } }) => (source ? `Picked up column ${name(source.id)}.` : undefined),
        dragend: ({ operation: { source }, canceled }) =>
          source ? (canceled ? "Cancelled." : `Dropped column ${name(source.id)}.`) : undefined,
      },
      "To move a column, focus its grip and press Space or Enter, use the arrow keys, then Space or Enter to drop it.",
    );
  }, [config.columns]);

  const colSpan = config.columns.length + (selectable ? 1 : 0) + (overrides.rowActions ? 1 : 0);

  // State, not a ref: the body's virtualizer must re-render once the box exists.
  const [scrollBox, setScrollBox] = React.useState<HTMLDivElement | null>(null);
  const rendered = engine.table.getRowModel().rows.length;
  const virtual = virtualize === undefined ? rendered > VIRTUAL_THRESHOLD : virtualize !== false;
  const virtualOptions = typeof virtualize === "object" ? virtualize : {};

  const bodyProps = {
    table: engine.table,
    columns: config.columns,
    selectable,
    density: engine.density,
    tree,
    cellOverrides: overrides.cell,
    onRowClick: rowClick,
    onEdit: onUpdate ? handleEdit : undefined,
    rowColor: config.rowColor,
    rowActions: overrides.rowActions,
    colorColumn,
    config,
  };
  const head = (
    <GridHeader
      table={engine.table}
      selectable={selectable}
      sticky={virtual}
      reorderable={reorderableColumns}
      tree={tree}
    />
  );
  const body = loading ? (
    <tbody>
      <GridSkeleton cols={colSpan} density={engine.density} />
    </tbody>
  ) : error ? (
    <tbody>
      <GridError
        colSpan={colSpan}
        title={labels.errorTitle}
        message={error}
        retryLabel={labels.retry}
        onRetry={query ? () => void doFetch(query) : undefined}
      />
    </tbody>
  ) : rows.length === 0 ? (
    <tbody>
      <GridEmpty
        colSpan={colSpan}
        message={labels.empty}
        labels={labels}
        filtered={filtered}
        onClearFilters={clearFilters}
      />
    </tbody>
  ) : virtual ? (
    <VirtualGridBody
      {...bodyProps}
      scrollElement={scrollBox}
      overscan={virtualOptions.overscan}
      estimateRowHeight={virtualOptions.estimateRowHeight}
    />
  ) : (
    <GridBody {...bodyProps} />
  );
  // Virtual: the box scrolls both ways so the header can stick; fixed layout keeps widths still while rows change.
  const grid = virtual ? (
    <div
      ref={setScrollBox}
      data-slot="table-container"
      className="relative w-full overflow-auto overscroll-contain"
      style={{ maxHeight: virtualOptions.height ?? "36rem" }}
    >
      <table
        data-slot="table"
        className="table-fixed caption-bottom text-sm"
        style={{ width: engine.table.getTotalSize() + (selectable ? 32 : 0), minWidth: "100%" }}
      >
        {head}
        {body}
      </table>
    </div>
  ) : (
    <Table>
      {head}
      {body}
    </Table>
  );

  return (
    <div data-slot="data-table" data-variant={variant} className={cn("flex w-full grow flex-col gap-3", className)}>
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
        {reorderableColumns ? (
          <DragDropProvider
            plugins={columnPlugins}
            onDragEnd={(event) => {
              const next = reorder(
                engine.table.getVisibleLeafColumns().map((c) => c.id),
                event,
              );
              if (!next) return;
              // Hidden columns keep their place after the visible ones.
              const hidden = engine.table.getAllLeafColumns().filter((c) => !c.getIsVisible());
              engine.table.setColumnOrder([...next, ...hidden.map((c) => c.id)]);
            }}
          >
            {grid}
          </DragDropProvider>
        ) : (
          grid
        )}
      </div>

      {pagination || manual ? (
        <GridPagination
          table={engine.table}
          // Client mode counts what the search and filters leave.
          total={manual ? total : engine.table.getFilteredRowModel().rows.length}
          pageSizeOptions={pageSizeOptions}
        />
      ) : (
        <div className="px-1 text-xs text-muted-foreground tabular-nums">{labels.rows(rendered)}</div>
      )}

      {overrides.rowDetail && (
        <DetailSheet open={!!detailRow} onOpenChange={(o) => !o && setDetailRow(null)} title={labels.details}>
          {detailRow && overrides.rowDetail(detailRow)}
        </DetailSheet>
      )}
    </div>
  );
}
