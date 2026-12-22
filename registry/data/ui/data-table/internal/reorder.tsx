/**
 * Column reordering by drag (`reorderableColumns`): the dnd-kit provider and the
 * parts the header wraps its cells in. Its own module because dnd-kit weighs more
 * than the rest of the table: it loads only when a table asks for it.
 */
import { DragDropProvider } from "@dnd-kit/react";
import type { Table } from "@tanstack/react-table";
import * as React from "react";
import { accessibilityPlugins, reorder, SortableHandle, SortableItem } from "@/registry/data/ui/sortable";
import type { InternalColumn } from "../grid-config";
import { ReorderContext } from "./reorder-context";

const PARTS = { Item: SortableItem, Handle: SortableHandle };

export function ReorderProvider<T>({
  table,
  columns,
  children,
}: {
  table: Table<T>;
  columns: InternalColumn[];
  children: React.ReactNode;
}) {
  const plugins = React.useMemo(() => {
    const name = (id: string | number) => columns.find((c) => c.id === id)?.label ?? String(id);
    return accessibilityPlugins(
      {
        dragstart: ({ operation: { source } }) => (source ? `Picked up column ${name(source.id)}.` : undefined),
        dragend: ({ operation: { source }, canceled }) =>
          source ? (canceled ? "Cancelled." : `Dropped column ${name(source.id)}.`) : undefined,
      },
      "To move a column, focus its grip and press Space or Enter, use the arrow keys, then Space or Enter to drop it.",
    );
  }, [columns]);
  return (
    <DragDropProvider
      plugins={plugins}
      onDragEnd={(event) => {
        const next = reorder(
          table.getVisibleLeafColumns().map((c) => c.id),
          event,
        );
        if (!next) return;
        // Hidden columns keep their place after the visible ones.
        const hidden = table.getAllLeafColumns().filter((c) => !c.getIsVisible());
        table.setColumnOrder([...next, ...hidden.map((c) => c.id)]);
      }}
    >
      <ReorderContext.Provider value={PARTS}>{children}</ReorderContext.Provider>
    </DragDropProvider>
  );
}
