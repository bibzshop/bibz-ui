/**
 * The table body: one memoised row per record. A row renders again only when its
 * own record, selection, expansion or the visible columns change, so selecting,
 * resizing or typing a search never re-renders the whole page.
 */
import type { Column, Row, Table } from "@tanstack/react-table";
import * as React from "react";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { TableBody, TableCell, TableRow } from "@/registry/base/ui/table";
import { ChevronRight } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { evaluateRowColor, type InternalColumn, type InternalGridConfig } from "../grid-config";
import { useDataTableLabels } from "../labels";
import { GridCell } from "./cell";
import { gridColorClasses } from "./color";

const ALIGN = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

/**
 * The pinned column. At rest it is one with its row; once the grid is scrolled sideways it shows an edge
 * and hides what slides under it, on the page's ground: a see-through card alone would let it show.
 */
export const PINNED =
  "sticky left-0 group-data-scrolled/grid:bg-background group-data-scrolled/grid:bg-[image:linear-gradient(var(--pin,transparent),var(--pin,transparent)),linear-gradient(var(--card),var(--card))] after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-line after:opacity-0 after:transition-opacity after:duration-fast after:content-[''] group-data-scrolled/grid:after:opacity-100";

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
  rowActions?: ((row: T) => React.ReactNode) | null | undefined;
  colorColumn?: string;
  config: InternalGridConfig<T>;
}

type SelectRow<T> = (row: Row<T>, checked: boolean, range: boolean) => void;

type RowProps<T> = Omit<GridBodyProps<T>, "table" | "columns"> & {
  row: Row<T>;
  byId: Map<string, InternalColumn>;
  /** Identity changes with visibility and order: the row's cells are read again. */
  visible: Column<T, unknown>[];
  selected: boolean | "indeterminate";
  expanded: boolean;
  onSelect: SelectRow<T>;
  index?: number;
  measure?: ((el: Element | null) => void) | undefined;
};

/** Arrows move between clickable rows; Enter opens the row, Space selects it. */
function rowKeys(e: React.KeyboardEvent<HTMLTableRowElement>, open: () => void, select?: () => void) {
  if (e.target !== e.currentTarget) return;
  if (e.key === "Enter") open();
  else if (e.key === " " && select) select();
  else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    const next = e.key === "ArrowDown" ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
    if (next instanceof HTMLElement && next.tabIndex === 0) next.focus();
  } else return;
  e.preventDefault();
}

function GridRowInner<T>({
  row,
  byId,
  selectable,
  selected,
  expanded,
  onSelect,
  density,
  tree = false,
  cellOverrides,
  onRowClick,
  onEdit,
  rowActions,
  colorColumn = "",
  config,
  index,
  measure,
}: RowProps<T>) {
  "use no memo";
  const t = useDataTableLabels();
  const shift = React.useRef(false);
  const tint = evaluateRowColor(row.original, colorColumn, config);
  const pad = density === "comfortable" ? "py-2.5" : "py-1";
  const toggle = (range: boolean) => onSelect(row, selected !== true, range);
  return (
    <TableRow
      ref={measure}
      data-index={index}
      aria-rowindex={index === undefined ? undefined : index + 2}
      data-state={selected === true ? "selected" : undefined}
      data-depth={tree ? row.depth : undefined}
      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
      tabIndex={onRowClick ? 0 : undefined}
      onKeyDown={
        onRowClick
          ? (e) => rowKeys(e, () => onRowClick(row.original), selectable ? () => toggle(false) : undefined)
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
        // The whole cell ticks the box, not only its 16 pixels.
        <TableCell
          className="w-9 cursor-pointer select-none"
          onClick={(e) => {
            e.stopPropagation();
            if (!(e.target as Element).closest("[data-slot=checkbox]")) toggle(e.shiftKey);
          }}
        >
          <Checkbox
            checked={selected}
            onClick={(e) => {
              shift.current = e.shiftKey;
            }}
            onCheckedChange={() => {
              toggle(shift.current);
              shift.current = false;
            }}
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
            rowId={row.id}
            render={cellOverrides?.[col.id]}
            onEdit={onEdit}
          />
        );
        return (
          <TableCell
            key={cell.id}
            className={cn(
              pad,
              "max-w-md text-sm",
              col.align && ALIGN[col.align],
              col.locked && [
                PINNED,
                "z-[1] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-(--row-wash,transparent) before:content-['']",
              ],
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
                    aria-label={expanded ? t.collapseRow : t.expandRow}
                    data-state={expanded ? "open" : "closed"}
                    className="relative inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none after:absolute after:-inset-1.5 after:content-[''] hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <ChevronRight
                      className={cn(
                        "size-3.5 transition-transform duration-fast motion-reduced:transition-none",
                        expanded && "rotate-90",
                      )}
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

const GridRow = React.memo(GridRowInner) as typeof GridRowInner;

/** What every row of the body shares, and the function that renders one. */
export function useGridRows<T>({ table, columns, ...rest }: GridBodyProps<T>) {
  "use no memo";
  const byId = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);
  const visible = table.getVisibleLeafColumns();
  // Shift-click selects everything between the last box ticked and this one.
  const last = React.useRef<string | null>(null);
  const onSelect = React.useCallback<SelectRow<T>>(
    (row, checked, range) => {
      const rows = table.getRowModel().rows;
      const from = range ? rows.findIndex((r) => r.id === last.current) : -1;
      const to = rows.findIndex((r) => r.id === row.id);
      last.current = row.id;
      const span = from < 0 ? [row] : rows.slice(Math.min(from, to), Math.max(from, to) + 1);
      table.setRowSelection((prev) => {
        const next = { ...prev };
        const mark = (r: Row<T>) => {
          if (!r.getCanSelect()) return;
          if (checked) next[r.id] = true;
          else delete next[r.id];
          for (const child of r.subRows) mark(child);
        };
        for (const r of span) mark(r);
        // In a tree, a parent is ticked when all its rows are, nearest parent first.
        for (const r of span)
          for (const parent of r.getParentRows().reverse()) {
            if (parent.subRows.every((child) => next[child.id])) next[parent.id] = true;
            else delete next[parent.id];
          }
        return next;
      });
    },
    [table],
  );
  return (row: Row<T>, virtual?: Pick<RowProps<T>, "index" | "measure">) => (
    <GridRow
      key={row.id}
      row={row}
      byId={byId}
      visible={visible}
      selected={row.getIsSelected() || (row.getIsSomeSelected() && "indeterminate")}
      expanded={row.getIsExpanded()}
      onSelect={onSelect}
      {...virtual}
      {...rest}
    />
  );
}

export function GridBody<T>(props: GridBodyProps<T>) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const renderRow = useGridRows(props);
  return <TableBody>{props.table.getRowModel().rows.map((row) => renderRow(row))}</TableBody>;
}
