import {
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnOrderState,
  type ColumnSizingState,
  type ExpandedState,
  type FilterFn,
  getCoreRowModel,
  getExpandedRowModel,
  getFacetedMinMaxValues,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import * as React from "react";
import type { InternalColumn, InternalGridConfig } from "../grid-config";
import type { DataTableState, GridDensity, GridQuery } from "../types";

export interface UseGridEngineOpts<T> {
  config: InternalGridConfig<T>;
  data: T[];
  getRowId: (row: T) => string;
  manual: boolean;
  rowCount?: number | undefined;
  selectable?: boolean | undefined;
  onQueryChange?: ((q: GridQuery) => void) | undefined;
  /** Widths and visibility to start from (the caller's persisted state). */
  initialState?: Partial<DataTableState> | undefined;
  onLayoutChange?: ((layout: Pick<DataTableState, "widths" | "visibility" | "order" | "density">) => void) | undefined;
  /** False: every row on one page (client mode). */
  paginate?: boolean | undefined;
  /** Tree rows: a row's children. */
  getSubRows?: ((row: T) => T[] | undefined) | undefined;
  /** Tree rows open at mount: `true` = all. */
  defaultExpanded?: ExpandedState | undefined;
}

/* ── filter functions (the value shapes are GridFilterValue) ───────────── */

const isEmpty = (v: unknown) => v == null || v === "";

/** Multi-select: the cell's value is one of the picked values (an array cell: shares one). */
export const inSetFilter: FilterFn<unknown> = (row, id, picked: readonly string[]) => {
  const v = row.getValue(id);
  return Array.isArray(v) ? v.some((x) => picked.includes(String(x))) : picked.includes(String(v));
};
inSetFilter.autoRemove = (v: unknown) => !Array.isArray(v) || v.length === 0;

/** Number range, either side open. */
export const numberRangeFilter: FilterFn<unknown> = (row, id, [min, max]: readonly [unknown, unknown]) => {
  const v = Number(row.getValue(id));
  if (Number.isNaN(v)) return false;
  return (isEmpty(min) || v >= Number(min)) && (isEmpty(max) || v <= Number(max));
};
numberRangeFilter.autoRemove = (v: unknown) => !Array.isArray(v) || (isEmpty(v[0]) && isEmpty(v[1]));

/** Date range on "YYYY-MM-DD" bounds, both days included, either side open. */
export const dateRangeFilter: FilterFn<unknown> = (row, id, [from, to]: readonly [unknown, unknown]) => {
  const raw = row.getValue(id);
  if (isEmpty(raw)) return false;
  const t = new Date(raw as string | number | Date).getTime();
  if (Number.isNaN(t)) return false;
  const lo = isEmpty(from) ? -Infinity : new Date(`${String(from)}T00:00:00`).getTime();
  const hi = isEmpty(to) ? Infinity : new Date(`${String(to)}T23:59:59.999`).getTime();
  return t >= lo && t <= hi;
};
dateRangeFilter.autoRemove = numberRangeFilter.autoRemove;

function filterFnOf<T>(col: InternalColumn): ColumnDef<T>["filterFn"] {
  if (col.filter === "multi") return inSetFilter as FilterFn<T>;
  if (col.filter === "range") return (col.type === "date" ? dateRangeFilter : numberRangeFilter) as FilterFn<T>;
  return col.type === "enum" && col.filter === true ? "equalsString" : "includesString";
}

/** A column filter as one query-string value: `a,b` for several, `min..max` for a range. */
export function encodeFilter(col: InternalColumn | undefined, v: unknown): string {
  if (Array.isArray(v)) {
    return col?.filter === "range"
      ? `${(v[0] as string | number | null) ?? ""}..${(v[1] as string | number | null) ?? ""}`
      : v.join(",");
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
}

/** Build the leaf ColumnDefs (data columns only; select/actions handled in header/body). */
function buildColumnDefs<T>(columns: InternalColumn[]): ColumnDef<T>[] {
  return columns.map((col) => ({
    id: col.id,
    header: col.label,
    accessorFn: (row: T) => (row as Record<string, unknown>)[col.id],
    enableSorting: col.sort,
    enableGlobalFilter: col.search,
    enableColumnFilter: !!col.filter,
    enableHiding: col.hideable,
    filterFn: filterFnOf<T>(col),
    // An array cell (tags) counts once per item in the facets.
    ...(col.filter === "multi"
      ? {
          getUniqueValues: (row: T) => {
            const v = (row as Record<string, unknown>)[col.id];
            return Array.isArray(v) ? v : [v];
          },
        }
      : {}),
    ...(col.width != null ? { size: col.width } : {}),
    meta: { col },
  }));
}

export function useGridEngine<T>(opts: UseGridEngineOpts<T>) {
  const {
    config,
    data,
    getRowId,
    manual,
    rowCount,
    selectable,
    onQueryChange,
    initialState,
    onLayoutChange,
    paginate = true,
    getSubRows,
    defaultExpanded,
  } = opts;

  const [sorting, setSorting] = React.useState<SortingState>(
    config.defaultSort ? [{ id: config.defaultSort.id, desc: config.defaultSort.desc }] : [],
  );
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(() => ({
    ...Object.fromEntries(config.columns.filter((c) => c.hidden).map((c) => [c.id, false])),
    ...initialState?.visibility,
  }));
  const [columnSizing, setColumnSizing] = React.useState<ColumnSizingState>(() => ({ ...initialState?.widths }));
  const [columnOrder, setColumnOrder] = React.useState<ColumnOrderState>(() => [...(initialState?.order ?? [])]);
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: config.pageSize,
  });
  const [expanded, setExpanded] = React.useState<ExpandedState>(defaultExpanded ?? {});
  const [density, setDensity] = React.useState<GridDensity>(initialState?.density ?? config.density);

  // Page resets are explicit: TanStack's own also fire when the DATA changes, which
  // would send whoever edits a cell on page 3 back to page 1.
  const { onSortingChange, onColumnFiltersChange, changeSearch } = React.useMemo(() => {
    const first = () => setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));
    const thenFirst =
      <A>(set: (value: A) => void) =>
      (value: A) => {
        set(value);
        first();
      };
    return {
      onSortingChange: thenFirst(setSorting),
      onColumnFiltersChange: thenFirst(setColumnFilters),
      changeSearch: thenFirst((value: string) => setGlobalFilter(value)),
    };
  }, []);

  const columnDefs = React.useMemo(() => buildColumnDefs<T>(config.columns), [config.columns]);

  const table = useReactTable<T>({
    data,
    columns: columnDefs,
    getRowId,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      rowSelection,
      columnVisibility,
      columnSizing,
      columnOrder,
      pagination,
      expanded,
    },
    onSortingChange,
    onColumnFiltersChange,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: setColumnSizing,
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onExpandedChange: setExpanded,
    enableRowSelection: selectable ?? false,
    autoResetPageIndex: false,
    autoResetExpanded: false,
    // The rows are memoised, so a live resize only re-renders the header.
    columnResizeMode: "onChange",
    ...(getSubRows ? { getSubRows, getExpandedRowModel: getExpandedRowModel(), filterFromLeafRows: true } : {}),
    manualSorting: manual,
    manualFiltering: manual,
    manualPagination: manual,
    ...(manual && rowCount != null ? { rowCount } : {}),
    getCoreRowModel: getCoreRowModel(),
    // Manual mode: rows arrive already sorted/filtered/paged — the client row
    // models would only re-walk them for nothing.
    ...(manual
      ? {}
      : {
          getSortedRowModel: getSortedRowModel(),
          getFilteredRowModel: getFilteredRowModel(),
          getFacetedRowModel: getFacetedRowModel(),
          getFacetedUniqueValues: getFacetedUniqueValues(),
          getFacetedMinMaxValues: getFacetedMinMaxValues(),
          ...(paginate ? { getPaginationRowModel: getPaginationRowModel() } : {}),
        }),
  });

  // Rows left (a delete, a stricter server): step back to the last page that exists.
  const pageCount = table.getPageCount();
  React.useEffect(() => {
    if (paginate && pageCount > 0 && pagination.pageIndex >= pageCount) {
      setPagination((p) => ({ ...p, pageIndex: pageCount - 1 }));
    }
  }, [paginate, pageCount, pagination.pageIndex]);

  // Hand the user-mutable layout out for the caller to persist; skip the mount.
  const onLayoutChangeRef = React.useRef(onLayoutChange);
  onLayoutChangeRef.current = onLayoutChange;
  const reported = React.useRef([columnSizing, columnVisibility, columnOrder, density] as const);
  const resizing = !!table.getState().columnSizingInfo.isResizingColumn;
  React.useEffect(() => {
    // Mid-drag widths are noise to whoever persists them: report the one it ends on.
    const layout = [columnSizing, columnVisibility, columnOrder, density] as const;
    if (resizing || layout.every((part, i) => part === reported.current[i])) return;
    reported.current = layout;
    onLayoutChangeRef.current?.({ widths: columnSizing, visibility: columnVisibility, order: columnOrder, density });
  }, [columnSizing, columnVisibility, columnOrder, density, resizing]);

  // Server-mode query lift.
  const onQueryChangeRef = React.useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;
  React.useEffect(() => {
    if (!manual) return;
    onQueryChangeRef.current?.({
      search: globalFilter,
      sort: sorting[0] ? { id: sorting[0].id, desc: sorting[0].desc } : null,
      filters: Object.fromEntries(
        columnFilters.map((f) => [
          f.id,
          encodeFilter(
            config.columns.find((c) => c.id === f.id),
            f.value,
          ),
        ]),
      ),
      page: pagination.pageIndex,
      pageSize: pagination.pageSize,
    });
  }, [manual, globalFilter, sorting, columnFilters, pagination, config.columns]);

  return { table, globalFilter, setGlobalFilter: changeSearch, density, setDensity };
}
