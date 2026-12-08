import type { Table, Header } from "@tanstack/react-table";
import { flexRender } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { Checkbox } from "@/registry/base/ui/checkbox";
import type { InternalColumn } from "../grid-config";
import { useDataTableLabels } from "../labels";

function HeadCell<T>({ header }: { header: Header<T, unknown> }) {
  const col = header.column.columnDef.meta as { col?: InternalColumn } | undefined;
  const sorted = header.column.getIsSorted();
  const canSort = header.column.getCanSort();
  const locked = col?.col?.locked;
  const align = col?.col?.align;
  const resizeHandler = header.getResizeHandler();
  return (
    <TableHead
      style={{ width: header.getSize() }}
      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
      className={cn(
        "relative h-9 select-none text-xs font-medium text-subtle-foreground",
        align === "right" && "text-right [&>button]:flex-row-reverse",
        align === "center" && "text-center",
        locked && "sticky left-0 z-10 bg-surface-sunken",
      )}
    >
      {canSort ? (
        <button
          type="button"
          onClick={header.column.getToggleSortingHandler()}
          className={cn(
            "group/sort -mx-1 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
            sorted && "text-foreground",
          )}
        >
          {flexRender(header.column.columnDef.header ?? col?.col?.label ?? header.id, header.getContext())}
          {sorted === "asc" ? (
            <ArrowUp className="size-3 text-primary" />
          ) : sorted === "desc" ? (
            <ArrowDown className="size-3 text-primary" />
          ) : (
            <ChevronsUpDown className="size-3 opacity-0 transition-opacity group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60" />
          )}
        </button>
      ) : (
        (col?.col?.label ?? header.id)
      )}
      {!locked && header.column.getCanResize() && (
        <span
          onMouseDown={resizeHandler}
          onTouchStart={resizeHandler}
          className="absolute right-0 top-0 h-full w-1 cursor-col-resize touch-none select-none transition-colors hover:bg-primary/40"
        />
      )}
    </TableHead>
  );
}

export function GridHeader<T>({ table, selectable }: { table: Table<T>; selectable: boolean }) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const t = useDataTableLabels();
  return (
    <TableHeader className="bg-surface-sunken/70">
      {table.getHeaderGroups().map((hg) => (
        <TableRow key={hg.id}>
          {selectable && (
            <TableHead className="w-8">
              <Checkbox
                checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
                onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
                aria-label={t.selectAll}
              />
            </TableHead>
          )}
          {hg.headers.map((h) => (
            <HeadCell key={h.id} header={h} />
          ))}
        </TableRow>
      ))}
    </TableHeader>
  );
}
