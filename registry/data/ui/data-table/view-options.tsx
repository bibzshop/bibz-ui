"use client";
/**
 * The data table's view parts: a column picker (show, hide, reorder with
 * buttons, reset), a density switch and a saved-views menu. Each works on any
 * TanStack table; `DataTable` shows them with `enableColumnVisibility`,
 * `enableDensity` and `views` / `defaultViews`.
 *
 *   <DataTableColumnPicker table={table} labelOf={(id) => LABELS[id]} />
 *   <DataTableDensity value={density} onValueChange={setDensity} />
 *   <DataTableViews views={views} activeId={id} onSelect={…} onSave={…} onDelete={…} />
 */
import type { Table } from "@tanstack/react-table";
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Bookmark, Check, ChevronDown, ChevronUp, Rows2, Rows3, SlidersHorizontal, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { useDataTableLabels } from "./labels";
import type { DataTableView, GridDensity } from "./types";

/* ── column picker ─────────────────────────────────────────────────────── */

export interface DataTableColumnPickerProps<T> {
  table: Table<T>;
  /** A column's name; default its header string or id. */
  labelOf?: (id: string) => string;
  /** Offer the move buttons. Default true. */
  reorderable?: boolean;
  className?: string;
}

export function DataTableColumnPicker<T>({
  table,
  labelOf,
  reorderable = true,
  className,
}: DataTableColumnPickerProps<T>) {
  "use no memo";
  const t = useDataTableLabels();
  const columns = table.getAllLeafColumns();
  const ids = columns.map((c) => c.id);
  const name = (id: string) => {
    const header = table.getColumn(id)?.columnDef.header;
    return labelOf?.(id) ?? (typeof header === "string" ? header : id);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length) return;
    const next = [...ids];
    const [id] = next.splice(from, 1);
    next.splice(to, 0, id!);
    table.setColumnOrder(next);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={className} data-slot="data-table-column-picker-trigger">
          <SlidersHorizontal className="text-muted-foreground" />
          <span className="sr-only @lg:not-sr-only">{t.columns}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-1.5" data-slot="data-table-column-picker">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{t.toggleColumns}</div>
        <ul className="flex flex-col">
          {columns.map((c, i) => {
            const label = name(c.id);
            return (
              <li
                key={c.id}
                data-slot="data-table-column-picker-item"
                className="flex items-center gap-2 rounded-sm px-2 py-1 hover:bg-accent/60"
              >
                <Checkbox
                  id={`col-${c.id}`}
                  checked={c.getIsVisible()}
                  disabled={!c.getCanHide()}
                  onCheckedChange={(v) => c.toggleVisibility(!!v)}
                  aria-label={t.showColumn(label)}
                />
                <label htmlFor={`col-${c.id}`} className="flex-1 truncate text-sm">
                  {label}
                </label>
                {reorderable && (
                  <span className="flex">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                      aria-label={t.moveUp(label)}
                    >
                      <ChevronUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={i === columns.length - 1}
                      onClick={() => move(i, i + 1)}
                      aria-label={t.moveDown(label)}
                    >
                      <ChevronDown />
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-1 border-t border-line pt-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => {
              table.resetColumnOrder(true);
              table.resetColumnVisibility();
            }}
          >
            {t.reset}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ── density ───────────────────────────────────────────────────────────── */

export function DataTableDensity({
  value,
  onValueChange,
  className,
}: {
  value: GridDensity;
  onValueChange: (density: GridDensity) => void;
  className?: string;
}) {
  const t = useDataTableLabels();
  const Icon = value === "compact" ? Rows3 : Rows2;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={`${t.density}: ${t.densities[value]}`}
          data-slot="data-table-density"
          className={className}
        >
          <Icon className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>{t.density}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onValueChange(v as GridDensity)}>
          {(["compact", "comfortable"] as const).map((d) => (
            <DropdownMenuRadioItem key={d} value={d}>
              {t.densities[d]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── saved views ───────────────────────────────────────────────────────── */

export interface DataTableViewsProps {
  views: readonly DataTableView[];
  /** The applied view; `null` = all rows, nothing saved applied. */
  activeId: string | null;
  /** The state moved away from the active view since it was applied. */
  modified?: boolean;
  onSelect: (id: string | null) => void;
  /** Save the current state under a new name. */
  onSave?: (name: string) => void;
  /** Overwrite the active view with the current state. */
  onUpdate?: (id: string) => void;
  onDelete?: (id: string) => void;
  /** Material effect modifier for the saved-views pill trigger. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function DataTableViews({
  views,
  activeId,
  modified = false,
  onSelect,
  onSave,
  onUpdate,
  onDelete,
  effect = "inherit",
  className,
}: DataTableViewsProps) {
  const t = useDataTableLabels();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const active = views.find((v) => v.id === activeId);
  const save = () => {
    const n = name.trim();
    if (!n || !onSave) return;
    onSave(n);
    setName("");
    setOpen(false);
  };
  const row = (id: string | null, label: string) => {
    const on = id === activeId;
    return (
      <li key={id ?? "__all__"} className="group/view flex items-center gap-1">
        <button
          type="button"
          aria-pressed={on}
          data-slot="data-table-view"
          onClick={() => {
            onSelect(id);
            setOpen(false);
          }}
          className={cn(
            "flex h-8 flex-1 items-center gap-2 truncate rounded-sm px-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50",
            on && "font-medium",
          )}
        >
          <Check className={cn("size-3.5 shrink-0", !on && "invisible")} />
          <span className="truncate">{label}</span>
        </button>
        {id && onDelete && (
          <Button
            variant="ghost"
            size="icon-xs"
            className="opacity-0 group-hover/view:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            onClick={() => onDelete(id)}
            aria-label={t.deleteView(label)}
          >
            <X />
          </Button>
        )}
      </li>
    );
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          data-slot="data-table-views-trigger"
          {...effectProps(effect)}
          className={cn("max-w-56", effectClass(effect), className)}
        >
          <Bookmark className="text-muted-foreground" />
          <span className="truncate">{active?.name ?? t.allRows}</span>
          {modified && (
            <span
              aria-label={t.modified}
              title={t.modified}
              className="size-1.5 shrink-0 rounded-full bg-primary"
              role="img"
            />
          )}
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-1.5" data-slot="data-table-views">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{t.views}</div>
        <ul className="flex flex-col">
          {row(null, t.allRows)}
          {views.map((v) => row(v.id, v.name))}
        </ul>
        {(onSave || (onUpdate && active && modified)) && (
          <div className="mt-1 flex flex-col gap-1.5 border-t border-line p-1 pt-2">
            {onUpdate && active && modified && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onUpdate(active.id);
                  setOpen(false);
                }}
              >
                {t.updateView(active.name)}
              </Button>
            )}
            {onSave && (
              <form
                className="flex gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.viewName}
                  aria-label={t.viewName}
                  className="h-8"
                />
                <Button type="submit" size="sm" disabled={!name.trim()}>
                  {t.saveView}
                </Button>
              </form>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
