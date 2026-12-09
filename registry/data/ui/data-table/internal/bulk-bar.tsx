import type * as React from "react";
import { Trash2, X } from "@/registry/core/lib/icons";
import { Button } from "@/registry/base/ui/button";
import { useDataTableLabels } from "../labels";

export function BulkBar({
  count,
  onDelete,
  canDelete,
  onClear,
  children,
}: {
  count: number;
  /** Caller-supplied actions on the selection, before Delete. */
  children?: React.ReactNode;
  onDelete: () => void;
  canDelete: boolean;
  /** Drops the selection. */
  onClear?: (() => void) | undefined;
}) {
  const t = useDataTableLabels();
  if (count === 0) return null;
  return (
    <div className="flex items-center gap-2 rounded-(--card-radius) border border-line bg-surface-floating py-1.5 pr-1.5 pl-3 shadow-floating surface-floating animate-enter">
      <span className="text-sm font-medium tabular-nums">{t.selected(count)}</span>
      <div className="ml-auto flex items-center gap-1">
        {children}
        {canDelete && (
          <Button variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 /> {t.delete}
          </Button>
        )}
        {onClear && (
          <Button variant="ghost" size="icon" className="size-8" onClick={onClear} aria-label={t.clearSelection}>
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
