"use client";
/**
 * Kanban — a drag-and-drop board on @dnd-kit/react, made of parts that render
 * whatever you give them (a base `Card`, a custom tile):
 *
 *   <Kanban value={cards} onValueChange={setCards} getItemLabel={(c) => c.title}>
 *     <KanbanBoard label="Sprint">
 *       {Object.entries(cards).map(([column, items]) => (
 *         <KanbanColumn key={column} id={column}>
 *           <KanbanColumnHeader title={TITLES[column]} />
 *           <KanbanColumnContent>
 *             {items.map((c) => <KanbanCard key={c.id} id={c.id}>{c.title}</KanbanCard>)}
 *           </KanbanColumnContent>
 *         </KanbanColumn>
 *       ))}
 *     </KanbanBoard>
 *     <KanbanOverlay>{(card) => …}</KanbanOverlay>
 *   </Kanban>
 *
 * Data: `Record<columnId, Item[]>`, `Item extends { id }` — dnd-kit's
 * multiple-lists shape, so a move is one `move()`. Card and column ids share
 * one space: keep them distinct. Cards move live while dragging
 * (`onValueChange`), go back on Escape, and `onCardMove` fires once on drop for
 * persistence; `canMove` refuses a column. Columns reorder by their grip when
 * `onColumnsChange` is set (`columns` is the order, default the value's keys).
 * Swimlanes: `lanes` + `getLane`, one `KanbanLane` per lane repeating the
 * columns; a card stays in its lane unless `setLane` is given.
 * The board measures its own width: below 42rem the columns scroll sideways and
 * snap one at a time; above, they share the width.
 * Keyboard: arrows move focus between cards; Space or Enter picks one up, the
 * arrows carry it, Space or Enter drops it, Escape cancels.
 */
import { move } from "@dnd-kit/helpers";
import { DragDropProvider, useDragDropManager, useDragOperation, useDroppable } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import * as React from "react";
import { ChevronDown, ChevronRight, Inbox } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  accessibilityPlugins,
  reorder,
  SORTABLE_INSTRUCTIONS,
  SortableHandle,
  type SortableHandleProps,
  SortableItem,
  type SortableItemProps,
  SortableOverlay,
  sortableSensors,
  useSortableTransition,
} from "@/registry/data/ui/sortable";

export type KanbanId = string | number;
export interface KanbanItem {
  id: KanbanId;
}
export type KanbanValue<T extends KanbanItem> = Record<string, T[]>;

/** A finished move, for persistence. `index` is the card's place in its new column. */
export interface KanbanMove<T extends KanbanItem> {
  item: T;
  from: string;
  to: string;
  index: number;
  value: KanbanValue<T>;
}

const SEP = "\u001f";
const cellId = (lane: string, column: string) => `${lane}${SEP}${column}`;
const columnOfGroup = (group: string) => group.slice(group.indexOf(SEP) + 1);

export type KanbanDensity = "compact" | "default";

interface KanbanContextValue {
  value: KanbanValue<KanbanItem>;
  columns: string[];
  sortableColumns: boolean;
  lanes: string[] | null;
  laneOf: (item: KanbanItem) => string;
  /** Card id → its sortable group (column, or lane+column) and index there. */
  position: Map<KanbanId, { group: string; index: number }>;
  /** Drag type of a lane's cards: lanes that keep their cards accept only their own. */
  laneType: (lane: string) => string;
  /** The cards of a column, or of a column within a lane. */
  cell: (column: string, lane?: string) => KanbanItem[];
  itemById: (id: KanbanId) => KanbanItem | undefined;
  /** Spacing density for columns & cards. */
  density: KanbanDensity;
  /** Material effect inherited by columns & cards. */
  effect: EffectProp;
}
const KanbanContext = React.createContext<KanbanContextValue | null>(null);

function useKanbanContext(part: string) {
  const ctx = React.useContext(KanbanContext);
  if (!ctx) throw new Error(`<${part}> must be inside <Kanban>`);
  return ctx;
}

export interface KanbanProps<T extends KanbanItem> {
  value?: KanbanValue<T>;
  defaultValue?: KanbanValue<T>;
  /** Called on every move while dragging, and with the original value on Escape. */
  onValueChange?: (value: KanbanValue<T>) => void;
  /** Called once when a card lands in a new place. */
  onCardMove?: (move: KanbanMove<T>) => void;
  /** Refuse a column for a card (the drag skips it). */
  canMove?: (item: T, from: string, to: string) => boolean;
  /** Column order. Default: the value's keys. */
  columns?: string[];
  /** Set to let columns be reordered by their grip. */
  onColumnsChange?: (columns: string[]) => void;
  /** Swimlane ids, in order. Requires `getLane`. */
  lanes?: string[];
  getLane?: (item: T) => string;
  /** Given, a card may change lane; returns the card with its new lane. */
  setLane?: (item: T, lane: string) => T;
  /** Read aloud while dragging. Default: the id. */
  getItemLabel?: (item: T) => string;
  getColumnLabel?: (column: string) => string;
  instructions?: string;
  /** Card and column spacing density. Default `"default"`. */
  density?: KanbanDensity;
  /** Material effect modifier inherited by columns and cards. Default `"inherit"`. */
  effect?: EffectProp;
  children: React.ReactNode | ((state: { value: KanbanValue<T>; columns: string[] }) => React.ReactNode);
}

/** The provider: state, drag and drop, announcements. Renders no element. */
export function Kanban<T extends KanbanItem>(props: KanbanProps<T>) {
  const {
    onValueChange,
    onCardMove,
    canMove,
    onColumnsChange,
    lanes = null,
    getLane,
    setLane,
    getItemLabel,
    getColumnLabel = String,
    instructions = SORTABLE_INSTRUCTIONS,
    density = "default",
    effect = "inherit",
    children,
  } = props;
  const [inner, setInner] = React.useState<KanbanValue<T>>(() => props.defaultValue ?? {});
  const value = props.value ?? inner;
  const [innerColumns, setInnerColumns] = React.useState<string[] | null>(null);
  const columns = props.columns ?? innerColumns ?? Object.keys(value);

  // Drag events arrive faster than renders: read and write the latest value here.
  const latest = React.useRef(value);
  latest.current = value;
  const setValue = (next: KanbanValue<T>) => {
    latest.current = next;
    if (props.value === undefined) setInner(next);
    onValueChange?.(next);
  };

  const laneOf = React.useCallback((item: T) => getLane?.(item) ?? "", [getLane]);
  const groupOf = (item: T, column: string) => (lanes ? cellId(laneOf(item), column) : column);

  // Lanes: cards are sorted within lane × column cells, then folded back into columns.
  const toCells = (v: KanbanValue<T>): KanbanValue<T> => {
    if (!lanes) return v;
    const cells: KanbanValue<T> = {};
    for (const column of Object.keys(v))
      for (const lane of lanes) cells[cellId(lane, column)] = (v[column] ?? []).filter((i) => laneOf(i) === lane);
    return cells;
  };
  const fromCells = (cells: KanbanValue<T>, before: KanbanValue<T>): KanbanValue<T> => {
    if (!lanes) return cells;
    const out: KanbanValue<T> = {};
    for (const column of Object.keys(before)) {
      const placed = lanes.flatMap((lane) =>
        (cells[cellId(lane, column)] ?? []).map((i) => (setLane && laneOf(i) !== lane ? setLane(i, lane) : i)),
      );
      const strays = (before[column] ?? []).filter((i) => !lanes.includes(laneOf(i)));
      out[column] = [...placed, ...strays];
    }
    return out;
  };
  const locate = (v: KanbanValue<T>, id: KanbanId) => {
    for (const [column, items] of Object.entries(v)) {
      const index = items.findIndex((i) => i.id === id);
      if (index !== -1) return { column, index, item: items[index] as T };
    }
    return undefined;
  };

  const snapshot = React.useRef<KanbanValue<T> | null>(null);

  const position = new Map<KanbanId, { group: string; index: number }>();
  const byId = new Map<KanbanId, T>();
  for (const [column, items] of Object.entries(value)) {
    const counters = new Map<string, number>();
    for (const item of items) {
      const group = groupOf(item, column);
      const index = counters.get(group) ?? 0;
      counters.set(group, index + 1);
      position.set(item.id, { group, index });
      byId.set(item.id, item);
    }
  }

  const label = (id: KanbanId) => {
    const item = byId.get(id) ?? locate(latest.current, id)?.item;
    return item && getItemLabel ? getItemLabel(item) : String(id);
  };
  const where = (source: unknown) => {
    if (!isSortable(source as never)) return "";
    const s = source as { group?: KanbanId; index: number };
    const column = columnOfGroup(String(s.group ?? ""));
    return `${getColumnLabel(column)}, position ${s.index + 1}`;
  };
  const labelRef = React.useRef({ label, where });
  labelRef.current = { label, where };
  // biome-ignore lint/correctness/useExhaustiveDependencies: the announcements read the latest labels through the ref
  const plugins = React.useMemo(
    () =>
      accessibilityPlugins(
        {
          dragstart: ({ operation: { source } }) => {
            if (!source) return undefined;
            const { label, where } = labelRef.current;
            return source.type === "column"
              ? `Picked up column ${getColumnLabel(String(source.id))}.`
              : `Picked up ${label(source.id)} in ${where(source)}.`;
          },
          dragover: ({ operation: { source } }) => {
            if (!source || source.type === "column") return undefined;
            const { label, where } = labelRef.current;
            return `${label(source.id)} is in ${where(source)}.`;
          },
          dragend: ({ operation: { source }, canceled }) => {
            if (!source) return undefined;
            const { label, where } = labelRef.current;
            if (canceled) return `Cancelled. ${label(source.id)} is back where it was.`;
            return source.type === "column"
              ? `Dropped column ${getColumnLabel(String(source.id))}.`
              : `Dropped ${label(source.id)} in ${where(source)}.`;
          },
        },
        instructions,
      ),
    [instructions],
  );

  const ctx: KanbanContextValue = {
    value: value as KanbanValue<KanbanItem>,
    columns,
    sortableColumns: !!onColumnsChange && !lanes,
    lanes,
    laneOf: laneOf as (item: KanbanItem) => string,
    position,
    laneType: (lane) => (lanes && !setLane ? `card${SEP}${lane}` : "card"),
    cell: (column, lane) =>
      (value[column] ?? []).filter((i) => lane === undefined || laneOf(i) === lane) as KanbanItem[],
    itemById: (id) => byId.get(id),
    density,
    effect,
  };

  const sensors = React.useMemo(() => sortableSensors(), []);

  return (
    <DragDropProvider
      sensors={sensors}
      plugins={plugins}
      onDragStart={() => {
        snapshot.current = latest.current;
      }}
      onDragOver={(event) => {
        const { source } = event.operation;
        if (!source || source.type === "column") return;
        const before = latest.current;
        const cells = toCells(before);
        const moved = move(cells, event);
        if (moved === cells) return;
        const next = fromCells(moved, before);
        const from = snapshot.current ? locate(snapshot.current, source.id) : undefined;
        const to = locate(next, source.id);
        if (canMove && from && to && from.column !== to.column && !canMove(from.item, from.column, to.column)) {
          event.preventDefault();
          return;
        }
        setValue(next);
      }}
      onDragEnd={(event) => {
        const { source } = event.operation;
        const start = snapshot.current;
        snapshot.current = null;
        if (!source) return;
        if (source.type === "column") {
          const order = reorder(columns, event);
          if (!order) return;
          if (props.columns === undefined) setInnerColumns(order);
          onColumnsChange?.(order);
          return;
        }
        if (event.canceled) {
          if (start && start !== latest.current) setValue(start);
          return;
        }
        const from = start ? locate(start, source.id) : undefined;
        const to = locate(latest.current, source.id);
        if (!from || !to || (from.column === to.column && from.index === to.index)) return;
        onCardMove?.({ item: to.item, from: from.column, to: to.column, index: to.index, value: latest.current });
      }}
    >
      <KanbanContext.Provider value={ctx}>
        {typeof children === "function" ? children({ value, columns }) : children}
      </KanbanContext.Provider>
    </DragDropProvider>
  );
}

/** The board state from inside `<Kanban>`: value, column order, a cell's cards. */
export function useKanban() {
  const { value, columns, lanes, cell } = useKanbanContext("useKanban");
  return { value, columns, lanes, cell };
}

const CARD = "[data-kanban-card]";
const COLUMN = "[data-kanban-column]";
const cardsOf = (column: Element) => [...column.querySelectorAll<HTMLElement>(CARD)];

// The card an arrow key reaches from `from`, skipping empty and collapsed columns.
function nextCard(board: HTMLElement, from: HTMLElement, key: string): HTMLElement | undefined {
  const column = from.closest(COLUMN);
  if (column === null) return undefined;
  const cards = cardsOf(column);
  const index = cards.indexOf(from);
  if (key === "ArrowDown") return cards[index + 1];
  if (key === "ArrowUp") return cards[index - 1];
  const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
  if (step === 0) return undefined;
  const row = from.closest("[data-kanban-lane]") ?? board;
  const columns = [...row.querySelectorAll(COLUMN)];
  for (let at = columns.indexOf(column) + step; at >= 0 && at < columns.length; at += step) {
    const target = cardsOf(columns[at] as Element);
    if (target.length > 0) return target[Math.min(index, target.length - 1)];
  }
  return undefined;
}

const FillContext = React.createContext(false);

export interface KanbanBoardProps extends React.ComponentProps<"div"> {
  /** Accessible name of the board. */
  label: string;
  /** Take the remaining height; each column scrolls on its own. Otherwise the page scrolls. */
  fill?: boolean;
}

/** The board: measures its width, lays out columns (or lanes), moves focus between cards with the arrows. */
export function KanbanBoard({ label, fill = false, className, onKeyDown, children, ...rest }: KanbanBoardProps) {
  const { lanes } = useKanbanContext("KanbanBoard");
  const manager = useDragDropManager();
  const dragging = !!useDragOperation().source;
  return (
    <FillContext.Provider value={fill}>
      <div data-slot="kanban" className={cn("@container/kanban flex min-w-0", fill && "min-h-0 flex-1")}>
        <div
          role="group"
          aria-label={label}
          data-slot="kanban-board"
          // Snap points fight the auto-scroll that follows a card to the next column.
          data-dragging={dragging || undefined}
          {...rest}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            const from = event.target as HTMLElement;
            if (event.defaultPrevented || !from.matches(CARD) || !manager?.dragOperation.status.idle) return;
            const to = nextCard(event.currentTarget, from, event.key);
            if (to === undefined) return;
            event.preventDefault();
            to.focus();
          }}
          className={cn(
            // `relative` holds the hidden text of its cards: without it, that text widens the page.
            "relative flex min-w-0 flex-1 gap-3",
            lanes
              ? "flex-col overflow-x-auto"
              : "snap-x snap-mandatory data-dragging:snap-none flex-row overflow-x-auto overscroll-x-contain pb-1 @2xl/kanban:snap-none",
            fill && "min-h-0 overflow-y-auto",
            fill && !lanes && "@2xl/kanban:overflow-y-hidden",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </FillContext.Provider>
  );
}

const LaneContext = React.createContext<string | null>(null);

export interface KanbanLaneProps extends Omit<React.ComponentProps<"section">, "title"> {
  id: string;
  title: React.ReactNode;
  /** Text after the title (a count, a progress). Default: the lane's card count. */
  meta?: React.ReactNode;
  /** With `onCollapsedChange`: the title folds the lane. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

/** A swimlane: a title that may fold it, then the same columns, holding this lane's cards. */
export function KanbanLane({
  id,
  title,
  meta,
  collapsed = false,
  onCollapsedChange,
  className,
  children,
  ...rest
}: KanbanLaneProps) {
  const { value, laneOf } = useKanbanContext("KanbanLane");
  const count = Object.values(value).reduce((n, items) => n + items.filter((i) => laneOf(i) === id).length, 0);
  const closed = !!onCollapsedChange && collapsed;
  const Chevron = closed ? ChevronRight : ChevronDown;
  const name = <span className="min-w-0 truncate text-sm font-semibold tracking-tight text-foreground">{title}</span>;
  return (
    <LaneContext.Provider value={id}>
      <section
        data-slot="kanban-lane"
        data-kanban-lane=""
        data-collapsed={closed}
        {...rest}
        className={cn("flex min-w-max flex-col gap-2 @2xl/kanban:min-w-0", className)}
      >
        <div className="sticky left-0 flex min-w-0 items-center gap-2 px-1">
          {onCollapsedChange ? (
            <button
              type="button"
              aria-expanded={!closed}
              onClick={() => onCollapsedChange(!closed)}
              className="-ml-1 flex min-w-0 items-center gap-1.5 rounded-md px-1 py-1 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Chevron aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
              {name}
            </button>
          ) : (
            name
          )}
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{meta ?? count}</span>
        </div>
        {!closed && <div className="flex flex-col gap-3 @2xl/kanban:flex-row">{children}</div>}
      </section>
    </LaneContext.Provider>
  );
}

/** A row of column headers above the lanes (sticky), laid out like the columns. */
export function KanbanLaneHeaders({ className, ...rest }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="kanban-lane-headers"
      {...rest}
      className={cn(
        "sticky top-0 z-10 hidden gap-3 bg-background/90 backdrop-blur-sm @2xl/kanban:flex [&>*]:min-w-36 [&>*]:flex-1 [&>*]:basis-0",
        className,
      )}
    />
  );
}

interface ColumnContextValue {
  id: string;
  /** Number of cards in this column (or cell). */
  count: number;
  collapsed: boolean;
  onCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  /** The column's drag grip, when columns reorder. */
  handleRef?: ((element: Element | null) => void) | undefined;
}
const ColumnContext = React.createContext<ColumnContextValue | null>(null);

export interface KanbanColumnProps extends React.ComponentProps<"section"> {
  id: string;
  /** With `onCollapsedChange`: the header folds the column to a strip. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Fixed width (many columns) instead of an equal share. */
  narrow?: boolean;
  /** Accessible name. Default: the id. */
  label?: string;
  /** Override the board's material effect for this column. */
  effect?: EffectProp;
}

/** A column: a drop target holding a header and the cards. Inside a `KanbanLane`, the lane's cell of that column. */
export function KanbanColumn(props: KanbanColumnProps) {
  const lane = React.useContext(LaneContext);
  const { sortableColumns } = useKanbanContext("KanbanColumn");
  if (lane !== null) return <LaneCell {...props} lane={lane} />;
  return sortableColumns ? <SortableColumn {...props} /> : <FixedColumn {...props} />;
}

/** A column that stays put is only a drop target: dnd-kit would announce a draggable one as a button. */
function FixedColumn({ id, ...props }: KanbanColumnProps) {
  const { cell } = useKanbanContext("KanbanColumn");
  const { ref } = useDroppable({ id, type: "column", accept: "card", collisionPriority: 1 });
  return <ColumnShell {...props} id={id} group={id} count={cell(id).length} ref={ref} />;
}

function SortableColumn({ id, ...props }: KanbanColumnProps) {
  const { columns, cell } = useKanbanContext("KanbanColumn");
  const transition = useSortableTransition();
  const sortable = useSortable({
    id,
    index: Math.max(0, columns.indexOf(id)),
    type: "column",
    accept: ["card", "column"],
    collisionPriority: 1,
    transition,
  });
  return (
    <ColumnShell
      {...props}
      id={id}
      group={id}
      count={cell(id).length}
      ref={sortable.ref}
      handleRef={sortable.handleRef}
      dragging={sortable.isDragging}
    />
  );
}

function LaneCell({ id, lane, ...props }: KanbanColumnProps & { lane: string }) {
  const { cell, laneType } = useKanbanContext("KanbanColumn");
  const group = cellId(lane, id);
  const droppable = useDroppable({ id: group, type: "column", accept: laneType(lane), collisionPriority: 1 });
  return (
    <ColumnShell
      {...props}
      id={id}
      group={group}
      count={cell(id, lane).length}
      ref={droppable.ref}
      label={`${props.label ?? id}, ${lane}`}
      caption={props.label ?? id}
    />
  );
}

function ColumnShell({
  id,
  group,
  count,
  collapsed = false,
  onCollapsedChange,
  narrow = false,
  label,
  effect: effectProp,
  handleRef,
  dragging = false,
  caption,
  ref,
  className,
  children,
  ...rest
}: KanbanColumnProps & {
  /** A lane cell's column name, shown when the board is stacked (no header row then). */
  caption?: string;
  group: string;
  count: number;
  handleRef?: ((element: Element | null) => void) | undefined;
  dragging?: boolean;
  ref: (element: Element | null) => void;
}) {
  const fill = React.useContext(FillContext);
  const { position, density, effect: boardEffect } = useKanbanContext("KanbanColumn");
  const resolvedEffect = effectProp ?? boardEffect;
  const { source } = useDragOperation();
  // Highlight the column the dragged card sits in now.
  const over = !!source && source.type !== "column" && position.get(source.id)?.group === group;
  const closed = !!onCollapsedChange && collapsed;
  const context = React.useMemo(
    () => ({ id, count, collapsed: closed, onCollapsedChange, handleRef }),
    [id, count, closed, onCollapsedChange, handleRef],
  );
  return (
    <ColumnContext.Provider value={context}>
      <section
        data-slot="kanban-column"
        data-kanban-column=""
        data-column={id}
        data-collapsed={closed}
        data-density={density}
        data-over={over || undefined}
        data-dragging={dragging || undefined}
        aria-label={label ?? id}
        {...effectProps(resolvedEffect)}
        {...rest}
        ref={ref}
        className={cn(
          "flex min-w-0 flex-col rounded-(--card-radius) border surface-sunken bg-surface-sunken/60 transition-[background-color,border-color,box-shadow,opacity] duration-fast ease-standard",
          closed
            ? "w-14 shrink-0 snap-start @2xl/kanban:w-12 @2xl/kanban:items-center"
            : narrow
              ? "w-[78%] shrink-0 snap-start @2xl/kanban:w-60"
              : "w-[78%] shrink-0 snap-start @2xl/kanban:w-auto @2xl/kanban:min-w-36 @2xl/kanban:flex-1 @2xl/kanban:basis-0",
          fill && "@2xl/kanban:min-h-0",
          over && "bg-[color-mix(in_oklab,var(--color-primary)_5%,var(--color-surface-sunken))] border-primary/50",
          dragging && "opacity-60",
          effectClass(resolvedEffect),
          className,
        )}
      >
        {caption && (
          <span className="px-3 pt-2 text-2xs font-medium text-muted-foreground @2xl/kanban:hidden">{caption}</span>
        )}
        {children}
      </section>
    </ColumnContext.Provider>
  );
}

function useColumn(part: string) {
  const ctx = React.useContext(ColumnContext);
  if (!ctx) throw new Error(`<${part}> must be inside <KanbanColumn>`);
  return ctx;
}

export interface KanbanColumnHeaderProps extends Omit<React.ComponentProps<"div">, "title"> {
  title: React.ReactNode;
  /** Header icon, already tinted. */
  icon?: React.ReactNode;
  /** Default: the column's card count. */
  count?: React.ReactNode;
  /** Chips or a total after the count. */
  meta?: React.ReactNode;
  /** Colour of the rule under the header (`border-success`…). */
  lineClassName?: string;
  /** Outside a column (the lane headers row): whose cards to count. */
  column?: string;
  toggleLabel?: string;
}

/** Icon, title, count, extra chips, a rule; folds the column and carries its grip when those are on. */
export function KanbanColumnHeader({
  title,
  icon,
  count,
  meta,
  lineClassName,
  column,
  toggleLabel = "Collapse column",
  className,
  ...rest
}: KanbanColumnHeaderProps) {
  const own = React.useContext(ColumnContext);
  const { cell } = useKanbanContext("KanbanColumnHeader");
  const closed = own?.collapsed ?? false;
  const shown = count ?? (own ? own.count : column !== undefined ? cell(column).length : null);
  const head = (
    <>
      {icon}
      {!closed && <span className="max-w-full min-w-0 truncate text-sm font-medium text-foreground">{title}</span>}
      <span className="shrink-0 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">{shown}</span>
      {!closed && meta}
    </>
  );
  const headClass =
    "flex min-h-11 min-w-0 flex-1 flex-wrap content-start items-center gap-x-2 gap-y-1 px-3 pt-3 pb-1 [&_svg]:size-4 [&_svg]:shrink-0";
  return (
    <div data-slot="kanban-column-header" {...rest} className={cn("flex shrink-0 flex-col", className)}>
      <div className={cn("flex min-w-0 items-start", closed && "@2xl/kanban:flex-col @2xl/kanban:items-center")}>
        {own?.onCollapsedChange ? (
          <button
            type="button"
            aria-expanded={!closed}
            title={toggleLabel}
            onClick={() => own.onCollapsedChange?.(!closed)}
            className={cn(
              headClass,
              "rounded-t-(--card-radius) text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              closed && "@2xl/kanban:flex-col @2xl/kanban:px-2 @2xl/kanban:pb-3",
            )}
          >
            {head}
            {closed ? (
              <ChevronRight aria-hidden className="text-subtle-foreground" />
            ) : (
              <ChevronDown aria-hidden className="ml-auto text-subtle-foreground" />
            )}
          </button>
        ) : (
          <div className={headClass}>{head}</div>
        )}
        {own?.handleRef && !closed && (
          <ColumnGrip handleRef={own.handleRef} label={typeof title === "string" ? title : own.id} />
        )}
      </div>
      {!closed && <span aria-hidden className={cn("mx-3 h-px shrink-0 border-t opacity-50", lineClassName)} />}
    </div>
  );
}

function ColumnGrip({ handleRef, label }: { handleRef: (element: Element | null) => void; label: string }) {
  return (
    <button
      type="button"
      ref={handleRef}
      data-dnd-handle=""
      aria-label={`Move column ${label}`}
      className="mt-2 mr-1.5 grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-subtle-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-current">
        {[3, 8, 13].flatMap((y) => [5, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" />))}
      </svg>
    </button>
  );
}

export interface KanbanColumnContentProps extends React.ComponentProps<"div"> {
  /** Shown when the column holds no card. Default: an inbox and "No items". */
  empty?: React.ReactNode;
}

/** The cards of a column (scrolls on its own in a `fill` board), or an empty state that still takes drops. */
export function KanbanColumnContent({ empty, className, children, ...rest }: KanbanColumnContentProps) {
  const fill = React.useContext(FillContext);
  const { density } = useKanbanContext("KanbanColumnContent");
  const { count, collapsed } = useColumn("KanbanColumnContent");
  if (collapsed) return null;
  return (
    <div
      data-slot="kanban-column-content"
      {...rest}
      className={cn(
        "flex min-h-16 flex-col",
        density === "compact" ? "gap-1.5 p-2" : "gap-2 p-2.5",
        fill && "min-h-0 flex-1 @2xl/kanban:overflow-y-auto",
        className,
      )}
    >
      {count === 0 ? (
        <div
          data-slot="kanban-column-empty"
          className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-line px-3 py-6 text-xs text-subtle-foreground"
        >
          {empty ?? (
            <>
              <Inbox aria-hidden className="size-4" />
              No items
            </>
          )}
        </div>
      ) : (
        children
      )}
    </div>
  );
}

export interface KanbanCardProps extends Omit<SortableItemProps, "index" | "group" | "type" | "accept"> {
  /** Override the board's material effect for this card. */
  effect?: EffectProp;
}

/**
 * A sortable card. Renders a plain card around its children, or with `asChild`
 * any element you give it (a base `Card`, a custom tile). Add a
 * `KanbanCardHandle` inside to drag by a grip only.
 */
export function KanbanCard({ id, asChild, effect: effectProp, className, ...rest }: KanbanCardProps) {
  const { position, itemById, laneOf, laneType, density, effect: boardEffect } = useKanbanContext("KanbanCard");
  const at = position.get(id);
  const item = itemById(id);
  const type = laneType(item ? laneOf(item) : "");
  const resolvedEffect = effectProp ?? boardEffect;
  return (
    <SortableItem
      id={id}
      index={at?.index ?? 0}
      group={at?.group}
      type={type}
      accept={type}
      asChild={asChild}
      effect={resolvedEffect}
      data-slot="kanban-card"
      data-kanban-card=""
      data-density={density}
      tabIndex={0}
      {...rest}
      className={cn(
        "cursor-grab touch-manipulation select-none transition-[background-color,border-color,box-shadow,opacity] duration-fast ease-standard active:cursor-grabbing",
        asChild
          ? "data-dragging:opacity-40"
          : cn(
              // Lifted, the card leaves an empty slot of its own size: where it will land.
              "rounded-(--card-radius) border border-line surface-card bg-card text-sm text-card-foreground shadow-(--card-shadow) hover:border-line-strong data-dragging:border-dashed data-dragging:border-line-strong data-dragging:bg-muted/50 data-dragging:shadow-none data-dragging:[&>*]:invisible",
              density === "compact" ? "p-2.5" : "p-3",
            ),
        className,
      )}
    />
  );
}

/** The grip that drags its card; with one, the rest of the card stays clickable and selectable. */
export function KanbanCardHandle({ className, ...rest }: SortableHandleProps) {
  return (
    <SortableHandle
      data-slot="kanban-card-handle"
      aria-label="Drag card"
      {...rest}
      className={cn("size-6", className)}
    />
  );
}

export interface KanbanOverlayProps<T extends KanbanItem> {
  /** The copy that follows the pointer, from the dragged card (columns are dragged as they are). */
  children: (item: T) => React.ReactNode;
  className?: string;
}

/** What follows the pointer while a card is dragged; its empty slot stays in place, where it will land. */
export function KanbanOverlay<T extends KanbanItem>({ children, className }: KanbanOverlayProps<T>) {
  const { itemById, effect } = useKanbanContext("KanbanOverlay");
  return (
    <SortableOverlay disabled={(source) => source?.type === "column"}>
      {(id, source) => {
        const item = source.type === "column" ? undefined : itemById(id);
        // The lift, tilt and shadow go on the copy, not on dnd-kit's wrapper (which is there even at rest).
        return item ? (
          <div
            {...effectProps(effect)}
            className={cn(
              // Its own ground: through a glass card one would read the column under it.
              "rotate-1 scale-[1.02] cursor-grabbing rounded-(--card-radius) bg-surface-page shadow-overlay transition-[scale,rotate,box-shadow] duration-base ease-enter starting:rotate-0 starting:scale-100 starting:shadow-none in-data-dnd-dropping:rotate-0 in-data-dnd-dropping:scale-100 in-data-dnd-dropping:shadow-none motion-reduced:rotate-0 motion-reduced:scale-100 motion-reduced:transition-none",
              effectClass(effect),
              className,
            )}
          >
            {children(item as T)}
          </div>
        ) : null;
      }}
    </SortableOverlay>
  );
}
