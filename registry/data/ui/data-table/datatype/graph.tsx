import { Input } from "@/registry/base/ui/input";
import { Blank, INLINE_EDITOR } from "./shared";
import { Badge } from "@/registry/base/ui/badge";

interface GraphTypeProps {
  value: unknown;
  isEditing: boolean;
  onChange: (val: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function GraphType({ value, isEditing, onChange, onSave, onCancel }: GraphTypeProps) {
  if (isEditing) {
    return (
      <Input
        autoFocus
        onFocus={(e) => e.target.select()}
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
        onBlur={onSave}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave();
          if (e.key === "Escape") onCancel();
        }}
        onClick={(e) => e.stopPropagation()}
        className={INLINE_EDITOR}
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
        className="border-line px-1.5 py-0 font-mono text-[11px] text-muted-foreground tabular-nums"
      >
        V: {nodesCount}
      </Badge>
      <Badge
        variant="outline"
        className="border-line px-1.5 py-0 font-mono text-[11px] text-muted-foreground tabular-nums"
      >
        E: {edgesCount}
      </Badge>
    </div>
  );
}
