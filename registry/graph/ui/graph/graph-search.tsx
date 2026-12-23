/**
 * Graph search — a field over the surrounding `Graph` that finds nodes by
 * label (or id), lists the best matches with what matched in full ink and
 * their category, and on pick selects the node and flies the camera to it. Keyboard: ↑ ↓ to move,
 * Enter to pick, Escape to clear.
 *
 * Main props: `placeholder`, `limit` (matches shown, default 8), `onPick`;
 * the rest go to the wrapper (place it with `className`, or inside a
 * `GraphPanel`).
 */
"use client";

import * as React from "react";

import { SearchInput } from "@/registry/base/ui/search-input";
import { cn } from "@/registry/core/lib/utils";
import { useGraph } from "@/registry/graph/ui/graph/graph";

/** The label with the match in full ink and the rest quieter. */
function Match({ label, query }: { label: string; query: string }) {
  const at = label.toLowerCase().indexOf(query.trim().toLowerCase());
  if (at < 0) return <span className="truncate">{label}</span>;
  const end = at + query.trim().length;
  return (
    <span className="truncate text-muted-foreground">
      {label.slice(0, at)}
      <span className="font-medium text-foreground">{label.slice(at, end)}</span>
      {label.slice(end)}
    </span>
  );
}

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

  const asked = open && query.trim() !== "";
  const expanded = asked && matches.length > 0;
  React.useEffect(() => {
    if (expanded) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: "nearest" });
  }, [expanded, active, listId]);

  return (
    <div data-slot="graph-search" className={cn("relative w-64 max-w-full", className)} {...props}>
      {/* A field may be glass or see-through: over a drawing, it needs the canvas's ground under it. */}
      <div className="rounded-(--field-radius) bg-surface-sunken backdrop-blur-md">
        <SearchInput
          size="sm"
          role="combobox"
          aria-label="Search nodes"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded ? `${listId}-${active}` : undefined}
          data-slot="graph-search-input"
          placeholder={placeholder}
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.max(0, Math.min(i + 1, matches.length - 1)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && matches[active]) {
              e.preventDefault();
              pick(matches[active].node);
            }
          }}
        />
      </div>
      {asked ? (
        <div
          id={listId}
          role="listbox"
          aria-label="Matching nodes"
          data-slot="graph-search-list"
          className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-72 origin-top animate-enter overflow-y-auto overscroll-contain rounded-(--overlay-radius) border bg-popover p-1 text-popover-foreground shadow-(--overlay-shadow) surface-overlay"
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
              onMouseMove={() => setActive(i)}
              onClick={() => pick(m.node)}
              className="flex min-h-8 cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2 py-1 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground pointer-coarse:min-h-10"
            >
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: colorOf(m.category) }} />
              <Match label={m.label} query={query} />
              {m.category !== undefined ? (
                <span className="ml-auto shrink-0 text-muted-foreground text-xs">{String(m.category)}</span>
              ) : null}
            </div>
          ))}
          {matches.length === 0 ? (
            <p className="truncate px-2 py-1.5 text-muted-foreground text-sm">No match for “{query.trim()}”</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export { GraphSearch };
