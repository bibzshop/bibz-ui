import { Input } from "@/registry/base/ui/input";
import { Blank, INLINE_EDITOR } from "./shared";

interface DateTypeProps {
  value: string | number | Date | null | undefined;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
  dateFormat?: string | ((date: Date) => string) | undefined;
}

export function DateType({ value, isEditing, onChange, onSave, onCancel, dateFormat }: DateTypeProps) {
  if (isEditing) {
    let dateStr = "";
    if (value) {
      try {
        const parts = new Date(value).toISOString().split("T");
        dateStr = parts[0] || "";
      } catch {
        dateStr = "";
      }
    }
    return (
      <Input
        type="date"
        autoFocus
        onFocus={(e) => e.target.select()}
        value={dateStr}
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

  if (value == null || value === "") {
    return <Blank />;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return <span>{String(value)}</span>;
  }

  // The full instant on hover: the cell shows the day, the title the time.
  const full = date.toLocaleString(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  });
  const text =
    typeof dateFormat === "function"
      ? dateFormat(date)
      : date.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        });

  return (
    <time dateTime={date.toISOString()} title={full} className="tabular-nums whitespace-nowrap">
      {text}
    </time>
  );
}
