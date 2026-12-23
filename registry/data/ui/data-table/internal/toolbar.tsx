import type { Table } from "@tanstack/react-table";
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Palette, Search, X } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { DataTableFacetFilter, DataTableRangeFilter, DataTableTextFilter } from "../filters";
import type { InternalColumn } from "../grid-config";
import { useDataTableLabels } from "../labels";
import { DataTableColumnPicker } from "../view-options";
import { gridColorDot } from "./color";

/** Debounced global search input. */
function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const t = useDataTableLabels();
  const [local, setLocal] = React.useState(value);
  React.useEffect(() => setLocal(value), [value]);
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (local !== value) onChange(local);
    }, 150);
    return () => clearTimeout(t);
  }, [local, value, onChange]);
  return (
    <div className="relative order-1 min-w-0 flex-[1_1_60%] @lg:order-none @lg:max-w-64 @lg:min-w-36 @lg:flex-1">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle-foreground"
      />
      <Input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onChange(local);
          else if (e.key === "Escape" && local) {
            e.stopPropagation();
            setLocal("");
            onChange("");
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn("h-8 pl-8", local && "pr-8")}
      />
      {local && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
          onClick={() => {
            setLocal("");
            onChange("");
          }}
          aria-label={t.clearSearch}
        >
          <X />
        </Button>
      )}
    </div>
  );
}

export function GridToolbar<T>({
  table,
  columns,
  searchable,
  searchPlaceholder,
  globalFilter,
  setGlobalFilter,
  enableColumnVisibility,
  colorColumn,
  setColorColumn,
  ownColor = false,
  start,
  end,
  children,
}: {
  table: Table<T>;
  columns: InternalColumn[];
  searchable: boolean;
  searchPlaceholder: string;
  globalFilter: string;
  setGlobalFilter: (v: string) => void;
  enableColumnVisibility: boolean;
  colorColumn?: string;
  setColorColumn?: (col: string) => void;
  /** The profile tints its rows itself: "no pick" is that rule, not "no colour". */
  ownColor?: boolean;
  /** Before the search (the saved views). */
  start?: React.ReactNode;
  /** After the caller's actions (the density switch). */
  end?: React.ReactNode;
  children?: React.ReactNode;
}) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const t = useDataTableLabels();
  const filterCols = columns.filter((c) => c.filter);
  const enumCols = columns.filter((c) => c.type === "enum");
  const activeColorCol = columns.find((c) => c.id === colorColumn);

  const tinted = !!setColorColumn && enumCols.length > 0;
  if (!searchable && !filterCols.length && !tinted && !enableColumnVisibility && !start && !end && !children)
    return null;

  return (
    // Under 32rem the two sides dissolve: search and tools on a first line, filters and actions on the next.
    <div data-slot="data-table-toolbar" className="flex flex-wrap items-center gap-2 @lg:items-start">
      <div
        className={cn(
          "contents",
          (!!start || searchable || filterCols.length > 0) &&
            "@lg:flex @lg:min-w-80 @lg:flex-1 @lg:flex-wrap @lg:items-center @lg:gap-2",
        )}
      >
        {start ? <div className="order-3 flex min-w-0 @lg:contents">{start}</div> : null}
        {searchable && <SearchBox value={globalFilter} onChange={setGlobalFilter} placeholder={searchPlaceholder} />}
        <div className="order-3 flex flex-wrap items-center gap-2 empty:hidden @lg:contents">
          {filterCols.map((col) =>
            col.filter === "multi" ? (
              <DataTableFacetFilter
                key={col.id}
                column={table.getColumn(col.id)}
                title={col.label}
                options={col.options}
              />
            ) : col.filter === "range" ? (
              <DataTableRangeFilter
                key={col.id}
                column={table.getColumn(col.id)}
                title={col.label}
                kind={col.type === "date" ? "date" : "number"}
                unit={col.unit}
              />
            ) : col.filter === "text" ? (
              <DataTableTextFilter key={col.id} column={table.getColumn(col.id)} title={col.label} />
            ) : (
              <Select
                key={col.id}
                value={(table.getColumn(col.id)?.getFilterValue() as string) || "__all__"}
                onValueChange={(v) => table.getColumn(col.id)?.setFilterValue(v === "__all__" ? undefined : v)}
              >
                <SelectTrigger size="sm" aria-label={col.label} className="@lg:min-w-28">
                  <SelectValue placeholder={col.label} />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="__all__">{col.label}</SelectItem>
                  {col.options?.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      <span className="flex items-center gap-2">
                        {o.color && <span className={`size-1.5 rounded-full ${gridColorDot(o.color)}`} />}
                        {o.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ),
          )}
        </div>
      </div>
      <div className="contents @lg:ml-auto @lg:flex @lg:shrink-0 @lg:items-center @lg:gap-2">
        <div className="order-4 ml-auto flex items-center gap-2 empty:hidden @lg:contents">{children}</div>
        <div className="order-2 ml-auto flex items-center gap-2 empty:hidden @lg:contents">
          {tinted && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Palette className="text-muted-foreground" />
                  {/* Under 32rem the icon speaks; the name stays for whoever cannot see it. */}
                  <span className="sr-only @lg:not-sr-only">
                    {colorColumn ? t.colorBy(activeColorCol?.label ?? colorColumn) : t.colorRows}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>{t.colorRowsBy}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup
                  value={colorColumn || "__auto__"}
                  onValueChange={(v) => setColorColumn?.(v === "__auto__" ? "" : v)}
                >
                  <DropdownMenuRadioItem value="__auto__">
                    <span>{ownColor ? t.colorAuto : t.colorNone}</span>
                  </DropdownMenuRadioItem>
                  {enumCols.map((c) => (
                    <DropdownMenuRadioItem key={c.id} value={c.id}>
                      <span>{c.label}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {end}
          {enableColumnVisibility && (
            <DataTableColumnPicker table={table} labelOf={(id) => columns.find((c) => c.id === id)?.label ?? id} />
          )}
        </div>
      </div>
    </div>
  );
}
