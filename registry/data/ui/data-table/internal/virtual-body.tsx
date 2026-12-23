/**
 * The body that mounts only the rows in view plus an overscan, between two spacer
 * rows that keep the scroll height: the native table layout and the sticky header
 * stay as they are. Loaded on demand (`virtualize`, or above 200 rows).
 */
import { useVirtualizer } from "@tanstack/react-virtual";
import { TableBody } from "@/registry/base/ui/table";
import { type GridBodyProps, useGridRows } from "./body";

export interface VirtualOptions {
  /** Rows rendered beyond the visible ones, each way. Default 10. */
  overscan?: number;
  /** First guess of a row's height in px; rows are measured once rendered. */
  estimateRowHeight?: number;
}

export function VirtualGridBody<T>({
  scrollElement,
  overscan = 10,
  estimateRowHeight,
  ...props
}: GridBodyProps<T> & VirtualOptions & { scrollElement: HTMLDivElement | null }) {
  "use no memo";
  const renderRow = useGridRows(props);
  const rows = props.table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => estimateRowHeight ?? (props.density === "comfortable" ? 44 : 36),
    getItemKey: (i) => rows[i]?.id ?? i,
    overscan,
  });
  const items = virtualizer.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = Math.max(0, virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0));
  const span = props.table.getVisibleLeafColumns().length + (props.selectable ? 1 : 0) + (props.rowActions ? 1 : 0);
  const spacer = (height: number) =>
    height > 0 && (
      <tr aria-hidden style={{ height }}>
        <td colSpan={span} className="p-0" />
      </tr>
    );
  return (
    <TableBody>
      {spacer(top)}
      {items.map((item) => {
        const row = rows[item.index];
        return row ? renderRow(row, { index: item.index, measure: virtualizer.measureElement }) : null;
      })}
      {spacer(bottom)}
    </TableBody>
  );
}
