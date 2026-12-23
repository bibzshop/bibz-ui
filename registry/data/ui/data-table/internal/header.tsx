/**
 * The header row: sort buttons, resize handles, the select-all box, and with
 * `reorderable` a grip per column that drags it (locked columns stay put).
 * `sticky` pins it over a scrolling body. Shift + arrows on a header resize its
 * column; a double click on the edge gives it back its first width.
 */

import { flexRender, type Header, type Table } from "@tanstack/react-table";
import * as React from "react";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { ArrowDown, ArrowUp, ChevronsDownUp, ChevronsUpDown } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import type { InternalColumn } from "../grid-config";
import { useDataTableLabels } from "../labels";
import { PINNED } from "./body";
import { ReorderContext } from "./reorder-context";

const RESIZE_STEP = 16;

function HeadCell<T>({
  header,
  index,
  reorderable,
  lead,
}: {
  header: Header<T, unknown>;
  index: number;
  reorderable: boolean;
  /** Before the label (the tree's expand-all button). */
  lead?: React.ReactNode;
}) {
  "use no memo";
  const t = useDataTableLabels();
  const drag = React.useContext(ReorderContext);
  const { column } = header;
  const col = (column.columnDef.meta as { col?: InternalColumn } | undefined)?.col;
  const sorted = column.getIsSorted();
  const locked = !!col?.locked;
  const align = col?.align;
  const label = col?.label ?? header.id;
  const resizeHandler = header.getResizeHandler();
  const resizable = !locked && column.getCanResize();
  const grip = reorderable && !locked;

  const resizeBy = (delta: number) => {
    const width = Math.max(48, column.getSize() + delta);
    header.getContext().table.setColumnSizing((sizes) => ({ ...sizes, [column.id]: width }));
  };
  const sort = column.getCanSort() ? (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      aria-keyshortcuts={resizable ? "Shift+ArrowLeft Shift+ArrowRight" : undefined}
      onKeyDown={(e) => {
        if (!resizable || !e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        resizeBy(e.key === "ArrowRight" ? RESIZE_STEP : -RESIZE_STEP);
      }}
      className={cn(
        "group/sort relative -mx-1 inline-flex h-6 cursor-pointer items-center gap-1 rounded-sm px-1 outline-none transition-colors duration-fast after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
        align === "right" && "flex-row-reverse",
        sorted && "text-foreground",
      )}
    >
      {flexRender(column.columnDef.header ?? label, header.getContext())}
      {sorted === "asc" ? (
        <ArrowUp aria-hidden className="size-3" />
      ) : sorted === "desc" ? (
        <ArrowDown aria-hidden className="size-3" />
      ) : (
        <ChevronsUpDown
          aria-hidden
          className="size-3 opacity-0 transition-opacity duration-fast group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60"
        />
      )}
    </button>
  ) : (
    label
  );
  const th = (
    <TableHead
      style={{ width: header.getSize() }}
      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
      className={cn(
        "group/head relative h-9 select-none text-xs font-medium text-muted-foreground",
        align === "right" && "text-right",
        align === "center" && "text-center",
        locked && [PINNED, "z-10 [--pin:var(--color-surface-sunken)]"],
        reorderable && "data-dragging:bg-accent",
      )}
    >
      {grip || lead ? (
        <span className={cn("inline-flex items-center gap-1", align === "right" && "flex-row-reverse")}>
          {grip &&
            (drag ? (
              <drag.Handle aria-label={t.moveColumn(label)} className="size-6 [&_svg]:size-3.5" />
            ) : (
              <span aria-hidden className="size-6" />
            ))}
          {lead}
          {sort}
        </span>
      ) : (
        sort
      )}
      {resizable && (
        <span
          aria-hidden
          data-slot="data-table-resizer"
          title={t.resizeColumn(label)}
          data-resizing={column.getIsResizing() || undefined}
          onMouseDown={resizeHandler}
          onTouchStart={resizeHandler}
          onDoubleClick={() => column.resetSize()}
          className="absolute -right-1.5 top-0 z-[1] flex h-full w-3 cursor-col-resize touch-none justify-center select-none after:h-full after:w-px after:bg-line-strong after:opacity-0 after:transition-opacity after:duration-fast after:content-[''] group-hover/head:after:opacity-100 hover:after:w-0.5 hover:after:bg-primary data-resizing:after:w-0.5 data-resizing:after:bg-primary data-resizing:after:opacity-100"
        />
      )}
    </TableHead>
  );
  if (!reorderable || !drag) return th;
  return (
    <drag.Item asChild id={column.id} index={index} type="table-column" accept="table-column" disabled={locked}>
      {th}
    </drag.Item>
  );
}

export function GridHeader<T>({
  table,
  selectable,
  sticky = false,
  reorderable = false,
  tree = false,
  actions = false,
}: {
  table: Table<T>;
  selectable: boolean;
  /** Pin the header while the body scrolls under it. */
  sticky?: boolean;
  /** Drag columns by their grip; needs the `ReorderProvider` above. */
  reorderable?: boolean;
  /** Tree rows: an expand-all button before the first column's label. */
  tree?: boolean;
  /** The rows end with an actions cell: keep its column. */
  actions?: boolean;
}) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const t = useDataTableLabels();
  const expanded = tree && table.getIsAllRowsExpanded();
  return (
    <TableHeader
      className={cn(
        "surface-sunken bg-surface-sunken",
        sticky && "sticky top-0 z-20 shadow-[inset_0_-1px_0_var(--color-line)]",
      )}
    >
      {table.getHeaderGroups().map((hg) => (
        <TableRow key={hg.id} className="hover:bg-transparent">
          {selectable && (
            <TableHead className="w-9">
              <Checkbox
                checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
                onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
                aria-label={t.selectAll}
                className="relative after:absolute after:-inset-2.5 after:content-['']"
              />
            </TableHead>
          )}
          {hg.headers.map((h, i) => (
            <HeadCell
              key={h.id}
              header={h}
              index={i}
              reorderable={reorderable}
              lead={
                tree && i === 0 ? (
                  <button
                    type="button"
                    data-slot="data-table-expand-all"
                    onClick={() => table.toggleAllRowsExpanded()}
                    aria-label={expanded ? t.collapseAll : t.expandAll}
                    title={expanded ? t.collapseAll : t.expandAll}
                    className="relative inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground outline-none after:absolute after:-inset-1.5 after:content-[''] hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {expanded ? <ChevronsDownUp className="size-3.5" /> : <ChevronsUpDown className="size-3.5" />}
                  </button>
                ) : undefined
              }
            />
          ))}
          {actions && (
            <TableHead className="w-0">
              <span className="sr-only">{t.actions}</span>
            </TableHead>
          )}
        </TableRow>
      ))}
    </TableHeader>
  );
}
