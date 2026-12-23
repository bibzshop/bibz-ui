/**
 * Graph tooltip — a small overlay next to the hovered node of the
 * surrounding `Graph`: its colour, label, category and number of links by
 * default, or whatever `children(node, attributes)` returns. It follows its
 * node while the camera moves by writing its own position, without a render.
 *
 * Main props: `children` (render function), `offset` (px between the node's edge
 * and the tooltip, default 8). Parts: GraphTooltip.
 */
"use client";

import type { Attributes } from "graphology-types";
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useGraph } from "@/registry/graph/ui/graph/graph";

const links = (n: number) => `${n} ${n === 1 ? "link" : "links"}`;

export interface GraphTooltipProps extends Omit<React.ComponentProps<"div">, "children"> {
  children?: (node: string, attributes: Attributes) => React.ReactNode;
  offset?: number;
}

function GraphTooltip({ children, offset = 8, className, style, ...props }: GraphTooltipProps) {
  const { graph, renderer, hover, colorBy, colorOf, sizes, named } = useGraph();
  const box = React.useRef<HTMLDivElement>(null);
  const node = hover && graph.hasNode(hover.node) ? hover.node : null;
  const gap = offset + (node === null ? 0 : (sizes.get(node) ?? 6) * 1.2);

  // The tooltip names the node: the canvas does not write the name a second time.
  React.useEffect(() => {
    named.current = true;
    return () => {
      named.current = false;
    };
  }, [named]);

  React.useLayoutEffect(() => {
    const el = box.current;
    if (!renderer || !el || node === null) return;
    const place = () => {
      if (!graph.hasNode(node)) return;
      const a = graph.getNodeAttributes(node);
      const at = renderer.graphToViewport({ x: a.x as number, y: a.y as number });
      const { width, height } = renderer.getDimensions();
      const half = el.offsetWidth / 2 + 8;
      // Above the node, below when there is no room, and never past the sides.
      const below = at.y - gap - el.offsetHeight < 8 && at.y + gap + el.offsetHeight < height;
      el.style.left = `${width > half * 2 ? Math.min(width - half, Math.max(half, at.x)) : at.x}px`;
      el.style.top = `${at.y}px`;
      el.style.translate = `-50% ${below ? `${gap}px` : `calc(-100% - ${gap}px)`}`;
      el.dataset.side = below ? "bottom" : "top";
    };
    place();
    renderer.on("afterRender", place);
    return () => {
      renderer.off("afterRender", place);
    };
  }, [renderer, graph, node, gap]);

  if (!hover || node === null) return null;
  const a = graph.getNodeAttributes(node);

  return (
    <div
      // A new node is a new bubble: it grows from where it points.
      key={node}
      ref={box}
      role="tooltip"
      data-slot="graph-tooltip"
      data-side="top"
      className={cn(
        "pointer-events-none absolute z-20 w-max max-w-64 origin-bottom animate-enter rounded-[min(var(--overlay-radius),0.625rem)] bg-inverse px-2.5 py-1.5 text-inverse-foreground text-xs shadow-overlay surface-overlay data-[side=bottom]:origin-top [[data-mat-fill]_&]:text-foreground",
        className,
      )}
      style={{
        left: hover.x,
        top: hover.y,
        // `translate`, not `transform`: `animate-enter` owns the transform.
        translate: `-50% calc(-100% - ${gap}px)`,
        ...style,
      }}
      {...props}
    >
      {children ? (
        children(node, a)
      ) : (
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full ring-1 ring-current/25"
            style={{ background: colorOf(a[colorBy]) }}
          />
          <span className="truncate font-medium">{a.label === undefined ? node : String(a.label)}</span>
          <span className="ml-1 shrink-0 opacity-75 tabular-nums">
            {a[colorBy] !== undefined ? `${String(a[colorBy])} · ` : ""}
            {links(graph.degree(node))}
          </span>
        </div>
      )}
    </div>
  );
}

export { GraphTooltip };
