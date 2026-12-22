"use client";

/**
 * DataView — Notion-style multi-view data orchestrator.
 *
 * Aggregates any combination of views (`DataTable`, `Kanban`, `Gantt`,
 * `BigCalendar`, `ConstellationGrid`, `MediaGrid`, `AccordionGallery`,
 * `FlexCarousel`, or custom renderers) behind one shared tab switcher,
 * search bar, faceted filters with chips, sorting, selection + bulk bar,
 * view-aware pagination, and detail sheet.
 *
 * Props: `data`, `getRowId`, `views`, `view`, `defaultView`, `onViewChange`,
 * `searchable`, `searchBy`, `facets`, `sorts`, `pageSize`, `pageSizeOptions`,
 * `selectable`, `bulkActions`, `actions`, `renderDetail`, `title`, `description`.
 */
import { motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/registry/base/ui/sheet";
import { ArrowUpDown, Check, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface DataViewFacetOption {
  readonly value: string;
  readonly label: string;
}

export interface DataViewFacet<T> {
  readonly id: string;
  readonly label: string;
  /** Extract one or more facet values from an item. */
  readonly getValue: (item: T) => string | readonly string[] | null | undefined;
  /** Optional explicit options; if omitted, derived from `data`. */
  readonly options?: readonly DataViewFacetOption[];
}

export interface DataViewSort<T> {
  readonly id: string;
  readonly label: string;
  readonly compare: (a: T, b: T) => number;
}

export interface DataViewRenderContext<T> {
  /** Filtered + sorted items (all pages). */
  readonly items: readonly T[];
  /** Current page slice (equals `items` when the view uses `kind: "stream"`). */
  readonly pageItems: readonly T[];
  /** Original unfiltered dataset (useful for `filterMode="dim"` spatial views). */
  readonly allItems: readonly T[];
  /** Set of ids matching active search + facets. */
  readonly matchedIds: ReadonlySet<string>;
  readonly selectedIds: ReadonlySet<string>;
  readonly toggleSelect: (id: string) => void;
  readonly clearSelection: () => void;
  readonly openDetail: (item: T) => void;
  readonly activeItem: T | null;
  readonly search: string;
  readonly filters: Readonly<Record<string, readonly string[]>>;
  readonly sortId: string | null;
  /** Material effect passed to the parent `<DataViews>`. */
  readonly effect: EffectProp;
}

export interface DataViewDefinition<T> {
  readonly id: string;
  readonly label: string;
  readonly icon?: React.ReactNode;
  /**
   * `"paged"` slices `pageItems` and renders the pagination footer (Bento,
   * Masonry, Cards, List, Accordion). `"stream"` passes the full filtered set
   * (Constellation, Sphere, FlexCarousel, Kanban, Gantt, Calendar, DataTable).
   * Default `"paged"`.
   */
  readonly kind?: "paged" | "stream";
  readonly render: (ctx: DataViewRenderContext<T>) => React.ReactNode;
}

export type DataViewVariant = "default" | "card" | "minimal";

export interface DataViewProps<T> extends Omit<React.ComponentPropsWithoutRef<"section">, "title"> {
  data: readonly T[];
  getRowId: (item: T) => string;
  views: readonly DataViewDefinition<T>[];
  /** Controlled active view id. */
  view?: string;
  /** Uncontrolled initial view id (defaults to `views[0].id`). */
  defaultView?: string;
  onViewChange?: (viewId: string) => void;
  /** Optional collection header title & subtitle. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Enable global search box. Default `true`. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Extract searchable text from an item. Defaults to JSON stringification of primitive fields. */
  searchBy?: (item: T) => string;
  /** Faceted multi-select filters. */
  facets?: readonly DataViewFacet<T>[];
  /** Available sort orders. */
  sorts?: readonly DataViewSort<T>[];
  defaultSortId?: string | null;
  /** Initial page size for `"paged"` views. Default `8`. */
  pageSize?: number;
  pageSizeOptions?: readonly number[];
  /** Enable multi-item selection & bulk bar. Default `false`. */
  selectable?: boolean;
  /** Bulk action buttons shown when one or more items are selected. */
  bulkActions?: (selectedItems: readonly T[], clear: () => void) => React.ReactNode;
  /** Extra right-aligned toolbar actions (e.g. "New item", "Random"). */
  actions?: React.ReactNode;
  /** Detail drawer content when `openDetail(item)` is triggered from any view. */
  renderDetail?: (item: T, close: () => void) => React.ReactNode;
  /** Optional title extractor for the detail sheet header. */
  getDetailTitle?: (item: T) => string;
  /** Surface framing treatment. Default `"default"`. */
  variant?: DataViewVariant;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

const DEFAULT_PAGE_SIZES = [6, 8, 12, 24] as const;

function defaultSearchText(item: unknown): string {
  if (item == null || typeof item !== "object") return String(item ?? "");
  return Object.values(item as Record<string, unknown>)
    .filter((v) => typeof v === "string" || typeof v === "number")
    .join(" ");
}

function facetValuesOf<T>(facet: DataViewFacet<T>, item: T): string[] {
  const raw = facet.getValue(item);
  if (raw == null || raw === "") return [];
  return Array.isArray(raw) ? raw.map(String) : [String(raw)];
}

export function DataViews<T>({
  data,
  getRowId,
  views,
  view: controlledView,
  defaultView,
  onViewChange,
  title,
  description,
  searchable = true,
  searchPlaceholder = "Search...",
  searchBy,
  facets = [],
  sorts = [],
  defaultSortId = null,
  pageSize: initialPageSize = 8,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  selectable = false,
  bulkActions,
  actions,
  renderDetail,
  getDetailTitle,
  variant = "default",
  effect = "inherit",
  className,
  ...props
}: DataViewProps<T>) {
  const m = useMotionPreset();
  const tabLayoutId = React.useId();

  const isControlledView = controlledView !== undefined;
  const [internalView, setInternalView] = React.useState<string>(() => defaultView ?? views[0]?.id ?? "");
  const activeViewId = isControlledView ? controlledView : internalView;
  const activeView = views.find((v) => v.id === activeViewId) ?? views[0];

  const selectView = React.useCallback(
    (id: string) => {
      if (!isControlledView) setInternalView(id);
      onViewChange?.(id);
    },
    [isControlledView, onViewChange],
  );

  const [search, setSearch] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, string[]>>({});
  const [sortId, setSortId] = React.useState<string | null>(defaultSortId);
  const [pageIndex, setPageIndex] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(initialPageSize);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(() => new Set());
  const [detailItem, setDetailItem] = React.useState<T | null>(null);

  // Derive facet option lists + live counts from `data`
  const facetMeta = React.useMemo(() => {
    return facets.map((facet) => {
      const counts = new Map<string, number>();
      for (const item of data) {
        for (const val of facetValuesOf(facet, item)) {
          counts.set(val, (counts.get(val) ?? 0) + 1);
        }
      }
      const options: DataViewFacetOption[] = facet.options
        ? [...facet.options]
        : [...counts.keys()].sort().map((value) => ({ value, label: value }));
      return { facet, options, counts };
    });
  }, [facets, data]);

  // Filter + sort pipeline
  const { filtered, matchedIds } = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const activeFacets = facets.filter((f) => (filters[f.id]?.length ?? 0) > 0);
    const out: T[] = [];
    const ids = new Set<string>();

    for (const item of data) {
      if (q) {
        const hay = (searchBy ? searchBy(item) : defaultSearchText(item)).toLowerCase();
        if (!hay.includes(q)) continue;
      }
      let ok = true;
      for (const f of activeFacets) {
        const picked = filters[f.id] ?? [];
        const vals = facetValuesOf(f, item);
        if (!vals.some((v) => picked.includes(v))) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      out.push(item);
      ids.add(getRowId(item));
    }

    const activeSort = sorts.find((s) => s.id === sortId);
    if (activeSort) {
      out.sort(activeSort.compare);
    }

    return { filtered: out, matchedIds: ids };
  }, [data, search, searchBy, facets, filters, sorts, sortId, getRowId]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);

  React.useEffect(() => {
    if (pageIndex !== safePageIndex) setPageIndex(safePageIndex);
  }, [pageIndex, safePageIndex]);

  const isPaged = (activeView?.kind ?? "paged") === "paged";
  const pageItems = React.useMemo(() => {
    if (!isPaged) return filtered;
    const start = safePageIndex * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, isPaged, safePageIndex, pageSize]);

  const toggleFacetValue = React.useCallback((facetId: string, value: string) => {
    setFilters((prev) => {
      const cur = prev[facetId] ?? [];
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      return { ...prev, [facetId]: next };
    });
    setPageIndex(0);
  }, []);

  const clearFilters = React.useCallback(() => {
    setFilters({});
    setSearch("");
    setPageIndex(0);
  }, []);

  const toggleSelect = React.useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearSelection = React.useCallback(() => setSelectedIds(new Set()), []);

  const selectedItems = React.useMemo(
    () => data.filter((item) => selectedIds.has(getRowId(item))),
    [data, selectedIds, getRowId],
  );

  const activeChipList = React.useMemo(() => {
    const chips: { facetId: string; facetLabel: string; value: string; label: string }[] = [];
    for (const entry of facetMeta) {
      const picked = filters[entry.facet.id] ?? [];
      for (const v of picked) {
        const opt = entry.options.find((o) => o.value === v);
        chips.push({
          facetId: entry.facet.id,
          facetLabel: entry.facet.label,
          value: v,
          label: opt?.label ?? v,
        });
      }
    }
    return chips;
  }, [facetMeta, filters]);

  const ctx: DataViewRenderContext<T> = {
    items: filtered,
    pageItems,
    allItems: data,
    matchedIds,
    selectedIds,
    toggleSelect,
    clearSelection,
    openDetail: setDetailItem,
    activeItem: detailItem,
    search,
    filters,
    sortId,
    effect,
  };

  const rangeStart = filtered.length === 0 ? 0 : safePageIndex * pageSize + 1;
  const rangeEnd = Math.min(filtered.length, (safePageIndex + 1) * pageSize);

  return (
    <section
      data-slot="data-view"
      data-active-view={activeView?.id ?? ""}
      data-variant={variant}
      {...(variant === "card" ? effectProps(effect) : {})}
      className={cn(
        "flex w-full min-w-0 flex-col gap-3",
        variant === "card" &&
          cn(
            "rounded-(--card-radius) border border-line surface-raised bg-surface-raised p-4 shadow-(--card-shadow) transition-[border-color,box-shadow] duration-base ease-standard",
            effectClass(effect),
          ),
        className,
      )}
      {...props}
    >
      {/* Optional collection header */}
      {title || description ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            {title ? <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2> : null}
            {description ? <p className="text-xs text-muted-foreground sm:text-sm">{description}</p> : null}
          </div>
        </div>
      ) : null}

      {/* Notion-style view tabs bar + right-aligned actions */}
      <div
        data-slot="data-view-header"
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 pb-2",
          variant !== "minimal" && "border-b border-line",
        )}
      >
        <div
          role="tablist"
          aria-label="Data views"
          data-slot="data-view-tabs"
          className="flex flex-wrap items-center gap-1"
        >
          {views.map((v) => {
            const active = v.id === activeView?.id;
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectView(v.id)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-(--button-radius) px-2.5 py-1.5 text-xs font-medium transition-colors press",
                  active ? "text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId={`dv-tab-${tabLayoutId}`}
                    transition={m.reduced ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-(--button-radius) border border-line bg-surface-raised surface-raised shadow-xs"
                  />
                ) : null}
                {v.icon ? <span className="shrink-0 opacity-85">{v.icon}</span> : null}
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:inline">
            {filtered.length === data.length ? `${data.length} items` : `${filtered.length} / ${data.length}`}
          </span>
          {actions}
        </div>
      </div>

      {/* Shared filter, search, and sort toolbar */}
      {searchable || facetMeta.length > 0 || sorts.length > 0 ? (
        <div data-slot="data-view-toolbar" className="flex flex-wrap items-center gap-2">
          {searchable ? (
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPageIndex(0);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 pl-8 pr-7 text-xs"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    setPageIndex(0);
                  }}
                  className="absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
          ) : null}

          {facetMeta.map(({ facet, options, counts }) => {
            const picked = filters[facet.id] ?? [];
            return (
              <Popover key={facet.id}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                    <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                    <span>{facet.label}</span>
                    {picked.length > 0 ? (
                      <Badge variant="secondary" className="ml-0.5 h-4 rounded-sm px-1 font-mono text-2xs">
                        {picked.length}
                      </Badge>
                    ) : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-52 p-1.5">
                  <div className="flex flex-col gap-0.5">
                    {options.map((opt) => {
                      const active = picked.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleFacetValue(facet.id, opt.value)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent",
                            active && "bg-accent/70 font-medium text-foreground",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex size-3.5 shrink-0 items-center justify-center rounded-sm border",
                                active ? "border-primary bg-primary text-primary-foreground" : "border-line",
                              )}
                            >
                              {active ? <Check className="size-2.5" /> : null}
                            </span>
                            <span className="truncate">{opt.label}</span>
                          </span>
                          <span className="font-mono text-2xs text-muted-foreground">{counts.get(opt.value) ?? 0}</span>
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            );
          })}

          {sorts.length > 0 ? (
            <Select
              value={sortId ?? "__none__"}
              onValueChange={(val) => {
                setSortId(val === "__none__" ? null : val);
                setPageIndex(0);
              }}
            >
              <SelectTrigger size="sm" aria-label="Sort by" className="h-8 w-auto min-w-36 gap-1.5 text-xs">
                <ArrowUpDown className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Default order</SelectItem>
                {sorts.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
      ) : null}

      {/* Active filter chips */}
      {activeChipList.length > 0 ? (
        <div data-slot="data-view-chips" className="flex flex-wrap items-center gap-1.5">
          {activeChipList.map((chip) => (
            <button
              key={`${chip.facetId}-${chip.value}`}
              type="button"
              onClick={() => toggleFacetValue(chip.facetId, chip.value)}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-raised surface-raised px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-accent"
            >
              <span className="text-muted-foreground">{chip.facetLabel}:</span>
              <span className="font-medium">{chip.label}</span>
              <X aria-hidden className="size-3 text-muted-foreground" />
              <span className="sr-only">, remove filter</span>
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-md px-1.5 py-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Clear all
          </button>
        </div>
      ) : null}

      {/* Bulk action bar when selection is active */}
      {selectable && selectedItems.length > 0 ? (
        <div
          data-slot="data-view-bulk"
          {...effectProps(effect)}
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-(--card-radius) border border-primary/35 bg-primary/8 px-3 py-2 text-xs animate-enter",
            effectClass(effect),
          )}
        >
          <span className="font-medium text-foreground">{selectedItems.length} selected</span>
          <div className="flex items-center gap-2">
            {bulkActions ? bulkActions(selectedItems, clearSelection) : null}
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={clearSelection}>
              Clear
            </Button>
          </div>
        </div>
      ) : null}

      {/* Active view canvas */}
      <motion.div
        key={activeView?.id ?? "empty"}
        data-slot="data-view-content"
        initial={m.reduced ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: m.reduced ? 0 : m.duration.fast, ease: m.ease.enter }}
        className="min-h-0 min-w-0 w-full"
      >
        {activeView ? activeView.render(ctx) : null}
      </motion.div>

      {/* Pagination footer for paged views */}
      {isPaged && filtered.length > 0 ? (
        <div
          data-slot="data-view-pagination"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-2.5 text-xs text-muted-foreground"
        >
          <span className="tabular-nums">
            Showing {rangeStart}–{rangeEnd} of {filtered.length}
          </span>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>Per page</span>
              <Select
                value={String(pageSize)}
                onValueChange={(v) => {
                  setPageSize(Number(v));
                  setPageIndex(0);
                }}
              >
                <SelectTrigger size="sm" aria-label="Items per page" className="h-7 w-16 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <span className="font-medium tabular-nums text-foreground">
              Page {safePageIndex + 1} / {pageCount}
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-7"
                disabled={safePageIndex <= 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-7"
                disabled={safePageIndex >= pageCount - 1}
                onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))}
                aria-label="Next page"
              >
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Shared detail sheet */}
      {renderDetail ? (
        <Sheet open={detailItem !== null} onOpenChange={(open) => !open && setDetailItem(null)}>
          <SheetContent className="overflow-y-auto sm:max-w-md">
            <SheetHeader>
              <SheetTitle>{detailItem && getDetailTitle ? getDetailTitle(detailItem) : "Details"}</SheetTitle>
              <SheetDescription className="sr-only">Item inspector</SheetDescription>
            </SheetHeader>
            {detailItem ? <div className="mt-4">{renderDetail(detailItem, () => setDetailItem(null))}</div> : null}
          </SheetContent>
        </Sheet>
      ) : null}
    </section>
  );
}
