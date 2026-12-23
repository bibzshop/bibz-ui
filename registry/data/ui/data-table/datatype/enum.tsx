import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/registry/base/ui/select";
import { cn } from "@/registry/core/lib/utils";
import { gridColorClasses, gridColorDot } from "../internal/color";
import type { GridEnumOption } from "../types";

interface EnumTypeProps {
  value: unknown;
  /** The column's name: what the menu is called. */
  label: string;
  isEditing: boolean;
  onChange: (val: string) => void;
  options?: readonly GridEnumOption[] | undefined;
  onCancel?: (() => void) | undefined;
}

/** Semantic token → theme-aware badge classes. `grey` is the unmatched fallback. */
const badgeClass = (opt?: GridEnumOption, extra?: string) =>
  cn(
    "gap-1.5 rounded-(--badge-radius) border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
    gridColorClasses(opt?.color ?? "grey").badge,
    extra,
  );

function Dot({ opt }: { opt?: GridEnumOption | undefined }) {
  return <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", gridColorDot(opt?.color ?? "grey"))} />;
}

export function EnumType({ value, label: name, isEditing, onChange, options, onCancel }: EnumTypeProps) {
  const [selectOpen, setSelectOpen] = React.useState(true);

  const raw =
    typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "—";
  const opt = options?.find((o) => o.value === raw);
  const label = opt?.label ?? raw;

  if (isEditing && options && options.length > 0) {
    return (
      <div onClick={(e) => e.stopPropagation()} className="w-full inline-flex">
        <Select
          value={String(value)}
          open={selectOpen}
          onOpenChange={(openState) => {
            setSelectOpen(openState);
            // Let onValueChange land before the parent tears the editor down.
            if (!openState && onCancel) setTimeout(onCancel, 120);
          }}
          onValueChange={onChange}
        >
          <SelectTrigger
            aria-label={name}
            className="h-auto p-0 border-none bg-transparent shadow-none focus:ring-0 focus-visible:ring-0 hover:bg-transparent inline-flex items-center gap-1 w-auto"
          >
            <Badge variant="outline" className={badgeClass(opt, "cursor-pointer")}>
              <Dot opt={opt} />
              {label}
            </Badge>
          </SelectTrigger>
          <SelectContent position="popper" className="mt-1 z-50">
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                <Badge variant="outline" className={badgeClass(o, "pointer-events-none")}>
                  <Dot opt={o} />
                  {o.label}
                </Badge>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <Badge variant="outline" className={badgeClass(opt)}>
      <Dot opt={opt} />
      {label}
    </Badge>
  );
}
