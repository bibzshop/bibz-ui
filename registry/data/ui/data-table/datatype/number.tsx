import { Input } from "@/registry/base/ui/input";
import { Blank, INLINE_EDITOR } from "./shared";

interface NumberTypeProps {
  value: number | string | null | undefined;
  isEditing: boolean;
  onChange: (val: number | "") => void;
  onSave: () => void;
  onCancel: () => void;
  /** Fixed decimals for the read view. Unset → the raw value, unformatted. */
  precision?: number | undefined;
  /** Suffix appended to the read view, e.g. "ms", "%". */
  unit?: string | undefined;
}

export function NumberType({ value, isEditing, onChange, onSave, onCancel, precision, unit }: NumberTypeProps) {
  if (isEditing) {
    return (
      <Input
        autoFocus
        onFocus={(e) => e.target.select()}
        type="number"
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        onBlur={onSave}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave();
          if (e.key === "Escape") onCancel();
        }}
        onClick={(e) => e.stopPropagation()}
        className={INLINE_EDITOR}
      />
    );
  }
  if (value == null || value === "") return <Blank />;
  const n = Number(value);
  const text = Number.isFinite(n)
    ? n.toLocaleString(undefined, {
        ...(precision != null
          ? { minimumFractionDigits: precision, maximumFractionDigits: precision }
          : { maximumFractionDigits: 20 }),
      })
    : String(value);
  return (
    <span className="tabular-nums whitespace-nowrap">
      {text}
      {unit ? <span className="ml-1 text-xs text-muted-foreground">{unit}</span> : null}
    </span>
  );
}
