/**
 * Flow palette — the node library beside the canvas: a search, the kinds
 * grouped by category, each a card to drag onto the canvas (native drag and
 * drop, `FLOW_DRAG_TYPE`) or to click / press Enter on to add it in the
 * middle. `categories` and `kinds` narrow what it lists. Parts:
 * FlowPalette, FlowPaletteGroup, FlowPaletteItem (compose your own list
 * with them).
 */
"use client";

import type * as React from "react";
import { useState } from "react";

import { ScrollArea } from "@/registry/base/ui/scroll-area";
import { SearchInput } from "@/registry/base/ui/search-input";
import { GripVertical } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { FLOW_DRAG_TYPE, useFlowEditor } from "@/registry/flow/ui/flow/editor/flow-editor-context";
import {
  FLOW_KIND_CATEGORIES,
  type FlowKindCategory,
  type FlowKindSpec,
  useFlowKinds,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";

const TONE: Record<FlowKindSpec["tone"], string> = {
  primary: "bg-primary/12 text-(--primary-ink)",
  muted: "bg-muted text-muted-foreground",
  success: "bg-success/15 text-(--success-ink)",
  warning: "bg-warning/15 text-(--warning-ink)",
  info: "bg-info/15 text-(--info-ink)",
  destructive: "bg-destructive/12 text-(--destructive-ink)",
};

export interface FlowPaletteItemProps extends Omit<React.ComponentProps<"button">, "children"> {
  spec: FlowKindSpec;
  /** Hide the description line. */
  compact?: boolean;
}

/** One kind: drag it onto the canvas, or click it to add it in the middle. */
function FlowPaletteItem({ spec, compact = false, className, onClick, onDragStart, ...props }: FlowPaletteItemProps) {
  const { addNode } = useFlowEditor();
  return (
    <button
      type="button"
      draggable
      data-slot="flow-palette-item"
      data-kind={spec.kind}
      title={spec.description}
      onDragStart={(event) => {
        event.dataTransfer.setData(FLOW_DRAG_TYPE, spec.kind);
        event.dataTransfer.setData("text/plain", spec.label);
        event.dataTransfer.effectAllowed = "copy";
        onDragStart?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) addNode(spec.kind);
      }}
      className={cn(
        "group/item flex w-full cursor-grab items-center gap-2.5 rounded-[min(var(--card-radius),0.75rem)] border border-transparent px-2 py-1.5 text-left press active:cursor-grabbing",
        "transition-[background-color,border-color,box-shadow] duration-fast ease-standard",
        "hover:border-line hover:bg-surface-raised hover:surface-raised hover:shadow-(--card-shadow)",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-(--button-radius) [&_svg]:size-3.5",
          TONE[spec.tone],
        )}
      >
        <spec.icon />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{spec.label}</span>
        {compact ? null : (
          <span className="block truncate text-xs leading-snug text-muted-foreground">{spec.description}</span>
        )}
      </span>
      <GripVertical
        aria-hidden
        className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-fast group-hover/item:opacity-100"
      />
    </button>
  );
}

function FlowPaletteGroup({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & { label: React.ReactNode }) {
  return (
    <section data-slot="flow-palette-group" className={cn("flex flex-col gap-0.5", className)} {...props}>
      <h4 className="px-2 pt-2 pb-1 text-2xs font-medium tracking-wide text-muted-foreground uppercase select-none">
        {label}
      </h4>
      {children}
    </section>
  );
}

export interface FlowPaletteProps extends Omit<React.ComponentProps<"aside">, "title"> {
  /** Only these categories, in this order. */
  categories?: FlowKindCategory[];
  /** Only these kinds. */
  kinds?: string[];
  /** Show the search field. Default `true`. */
  search?: boolean;
  compact?: boolean;
  /** Shown above the list. */
  title?: React.ReactNode;
}

function FlowPalette({
  categories = Object.keys(FLOW_KIND_CATEGORIES) as FlowKindCategory[],
  kinds: only,
  search = true,
  compact = false,
  title = "Nodes",
  className,
  children,
  ...props
}: FlowPaletteProps) {
  const { kinds } = useFlowKinds();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const specs = Object.values(kinds).filter(
    (s) =>
      (!only || only.includes(s.kind)) && (!q || `${s.label} ${s.description} ${s.kind}`.toLowerCase().includes(q)),
  );
  const groups = categories
    .map((c) => ({ category: c, items: specs.filter((s) => s.category === c) }))
    .filter((g) => g.items.length);

  return (
    <aside
      data-slot="flow-palette"
      aria-label="Node palette"
      className={cn("flex w-60 shrink-0 flex-col max-md:hidden border-r bg-surface-base surface-base", className)}
      {...props}
    >
      <div className="flex flex-col gap-2 border-b p-3">
        {title ? <h3 className="text-sm type-display">{title}</h3> : null}
        {search ? (
          <SearchInput value={query} onValueChange={setQuery} placeholder="Search nodes" aria-label="Search nodes" />
        ) : null}
      </div>
      {/* Radix lays the scrolled content out as a table, as wide as its longest line: as a block, a line can end in an ellipsis. */}
      <ScrollArea className="min-h-0 flex-1 [&>[data-slot=scroll-area-viewport]>div]:block!">
        <div className="flex flex-col gap-1 p-2">
          {groups.map((g) => (
            <FlowPaletteGroup key={g.category} label={FLOW_KIND_CATEGORIES[g.category]}>
              {g.items.map((spec) => (
                <FlowPaletteItem key={spec.kind} spec={spec} compact={compact} />
              ))}
            </FlowPaletteGroup>
          ))}
          {groups.length ? null : (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">No node matches.</p>
          )}
        </div>
      </ScrollArea>
      {children}
    </aside>
  );
}

export { FlowPalette, FlowPaletteGroup, FlowPaletteItem };
