"use client";
/**
 * The data table's filter parts, usable on any TanStack table: a faceted
 * multi-select with counts, a number or date range, a "contains" text filter,
 * and the chips of what is active with "Clear all". `DataTable` places them
 * from the profile (`filter: "multi" | "range" | "text"`); compose them
 * yourself around a table of your own.
 *
 *   <DataTableFacetFilter column={table.getColumn("status")} title="Status" options={STATUS} />
 *   <DataTableFilterChips table={table} columns={[{ id: "status", label: "Status", options: STATUS }]} />
 *
 * Value shapes in the column state: string[] (multi), [min, max] (range, null
 * for an open side, dates as "YYYY-MM-DD"), string (text, one-value select).
 */
import type { Column, Table } from "@tanstack/react-table";
import type * as React from "react";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { CirclePlus, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { gridColorDot } from "./internal/color";
import { useDataTableLabels, useDataTableLocale } from "./labels";
import type { GridColor, GridFilterKind } from "./types";

export interface FacetOption {
  value: string;
  label: string;
  color?: GridColor | undefined;
}

/** What the chips need to know about a filterable column. */
export interface FilterColumnInfo {
  id: string;
  label: string;
  type?: string | undefined;
  filter?: GridFilterKind | undefined;
  options?: readonly FacetOption[] | undefined;
  unit?: string | undefined;
}

type Range = readonly [number | string | null, number | string | null];

const isSet = (v: unknown) => v != null && v !== "";

/* ── trigger ───────────────────────────────────────────────────────────── */

/** The dashed "+ Status" button; once set it shows what is picked. */
function FilterTrigger({
  title,
  summary,
  active,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { title: string; summary?: React.ReactNode; active: boolean }) {
  return (
    <Button
      variant="outline"
      size="sm"
      data-slot="data-table-filter-trigger"
      data-active={active || undefined}
      className={cn("h-8 border-dashed", active && "border-solid bg-accent/50", className)}
      {...props}
    >
      <CirclePlus className="text-muted-foreground" />
      {title}
      {summary != null && (
        <>
          <span aria-hidden className="mx-0.5 h-4 w-px bg-line" />
          <span className="max-w-40 truncate font-normal text-muted-foreground">{summary}</span>
        </>
      )}
    </Button>
  );
}

/* ── faceted multi-select ──────────────────────────────────────────────── */

export interface DataTableFacetFilterProps<T> {
  column: Column<T, unknown> | undefined;
  title: string;
  /** Default: the values found in the rows (the facets). */
  options?: readonly FacetOption[] | undefined;
  /** Counts beside each option, from the rows. Default true (shown when the table has facets). */
  showCounts?: boolean;
  className?: string;
}

export function DataTableFacetFilter<T>({
  column,
  title,
  options,
  showCounts = true,
  className,
}: DataTableFacetFilterProps<T>) {
  "use no memo";
  const t = useDataTableLabels();
  if (!column) return null;
  const facets = column.getFacetedUniqueValues();
  const picked = new Set((column.getFilterValue() as string[] | undefined) ?? []);
  const list: readonly FacetOption[] =
    options ??
    [...facets.keys()]
      .filter((k) => isSet(k))
      .map((k) => ({ value: String(k), label: String(k) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  const toggle = (value: string, on: boolean) => {
    const next = new Set(picked);
    if (on) next.add(value);
    else next.delete(value);
    column.setFilterValue(next.size ? [...next] : undefined);
  };
  const labelOf = (v: string) => list.find((o) => o.value === v)?.label ?? v;
  const summary =
    picked.size === 0 ? undefined : picked.size <= 2 ? [...picked].map(labelOf).join(", ") : t.selected(picked.size);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <FilterTrigger title={title} summary={summary} active={picked.size > 0} className={className} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56" data-slot="data-table-facet-filter">
        <DropdownMenuLabel className="text-xs text-muted-foreground">{title}</DropdownMenuLabel>
        {list.length === 0 && <div className="px-2 py-1.5 text-sm text-muted-foreground">{t.noOptions}</div>}
        {list.map((o) => {
          const count = facets.get(o.value);
          return (
            <DropdownMenuCheckboxItem
              key={o.value}
              checked={picked.has(o.value)}
              onCheckedChange={(on) => toggle(o.value, !!on)}
              onSelect={(e) => e.preventDefault()}
            >
              {o.color && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", gridColorDot(o.color))} />}
              <span className="flex-1 truncate">{o.label}</span>
              {showCounts && facets.size > 0 && (
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">{count ?? 0}</span>
              )}
            </DropdownMenuCheckboxItem>
          );
        })}
        {picked.size > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="justify-center text-xs" onSelect={() => column.setFilterValue(undefined)}>
              {t.clearFilter(title)}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── range (number or date) ────────────────────────────────────────────── */

export interface DataTableRangeFilterProps<T> {
  column: Column<T, unknown> | undefined;
  title: string;
  kind?: "number" | "date";
  unit?: string | undefined;
  className?: string;
}

const fmtDay = (iso: string, locale?: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(locale, { month: "short", day: "numeric" });
};

/** "10 – 50", "≥ 10", "≤ 50" (dates as "Dec 1"). */
export function formatRange(
  [lo, hi]: Range,
  kind: "number" | "date" = "number",
  unit?: string,
  locale?: string,
): string {
  const f = (v: number | string) =>
    kind === "date"
      ? fmtDay(String(v), locale)
      : `${Number(v).toLocaleString(locale)}${unit ? (unit === "%" ? unit : ` ${unit}`) : ""}`;
  if (isSet(lo) && isSet(hi)) return `${f(lo!)} – ${f(hi!)}`;
  if (isSet(lo)) return `≥ ${f(lo!)}`;
  if (isSet(hi)) return `≤ ${f(hi!)}`;
  return "";
}

export function DataTableRangeFilter<T>({
  column,
  title,
  kind = "number",
  unit,
  className,
}: DataTableRangeFilterProps<T>) {
  "use no memo";
  const t = useDataTableLabels();
  const locale = useDataTableLocale();
  if (!column) return null;
  const value = (column.getFilterValue() as Range | undefined) ?? [null, null];
  const active = isSet(value[0]) || isSet(value[1]);
  const [lo, hi] = kind === "number" ? (column.getFacetedMinMaxValues() ?? [undefined, undefined]) : [];
  const set = (i: 0 | 1, raw: string) => {
    const next: [number | string | null, number | string | null] = [value[0], value[1]];
    next[i] = raw === "" ? null : kind === "number" ? Number(raw) : raw;
    column.setFilterValue(isSet(next[0]) || isSet(next[1]) ? next : undefined);
  };
  const id = `range-${column.id}`;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <FilterTrigger
          title={title}
          summary={active ? formatRange(value, kind, unit, locale) : undefined}
          active={active}
          className={className}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3" data-slot="data-table-range-filter">
        <div className="grid grid-cols-2 gap-2">
          {([0, 1] as const).map((i) => (
            <label key={i} htmlFor={`${id}-${i}`} className="flex flex-col gap-1 text-xs text-muted-foreground">
              {kind === "date" ? (i === 0 ? t.from : t.to) : i === 0 ? t.min : t.max}
              <Input
                id={`${id}-${i}`}
                type={kind === "date" ? "date" : "number"}
                inputMode={kind === "number" ? "decimal" : undefined}
                value={value[i] == null ? "" : String(value[i])}
                placeholder={kind === "number" ? String((i === 0 ? lo : hi) ?? "") : undefined}
                onChange={(e) => set(i, e.target.value)}
                className="h-8 text-sm tabular-nums"
              />
            </label>
          ))}
        </div>
        {active && (
          <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => column.setFilterValue(undefined)}>
            {t.reset}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

/* ── text ──────────────────────────────────────────────────────────────── */

export function DataTableTextFilter<T>({
  column,
  title,
  className,
}: {
  column: Column<T, unknown> | undefined;
  title: string;
  className?: string;
}) {
  "use no memo";
  const t = useDataTableLabels();
  if (!column) return null;
  const value = (column.getFilterValue() as string | undefined) ?? "";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <FilterTrigger
          title={title}
          summary={value ? `"${value}"` : undefined}
          active={!!value}
          className={className}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-2" data-slot="data-table-text-filter">
        <Input
          autoFocus
          aria-label={title}
          value={value}
          placeholder={t.contains}
          onChange={(e) => column.setFilterValue(e.target.value || undefined)}
          className="h-8"
        />
      </PopoverContent>
    </Popover>
  );
}

/* ── chips ─────────────────────────────────────────────────────────────── */

/** The readable value of one active filter. */
export function describeFilter(
  col: FilterColumnInfo | undefined,
  value: unknown,
  t = { contains: "contains" },
  locale?: string,
): string {
  const label = (v: unknown) => col?.options?.find((o) => o.value === String(v))?.label ?? String(v);
  if (col?.filter === "range" && Array.isArray(value)) {
    return formatRange(value as unknown as Range, col.type === "date" ? "date" : "number", col.unit, locale);
  }
  if (Array.isArray(value)) return value.map(label).join(", ");
  if (col?.filter === "text") return `${t.contains} "${String(value)}"`;
  return label(value);
}

export interface DataTableFilterChipsProps<T> extends React.ComponentProps<"div"> {
  table: Table<T>;
  columns: readonly FilterColumnInfo[];
  /** The global search, shown as a chip when set. */
  search?: string;
  onClearSearch?: () => void;
}

export function DataTableFilterChips<T>({
  table,
  columns,
  search,
  onClearSearch,
  className,
  ...props
}: DataTableFilterChipsProps<T>) {
  "use no memo";
  const t = useDataTableLabels();
  const locale = useDataTableLocale();
  const filters = table.getState().columnFilters.filter((f) => isSet(f.value));
  if (filters.length === 0 && !search) return null;
  const chip = (key: string, name: string, text: string, onClear: () => void, color?: GridColor) => (
    <span
      key={key}
      data-slot="data-table-filter-chip"
      className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-pill border border-line surface-raised bg-surface-raised pr-1 pl-2.5 text-xs animate-enter motion-reduced:animate-none"
    >
      {color && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", gridColorDot(color))} />}
      <span className="shrink-0 text-muted-foreground">{name}:</span>
      <span className="truncate font-medium">{text}</span>
      <Button
        variant="ghost"
        size="icon"
        className="relative size-5 shrink-0 rounded-full text-muted-foreground after:absolute after:-inset-1 after:content-['']"
        onClick={onClear}
        aria-label={t.clearFilter(name)}
      >
        <X className="size-3" />
      </Button>
    </span>
  );
  return (
    <div
      data-slot="data-table-filter-chips"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      {...props}
    >
      {search && onClearSearch && chip("__search__", t.searchChip, `"${search}"`, onClearSearch)}
      {filters.map((f) => {
        const col = columns.find((c) => c.id === f.id);
        const single = typeof f.value === "string" ? col?.options?.find((o) => o.value === f.value) : undefined;
        return chip(
          f.id,
          col?.label ?? f.id,
          describeFilter(col, f.value, { contains: t.contains.replace("…", "").toLowerCase() }, locale),
          () => table.getColumn(f.id)?.setFilterValue(undefined),
          single?.color,
        );
      })}
      {filters.length + (search ? 1 : 0) > 1 ? (
        <Button
          variant="ghost"
          size="sm"
          data-slot="data-table-filter-clear-all"
          className="h-7 px-2 text-xs text-muted-foreground"
          onClick={() => {
            table.resetColumnFilters();
            onClearSearch?.();
          }}
        >
          {t.clearAll}
        </Button>
      ) : null}
    </div>
  );
}
