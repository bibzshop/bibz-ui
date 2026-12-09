import type * as React from "react";

/**
 * The inline editor's look, shared by every typed cell: a field-ground strip
 * with a focus ring, the same height as the read view so a row never jumps
 * when a cell opens.
 */
export const INLINE_EDITOR =
  "h-7 w-full min-w-24 rounded-sm border-none bg-field px-1.5 py-0 text-sm text-foreground shadow-none ring-1 ring-ring/40 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 font-inherit";

/** An empty cell — a quiet dash, never an empty gap a reader mistakes for a bug. */
export function Blank(): React.JSX.Element {
  return (
    <span className="text-subtle-foreground/60">
      <span aria-hidden>—</span>
      <span className="sr-only">empty</span>
    </span>
  );
}
