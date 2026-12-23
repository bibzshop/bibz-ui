import * as React from "react";
import type { SortableHandle, SortableItem } from "@/registry/data/ui/sortable";

/** The drag parts, once `reorder.tsx` has loaded; `null` before, and in a table whose columns stay put. */
export const ReorderContext = React.createContext<{
  Item: typeof SortableItem;
  Handle: typeof SortableHandle;
} | null>(null);
