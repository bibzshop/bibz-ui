import type * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Trash2, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { useDataTableLabels } from "../labels";

export function BulkBar({
  count,
  onDelete,
  canDelete,
  onClear,
  effect = "inherit",
  children,
}: {
  count: number;
  /** Caller-supplied actions on the selection, before Delete. */
  children?: React.ReactNode;
  onDelete: () => void;
  canDelete: boolean;
  /** Drops the selection. */
  onClear?: (() => void) | undefined;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}) {
  const t = useDataTableLabels();
  if (count === 0) return null;
  return (
    // Under the rows, never above: ticking a box must not push the next one away.
    // Sticky, so on a long table it floats at the bottom of the screen.
    <div
      data-slot="data-table-bulk-bar"
      role="group"
      aria-label={t.selected(count)}
      {...effectProps(effect)}
      className={cn(
        "sticky bottom-3 z-20 flex w-full items-center gap-2 rounded-(--card-radius) border border-line bg-surface-floating py-1.5 pr-1.5 pl-3 shadow-floating surface-floating animate-enter motion-reduced:animate-none @lg:mx-auto @lg:w-fit @lg:gap-6",
        effectClass(effect),
      )}
    >
      <span aria-live="polite" className="text-sm font-medium whitespace-nowrap tabular-nums">
        {t.selected(count)}
      </span>
      <div className="ml-auto flex items-center gap-1">
        {children}
        {canDelete && (
          <Button variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 /> {t.delete}
          </Button>
        )}
        {onClear && (
          <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label={t.clearSelection}>
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
