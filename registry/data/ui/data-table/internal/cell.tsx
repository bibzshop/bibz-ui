"use client";
import * as React from "react";
import { Loader2 } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { BooleanType } from "../datatype/boolean";
import { DateType } from "../datatype/date";
import { EnumType } from "../datatype/enum";
import { GraphType } from "../datatype/graph";
import { ImageType } from "../datatype/image";
import { NumberType } from "../datatype/number";
import { TextType } from "../datatype/text";
import type { InternalColumn } from "../grid-config";
import { useDataTableLabels } from "../labels";

// Cell values arrive untyped from the row; narrow to what each datatype accepts.
type Scalar = string | number | null | undefined;

function asScalar(v: unknown): Scalar {
  if (v == null || typeof v === "string" || typeof v === "number") return v;
  if (typeof v === "boolean" || typeof v === "bigint") return String(v);
  return null;
}

function asDateValue(v: unknown): Scalar | Date {
  return v instanceof Date ? v : asScalar(v);
}

function asString(v: unknown): string | null | undefined {
  const s = asScalar(v);
  return typeof s === "number" ? String(s) : s;
}

export interface GridCellProps<T> {
  column: InternalColumn;
  row: T;
  value: unknown;
  /** Caller-supplied renderer for this column; wins over the datatype renderer. */
  render?: ((row: T) => React.ReactNode) | undefined;
  onEdit?: ((field: string, value: unknown) => Promise<void>) | undefined;
}

function GridCellInner<T>({ column, row, value, render, onEdit }: GridCellProps<T>) {
  const t = useDataTableLabels();
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => setDraft(value), [value]);

  const editable = column.edit && !!onEdit;

  const commit = async (next: unknown = draft) => {
    if (next === value) {
      setIsEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onEdit?.(column.id, next);
    } catch {
      /* rollback owned by <Data> */
    } finally {
      setSaving(false);
      setIsEditing(false);
    }
  };
  const cancel = () => {
    setDraft(value);
    setIsEditing(false);
  };

  if (saving) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-primary animate-pulse">
        <Loader2 className="size-3 animate-spin" />
      </span>
    );
  }

  if (render) return <>{render(row)}</>;

  const field = (() => {
    switch (column.type) {
      case "boolean":
        return <BooleanType value={value} disabled={!editable} onChange={(v) => void commit(v)} />;
      case "enum":
        return (
          <EnumType
            value={isEditing ? draft : value}
            isEditing={isEditing}
            onChange={(v) => void commit(v)}
            options={column.options}
            onCancel={cancel}
          />
        );
      case "date":
        return (
          <DateType
            value={asDateValue(isEditing ? draft : value)}
            isEditing={isEditing}
            onChange={setDraft}
            onSave={() => void commit()}
            onCancel={cancel}
            dateFormat={column.format}
          />
        );
      case "number":
        return (
          <NumberType
            value={asScalar(isEditing ? draft : value)}
            isEditing={isEditing}
            onChange={setDraft}
            onSave={() => void commit()}
            onCancel={cancel}
            precision={column.precision}
            unit={column.unit}
          />
        );
      case "image":
        return (
          <ImageType
            value={asString(isEditing ? draft : value)}
            isEditing={isEditing}
            onChange={setDraft}
            onSave={() => void commit()}
            onCancel={cancel}
          />
        );
      case "graph":
        return (
          <GraphType
            value={isEditing ? draft : value}
            isEditing={isEditing}
            onChange={setDraft}
            onSave={() => void commit()}
            onCancel={cancel}
          />
        );
      default:
        return (
          <TextType
            value={asScalar(isEditing ? draft : value)}
            isEditing={isEditing}
            onChange={setDraft}
            onSave={() => void commit()}
            onCancel={cancel}
          />
        );
    }
  })();

  if (column.type === "boolean") return field;

  return (
    <div
      onClick={(e) => {
        if (editable && !isEditing) {
          e.stopPropagation();
          setIsEditing(true);
        }
      }}
      className={cn(
        "-mx-1.5 min-w-0 rounded-md px-1.5 py-1 transition-colors",
        editable && !isEditing && "cursor-text hover:bg-accent",
      )}
      title={editable && !isEditing ? t.clickToEdit : undefined}
    >
      {field}
    </div>
  );
}

/**
 * `row` and `render` are part of the identity on purpose: an override reads the
 * WHOLE row and closes over caller state, so comparing only `value` would
 * freeze such cells when a sibling field — or the closure — changes.
 */
export const GridCell = React.memo(
  GridCellInner,
  (a, b) => a.value === b.value && a.column === b.column && a.row === b.row && a.render === b.render,
) as typeof GridCellInner;
