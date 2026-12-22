import type * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { AlertTriangle, Inbox, SearchX } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

/** Widths cycled per column so a loading table reads as text, not a grid of bars. */
const SKELETON_WIDTHS = ["w-2/3", "w-1/2", "w-3/4", "w-1/3", "w-2/5"] as const;

export function GridSkeleton({
  rows = 8,
  cols,
  density = "comfortable",
}: {
  rows?: number;
  cols: number;
  density?: "compact" | "comfortable";
}) {
  const pad = density === "comfortable" ? "py-[1.125rem]" : "py-3";
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} aria-hidden className="border-b border-line-subtle last:border-b-0">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className={cn("px-3", pad)}>
              <Skeleton
                className={cn("h-3 max-w-48 rounded-sm", SKELETON_WIDTHS[(r + c) % SKELETON_WIDTHS.length])}
                style={{ animationDelay: `${r * 60}ms` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** The empty-state frame: a quiet message centred across the table. */
function StateRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr className="hover:bg-transparent">
      <td colSpan={colSpan} className="p-0">
        <div className="sticky left-0 flex min-h-44 w-[100cqw] max-w-full flex-col items-center justify-center gap-2 px-6 py-10 text-center text-wrap">
          {children}
        </div>
      </td>
    </tr>
  );
}

export interface GridEmptyLabels {
  noMatch: string;
  noMatchHint: string;
  clearFilters: string;
}

export function GridEmpty({
  colSpan,
  message,
  labels,
  filtered = false,
  onClearFilters,
}: {
  colSpan: number;
  message: string;
  labels: GridEmptyLabels;
  /** A search or filter is narrowing the rows: say so, and offer the way back. */
  filtered?: boolean;
  onClearFilters?: (() => void) | undefined;
}) {
  const Icon = filtered ? SearchX : Inbox;
  return (
    <StateRow colSpan={colSpan}>
      <span className="grid size-10 place-items-center rounded-full border border-line surface-raised bg-surface-raised text-subtle-foreground shadow-raised">
        <Icon className="size-4" />
      </span>
      <p className="text-sm font-medium text-foreground">{filtered ? labels.noMatch : message}</p>
      {filtered ? (
        <>
          <p className="text-xs text-muted-foreground">{labels.noMatchHint}</p>
          {onClearFilters && (
            <Button variant="outline" size="sm" onClick={onClearFilters}>
              {labels.clearFilters}
            </Button>
          )}
        </>
      ) : null}
    </StateRow>
  );
}

export function GridError({
  colSpan,
  title,
  message,
  retryLabel,
  onRetry,
}: {
  colSpan: number;
  title: string;
  message: string;
  retryLabel: string;
  onRetry?: (() => void) | undefined;
}) {
  return (
    <StateRow colSpan={colSpan}>
      <span className="grid size-10 place-items-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
        <AlertTriangle className="size-4" />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="max-w-md text-xs text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </StateRow>
  );
}
