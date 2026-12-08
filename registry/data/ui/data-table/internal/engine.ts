import * as React from "react";
import {
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnOrderState,
  type ColumnSizingState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { DataTableState, GridQuery } from "../types";
import type { InternalColumn, InternalGridConfig } from "../grid-config";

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
  onLayoutChange?: ((layout: Pick<DataTableState, "widths" | "visibility" | "order">) => void) | undefined;
  /** False: every row on one page (client mode). */
  paginate?: boolean | undefined;
}

/** Build the leaf ColumnDefs (data columns only; select/actions handled in header/body). */
function buildColumnDefs<T>(columns: InternalColumn[]): ColumnDef<T>[] {
  return columns.map((col) => ({
    id: col.id,
    header: col.label,
    accessorFn: (row: T) => (row as Record<string, unknown>)[col.id],
    enableSorting: col.sort,
    enableGlobalFilter: col.search,
    enableColumnFilter: col.filter,
    enableHiding: col.hideable,
    filterFn: col.type === "enum" ? "equalsString" : "includesString",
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
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: setColumnSizing,
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    enableRowSelection: selectable ?? false,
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
          ...(paginate ? { getPaginationRowModel: getPaginationRowModel() } : {}),
        }),
  });

  // Hand the user-mutable layout out for the caller to persist; skip the mount.
  const onLayoutChangeRef = React.useRef(onLayoutChange);
  onLayoutChangeRef.current = onLayoutChange;
  const mounted = React.useRef(false);
  React.useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onLayoutChangeRef.current?.({ widths: columnSizing, visibility: columnVisibility, order: columnOrder });
  }, [columnSizing, columnVisibility, columnOrder]);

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
          typeof f.value === "string"
            ? f.value
            : typeof f.value === "number" || typeof f.value === "boolean"
              ? String(f.value)
              : "",
        ]),
      ),
      page: pagination.pageIndex,
      pageSize: pagination.pageSize,
    });
  }, [manual, globalFilter, sorting, columnFilters, pagination]);

  return { table, globalFilter, setGlobalFilter };
}
