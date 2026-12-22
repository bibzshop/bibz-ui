"use client";
import * as React from "react";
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
  rowId: string;
  value: unknown;
  /** Caller-supplied renderer for this column; wins over the datatype renderer. */
  render?: ((row: T) => React.ReactNode) | undefined;
  onEdit?: ((id: string, field: string, value: unknown, row: T) => Promise<void>) | undefined;
}

const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

/** From one editable cell, the arrow keys reach the next one on the row or in the column. */
function focusNeighbour(from: HTMLElement, key: string): boolean {
  const cells = (el: Element | null | undefined) => [
    ...(el?.querySelectorAll<HTMLElement>("[data-slot=data-table-editable]") ?? []),
  ];
  const row = from.closest("tr");
  let next: HTMLElement | undefined;
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const all = cells(row);
    next = all[all.indexOf(from) + (key === "ArrowRight" ? 1 : -1)];
  } else {
    const other = key === "ArrowDown" ? row?.nextElementSibling : row?.previousElementSibling;
    next = cells(other).find((el) => el.dataset.column === from.dataset.column);
  }
  next?.focus();
  return !!next;
}

function GridCellInner<T>({ column, row, rowId, value, render, onEdit }: GridCellProps<T>) {
  const t = useDataTableLabels();
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [status, setStatus] = React.useState<"idle" | "saving" | "failed">("idle");
  const cellRef = React.useRef<HTMLDivElement>(null);
  // Enter saves and the field's blur saves again: one commit per edit.
  const committed = React.useRef(false);
  React.useEffect(() => setDraft(value), [value]);

  const editable = column.edit && !!onEdit;

  const open = () => {
    committed.current = false;
    setStatus("idle");
    setIsEditing(true);
  };
  // The keyboard goes on from the cell it edited, unless the reader moved elsewhere.
  const close = () => {
    setIsEditing(false);
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body) cellRef.current?.focus({ preventScroll: true });
    });
  };
  const commit = async (next: unknown = draft) => {
    if (committed.current && column.type !== "boolean") return;
    committed.current = true;
    close();
    if (next === value) return;
    setStatus("saving");
    try {
      await onEdit?.(rowId, column.id, next, row);
      setStatus("idle");
    } catch {
      setDraft(value); // the table rolls the row back
      setStatus("failed");
    }
  };
  const cancel = () => {
    committed.current = true;
    setDraft(value);
    close();
  };

  if (render) return <>{render(row)}</>;

  const field = (() => {
    switch (column.type) {
      case "boolean":
        return (
          <BooleanType
            value={value}
            label={column.label}
            disabled={!editable}
            busy={status === "saving"}
            onChange={(v) => void commit(v)}
          />
        );
      case "enum":
        return (
          <EnumType
            label={column.label}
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
            label={column.label}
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
            label={column.label}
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
            label={column.label}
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
            label={column.label}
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
            label={column.label}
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
  if (!editable || isEditing) return <div className="-mx-1.5 min-w-0 rounded-md px-1.5 py-1">{field}</div>;

  return (
    <div
      ref={cellRef}
      role="button"
      tabIndex={0}
      data-slot="data-table-editable"
      data-column={column.id}
      data-status={status}
      aria-busy={status === "saving" || undefined}
      title={status === "failed" ? t.saveFailed : t.clickToEdit}
      onClick={(e) => {
        e.stopPropagation();
        open();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "F2") open();
        else if (!ARROWS.includes(e.key) || !focusNeighbour(e.currentTarget, e.key)) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      className="-mx-1.5 min-w-0 cursor-text rounded-md px-1.5 py-1 outline-none transition-[background-color,box-shadow] duration-fast hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 data-[status=failed]:ring-1 data-[status=failed]:ring-destructive/60 data-[status=saving]:animate-pulse motion-reduced:animate-none"
    >
      {field}
      {status === "failed" && (
        <span role="alert" className="sr-only">
          {t.saveFailed}
        </span>
      )}
    </div>
  );
}

/**
 * `row` and `render` are part of the identity on purpose: an override reads the
 * WHOLE row and closes over caller state, so comparing only `value` would
 * freeze such cells when a sibling field — or the closure — changes.
 */
export const GridCell = React.memo(GridCellInner) as typeof GridCellInner;
