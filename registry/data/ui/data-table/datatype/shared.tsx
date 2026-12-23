import type * as React from "react";
import { useDataTableLabels } from "../labels";

/**
 * The inline editor's look, shared by every typed cell: a field-ground strip
 * with a focus ring, the same height as the read view so a row never jumps
 * when a cell opens.
 */
const INLINE_EDITOR =
  "h-7 w-full min-w-24 rounded-sm border-none bg-field px-1.5 py-0 text-sm text-foreground shadow-none ring-1 ring-ring/40 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 font-inherit";

/** What every typed inline editor shares: Enter or leaving the field saves, Escape gives up. */
export const editorProps = (label: string, onSave: () => void, onCancel: () => void) =>
  ({
    autoFocus: true,
    "aria-label": label,
    className: INLINE_EDITOR,
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.target.select(),
    onBlur: onSave,
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter") onSave();
      else if (e.key === "Escape") {
        // Escape leaves the editor, not the dialog around the table.
        e.stopPropagation();
        onCancel();
      }
    },
  }) satisfies React.ComponentProps<"input">;

/** An empty cell — a quiet dash, never an empty gap a reader mistakes for a bug. */
export function Blank({ label }: { label?: string }): React.JSX.Element {
  const t = useDataTableLabels();
  return (
    <span className="text-subtle-foreground">
      <span aria-hidden>—</span>
      <span className="sr-only">{label ?? t.emptyCell}</span>
    </span>
  );
}
