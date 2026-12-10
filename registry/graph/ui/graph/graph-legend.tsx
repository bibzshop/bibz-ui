/**
 * Graph legend — the categories of the surrounding `Graph` (its `colorBy`
 * attribute) with their colour and node count. A click hides or shows a
 * category, its nodes and their edges; "Show all" resets. The first eight
 * categories have their own slot (`--cat-1…8`); the rest share one "Other"
 * row, as they share `--cat-other`.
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
  const { graph, colorBy, categories, colorOf, hidden, setHidden, version } = useGraph();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` stands for the graph's content.
  const counts = React.useMemo(() => countByCategory(graph, colorBy), [graph, colorBy, version]);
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
    <div data-slot="graph-legend" className={cn("flex min-w-40 flex-col gap-0.5 p-1.5 text-sm", className)} {...props}>
      {title || (interactive && hidden.size) ? (
        <div className="flex items-center justify-between gap-3 px-1.5 pt-0.5 pb-1">
          {title ? <span className="font-medium text-muted-foreground text-xs">{title}</span> : <span />}
          {interactive && hidden.size ? (
            <button
              type="button"
              data-slot="graph-legend-reset"
              onClick={() => setHidden(new Set())}
              className="rounded-sm text-muted-foreground text-xs underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Show all
            </button>
          ) : null}
        </div>
      ) : null}
      <ul className="flex flex-col gap-px">
        {rows.map((row) => {
          const off = row.members.every((m) => hidden.has(m));
          const count = row.members.reduce((n, m) => n + (counts.get(m) ?? 0), 0);
          const content = (
            <>
              <span
                aria-hidden
                data-slot="graph-legend-swatch"
                className={cn("size-2.5 shrink-0 rounded-full transition-opacity duration-fast", off && "opacity-30")}
                style={{ background: colorOf(row.members[0]) }}
              />
              <span className={cn("truncate", off && "text-muted-foreground line-through")}>{row.label}</span>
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
                  onClick={() => toggle(row.members)}
                  className="flex w-full items-center gap-2 rounded-sm px-1.5 py-1 text-left outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {content}
                </button>
              ) : (
                <div className="flex items-center gap-2 px-1.5 py-1">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export { GraphLegend };
