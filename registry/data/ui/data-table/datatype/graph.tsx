import { Badge } from "@/registry/base/ui/badge";
import { Input } from "@/registry/base/ui/input";
import { Blank, editorProps } from "./shared";

interface GraphTypeProps {
  value: unknown;
  /** The column's name: what the field is called. */
  label: string;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function GraphType({ value, label, isEditing, onChange, onSave, onCancel }: GraphTypeProps) {
  if (isEditing) {
    return (
      <Input
        {...editorProps(label, onSave, onCancel)}
        value={
          value == null
            ? ""
            : typeof value === "object"
              ? JSON.stringify(value)
              : typeof value === "string"
                ? value
                : typeof value === "number" || typeof value === "boolean"
                  ? String(value)
                  : ""
        }
        onChange={(e) => onChange(e.target.value)}
        placeholder="Graph JSON..."
      />
    );
  }

  if (!value) {
    return <Blank />;
  }

  let nodesCount: number;
  let edgesCount: number;

  try {
    const data: unknown = typeof value === "string" ? (JSON.parse(value) as unknown) : value;
    if (data && typeof data === "object") {
      const rec = data as Record<string, unknown>;
      nodesCount = Array.isArray(rec.nodes) ? rec.nodes.length : Number(rec.nodesCount || 0);
      edgesCount = Array.isArray(rec.edges)
        ? rec.edges.length
        : Array.isArray(rec.links)
          ? (rec.links as unknown[]).length
          : Number(rec.edgesCount || 0);
    } else {
      return (
        <span className="font-mono text-xs text-muted-foreground">
          {typeof value === "string" || typeof value === "number" ? String(value) : ""}
        </span>
      );
    }
  } catch {
    // If not parseable JSON, display it as a string
    return (
      <span className="font-mono text-xs text-muted-foreground">
        {typeof value === "string" || typeof value === "number" ? String(value) : ""}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Badge
        variant="outline"
        className="border-line px-1.5 py-0 font-mono text-2xs text-muted-foreground tabular-nums"
      >
        V: {nodesCount}
      </Badge>
      <Badge
        variant="outline"
        className="border-line px-1.5 py-0 font-mono text-2xs text-muted-foreground tabular-nums"
      >
        E: {edgesCount}
      </Badge>
    </div>
  );
}
