import { Input } from "@/registry/base/ui/input";
import { Blank, INLINE_EDITOR } from "./shared";

interface TextTypeProps {
  value: string | number | null | undefined;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function TextType({ value, isEditing, onChange, onSave, onCancel }: TextTypeProps) {
  if (isEditing) {
    return (
      <Input
        autoFocus
        onFocus={(e) => e.target.select()}
        value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value)}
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
