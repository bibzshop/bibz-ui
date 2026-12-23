import { Input } from "@/registry/base/ui/input";
import { Blank, editorProps } from "./shared";

interface TextTypeProps {
  value: string | number | null | undefined;
  /** The column's name: what the field is called. */
  label: string;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function TextType({ value, label, isEditing, onChange, onSave, onCancel }: TextTypeProps) {
  if (isEditing) {
    return (
      <Input
        {...editorProps(label, onSave, onCancel)}
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    // One line, the full value on hover: a long description must never widen
    // the column (and with it the whole panel) to its own length.
    value == null || value === "" ? (
      <Blank />
    ) : (
      <span className="block truncate" title={String(value)}>
        {String(value)}
      </span>
    )
  );
}
