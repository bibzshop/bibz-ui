"use client";

/**
 * VirtualList — a long list that mounts only the rows in view. Rows measure themselves,
 * so heights may differ and change; group headers stay stuck while their group scrolls by.
 *
 * With `onValueChange` or `onItemAction` it is a listbox: one tab stop, arrow keys, Home,
 * End, Page Up / Down, letters to jump (`getItemText`), Enter or Space to choose. Without
 * them it is a plain list whose rows may hold links and buttons.
 *
 * Props: `items`, `getItemKey`, `renderItem(item, state)`, `groupBy` (items must already be
 * in group order) and `renderGroup`, `estimateSize`, `groupSize`, `overscan`, `value` /
 * `defaultValue` / `onValueChange` (the chosen key), `onItemAction`, `onEndReached` with
 * `loadingMore`, `loading`, `empty`, `label`. Give it a height (`className="h-96"`).
 * `ref` is a handle: `scrollToKey`, `scrollToIndex`, `element`.
 */
import { useVirtualizer, type Virtualizer } from "@tanstack/react-virtual";
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { Spinner } from "@/registry/base/ui/spinner";
import { cn } from "@/registry/core/lib/utils";

export interface VirtualListItemState {
  index: number;
  /** Under the keyboard. */
  active: boolean;
  /** Its key is `value`. */
  selected: boolean;
}

export interface VirtualListHandle {
  scrollToIndex: (index: number, options?: { align?: "start" | "center" | "end" | "auto" }) => void;
  scrollToKey: (key: string, options?: { align?: "start" | "center" | "end" | "auto" }) => void;
  element: HTMLDivElement | null;
}

export interface VirtualListProps<T> extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "ref"> {
  items: readonly T[];
  getItemKey: (item: T, index: number) => string;
  /** Keep it stable (`useCallback`, or outside the component): a row redraws only when its item or state changes. */
  renderItem: (item: T, state: VirtualListItemState) => React.ReactNode;
  /** The group an item belongs to. Items of a group must follow one another. */
  groupBy?: (item: T) => string;
  renderGroup?: (group: string, count: number) => React.ReactNode;
  /** First guess of a row's height in px; the real one is measured. Default 44. */
  estimateSize?: number;
  /** Height of a group header in px. Default 32. */
  groupSize?: number;
  /** Rows mounted beyond the visible ones, each way. Default 6. */
  overscan?: number;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (key: string | null) => void;
  /** Click, Enter or Space on a row. */
  onItemAction?: (item: T, index: number) => void;
  /** The text the letters jump to. */
  getItemText?: (item: T) => string;
  /** Called once per length when the last rows come into view. */
  onEndReached?: () => void;
  /** More rows are on their way: a line at the end. */
  loadingMore?: boolean;
  /** The first rows are on their way: skeletons. */
  loading?: boolean;
  empty?: React.ReactNode;
  /** The list's accessible name. */
  label: string;
  rowClassName?: string;
  ref?: React.Ref<VirtualListHandle>;
}

type Entry = { group: string; count: number; index?: undefined } | { group?: undefined; index: number };

const rowFocus =
  "cursor-default select-none hover:bg-accent/50 data-active:bg-accent data-active:text-accent-foreground data-selected:bg-selected data-selected:text-selected-foreground";

interface RowProps<T> {
  item: T;
  id: string;
  index: number;
  /** Its place in the flat list, which the virtualizer measures by. */
  entry: number;
  count: number;
  top: number;
  listbox: boolean;
  active: boolean;
  selected: boolean;
  render: (item: T, state: VirtualListItemState) => React.ReactNode;
  measure: (node: HTMLElement | null) => void;
  className?: string | undefined;
}

function RowBase<T>({
  item,
  id,
  index,
  entry,
  count,
  top,
  listbox,
  active,
  selected,
  render,
  measure,
  className,
}: RowProps<T>) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: `aria-selected` only comes with the `option` role.
    <div
      ref={measure}
      id={id}
      role={listbox ? "option" : "listitem"}
      aria-selected={listbox ? selected : undefined}
      aria-setsize={count}
      aria-posinset={index + 1}
      data-slot="virtual-list-row"
      data-index={entry}
      data-item={index}
      data-active={active || undefined}
      data-selected={selected || undefined}
      style={{ transform: `translateY(${top}px)` }}
      className={cn("absolute inset-x-0 top-0", listbox && rowFocus, className)}
    >
      {render(item, { index, active, selected })}
    </div>
  );
}
const Row = React.memo(RowBase) as typeof RowBase;

function VirtualList<T>({
  items,
  getItemKey,
  renderItem,
  groupBy,
  renderGroup,
  estimateSize = 44,
  groupSize = 32,
  overscan = 6,
  value,
  defaultValue = null,
  onValueChange,
  onItemAction,
  getItemText,
  onEndReached,
  loadingMore = false,
  loading = false,
  empty = "Nothing here yet",
  label,
  rowClassName,
  className,
  ref,
  onKeyDown,
  onFocus,
  onBlur,
  onClick,
  ...props
}: VirtualListProps<T>) {
  "use no memo";
  const listbox = Boolean(onValueChange || onItemAction);
  const uid = React.useId();
  const scroller = React.useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useControllableState<string | null>({
    value,
    defaultValue,
    onChange: onValueChange,
  });
  const [activeKey, setActiveKey] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState(false);

  /* The flat list: a header, its rows, the next header… */
  const { entries, entryOf, keys, indexOf } = React.useMemo(() => {
    const entries: Entry[] = [];
    const entryOf: number[] = [];
    const keys: string[] = [];
    const indexOf = new Map<string, number>();
    let header: { group: string; count: number } | null = null;
    items.forEach((item, index) => {
      const group = groupBy?.(item);
      if (group !== undefined && header?.group !== group) {
        header = { group, count: 0 };
        entries.push(header);
      }
      if (header) header.count++;
      const key = getItemKey(item, index);
      keys.push(key);
      indexOf.set(key, index);
      entryOf.push(entries.length);
      entries.push({ index });
    });
    return { entries, entryOf, keys, indexOf };
  }, [items, groupBy, getItemKey]);

  const activeIndex = activeKey === null ? -1 : (indexOf.get(activeKey) ?? -1);
  const activeEntry = activeIndex < 0 ? -1 : (entryOf[activeIndex] ?? -1);

  const virtualizer: Virtualizer<HTMLDivElement, HTMLElement> = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scroller.current,
    estimateSize: (i) => (entries[i]?.group === undefined ? estimateSize : groupSize),
    getItemKey: (i) => {
      const entry = entries[i];
      return entry?.index === undefined ? `group:${entry?.group}:${i}` : (keys[entry.index] ?? i);
    },
    overscan,
    // A row reached by the keyboard stops under the stuck header, not behind it.
    scrollPaddingStart: groupBy ? groupSize : 0,
    // Enough for a first screen before the element is measured, on the server too.
    initialRect: { width: 0, height: 600 },
    // The active row stays mounted: `aria-activedescendant` must name a real element.
    rangeExtractor: ({ startIndex, endIndex, overscan: extra, count }) => {
      const from = Math.max(0, startIndex - extra);
      const to = Math.min(count - 1, endIndex + extra);
      const range = Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
      if (activeEntry < 0 || (activeEntry >= from && activeEntry <= to)) return range;
      return activeEntry < from ? [activeEntry, ...range] : [...range, activeEntry];
    },
  });

  const rows = virtualizer.getVirtualItems();
  const total = virtualizer.getTotalSize();

  React.useImperativeHandle(ref, () => ({
    scrollToIndex: (index, options) => {
      const entry = entryOf[index];
      if (entry !== undefined) virtualizer.scrollToIndex(entry, options);
    },
    scrollToKey: (key, options) => {
      const entry = entryOf[indexOf.get(key) ?? -1];
      if (entry !== undefined) virtualizer.scrollToIndex(entry, options);
    },
    element: scroller.current,
  }));

  /* The end of the list, once per length. */
  const askedAt = React.useRef(-1);
  const last = rows.reduce((max, row) => (row.index === activeEntry ? max : Math.max(max, row.index)), -1);
  const endReached = React.useEffectEvent(() => onEndReached?.());
  React.useEffect(() => {
    if (!entries.length || last < entries.length - 1 || loadingMore || askedAt.current === entries.length) return;
    askedAt.current = entries.length;
    endReached();
  }, [last, entries.length, loadingMore]);

  /* ── keyboard and pointer ── */
  const moveTo = (index: number, align: "auto" | "center" = "auto") => {
    const key = keys[index];
    const entry = entryOf[index];
    if (key === undefined || entry === undefined) return;
    setActiveKey(key);
    // The first row of the first group brings its header back too.
    if (index === 0) virtualizer.scrollToOffset(0);
    else virtualizer.scrollToIndex(entry, { align });
  };
  const choose = (index: number) => {
    const item = items[index];
    const key = keys[index];
    if (item === undefined || key === undefined) return;
    setActiveKey(key);
    setSelected(key);
    onItemAction?.(item, index);
  };
  const typed = React.useRef({ text: "", at: 0 });
  const jump = (letter: string) => {
    if (!getItemText) return;
    const now = performance.now();
    const text = (now - typed.current.at < 600 ? typed.current.text : "") + letter.toLowerCase();
    typed.current = { text, at: now };
    // One letter goes to the next match; more letters refine from where we are.
    const from = Math.max(activeIndex, 0) + (text.length === 1 && activeIndex >= 0 ? 1 : 0);
    for (let i = 0; i < items.length; i++) {
      const index = (from + i) % items.length;
      const item = items[index];
      if (item !== undefined && getItemText(item).toLowerCase().startsWith(text)) return moveTo(index, "center");
    }
  };
  const page = () => {
    const height = scroller.current?.clientHeight ?? 0;
    return Math.max(1, Math.floor((height - (groupBy ? groupSize : 0)) / estimateSize) - 1);
  };
  const handleKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !listbox || event.target !== event.currentTarget || !items.length) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const end = items.length - 1;
    const steps: Record<string, number> = {
      ArrowDown: Math.min(activeIndex + 1, end),
      ArrowUp: activeIndex < 0 ? end : Math.max(activeIndex - 1, 0),
      Home: 0,
      End: end,
      PageDown: Math.min(Math.max(activeIndex, 0) + page(), end),
      PageUp: Math.max(activeIndex - page(), 0),
    };
    const to = steps[event.key];
    if (to !== undefined) moveTo(to);
    else if (event.key === "Enter" || (event.key === " " && performance.now() - typed.current.at > 600))
      choose(activeIndex);
    else if (event.key.length === 1) jump(event.key);
    else return;
    event.preventDefault();
  };

  if (loading || !items.length)
    return (
      <div
        data-slot="virtual-list"
        aria-busy={loading || undefined}
        className={cn("relative overflow-hidden", className)}
        {...props}
      >
        {loading ? (
          <>
            <span role="status" className="sr-only">
              Loading {label}
            </span>
            <div aria-hidden>
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} style={{ height: estimateSize }} className="flex items-center gap-3 px-3">
                  <Skeleton className="size-5 rounded-full" />
                  <Skeleton className="h-3" style={{ width: `${35 + ((i * 17) % 40)}%` }} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="grid h-full min-h-24 place-items-center p-4 text-center text-sm text-muted-foreground">
            {empty}
          </div>
        )}
      </div>
    );

  /* Rows in view, by group. A group is as tall as all its rows, so its header sticks and is pushed out by CSS alone. */
  const sections: { header: number; rows: typeof rows }[] = [];
  const headerOf = (entry: number) => {
    let i = entry;
    while (i > 0 && entries[i]?.group === undefined) i--;
    return i;
  };
  for (const row of rows) {
    const header = groupBy ? headerOf(row.index) : -1;
    const section = sections.at(-1);
    const target = section?.header === header ? section : { header, rows: [] };
    if (target !== section) sections.push(target);
    if (row.index !== header) target.rows.push(row);
  }
  const startOf = (entry: number) => virtualizer.measurementsCache[entry]?.start ?? 0;

  const renderRow = (row: (typeof rows)[number], from: number) => {
    const index = entries[row.index]?.index;
    const item = index === undefined ? undefined : items[index];
    const key = index === undefined ? undefined : keys[index];
    if (index === undefined || item === undefined || key === undefined) return null;
    return (
      <Row<T>
        key={key}
        id={`${uid}-${index}`}
        item={item}
        index={index}
        entry={row.index}
        count={items.length}
        top={row.start - from}
        listbox={listbox}
        active={listbox && focused && index === activeIndex}
        selected={listbox && key === selected}
        render={renderItem}
        measure={virtualizer.measureElement}
        className={rowClassName}
      />
    );
  };

  const itemAt = (target: EventTarget) => {
    const row = (target as HTMLElement).closest<HTMLElement>("[data-slot=virtual-list-row]");
    return row ? Number(row.dataset.item) : -1;
  };

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: `aria-activedescendant` only comes with the `listbox` role.
    <div
      {...props}
      ref={scroller}
      data-slot="virtual-list"
      aria-busy={loadingMore || undefined}
      role={listbox ? "listbox" : groupBy ? "group" : "list"}
      aria-label={label}
      aria-activedescendant={listbox && focused && activeIndex >= 0 ? `${uid}-${activeIndex}` : undefined}
      // Focusable either way: a scroll area without a tab stop cannot be scrolled by keyboard.
      tabIndex={0}
      className={cn(
        "relative overflow-y-auto overscroll-contain outline-none [overflow-anchor:none] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      onKeyDown={handleKey}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.target !== event.currentTarget) return;
        setFocused(true);
        // Back where it was, else on the chosen row, else on the first one in view.
        if (listbox && activeIndex < 0) {
          const top = scroller.current?.scrollTop ?? 0;
          const seen = rows.find((row) => row.end > top && entries[row.index]?.index !== undefined);
          const first = seen && entries[seen.index]?.index;
          setActiveKey(selected !== null && indexOf.has(selected) ? selected : (keys[first ?? 0] ?? null));
        }
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (event.target === event.currentTarget) setFocused(false);
      }}
      onClick={(event) => {
        onClick?.(event);
        const index = listbox ? itemAt(event.target) : -1;
        if (index >= 0) choose(index);
      }}
    >
      <div role="presentation" style={{ height: total }} className="relative">
        {sections.map((section) => {
          if (section.header < 0) return section.rows.map((row) => renderRow(row, 0));
          const header = entries[section.header];
          if (header?.group === undefined) return null;
          const from = startOf(section.header);
          const next = section.header + header.count + 1;
          const height = (next < entries.length ? startOf(next) : total) - from;
          const id = `${uid}-group-${section.header}`;
          const body = section.rows.map((row) => renderRow(row, from));
          return (
            <div
              key={`${header.group}:${section.header}`}
              {...(listbox && { role: "group", "aria-labelledby": id })}
              // `top`, not a transform: a stuck child is placed as if its ancestors had none.
              style={{ height, top: from }}
              className="absolute inset-x-0"
            >
              <div
                ref={virtualizer.measureElement}
                id={id}
                data-slot="virtual-list-group"
                data-index={section.header}
                role={listbox ? "presentation" : undefined}
                className="sticky top-0 z-1 bg-background bg-[image:linear-gradient(var(--card),var(--card))]"
              >
                {renderGroup ? (
                  renderGroup(header.group, header.count)
                ) : (
                  <div
                    style={{ height: groupSize }}
                    className="flex items-center gap-2 border-b border-line px-3 text-xs font-medium"
                  >
                    {header.group}
                    <span className="text-muted-foreground tabular-nums">{header.count}</span>
                  </div>
                )}
              </div>
              {listbox ? (
                body
              ) : (
                <div role="list" aria-labelledby={id} className="contents">
                  {body}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {loadingMore && (
        <div aria-hidden className="grid h-11 place-items-center text-muted-foreground">
          <Spinner />
        </div>
      )}
    </div>
  );
}

export { VirtualList };
