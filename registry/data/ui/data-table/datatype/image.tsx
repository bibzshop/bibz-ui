import { Input } from "@/registry/base/ui/input";
import { Blank, INLINE_EDITOR } from "./shared";

interface ImageTypeProps {
  value: string | null | undefined;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function ImageType({ value, isEditing, onChange, onSave, onCancel }: ImageTypeProps) {
  if (isEditing) {
    return (
      <Input
        autoFocus
        onFocus={(e) => e.target.select()}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onSave}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave();
          if (e.key === "Escape") onCancel();
        }}
        onClick={(e) => e.stopPropagation()}
        className={INLINE_EDITOR}
        placeholder="Image URL..."
      />
    );
  }

  if (!value) {
    return <Blank />;
  }

  return (
    <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-muted">
      <img
        src={value}
        alt=""
        className="size-full object-cover"
        onError={(e) => {
          (e.target as HTMLElement).style.display = "none";
        }}
      />
    </div>
  );
}
