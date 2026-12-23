"use client";

import * as React from "react";
/**
 * Whiteboard library — a panel of ready-made shapes; a click drops one at the
 * centre of the view, selected. Each entry is a list of Excalidraw skeletons,
 * previewed with `whiteboard-viewer`.
 * Parts: WhiteboardLibrary (the panel: `items`, `title`, `columns`),
 * WhiteboardLibraryItem (one entry: `item`, `preview`), whiteboardShapes (a
 * starter set: sticky note, process, decision, step → step, note card, frame).
 *
 *   <WhiteboardOverlay position="right"><WhiteboardLibrary items={whiteboardShapes} /></WhiteboardOverlay>
 */
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import type { ExcalidrawElementSkeleton } from "@/registry/whiteboard/lib/whiteboard-core";
import { useWhiteboard, useWhiteboardInsert } from "@/registry/whiteboard/ui/whiteboard/whiteboard";
import { WhiteboardViewer } from "@/registry/whiteboard/ui/whiteboard-viewer";

export interface WhiteboardLibraryEntry {
  id: string;
  name: string;
  skeleton: readonly ExcalidrawElementSkeleton[];
}

const STICKY = { backgroundColor: "#ffec99", strokeColor: "#f08c00", fillStyle: "solid", roughness: 1 } as const;

/** A starter set of shapes (sticky colours are Excalidraw's palette: drawing content, not UI). */
const whiteboardShapes: readonly WhiteboardLibraryEntry[] = [
  {
    id: "sticky",
    name: "Sticky note",
    skeleton: [{ type: "rectangle", x: 0, y: 0, width: 160, height: 120, ...STICKY, label: { text: "Idea" } }],
  },
  {
    id: "process",
    name: "Process",
    skeleton: [
      { type: "rectangle", x: 0, y: 0, width: 180, height: 72, roundness: { type: 3 }, label: { text: "Step" } },
    ],
  },
  {
    id: "decision",
    name: "Decision",
    skeleton: [{ type: "diamond", x: 0, y: 0, width: 160, height: 110, label: { text: "Yes?" } }],
  },
  {
    id: "flow",
    name: "Step → step",
    skeleton: [
      { type: "rectangle", id: "lib-a", x: 0, y: 0, width: 140, height: 64, label: { text: "From" } },
      { type: "rectangle", id: "lib-b", x: 240, y: 0, width: 140, height: 64, label: { text: "To" } },
      { type: "arrow", x: 140, y: 32, width: 100, height: 0, start: { id: "lib-a" }, end: { id: "lib-b" } },
    ],
  },
  {
    id: "card",
    name: "Note card",
    skeleton: [
      { type: "rectangle", x: 0, y: 0, width: 220, height: 130, roundness: { type: 3 } },
      { type: "text", x: 16, y: 14, text: "Title", fontSize: 24 },
      { type: "text", x: 16, y: 56, text: "A line of detail\nand another", fontSize: 16 },
    ],
  },
  {
    id: "frame",
    name: "Frame",
    skeleton: [{ type: "frame", x: 0, y: 0, width: 320, height: 200, name: "Section", children: [] }],
  },
];

export interface WhiteboardLibraryProps extends Omit<React.ComponentProps<"div">, "title"> {
  items?: readonly WhiteboardLibraryEntry[];
  title?: React.ReactNode;
  columns?: 1 | 2 | 3;
  asChild?: boolean;
}

const COLUMNS = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" } as const;

function WhiteboardLibrary({
  items = whiteboardShapes,
  title = "Shapes",
  columns = 2,
  asChild,
  className,
  children,
  ...props
}: WhiteboardLibraryProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="whiteboard-library"
      className={cn(
        "flex w-60 flex-col gap-1 rounded-[min(var(--overlay-radius),1.375rem)] border border-line surface-overlay bg-surface-overlay p-1.5 text-foreground shadow-(--overlay-shadow)",
        // An item is nested: its corner is the panel's, less the padding between the two.
        "[--library-item-radius:max(0px,calc(min(var(--overlay-radius),1.375rem)-7px))]",
        className,
      )}
      {...props}
    >
      {title ? (
        <div
          data-slot="whiteboard-library-title"
          className="px-1.5 pt-1 pb-0.5 text-xs font-medium text-muted-foreground"
        >
          {title}
        </div>
      ) : null}
      <div data-slot="whiteboard-library-items" className={cn("grid gap-0.5", COLUMNS[columns])}>
        {children ?? items.map((item) => <WhiteboardLibraryItem key={item.id} item={item} />)}
      </div>
    </Comp>
  );
}

export interface WhiteboardLibraryItemProps extends Omit<React.ComponentProps<"button">, "children"> {
  item: WhiteboardLibraryEntry;
  /** Replaces the drawn preview (an icon, an image). */
  preview?: React.ReactNode;
}

function WhiteboardLibraryItem({ item, preview, className, onClick, ...props }: WhiteboardLibraryItemProps) {
  const insert = useWhiteboardInsert();
  const { status, viewMode } = useWhiteboard();
  const scene = React.useMemo(() => ({ skeleton: item.skeleton }), [item.skeleton]);
  return (
    <button
      type="button"
      data-slot="whiteboard-library-item"
      title={item.name}
      disabled={status !== "ready" || viewMode === true}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) insert(item.skeleton);
      }}
      className={cn(
        // The panel is the frame: the drawings sit on it without a box each, and the one under the pointer lights up.
        "group/library-item flex min-w-0 press flex-col items-stretch gap-1.5 rounded-(--library-item-radius) p-2 text-center outline-none hover:bg-fill-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {preview ?? (
        <WhiteboardViewer
          scene={scene}
          inlineFonts={false}
          padding={8}
          label={item.name}
          className="h-14 min-h-0 bg-transparent"
        />
      )}
      <span className="truncate text-xs text-muted-foreground group-hover/library-item:text-foreground">
        {item.name}
      </span>
    </button>
  );
}

export { WhiteboardLibrary, WhiteboardLibraryItem, whiteboardShapes };
