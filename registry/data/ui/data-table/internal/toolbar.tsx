import * as React from "react";
import { Palette, Search, SlidersHorizontal } from "@/registry/core/lib/icons";
import type { Table } from "@tanstack/react-table";
import { Input } from "@/registry/base/ui/input";
import { Button } from "@/registry/base/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { gridColorDot } from "./color";
import type { InternalColumn } from "../grid-config";
import { useDataTableLabels } from "../labels";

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
  const [local, setLocal] = React.useState(value);
  React.useEffect(() => setLocal(value), [value]);
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (local !== value) onChange(local);
    }, 250);
    return () => clearTimeout(t);
  }, [local, value, onChange]);
  return (
    <div className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
      <Input value={local} onChange={(e) => setLocal(e.target.value)} placeholder={placeholder} className="h-8 pl-8" />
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
  children?: React.ReactNode;
}) {
  // TanStack's `table` is one stable object whose getters read live state: the
  // React Compiler would freeze them on it (« Page 0 of 0 », a dead Next).
  "use no memo";
  const t = useDataTableLabels();
  const filterCols = columns.filter((c) => c.filter);
  const enumCols = columns.filter((c) => c.type === "enum");
  const activeColorCol = columns.find((c) => c.id === colorColumn);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {searchable && <SearchBox value={globalFilter} onChange={setGlobalFilter} placeholder={searchPlaceholder} />}
        {filterCols.map((col) => (
          <Select
            key={col.id}
            value={(table.getColumn(col.id)?.getFilterValue() as string) || "__all__"}
            onValueChange={(v) => table.getColumn(col.id)?.setFilterValue(v === "__all__" ? undefined : v)}
          >
            <SelectTrigger size="sm" className="w-40 text-xs">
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
        ))}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {setColorColumn && enumCols.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Palette className="text-muted-foreground" />
                {colorColumn ? t.colorBy(activeColorCol?.label ?? colorColumn) : t.colorRows}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>{t.colorRowsBy}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={colorColumn || "__auto__"}
                onValueChange={(v) => setColorColumn(v === "__auto__" ? "" : v)}
              >
                <DropdownMenuRadioItem value="__auto__">
                  <span>{t.colorAuto}</span>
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
        {enableColumnVisibility && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <SlidersHorizontal className="text-muted-foreground" /> {t.columns}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t.toggleColumns}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {table
                .getAllColumns()
                .filter((c) => c.getCanHide())
                .map((c) => {
                  const def = columns.find((x) => x.id === c.id);
                  return (
                    <DropdownMenuCheckboxItem
                      key={c.id}
                      checked={c.getIsVisible()}
                      onCheckedChange={(v) => c.toggleVisibility(!!v)}
                    >
                      {def?.label ?? c.id}
                    </DropdownMenuCheckboxItem>
                  );
                })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
