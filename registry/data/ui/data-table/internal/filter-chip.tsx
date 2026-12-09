import { X } from "@/registry/core/lib/icons";
import type { InternalColumn } from "../grid-config";
import { Button } from "@/registry/base/ui/button";
import { gridColorDot } from "./color";
import { useDataTableLabels } from "../labels";

export interface ActiveFilter {
  id: string;
  value: string;
}

export function FilterChips({
  filters,
  columns,
  onClear,
}: {
  filters: ActiveFilter[];
  columns: InternalColumn[];
  onClear: (id: string) => void;
}) {
  const t = useDataTableLabels();
  if (filters.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {filters.map((f) => {
        const col = columns.find((c) => c.id === f.id);
        const opt = col?.options?.find((o) => o.value === f.value);
        return (
          <span
            key={f.id}
            className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-line bg-surface-raised pr-1 pl-2.5 text-xs shadow-raised animate-enter"
          >
            {opt?.color && <span className={`size-1.5 rounded-full ${gridColorDot(opt.color)}`} />}
            <span className="text-muted-foreground">{col?.label ?? f.id}:</span>
            <span className="font-medium">{opt?.label ?? f.value}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-5 rounded-full text-muted-foreground"
              onClick={() => onClear(f.id)}
              aria-label={t.clearFilter(col?.label ?? f.id)}
            >
              <X className="size-3" />
            </Button>
          </span>
        );
      })}
    </div>
  );
}
