/**
 * Graph legend — the categories of the surrounding `Graph` (its `colorBy`
 * attribute) with their colour and node count. A click hides or shows a
 * category, its nodes and their edges; "Show all" resets. Resting on a row
 * brings its category forward on the canvas. Past eight categories, the rest
 * share one "Other" row, as they share `--cat-other`.
 *
 * Main props: `title`, `showCounts` (default `true`), `interactive`
 * (default `true`), `labels` (display names by category value). Place it
 * with `className` or inside a `GraphPanel`.
 */
"use client";

import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { countByCategory, useGraph } from "@/registry/graph/ui/graph/graph";

export interface GraphLegendProps extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  showCounts?: boolean;
  interactive?: boolean;
  labels?: Record<string, string>;
}

function GraphLegend({ title, showCounts = true, interactive = true, labels, className, ...props }: GraphLegendProps) {
  const { graph, colorBy, categories, colorOf, hidden, setHidden, setSpotlight, version } = useGraph();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` stands for the graph's content.
  const counts = React.useMemo(() => countByCategory(graph, colorBy), [graph, colorBy, version]);
  // A legend that goes away under the pointer must not leave the graph dimmed.
  React.useEffect(() => () => setSpotlight(null), [setSpotlight]);
  if (!categories.length) return null;

  const rows: { key: string; label: string; members: string[] }[] = categories
    .slice(0, 8)
    .map((c) => ({ key: c, label: labels?.[c] ?? c, members: [c] }));
  const rest = categories.slice(8);
  if (rest.length) rows.push({ key: "\u0000other", label: `Other (${rest.length})`, members: rest });

  const toggle = (members: string[]) => {
    const next = new Set(hidden);
    const off = members.every((m) => hidden.has(m));
    for (const m of members) {
      if (off) next.delete(m);
      else next.add(m);
    }
    setHidden(next);
  };

  return (
    <div data-slot="graph-legend" className={cn("flex min-w-44 flex-col p-1.5 text-sm", className)} {...props}>
      {title || (interactive && hidden.size) ? (
        <div className="flex h-7 items-center justify-between gap-3 px-2">
          {title ? <span className="font-medium text-muted-foreground text-xs">{title}</span> : <span />}
          {interactive && hidden.size ? (
            <button
              type="button"
              data-slot="graph-legend-reset"
              onClick={() => setHidden(new Set())}
              className="animate-enter rounded-sm text-muted-foreground text-xs underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Show all
            </button>
          ) : null}
        </div>
      ) : null}
      <ul className="flex flex-col gap-px" onPointerLeave={() => setSpotlight(null)}>
        {rows.map((row) => {
          const off = row.members.every((m) => hidden.has(m));
          const count = row.members.reduce((n, m) => n + (counts.get(m) ?? 0), 0);
          const content = (
            <>
              <span
                aria-hidden
                data-slot="graph-legend-swatch"
                className="relative size-2.5 shrink-0 rounded-full border-[1.5px]"
                style={{ borderColor: colorOf(row.members[0]) }}
              >
                {/* Hidden, the dot empties: its ring keeps the colour to find it back by. */}
                <span
                  className={cn(
                    "absolute -inset-[1.5px] rounded-full transition-[scale] duration-fast ease-standard motion-reduced:transition-none",
                    off && "scale-0",
                  )}
                  style={{ background: colorOf(row.members[0]) }}
                />
              </span>
              <span className={cn("truncate transition-colors duration-fast", off && "text-muted-foreground")}>
                {row.label}
              </span>
              {showCounts ? (
                <span className="ml-auto pl-3 text-muted-foreground text-xs tabular-nums">{count}</span>
              ) : null}
            </>
          );
          return (
            <li key={row.key} data-slot="graph-legend-item" data-hidden={off || undefined}>
              {interactive ? (
                <button
                  type="button"
                  aria-pressed={!off}
                  onClick={() => {
                    toggle(row.members);
                    setSpotlight(off ? row.members : null);
                  }}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setSpotlight(off ? null : row.members);
                  }}
                  className="flex h-7 w-full items-center gap-2 rounded-[max(0px,calc(min(var(--overlay-radius),1.375rem)-6px))] px-2 text-left outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:h-9"
                >
                  {content}
                </button>
              ) : (
                <div className="flex h-7 items-center gap-2 px-2">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export { GraphLegend };
