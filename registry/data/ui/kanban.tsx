/**
 * Kanban — a board of columns that measures its own width (`@container`):
 * stacked below 42rem, side by side above. Columns have an icon, a count, a
 * coloured rule, an empty state and an optional collapse toggle; `highlighted`
 * marks a drop target. No drag-and-drop library: wire native drag events (or
 * your own) on `KanbanCard`. Arrow keys move between cards (`data-kanban-card`).
 *
 *   <KanbanBoard label="Sprint"><KanbanColumn columnId="todo" title="To do" count={2}>…</KanbanColumn></KanbanBoard>
 */
import { type ComponentPropsWithoutRef, createContext, type KeyboardEvent, type ReactNode, useContext } from "react";
import { ChevronDown, ChevronRight, Inbox } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

// `fill`: the board takes the remaining height and each column scrolls on its own.
const FillContext = createContext(false);

const CARD = "[data-kanban-card]";
const COLUMN = "[data-kanban-column]";

const cardsOf = (column: Element): HTMLElement[] => [...column.querySelectorAll<HTMLElement>(CARD)];

// The card this arrow reaches from `from`, if any.
function nextCard(board: HTMLElement, from: HTMLElement, key: string): HTMLElement | undefined {
  const column = from.closest(COLUMN);
  if (column === null) return undefined;
  const cards = cardsOf(column);
  const index = cards.indexOf(from);
  if (key === "ArrowDown") return cards[index + 1];
  if (key === "ArrowUp") return cards[index - 1];
  const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
  if (step === 0) return undefined;
  const columns = [...board.querySelectorAll(COLUMN)];
  // An empty or collapsed column is skipped.
  for (let at = columns.indexOf(column) + step; at >= 0 && at < columns.length; at += step) {
    const target = cardsOf(columns[at] as Element);
    if (target.length > 0) return target[Math.min(index, target.length - 1)];
  }
  return undefined;
}

export interface KanbanBoardProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** Accessible name of the board. */
  label: string;
  /** Take the remaining height; each column scrolls on its own. Otherwise the page scrolls. */
  fill?: boolean;
  children: ReactNode;
}

/** `<KanbanBoard label><KanbanColumn …>cards</KanbanColumn></KanbanBoard>`. */
export function KanbanBoard({ label, fill = false, className, children, ...rest }: KanbanBoardProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    rest.onKeyDown?.(event);
    const from = event.target as HTMLElement;
    if (event.defaultPrevented || !from.matches(CARD)) return;
    const to = nextCard(event.currentTarget, from, event.key);
    if (to === undefined) return;
    event.preventDefault();
    to.focus();
  };
  return (
    <FillContext.Provider value={fill}>
      <div className={cn("@container/kanban flex min-w-0", fill && "min-h-0 flex-1")}>
        <div
          role="group"
          aria-label={label}
          {...rest}
          onKeyDown={onKeyDown}
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-3 @2xl/kanban:flex-row @2xl/kanban:overflow-x-auto",
            fill && "min-h-0 overflow-y-auto @2xl/kanban:overflow-y-hidden",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </FillContext.Provider>
  );
}

export interface KanbanColumnProps extends Omit<ComponentPropsWithoutRef<"section">, "title" | "children"> {
  /** Column id (`data-column`, `column-toggle-<id>`). */
  columnId: string;
  title: string;
  count: number;
  /** Header icon, already tinted. */
  icon?: ReactNode;
  /** Colour of the rule under the header (`border-success`…). */
  lineClassName?: string;
  /** Chips after the count. */
  meta?: ReactNode;
  /** Shown when `count` is 0. Default "No items". */
  emptyLabel?: string;
  /** With `onToggle`: the header collapses the column. */
  collapsed?: boolean;
  onToggle?: () => void;
  toggleLabel?: string;
  /** Fixed width (many columns) instead of an equal share. */
  narrow?: boolean;
  /** Target of a drag in progress. */
  highlighted?: boolean;
  children?: ReactNode;
}

/** A column: header (icon, title, count), coloured rule, then the cards or an empty state. */
export function KanbanColumn({
  columnId,
  title,
  count,
  icon,
  lineClassName,
  meta,
  emptyLabel = "No items",
  collapsed = false,
  onToggle,
  toggleLabel,
  narrow = false,
  highlighted = false,
  className,
  children,
  ...rest
}: KanbanColumnProps) {
  const fill = useContext(FillContext);
  const closed = onToggle !== undefined && collapsed;
  const Chevron = closed ? ChevronRight : ChevronDown;
  const head = (
    <>
      {icon}
      {!closed && (
        <span data-testid="column-title" className="max-w-full min-w-0 truncate text-sm font-medium text-foreground">
          {title}
        </span>
      )}
      <span
        data-testid="column-count"
        className="shrink-0 font-mono text-sm font-medium whitespace-nowrap text-muted-foreground"
      >
        {count}
      </span>
      {!closed && meta}
    </>
  );
  // Chips wrap out of the fixed frame before the title gets truncated.
  const headClass =
    "flex h-11 shrink-0 flex-wrap content-start items-center gap-x-2 gap-y-4 overflow-hidden px-3 pt-3 [&_svg]:size-4 [&_svg]:shrink-0";
  return (
    <section
      data-kanban-column=""
      data-column={columnId}
      data-collapsed={closed}
      aria-label={title}
      {...rest}
      className={cn(
        "flex min-w-0 flex-col rounded-(--card-radius) border bg-surface-sunken/60",
        closed
          ? "shrink-0 @2xl/kanban:w-12 @2xl/kanban:items-center"
          : narrow
            ? "shrink-0 @2xl/kanban:w-60"
            : "@2xl/kanban:min-w-36 @2xl/kanban:flex-1 @2xl/kanban:basis-0",
        fill && "@2xl/kanban:min-h-0",
        highlighted ? "border-primary/60 bg-primary/5" : "border-line",
        className,
      )}
    >
      {onToggle === undefined ? (
        <div className={headClass}>{head}</div>
      ) : (
        <button
          type="button"
          data-testid={`column-toggle-${columnId}`}
          aria-expanded={!closed}
          title={toggleLabel}
          onClick={onToggle}
          className={cn(
            headClass,
            "w-full rounded-t-(--card-radius) text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            closed && "@2xl/kanban:h-auto @2xl/kanban:flex-col @2xl/kanban:px-2 @2xl/kanban:pb-3",
          )}
        >
          {head}
          <span className="min-w-0 flex-1" />
          <Chevron aria-hidden className="text-subtle-foreground" />
        </button>
      )}
      {!closed && (
        <>
          <span aria-hidden className={cn("mx-3 h-px shrink-0 border-t opacity-50", lineClassName)} />
          <div className={cn("flex flex-col gap-2 p-2.5", fill && "min-h-0 flex-1 @2xl/kanban:overflow-y-auto")}>
            {count === 0 ? (
              <p
                data-testid="column-empty"
                className="m-0 flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-line px-3 py-6 text-xs text-subtle-foreground"
              >
                <Inbox aria-hidden className="size-4" />
                {emptyLabel}
              </p>
            ) : (
              children
            )}
          </div>
        </>
      )}
    </section>
  );
}

export interface KanbanGroupProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  title: string;
  count?: number;
  children: ReactNode;
}

/** A labelled block inside a column: small title, count, then its cards. */
export function KanbanGroup({ title, count, className, children, ...rest }: KanbanGroupProps) {
  return (
    <div role="group" aria-label={title} {...rest} className={cn("flex min-w-0 flex-col gap-2", className)}>
      <span className="flex min-w-0 items-center gap-1.5 px-0.5 text-[11px] font-medium text-muted-foreground">
        <span className="min-w-0 truncate">{title}</span>
        {count === undefined ? null : <span className="shrink-0 font-mono text-subtle-foreground">{count}</span>}
      </span>
      {children}
    </div>
  );
}

export interface KanbanCardProps extends ComponentPropsWithoutRef<"div"> {
  /** Lift the card while it is being dragged. */
  dragging?: boolean;
}

/** A focusable card the board's arrow keys reach. Pass `draggable` and drag handlers to move it. */
export function KanbanCard({ dragging = false, className, ...rest }: KanbanCardProps) {
  return (
    <div
      data-kanban-card=""
      // biome-ignore lint/a11y/noNoninteractiveTabindex: cards are reached with the arrow keys
      tabIndex={0}
      {...rest}
      className={cn(
        "rounded-(--card-radius) border border-line bg-card p-3 text-sm text-card-foreground shadow-raised outline-none transition-[box-shadow,opacity,transform] duration-base focus-visible:ring-2 focus-visible:ring-ring/50",
        rest.draggable && "cursor-grab active:cursor-grabbing",
        dragging && "opacity-50",
        className,
      )}
    />
  );
}
