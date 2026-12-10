/**
 * Graph tooltip — a small overlay next to the hovered node of the
 * surrounding `Graph`: its colour, label, category and number of links by
 * default, or whatever `children(node, attributes)` returns.
 *
 * Main props: `children` (render function), `offset` (px between the node's edge
 * and the tooltip, default 8). Parts: GraphTooltip.
 */
"use client";

import type { Attributes } from "graphology-types";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useGraph } from "@/registry/graph/ui/graph/graph";

export interface GraphTooltipProps extends Omit<React.ComponentProps<"div">, "children"> {
  children?: (node: string, attributes: Attributes) => React.ReactNode;
  offset?: number;
}

function GraphTooltip({ children, offset = 8, className, style, ...props }: GraphTooltipProps) {
  const { graph, hover, colorBy, colorOf, sizes } = useGraph();
  if (!hover || !graph.hasNode(hover.node)) return null;
  const a = graph.getNodeAttributes(hover.node);
  // Above the node (its label is on the right), below when there is no room.
  const gap = offset + (sizes.get(hover.node) ?? 6);
  const below = hover.y < 72;

  return (
    <div
      role="tooltip"
      data-slot="graph-tooltip"
      className={cn(
        "pointer-events-none absolute z-20 max-w-64 rounded-(--overlay-radius) border bg-popover px-2.5 py-1.5 text-popover-foreground text-sm shadow-(--overlay-shadow) surface-overlay animate-enter",
        className,
      )}
      style={{
        left: hover.x,
        top: hover.y,
        // `translate`, not `transform`: `animate-enter` owns the transform.
        translate: `-50% ${below ? `${gap}px` : `calc(-100% - ${gap}px)`}`,
        ...style,
      }}
      {...props}
    >
      {children ? (
        children(hover.node, a)
      ) : (
        <div className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: colorOf(a[colorBy]) }} />
          <span className="truncate font-medium">{a.label === undefined ? hover.node : String(a.label)}</span>
          <span className="ml-1 shrink-0 text-muted-foreground text-xs">
            {a[colorBy] !== undefined ? `${String(a[colorBy])} · ` : ""}
            {graph.degree(hover.node)} links
          </span>
        </div>
      )}
    </div>
  );
}

export { GraphTooltip };
