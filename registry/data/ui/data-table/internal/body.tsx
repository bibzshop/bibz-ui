import * as React from "react";
import type { Table } from "@tanstack/react-table";
import { cn } from "@/registry/core/lib/utils";
import { TableBody, TableCell, TableRow } from "@/registry/base/ui/table";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { GridCell } from "./cell";
import { gridColorClasses } from "./color";
import { useDataTableLabels } from "../labels";
import type { GridColor } from "../types";
import { evaluateRowColor, type InternalColumn, type InternalGridConfig } from "../grid-config";

const ALIGN = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export function GridBody<T>({
  table,
  columns,
  selectable,
  density,
  cellOverrides,
  onRowClick,
  onEdit,
  rowColor,
  rowActions,
  colorColumn = "",
  config,
}: {
  table: Table<T>;
  columns: InternalColumn[];
  selectable: boolean;
  density: "compact" | "comfortable";
  /** Per-column custom renderers, keyed by column id. */
  cellOverrides?: Record<string, (row: T) => React.ReactNode> | undefined;
  onRowClick?: ((row: T) => void) | undefined;
  onEdit?: ((id: string, field: string, value: unknown, row: T) => Promise<void>) | undefined;
  rowColor?: ((row: T) => GridColor | null) | null | undefined;
  rowActions?: ((row: T) => React.ReactNode) | null | undefined;
  colorColumn?: string;
  config?: InternalGridConfig<T>;
}) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const t = useDataTableLabels();
  const byId = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  const pad = density === "comfortable" ? "py-2.5" : "py-1.5";
  return (
    <TableBody>
      {table.getRowModel().rows.map((row) => {
        const tint = config ? evaluateRowColor(row.original, colorColumn, config) : (rowColor?.(row.original) ?? null);
        return (
          <TableRow
            key={row.id}
            data-state={row.getIsSelected() ? "selected" : undefined}
            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            // A clickable row is reachable by keyboard: Tab to it, Enter opens it.
            tabIndex={onRowClick ? 0 : undefined}
            onKeyDown={
              onRowClick
                ? (e) => {
                    if (e.key === "Enter" && e.target === e.currentTarget) {
                      e.preventDefault();
                      onRowClick(row.original);
                    }
                  }
                : undefined
            }
            className={cn(
              onRowClick &&
                "cursor-pointer outline-none focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50",
              tint && gridColorClasses(tint).row,
            )}
          >
            {selectable && (
              <TableCell className="w-8" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={row.getIsSelected()}
                  onCheckedChange={(v) => row.toggleSelected(!!v)}
                  aria-label={t.selectRow}
                />
              </TableCell>
            )}
            {row.getVisibleCells().map((cell) => {
              const col = byId.get(cell.column.id)!;
              return (
                // `row.id` IS getRowId(row.original) — the engine feeds getRowId to useReactTable.
                <TableCell key={cell.id} className={cn(pad, "max-w-md text-sm", col.align && ALIGN[col.align])}>
                  <GridCell
                    column={col}
                    row={row.original}
                    value={cell.getValue()}
                    render={cellOverrides?.[col.id]}
                    onEdit={onEdit ? (field, value) => onEdit(row.id, field, value, row.original) : undefined}
                  />
                </TableCell>
              );
            })}
            {rowActions && (
              <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                {rowActions(row.original)}
              </TableCell>
            )}
          </TableRow>
        );
      })}
    </TableBody>
  );
}
