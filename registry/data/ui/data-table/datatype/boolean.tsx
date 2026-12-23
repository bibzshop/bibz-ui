import { Checkbox } from "@/registry/base/ui/checkbox";
import { Check } from "@/registry/core/lib/icons";
import { useDataTableLabels } from "../labels";
import { Blank } from "./shared";

interface BooleanTypeProps {
  value: unknown;
  /** The column's name: what the box is called. */
  label: string;
  busy?: boolean;
  disabled?: boolean | undefined;
  onChange: (val: boolean) => void;
}

export function BooleanType({ value, label, busy = false, disabled = false, onChange }: BooleanTypeProps) {
  const t = useDataTableLabels();
  // Read-only: a mark, not a greyed-out control the reader tries to click.
  if (disabled) {
    return value ? (
      <span className="inline-flex align-middle">
        <Check aria-hidden className="size-4 text-success" />
        <span className="sr-only">{t.yes}</span>
      </span>
    ) : (
      <Blank label={t.no} />
    );
  }
  return (
    <span className="inline-flex align-middle">
      <Checkbox
        checked={!!value}
        aria-label={label}
        aria-busy={busy || undefined}
        className="after:absolute after:-inset-2 after:content-[''] relative"
        onCheckedChange={(checked) => {
          onChange(!!checked);
        }}
        onClick={(e) => e.stopPropagation()}
      />
    </span>
  );
}
