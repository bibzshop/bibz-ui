/**
 * The table body: every row of the page, or (virtual) only the rows in view
 * plus an overscan, between two spacer rows that keep the scroll height —
 * the native table layout and the sticky header stay as they are.
 */
import type { Row, Table } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import * as React from "react";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { TableBody, TableCell, TableRow } from "@/registry/base/ui/table";
import { ChevronRight } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { evaluateRowColor, type InternalColumn, type InternalGridConfig } from "../grid-config";
import { useDataTableLabels } from "../labels";
import type { GridColor } from "../types";
import { GridCell } from "./cell";
import { gridColorClasses } from "./color";

const ALIGN = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export interface GridBodyProps<T> {
  table: Table<T>;
  columns: InternalColumn[];
  selectable: boolean;
  density: "compact" | "comfortable";
  /** Tree rows: indent and a chevron in the first column. */
  tree?: boolean;
  /** Per-column custom renderers, keyed by column id. */
  cellOverrides?: Record<string, (row: T) => React.ReactNode> | undefined;
  onRowClick?: ((row: T) => void) | undefined;
  onEdit?: ((id: string, field: string, value: unknown, row: T) => Promise<void>) | undefined;
  rowColor?: ((row: T) => GridColor | null) | null | undefined;
  rowActions?: ((row: T) => React.ReactNode) | null | undefined;
  colorColumn?: string;
  config?: InternalGridConfig<T>;
}

type RowProps<T> = Omit<GridBodyProps<T>, "table" | "columns"> & {
  row: Row<T>;
  byId: Map<string, InternalColumn>;
  index?: number;
  measure?: ((el: Element | null) => void) | undefined;
};

function GridRow<T>({
  row,
  byId,
  selectable,
  density,
  tree = false,
  cellOverrides,
  onRowClick,
  onEdit,
  rowColor,
  rowActions,
  colorColumn = "",
  config,
  index,
  measure,
}: RowProps<T>) {
  "use no memo";
  const t = useDataTableLabels();
  const tint = config ? evaluateRowColor(row.original, colorColumn, config) : (rowColor?.(row.original) ?? null);
  const pad = density === "comfortable" ? "py-2.5" : "py-1.5";
  return (
    <TableRow
      ref={measure}
      data-index={index}
      data-state={row.getIsSelected() ? "selected" : undefined}
      data-depth={tree ? row.depth : undefined}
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
        "transition-colors duration-fast ease-standard hover:[--row-wash:color-mix(in_oklab,var(--color-accent)_60%,transparent)] data-[state=selected]:[--row-wash:var(--color-selected)]",
        onRowClick &&
          "cursor-pointer outline-none focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50",
        tint && gridColorClasses(tint).row,
      )}
    >
      {selectable && (
        <TableCell className="w-8" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={row.getIsSelected() || (row.getIsSomeSelected() && "indeterminate")}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            aria-label={t.selectRow}
          />
        </TableCell>
      )}
      {row.getVisibleCells().map((cell, i) => {
        const col = byId.get(cell.column.id)!;
        const content = (
          <GridCell
            column={col}
            row={row.original}
            value={cell.getValue()}
            render={cellOverrides?.[col.id]}
            onEdit={onEdit ? (field, value) => onEdit(row.id, field, value, row.original) : undefined}
          />
        );
        return (
          // `row.id` IS getRowId(row.original) — the engine feeds getRowId to useReactTable.
          <TableCell
            key={cell.id}
            className={cn(
              pad,
              "max-w-md text-sm",
              col.align && ALIGN[col.align],
              col.locked &&
                "sticky left-0 z-[1] bg-card before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-(--row-wash,transparent) before:content-['']",
            )}
          >
            {tree && i === 0 ? (
              <div
                data-slot="data-table-tree-cell"
                className="flex min-w-0 items-center gap-1"
                style={{ paddingLeft: `${row.depth * 1.25}rem` }}
              >
                {row.getCanExpand() ? (
                  <button
                    type="button"
                    data-slot="data-table-row-toggle"
                    onClick={(e) => {
                      e.stopPropagation();
                      row.toggleExpanded();
                    }}
                    // The label carries the state: `aria-expanded` here would light the whole
                    // row (the table row styles `has-aria-expanded` as an open menu's row).
                    aria-label={row.getIsExpanded() ? t.collapseRow : t.expandRow}
                    data-state={row.getIsExpanded() ? "open" : "closed"}
                    className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <ChevronRight
                      className={cn("size-3.5 transition-transform duration-fast", row.getIsExpanded() && "rotate-90")}
                    />
                  </button>
                ) : (
                  <span aria-hidden className="size-5 shrink-0" />
                )}
                <div className="min-w-0 flex-1">{content}</div>
              </div>
            ) : (
              content
            )}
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
}

export function GridBody<T>({ table, columns, ...rest }: GridBodyProps<T>) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const byId = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  return (
    <TableBody>
      {table.getRowModel().rows.map((row) => (
        <GridRow key={row.id} row={row} byId={byId} {...rest} />
      ))}
    </TableBody>
  );
}

export interface VirtualOptions {
  /** Rows rendered beyond the visible ones, each way. Default 10. */
  overscan?: number;
  /** First guess of a row's height in px; rows are measured once rendered. */
  estimateRowHeight?: number;
}

export function VirtualGridBody<T>({
  table,
  columns,
  scrollElement,
  overscan = 10,
  estimateRowHeight,
  ...rest
}: GridBodyProps<T> & VirtualOptions & { scrollElement: HTMLDivElement | null }) {
  "use no memo";
  const byId = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  const rows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => estimateRowHeight ?? (rest.density === "comfortable" ? 44 : 36),
    getItemKey: (i) => rows[i]?.id ?? i,
    overscan,
  });
  const items = virtualizer.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = Math.max(0, virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0));
  const span = table.getVisibleLeafColumns().length + (rest.selectable ? 1 : 0) + (rest.rowActions ? 1 : 0);
  return (
    <TableBody>
      {top > 0 && (
        <tr aria-hidden style={{ height: top }}>
          <td colSpan={span} className="p-0" />
        </tr>
      )}
      {items.map((item) => {
        const row = rows[item.index];
        return row ? (
          <GridRow
            key={row.id}
            row={row}
            byId={byId}
            index={item.index}
            measure={virtualizer.measureElement}
            {...rest}
          />
        ) : null;
      })}
      {bottom > 0 && (
        <tr aria-hidden style={{ height: bottom }}>
          <td colSpan={span} className="p-0" />
        </tr>
      )}
    </TableBody>
  );
}
