import { Check } from "@/registry/core/lib/icons";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Blank } from "./shared";

interface BooleanTypeProps {
  value: unknown;
  disabled?: boolean | undefined;
  onChange: (val: boolean) => void;
}

export function BooleanType({ value, disabled = false, onChange }: BooleanTypeProps) {
  // Read-only: a mark, not a greyed-out control the reader tries to click.
  if (disabled) {
    return value ? <Check className="size-4 text-success" aria-label="yes" /> : <Blank />;
  }
  return (
    <Checkbox
      checked={!!value}
      disabled={disabled}
      onCheckedChange={(checked) => {
        onChange(!!checked);
      }}
      onClick={(e) => e.stopPropagation()}
    />
  );
}
