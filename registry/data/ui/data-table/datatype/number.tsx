import { Input } from "@/registry/base/ui/input";
import { useDataTableLocale } from "../labels";
import { Blank, editorProps } from "./shared";

interface NumberTypeProps {
  value: number | string | null | undefined;
  /** The column's name: what the field is called. */
  label: string;
  isEditing: boolean;
  onChange: (val: number | "") => void;
  onSave: () => void;
  onCancel: () => void;
  /** Fixed decimals for the read view. Unset → the raw value, unformatted. */
  precision?: number | undefined;
  /** Suffix appended to the read view, e.g. "ms", "%". */
  unit?: string | undefined;
}

export function NumberType({ value, label, isEditing, onChange, onSave, onCancel, precision, unit }: NumberTypeProps) {
  const locale = useDataTableLocale();
  if (isEditing) {
    return (
      <Input
        {...editorProps(label, onSave, onCancel)}
        type="number"
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      />
    );
  }
  if (value == null || value === "") return <Blank />;
  const n = Number(value);
  const text = Number.isFinite(n)
    ? n.toLocaleString(locale, {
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
