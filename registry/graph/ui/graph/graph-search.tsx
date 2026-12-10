/**
 * Graph search — a field over the surrounding `Graph` that finds nodes by
 * label (or id), lists the best matches with their category colour, and on
 * pick selects the node and flies the camera to it. Keyboard: ↑ ↓ to move,
 * Enter to pick, Escape to clear.
 *
 * Main props: `placeholder`, `limit` (matches shown, default 8), `onPick`;
 * the rest go to the wrapper (place it with `className`, or inside a
 * `GraphPanel`).
 */
"use client";

import * as React from "react";

import { Search, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { useGraph } from "@/registry/graph/ui/graph/graph";

export interface GraphSearchProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  placeholder?: string;
  limit?: number;
  /** After a node is picked (it is already selected and focused). */
  onPick?: (node: string) => void;
}

function GraphSearch({ placeholder = "Search nodes…", limit = 8, onPick, className, ...props }: GraphSearchProps) {
  const { graph, colorBy, colorOf, select, focus, version } = useGraph();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const listId = React.useId();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` stands for the graph's content.
  const index = React.useMemo(() => {
    const rows: { node: string; label: string; key: string; category: unknown }[] = [];
    graph.forEachNode((node, a) => {
      const label = a.label === undefined ? node : String(a.label);
      rows.push({ node, label, key: `${label} ${node}`.toLowerCase(), category: a[colorBy] });
    });
    return rows;
  }, [graph, colorBy, version]);

  const matches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return index
      .map((row) => ({ row, at: row.key.indexOf(q) }))
      .filter((m) => m.at >= 0)
      .sort((a, b) => a.at - b.at || a.row.label.length - b.row.label.length)
      .slice(0, limit)
      .map((m) => m.row);
  }, [index, query, limit]);

  const pick = (node: string) => {
    select(node);
    focus(node);
    setQuery("");
    setOpen(false);
    onPick?.(node);
  };

  const expanded = open && matches.length > 0;
  return (
    <div data-slot="graph-search" className={cn("relative w-64", className)} {...props}>
      <div className="relative">
        <Search
          aria-hidden
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-4 text-muted-foreground"
        />
        <input
          type="search"
          role="combobox"
          aria-label="Search nodes"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded ? `${listId}-${active}` : undefined}
          data-slot="graph-search-input"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, matches.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && matches[active]) {
              e.preventDefault();
              pick(matches[active].node);
            } else if (e.key === "Escape") {
              setQuery("");
              setOpen(false);
            }
          }}
          className="h-8 w-full min-w-0 rounded-(--field-radius) border border-input bg-field pr-8 pl-8 text-sm shadow-(--field-shadow) outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="-translate-y-1/2 absolute top-1/2 right-1.5 grid size-5 place-items-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>
      {expanded ? (
        <div
          id={listId}
          role="listbox"
          aria-label="Matching nodes"
          data-slot="graph-search-list"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-(--overlay-radius) border bg-popover p-1 text-popover-foreground shadow-(--overlay-shadow) surface-overlay animate-enter"
        >
          {matches.map((m, i) => (
            <div
              key={m.node}
              id={`${listId}-${i}`}
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              data-slot="graph-search-option"
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(m.node)}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: colorOf(m.category) }}
              />
              <span className="truncate">{m.label}</span>
              {m.category !== undefined ? (
                <span className="ml-auto shrink-0 text-muted-foreground text-xs">{String(m.category)}</span>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export { GraphSearch };
