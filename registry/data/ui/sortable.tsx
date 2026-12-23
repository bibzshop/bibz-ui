"use client";
/**
 * Sortable — drag-and-drop reordering on @dnd-kit/react (pointer, touch and
 * keyboard), plus the pieces the kanban and the data table reuse: a sortable
 * wrapper that renders any child (`asChild`), a drag handle, an overlay, the
 * motion-aware transition and screen-reader announcements.
 *
 *   <Sortable value={items} onValueChange={setItems} getItemLabel={(i) => i.name}>
 *     <SortableList>
 *       {items.map((item, index) => (
 *         <SortableItem key={item.id} id={item.id} index={index}>…<SortableHandle /></SortableItem>
 *       ))}
 *     </SortableList>
 *     <SortableOverlay>{(id) => …}</SortableOverlay>
 *   </Sortable>
 *
 * `value` is any array of `{ id }`; it is reordered on drop and Escape cancels.
 * Keyboard: Space or Enter picks an item up, the arrows move it, Space or Enter drops it.
 */
import {
  Accessibility,
  type DragEndEvent,
  type Draggable,
  type DragOverEvent,
  type DragStartEvent,
  PointerActivationConstraints,
  PointerSensor,
} from "@dnd-kit/dom";
import { arrayMove } from "@dnd-kit/helpers";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import * as React from "react";
import { GripVertical } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type SortableId = string | number;

/** The sortable transition, following the style's tempo; `null` under reduced motion. */
export function useSortableTransition() {
  const m = useMotionPreset();
  return React.useMemo(
    () =>
      m.reduced ? null : { duration: Math.round(m.duration.base * 1000), easing: "cubic-bezier(0.25, 1, 0.5, 1)" },
    [m.reduced, m.duration.base],
  );
}

/** What a screen reader hears at each step of a drag. */
export interface SortableAnnouncements {
  dragstart: (event: DragStartEvent) => string | undefined;
  dragover?: (event: DragOverEvent) => string | undefined;
  dragend: (event: DragEndEvent) => string | undefined;
}

/** Touch-aware PointerSensor: immediate drag on grip handles, brief long-press on full items so page scrolling still works. */
export function sortableSensors() {
  // biome-ignore lint/suspicious/noExplicitAny: dnd-kit's sensor list is typed per manager
  return (defaults: any[]) => [
    ...defaults.filter((sensor) => sensor !== PointerSensor),
    PointerSensor.configure({
      activationConstraints(event, source) {
        const { pointerType, target } = event;
        const onHandle =
          target instanceof Element &&
          (target.closest('[data-slot="sortable-handle"], [data-slot="kanban-card-handle"], [data-dnd-handle]') !==
            null ||
            (source.handle !== undefined && source.handle !== source.element && source.handle.contains(target)));
        if (pointerType === "touch") {
          return onHandle
            ? [new PointerActivationConstraints.Distance({ value: 4 })]
            : [new PointerActivationConstraints.Delay({ value: 180, tolerance: 8 })];
        }
        return onHandle ? undefined : [new PointerActivationConstraints.Distance({ value: 5 })];
      },
    }),
  ];
}

/** dnd-kit's accessibility plugin with our announcements and instructions, for `DragDropProvider plugins`. */
export function accessibilityPlugins(announcements: SortableAnnouncements, instructions: string) {
  // biome-ignore lint/suspicious/noExplicitAny: dnd-kit's plugin list is typed per manager
  return (defaults: any[]) => [
    ...defaults,
    Accessibility.configure({ announcements, screenReaderInstructions: { draggable: instructions } }),
  ];
}

export const SORTABLE_INSTRUCTIONS =
  "To pick up an item, press Space or Enter. Use the arrow keys to move it, Space or Enter to drop it, Escape to cancel.";

interface ItemContextValue {
  handleRef: (element: Element | null) => void;
  isDragging: boolean;
}
const ItemContext = React.createContext<ItemContextValue | null>(null);

/** The sortable around this element: its handle ref and drag state. */
export function useSortableItem() {
  return React.useContext(ItemContext);
}

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

export interface SortableItemProps extends Omit<React.ComponentProps<"div">, "id"> {
  id: SortableId;
  index: number;
  /** The list it belongs to, when several lists share one provider. */
  group?: SortableId;
  /** What kind of item this is, and which kinds may land on it. */
  type?: string;
  accept?: string | string[];
  disabled?: boolean;
  /** Render the child element instead of a `div`. */
  asChild?: boolean;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

/** A sortable element: any child, any layout. Add a `SortableHandle` to drag by a grip only. */
export function SortableItem({
  id,
  index,
  group,
  type,
  accept,
  disabled,
  asChild,
  effect = "inherit",
  ref,
  className,
  ...rest
}: SortableItemProps) {
  const transition = useSortableTransition();
  const sortable = useSortable({ id, index, group, type, accept, disabled, transition });
  const { isDragging, isDropping, handleRef } = sortable;
  const Comp = asChild ? Slot : "div";
  const context = React.useMemo(() => ({ handleRef, isDragging }), [handleRef, isDragging]);
  return (
    <ItemContext.Provider value={context}>
      <Comp
        data-slot="sortable-item"
        data-dragging={isDragging || undefined}
        data-dropping={isDropping || undefined}
        {...effectProps(effect)}
        {...rest}
        ref={mergeRefs(sortable.ref, ref)}
        className={cn(
          "select-none outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          effectClass(effect),
          className,
        )}
      />
    </ItemContext.Provider>
  );
}

export interface SortableHandleProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
}

/** The grip that drags its `SortableItem`; with one, the rest of the item no longer starts a drag. */
export function SortableHandle({ asChild, className, children, ref, ...rest }: SortableHandleProps) {
  const item = useSortableItem();
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : "button"}
      aria-label={asChild ? undefined : "Drag to reorder"}
      data-slot="sortable-handle"
      {...rest}
      ref={mergeRefs(item?.handleRef, ref)}
      className={cn(
        "relative inline-flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-subtle-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing after:absolute after:-inset-1 after:content-[''] pointer-coarse:after:-inset-2 [&_svg]:size-4",
        className,
      )}
    >
      {children ?? <GripVertical aria-hidden />}
    </Comp>
  );
}

export interface SortableOverlayProps {
  /** What follows the pointer while dragging, from the dragged id. */
  children: (id: SortableId, source: Draggable) => React.ReactNode;
  className?: string;
  /** Skip the overlay for some drags (the element itself moves then). */
  disabled?: boolean | ((source: Draggable | null) => boolean);
}

/** The copy that follows the pointer; the original stays in place as a placeholder. No drop animation under reduced motion. */
export function SortableOverlay({ children, className, disabled }: SortableOverlayProps) {
  const m = useMotionPreset();
  return (
    <DragOverlay
      className={cn("pointer-events-none", className)}
      disabled={disabled}
      dropAnimation={
        m.reduced ? null : { duration: Math.round(m.duration.base * 1000), easing: "cubic-bezier(0.2, 1.1, 0.35, 1)" }
      }
    >
      {(source: Draggable) => children(source.id, source)}
    </DragOverlay>
  );
}

/**
 * The list after a drop, from the sortable's own indices (sturdier than the
 * drop target, which is empty when the pointer ends beside the list); `null`
 * when nothing moved or the drag was cancelled.
 */
export function reorder<T>(items: T[], event: DragEndEvent): T[] | null {
  const { source } = event.operation;
  if (event.canceled || !isSortable(source)) return null;
  const { initialIndex, index } = source;
  return initialIndex === index ? null : arrayMove(items, initialIndex, index);
}

export interface SortableProps<T extends { id: SortableId }> {
  value: T[];
  onValueChange: (value: T[]) => void;
  /** Read aloud while dragging. Default: the id. */
  getItemLabel?: (item: T) => string;
  instructions?: string;
  children: React.ReactNode;
}

/** The provider of one sortable list. Several lists that trade items: see the kanban. */
export function Sortable<T extends { id: SortableId }>({
  value,
  onValueChange,
  getItemLabel,
  instructions = SORTABLE_INSTRUCTIONS,
  children,
}: SortableProps<T>) {
  const latest = React.useRef(value);
  latest.current = value;
  const plugins = React.useMemo(() => {
    const label = (id: SortableId) => {
      const item = latest.current.find((i) => i.id === id);
      return item && getItemLabel ? getItemLabel(item) : String(id);
    };
    const at = (source: Draggable | null) =>
      isSortable(source) ? `position ${source.index + 1} of ${latest.current.length}` : "";
    return accessibilityPlugins(
      {
        dragstart: ({ operation: { source } }) =>
          source ? `Picked up ${label(source.id)}, ${at(source)}.` : undefined,
        dragover: ({ operation: { source } }) => (source ? `${label(source.id)} moved to ${at(source)}.` : undefined),
        dragend: ({ operation: { source }, canceled }) =>
          source
            ? canceled
              ? `Cancelled. ${label(source.id)} is back in place.`
              : `Dropped ${label(source.id)} at ${at(source)}.`
            : undefined,
      },
      instructions,
    );
  }, [getItemLabel, instructions]);
  const sensors = React.useMemo(() => sortableSensors(), []);
  return (
    <DragDropProvider
      sensors={sensors}
      plugins={plugins}
      onDragEnd={(event) => {
        const next = reorder(latest.current, event);
        if (next) onValueChange(next);
      }}
    >
      {children}
    </DragDropProvider>
  );
}

export interface SortableListProps extends React.ComponentProps<"div"> {
  orientation?: "vertical" | "horizontal" | "grid";
}

/** The container of sortable items: a column, a row or a wrapping grid. */
export function SortableList({ orientation = "vertical", className, ...rest }: SortableListProps) {
  return (
    <div
      data-slot="sortable-list"
      data-orientation={orientation}
      {...rest}
      className={cn(
        orientation === "vertical" && "flex flex-col gap-2",
        orientation === "horizontal" && "flex flex-row gap-2 overflow-x-auto",
        orientation === "grid" && "grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2",
        className,
      )}
    />
  );
}
