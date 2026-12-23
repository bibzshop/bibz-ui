import { Input } from "@/registry/base/ui/input";
import { useDataTableLocale } from "../labels";
import { Blank, editorProps } from "./shared";

interface DateTypeProps {
  value: string | number | Date | null | undefined;
  /** The column's name: what the field is called. */
  label: string;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
  dateFormat?: string | ((date: Date) => string) | undefined;
}

export function DateType({ value, label, isEditing, onChange, onSave, onCancel, dateFormat }: DateTypeProps) {
  const locale = useDataTableLocale();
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
        {...editorProps(label, onSave, onCancel)}
        value={dateStr}
        onChange={(e) => onChange(e.target.value)}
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
  const full = date.toLocaleString(locale, {
    dateStyle: "full",
    timeStyle: "short",
  });
  const text =
    typeof dateFormat === "function"
      ? dateFormat(date)
      : date.toLocaleDateString(locale, {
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
