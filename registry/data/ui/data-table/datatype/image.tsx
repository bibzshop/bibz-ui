import { Input } from "@/registry/base/ui/input";
import { Blank, editorProps } from "./shared";

interface ImageTypeProps {
  value: string | null | undefined;
  /** The column's name: what the field is called. */
  label: string;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function ImageType({ value, label, isEditing, onChange, onSave, onCancel }: ImageTypeProps) {
  if (isEditing) {
    return (
      <Input
        {...editorProps(label, onSave, onCancel)}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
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
