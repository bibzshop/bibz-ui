import type { Table } from "@tanstack/react-table";
import { Button } from "@/registry/base/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { ChevronLeft, ChevronRight } from "@/registry/core/lib/icons";
import { useDataTableLabels } from "../labels";

export function GridPagination<T>({
  table,
  total,
  pageSizeOptions,
  loading = false,
}: {
  table: Table<T>;
  total: number;
  pageSizeOptions: number[];
  /** The first rows are on their way: no count to give yet. */
  loading?: boolean;
}) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const t = useDataTableLabels();
  const pageCount = table.getPageCount();
  const { pageIndex, pageSize } = table.getState().pagination;
  const from = pageIndex * pageSize + 1;
  // A profile's own page size is always one of the choices.
  const sizes = pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pageSize].sort((a, b) => a - b);
  return (
    <div
      data-slot="data-table-pagination"
      className="flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground"
    >
      <div aria-live="polite" className="tabular-nums">
        {loading && total === 0
          ? t.loading
          : pageCount > 1
            ? t.range(from, Math.min(total, from + pageSize - 1), total)
            : t.rows(total)}
      </div>
      <div className="flex items-center gap-2 @lg:gap-4">
        <div className="flex items-center gap-2">
          <span aria-hidden className="hidden @lg:inline">
            {t.rowsPerPage}
          </span>
          <Select value={String(pageSize)} onValueChange={(v) => table.setPageSize(Number(v))}>
            <SelectTrigger size="sm" className="w-18" aria-label={t.rowsPerPage}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sizes.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="hidden font-medium text-foreground tabular-nums @lg:block">
          {t.page(pageCount === 0 ? 0 : pageIndex + 1, pageCount)}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label={t.previousPage}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label={t.nextPage}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
