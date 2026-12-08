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
import { cn } from "@/registry/core/lib/utils";
import { accessibilityPlugins, reorder } from "@/registry/data/ui/sortable";
import { type GridOverrides, gridConfig } from "./grid-config";
import { BulkBar } from "./internal/bulk-bar";
import { DetailSheet } from "./internal/detail-sheet";
import { GridEmpty, GridError, GridSkeleton } from "./internal/empty";
import { useGridEngine } from "./internal/engine";
import { type ActiveFilter, FilterChips } from "./internal/filter-chip";
import { GridHeader } from "./internal/header";
import { GridBody, VirtualGridBody, type VirtualOptions } from "./internal/body";
import { GridPagination } from "./internal/pagination";
import { GridToolbar } from "./internal/toolbar";
import { DATA_TABLE_LABELS, type DataTableLabels, DataTableLabelsContext } from "./labels";
import type { DataTableState, GridProfile, GridQuery, Paginated } from "./types";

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
  });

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
  const activeFilters: ActiveFilter[] = React.useMemo(
    () => columnFilters.filter((f) => f.value).map((f) => ({ id: f.id, value: String(f.value) })),
    [columnFilters],
  );

  const handleSetColorColumn = (col: string) => {
    setColorColumn(col);
    colorColumnRef.current = col;
    const { columnSizing, columnVisibility, columnOrder } = engine.table.getState();
    onStateChange?.({ widths: columnSizing, visibility: columnVisibility, order: columnOrder, colorColumn: col });
  };

  // "Nothing matches" (a search or filter narrows the rows) reads differently from
  // "there is nothing yet", and offers the way back.
  const filtered = Boolean(engine.globalFilter) || activeFilters.length > 0;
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
    density: config.density,
    cellOverrides: overrides.cell,
    onRowClick: rowClick,
    onEdit: onUpdate ? handleEdit : undefined,
    rowColor: config.rowColor,
    rowActions: overrides.rowActions,
    colorColumn,
    config,
  };
  const head = (
    <GridHeader table={engine.table} selectable={selectable} sticky={virtual} reorderable={reorderableColumns} />
  );
  const body = loading ? (
    <tbody>
      <GridSkeleton cols={colSpan} density={config.density} />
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
    <div className={cn("flex w-full grow flex-col gap-3", className)}>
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
      >
        {actions}
      </GridToolbar>

      <FilterChips
        filters={activeFilters}
        columns={config.columns}
        onClear={(id) => engine.table.getColumn(id)?.setFilterValue(undefined)}
      />
      {selectable && (
        <BulkBar
          count={selected.length}
          onDelete={() => void handleBulkDelete()}
          canDelete={!!onDelete && !!profile.ops?.delete}
          onClear={() => engine.table.resetRowSelection()}
        >
          {bulkActions?.(selected, () => engine.table.resetRowSelection())}
        </BulkBar>
      )}

      <div className="relative overflow-hidden rounded-(--card-radius) border border-line bg-card text-card-foreground shadow-raised surface-card">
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
        <GridPagination table={engine.table} total={manual ? total : rows.length} pageSizeOptions={pageSizeOptions} />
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
