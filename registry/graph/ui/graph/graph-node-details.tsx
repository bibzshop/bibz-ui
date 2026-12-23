/**
 * Graph node details — a side panel for the selected node of the surrounding
 * `Graph`: a header (colour, label, category, close), the node's attributes,
 * and its neighbours (a click selects and focuses one). As tall as its
 * content, up to the graph's height; on a phone it sits along the bottom.
 * Shows nothing while no node is selected.
 *
 * Compose your own body from the parts, or keep the default:
 * `<GraphNodeDetails>{(node, attributes) => …}</GraphNodeDetails>`.
 * Main props: `side` (`"right"` | `"left"`), `fields` (attribute → label, the
 * rows shown; default every attribute but position, size and label).
 * Parts: GraphNodeDetails, GraphNodeHeader, GraphNodeFields, GraphNodeNeighbors.
 */
"use client";

import type { Attributes } from "graphology-types";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { useGraph } from "@/registry/graph/ui/graph/graph";

const NodeContext = React.createContext<{ node: string; attributes: Attributes } | null>(null);

function useDetailsNode() {
  const ctx = React.useContext(NodeContext);
  if (!ctx) throw new Error("GraphNode* parts go inside <GraphNodeDetails>");
  return ctx;
}

export interface GraphNodeDetailsProps extends Omit<React.ComponentProps<"aside">, "children"> {
  side?: "right" | "left";
  fields?: Record<string, string>;
  children?: React.ReactNode | ((node: string, attributes: Attributes) => React.ReactNode);
}

function GraphNodeDetails({ side = "right", fields, className, children, ...props }: GraphNodeDetailsProps) {
  const { graph, selected } = useGraph();
  if (!selected || !graph.hasNode(selected)) return null;
  const attributes = graph.getNodeAttributes(selected);
  return (
    <NodeContext.Provider value={{ node: selected, attributes }}>
      {/* The column holds the place, the pane inside it is only as tall as what it says. */}
      <aside
        data-slot="graph-node-details"
        data-side={side}
        aria-label="Node details"
        className={cn(
          "pointer-events-none absolute inset-y-0 z-10 m-3 flex w-72 max-w-[calc(100%-1.5rem)] flex-col text-sm max-sm:inset-x-0 max-sm:top-1/2 max-sm:bottom-0 max-sm:w-auto max-sm:justify-end",
          side === "right" ? "right-0" : "left-0",
          className,
        )}
        {...props}
      >
        <div
          data-slot="graph-node-details-pane"
          className={cn(
            "pointer-events-auto flex min-h-0 animate-enter flex-col overflow-hidden rounded-[min(var(--overlay-radius),1.375rem)] border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay max-sm:origin-bottom",
            side === "right" ? "origin-top-right" : "origin-top-left",
          )}
        >
          {typeof children === "function" ? (
            children(selected, attributes)
          ) : children ? (
            children
          ) : (
            <>
              <GraphNodeHeader />
              {/* Another node, another page: it starts from its top. */}
              <div
                key={selected}
                className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto overscroll-contain p-4 pt-3"
              >
                <GraphNodeFields fields={fields} />
                <GraphNodeNeighbors />
              </div>
            </>
          )}
        </div>
      </aside>
    </NodeContext.Provider>
  );
}

function GraphNodeHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { graph, colorBy, colorOf, select } = useGraph();
  const { node, attributes } = useDetailsNode();
  return (
    <div
      data-slot="graph-node-header"
      className={cn("flex shrink-0 items-start gap-2.5 border-b py-3 pr-2.5 pl-4", className)}
      {...props}
    >
      <span
        aria-hidden
        className="mt-[5px] size-2.5 shrink-0 rounded-full"
        style={{ background: colorOf(attributes[colorBy]) }}
      />
      <div className="min-w-0 flex-1">
        <div className="truncate type-display leading-5">
          {attributes.label === undefined ? node : String(attributes.label)}
        </div>
        <div className="text-muted-foreground text-xs tabular-nums">
          {attributes[colorBy] !== undefined ? `${String(attributes[colorBy])} · ` : ""}
          {graph.degree(node)} links
        </div>
        {children}
      </div>
      <Button variant="ghost" size="icon-xs" aria-label="Close" onClick={() => select(null)}>
        <X />
      </Button>
    </div>
  );
}

const SKIP = new Set(["x", "y", "size", "label", "color"]);

function GraphNodeFields({
  fields,
  className,
  ...props
}: React.ComponentProps<"dl"> & { fields?: Record<string, string> | undefined }) {
  const { colorBy } = useGraph();
  const { attributes } = useDetailsNode();
  const rows = fields
    ? Object.entries(fields).filter(([key]) => attributes[key] !== undefined)
    : Object.keys(attributes)
        .filter((key) => !SKIP.has(key) && key !== colorBy && typeof attributes[key] !== "object")
        .map((key) => [key, key] as const);
  if (!rows.length) return null;
  return (
    <dl data-slot="graph-node-fields" className={cn("grid grid-cols-[auto_1fr] gap-x-4 gap-y-2", className)} {...props}>
      {rows.map(([key, label]) => (
        <React.Fragment key={key}>
          <dt className="text-muted-foreground first-letter:uppercase">{label}</dt>
          <dd className="truncate text-right tabular-nums">{String(attributes[key])}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function GraphNodeNeighbors({
  limit = 12,
  title = "Linked to",
  className,
  ...props
}: React.ComponentProps<"div"> & { limit?: number; title?: React.ReactNode }) {
  const { graph, colorBy, colorOf, select, focus } = useGraph();
  const { node } = useDetailsNode();
  const neighbors = graph
    .neighbors(node)
    .map((n) => ({ n, degree: graph.degree(n), a: graph.getNodeAttributes(n) }))
    .sort((a, b) => b.degree - a.degree);
  if (!neighbors.length) return null;
  return (
    <div data-slot="graph-node-neighbors" className={cn("flex flex-col gap-1", className)} {...props}>
      <div className="flex justify-between text-muted-foreground text-xs">
        <span className="font-medium">{title}</span>
        <span className="tabular-nums">{neighbors.length}</span>
      </div>
      <ul className="-mx-2 flex flex-col gap-px">
        {neighbors.slice(0, limit).map(({ n, degree, a }) => (
          <li key={n}>
            <button
              type="button"
              onClick={() => {
                select(n);
                focus(n);
              }}
              className="flex h-7 w-full items-center gap-2 rounded-[max(0px,calc(min(var(--overlay-radius),1.375rem)-8px))] px-2 text-left outline-none pointer-coarse:h-9 hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: colorOf(a[colorBy]) }} />
              <span className="truncate">{a.label === undefined ? n : String(a.label)}</span>
              <span className="ml-auto text-muted-foreground text-xs tabular-nums">{degree}</span>
            </button>
          </li>
        ))}
      </ul>
      {neighbors.length > limit ? (
        <div className="text-muted-foreground text-xs">+{neighbors.length - limit} more</div>
      ) : null}
    </div>
  );
}

export { GraphNodeDetails, GraphNodeFields, GraphNodeHeader, GraphNodeNeighbors };
