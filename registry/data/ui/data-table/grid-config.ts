import type * as React from "react";
import type { GridColor, GridColumn, GridDataType, GridEnumOption, GridFilterKind, GridProfile } from "./types";

/**
 * A profile column flattened for rendering. Deliberately free of React nodes:
 * this shape is memoized on the profile ALONE, so per-render overrides can
 * never invalidate it (and through it, the whole TanStack column set).
 */
export interface InternalColumn {
  id: string;
  label: string;
  type: GridDataType;
  sort: boolean;
  filter: GridFilterKind;
  search: boolean;
  edit: boolean;
  hidden: boolean;
  hideable: boolean;
  locked: boolean;
  width?: number | undefined;
  align?: "left" | "center" | "right" | undefined;
  options?: readonly GridEnumOption[] | undefined;
  format?: string | ((date: Date) => string) | undefined;
  precision?: number | undefined;
  unit?: string | undefined;
}

/** Presentation that cannot live in a shared profile — React nodes, applied at render. */
export interface GridOverrides<T> {
  cell?: Record<string, (row: T) => React.ReactNode>;
  rowDetail?: (row: T) => React.ReactNode;
  rowActions?: (row: T) => React.ReactNode;
}

export interface InternalGridConfig<T> {
  columns: InternalColumn[];
  density: "compact" | "comfortable";
  pageSize: number;
  defaultSort: { id: string; desc: boolean } | null;
  rowColor: ((row: T) => GridColor | null) | null;
}

const isEnum = (c: GridColumn): c is Extract<GridColumn, { type: "enum" }> => c.type === "enum";
const isDate = (c: GridColumn): c is Extract<GridColumn, { type: "date" }> => c.type === "date";
const isNumber = (c: GridColumn): c is Extract<GridColumn, { type: "number" }> => c.type === "number";

const toStr = (v: unknown): string => {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "bigint") return String(v);
  return "";
};

function createDefaultRowColor<T>(columns: InternalColumn[]): (row: T) => GridColor | null {
  const enumCols = columns.filter((c) => c.type === "enum" && c.options && c.options.length > 0);

  return (row: T): GridColor | null => {
    if (!row || typeof row !== "object") return null;
    const r = row as Record<string, unknown>;

    // 1. Direct boolean flags for disabled state
    if (r.enabled === false || r.active === false || r.isDisabled === true) {
      return "red";
    }

    // 2. Check enum columns for semantic option colors or status words
    for (const col of enumCols) {
      const val = r[col.id];
      if (val != null) {
        const strVal = toStr(val);
        const opt = col.options?.find((o) => o.value === strVal);
        if (opt?.color && opt.color !== "grey") {
          return opt.color;
        }

        const lower = strVal.toLowerCase();
        // High priority error/disabled words
        if (lower === "disabled" || lower === "error" || lower === "banned" || lower === "failed") {
          return "red";
        }
        if (lower === "unverified" || lower === "warning" || lower === "pending" || lower === "stale") {
          return "amber";
        }
      }
    }

    // 3. Fallback check for unmapped status/state string fields
    const statusVal = r.status ?? r.state;
    if (typeof statusVal === "string") {
      const lower = statusVal.toLowerCase();
      if (lower === "disabled" || lower === "error" || lower === "banned" || lower === "failed") {
        return "red";
      }
      if (lower === "unverified" || lower === "warning" || lower === "pending" || lower === "stale") {
        return "amber";
      }
    }

    return null;
  };
}

const PALETTE: GridColor[] = ["blue", "violet", "amber", "green", "sky", "red", "grey"];

const hashString = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

export function evaluateRowColor<T>(row: T, colorColumn: string, config: InternalGridConfig<T>): GridColor | null {
  if (!colorColumn) {
    return config.rowColor ? config.rowColor(row) : null;
  }

  const col = config.columns.find((c) => c.id === colorColumn);
  if (!col || !row || typeof row !== "object") return null;

  const val = (row as Record<string, unknown>)[colorColumn];
  if (val == null) return null;

  const strVal = toStr(val);
  const lower = strVal.toLowerCase();

  if (col.type === "enum" && col.options && col.options.length > 0) {
    const optIdx = col.options.findIndex((o) => o.value === strVal);
    const opt = optIdx >= 0 ? col.options[optIdx] : undefined;

    // 1. Explicit color if present
    if (opt?.color) return opt.color;

    // 2. Priority semantic fallback
    if (lower === "disabled" || lower === "error" || lower === "banned" || lower === "failed") {
      return "red";
    }
    if (lower === "unverified" || lower === "warning" || lower === "pending" || lower === "stale") {
      return "amber";
    }
    if (lower === "active" || lower === "ok" || lower === "enabled") {
      return "green";
    }

    // 3. Auto-generated color for options without explicit color
    const idx = optIdx >= 0 ? optIdx : hashString(strVal);
    return PALETTE[idx % PALETTE.length] ?? "blue";
  }

  if (typeof val === "boolean") {
    return val ? "green" : "red";
  }

  if (lower === "disabled" || lower === "error" || lower === "banned" || lower === "failed") {
    return "red";
  }
  if (lower === "unverified" || lower === "warning" || lower === "pending" || lower === "stale") {
    return "amber";
  }
  if (lower === "active" || lower === "ok" || lower === "enabled") {
    return "green";
  }

  return null;
}

export function gridConfig<T>(profile: GridProfile<T>): InternalGridConfig<T> {
  const columns: InternalColumn[] = Object.entries(profile.columns).map(([id, c]) => ({
    id,
    label: c.label,
    type: c.type,
    sort: c.sort ?? false,
    filter: c.filter ?? false,
    search: c.search ?? false,
    edit: c.edit ?? false,
    hidden: c.hidden ?? false,
    hideable: c.hideable ?? true,
    locked: c.locked ?? false,
    width: c.width,
    // Figures line up on their last digit unless the profile says otherwise.
    align: c.align ?? (c.type === "number" ? "right" : undefined),
    options: isEnum(c) ? c.options : undefined,
    format: isDate(c) ? c.format : undefined,
    precision: isNumber(c) ? c.precision : undefined,
    unit: isNumber(c) ? c.unit : undefined,
  }));

  return {
    columns,
    density: profile.density ?? "compact",
    pageSize: profile.pageSize ?? 10,
    defaultSort: profile.defaultSort ?? null,
    rowColor: profile.rowColor ?? createDefaultRowColor(columns),
  };
}
