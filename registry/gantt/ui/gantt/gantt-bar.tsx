// Copied from ReUI (https://reui.io, gantt, radix-nova), MIT License, Copyright (c) 2025 Keenthemes Inc.
// Adapted to Bibz UI: base primitives, icon module and cn imports. See THIRD_PARTY_NOTICES.md.
// Title: Gantt Bar
// Description: The interactive gantt bar - selection, clicks, drag + resize wiring, and the consumer render slot.

"use client";

import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/registry/base/ui/context-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { CheckIcon, RepeatIcon } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn } from "@/registry/core/lib/utils";
import { type FillMark, type FillMode, fillMask, useFillInk, useFillMode } from "@/registry/data/lib/effect-fill";
import { useGantt, useGanttSelector, useGanttViewConfig } from "@/registry/gantt/ui/gantt/gantt";
import { useGanttGestures, wasRecentDrag } from "@/registry/gantt/ui/gantt/gantt-dnd";
import {
  flattenResources,
  getBaselineVariance,
  resolveEventBaseline,
  toZoned,
} from "@/registry/gantt/ui/gantt/gantt-lib";
import type { GanttOccurrence, GanttSegment } from "@/registry/gantt/ui/gantt/gantt-types";

/**
 * Bar colour presets: the theme's accent, then its eight categorical slots
 * (`--cat-1…8`, validated for light and dark). Every entry works on both
 * surfaces through the bar's alpha background + accent border.
 */
const GANTT_COLORS: Array<{ name: string; value: string }> = [
  { name: "Accent", value: "var(--primary)" },
  { name: "Blue", value: "var(--cat-1)" },
  { name: "Orange", value: "var(--cat-2)" },
  { name: "Aqua", value: "var(--cat-3)" },
  { name: "Yellow", value: "var(--cat-4)" },
  { name: "Magenta", value: "var(--cat-5)" },
  { name: "Green", value: "var(--cat-6)" },
  { name: "Violet", value: "var(--cat-7)" },
  { name: "Red", value: "var(--cat-8)" },
];

type GanttMode = FillMode;

/** What the done part is drawn with: the view's `mode`, else the effect, else the page's render. */
function useGanttMode(): FillMark {
  const viewConfig = useGanttViewConfig();
  return useFillMode(viewConfig.mode, viewConfig.effect);
}

/**
 * A fill layer in `--gantt-event-color`: a tint in plain mode, the solid colour cut into the
 * charts' own marks otherwise. `across` is the thin side in px.
 */
function useGanttFill(across: number): CSSProperties {
  const mode = useGanttMode();
  const ink = useFillInk();
  return mode === "default"
    ? { background: "color-mix(in oklab, var(--gantt-event-color) 30%, transparent)" }
    : { background: "var(--gantt-event-color)", mask: fillMask(mode, { density: 0.5, tint: 0.16, ink, across }) };
}

/* ── view-local UI state shared by the nav and the view ──────────────────
   What the pointer is reading (the header readout follows it), whether the
   task list is open, and which bars already played their entrance. Kept per
   gantt instance in a tiny external store, so a hover re-renders the readout
   only - never the grid. */

interface GanttUiState {
  /** The occurrence under the pointer or keyboard focus. */
  hovered: GanttOccurrence | null;
  /** The user's choice for the task list; null = automatic. */
  treeOpen: boolean | null;
  /** The automatic answer, written by the view: open unless the gantt is narrow. */
  autoTreeOpen: boolean;
  /** Mounted readouts; bars drop their tooltip while one reads them. */
  readouts: number;
}

interface GanttUiStore {
  get: () => GanttUiState;
  set: (patch: Partial<GanttUiState>) => void;
  subscribe: (listener: () => void) => () => void;
  /** Bars that already grew in, per scale: a remount after a drop stays put. */
  revealed: Set<string>;
}

const uiStores = new WeakMap<object, GanttUiStore>();

function createUiStore(): GanttUiStore {
  let state: GanttUiState = { hovered: null, treeOpen: null, autoTreeOpen: true, readouts: 0 };
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (patch) => {
      state = { ...state, ...patch };
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    revealed: new Set(),
  };
}

/** The UI store of the surrounding gantt. */
function useGanttUiStore(): GanttUiStore {
  const instance = useGantt();
  let store = uiStores.get(instance);
  if (!store) {
    store = createUiStore();
    uiStores.set(instance, store);
  }
  return store;
}

/** One slice of the gantt's UI state; return primitives or stable references. */
function useGanttUi<T>(select: (state: GanttUiState) => T): T {
  const store = useGanttUiStore();
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.get()),
  );
}

/** The occurrence the pointer (or keyboard focus) is on, for custom readouts. */
function useGanttHovered<TData = unknown>(): GanttOccurrence<TData> | null {
  return useGanttUi((state) => state.hovered) as GanttOccurrence<TData> | null;
}

interface GanttBarContextValue<TData = unknown> {
  occurrence: GanttOccurrence<TData>;
  segment: GanttSegment<TData>;
  isDragging: boolean;
  isSelected: boolean;
}

const GanttBarContext =
  // biome-ignore lint/suspicious/noExplicitAny: a context cannot be generic; useGanttBarContext gives the type back
  createContext<GanttBarContextValue<any> | null>(null);

/** The bar's subject; usable inside renderEvent content and bar children. */
function useGanttBarContext<TData = unknown>(): GanttBarContextValue<TData> {
  const ctx = useContext(GanttBarContext);
  if (!ctx) {
    throw new Error("useGanttBarContext must be used within <GanttBar>");
  }
  return ctx as GanttBarContextValue<TData>;
}

/** The default lane, 1.375rem: enough for the marks to tell their size. */
const BAR_PX = 22;

interface GanttBarProps<TData = unknown> extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  segment: GanttSegment<TData>;
  /** Replaces the default bar CONTENT; the wrapper stays gantt-owned. */
  children?: ReactNode;
  /**
   * The title renders beside the bar (view-owned), so the default inner
   * content is suppressed. Explicit children and renderEvent still win.
   */
  labelOutside?: boolean;
  /**
   * The owning row's title for the aria-label. Pass it when the row is in
   * scope (the internal view does); omitting falls back to a tree lookup.
   */
  rowTitle?: string;
  asChild?: boolean;
}

/**
 * One end of the bar, to pull. It rises from the middle when the bar is under the pointer, and
 * thickens under it; a touch screen has no hover, so it stays there.
 */
function ResizeHandle({
  edge,
  onPointerDown,
}: {
  edge: "start" | "end";
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
}) {
  return (
    <span
      data-slot="gantt-resize-handle"
      data-edge={edge}
      className={cn(
        "group/handle absolute inset-y-0 z-10 flex w-2.5 cursor-ew-resize items-center",
        edge === "start" ? "start-0 justify-start ps-[3px]" : "end-0 justify-end pe-[3px]",
      )}
      onPointerDown={onPointerDown}
    >
      <span
        aria-hidden
        className="h-3 w-[3px] scale-y-0 rounded-full bg-(--gantt-event-color) opacity-0 shadow-[0_0_0_1.5px_var(--gantt-bar-ground)] transition-[scale,opacity] duration-(--nerve-release) ease-(--nerve-ease-release) group-hover/gantt-bar-group:scale-y-100 group-hover/gantt-bar-group:opacity-100 group-hover/handle:scale-x-150 group-focus-visible/gantt-bar-group:scale-y-100 group-focus-visible/gantt-bar-group:opacity-100 pointer-coarse:scale-y-100 pointer-coarse:opacity-100 motion-reduced:transition-none"
      />
    </span>
  );
}

/**
 * The one interactive bar element. The wrapper owns positioning hooks, a11y,
 * selection, drag/resize listeners, and data attributes; content comes from
 * children, the root renderEvent override, or the built-in default.
 */
function GanttBar<TData = unknown>({
  segment,
  className,
  asChild = false,
  children,
  labelOutside,
  rowTitle: rowTitleProp,
  ...props
}: GanttBarProps<TData>) {
  const instance = useGantt<TData>();
  const viewConfig = useGanttViewConfig<TData>();
  const gestures = useGanttGestures<TData>();
  const ui = useGanttUiStore();
  const mode = useGanttMode();
  const fill = useGanttFill(BAR_PX);
  // a mounted readout reads the hovered bar in the header: no second,
  // floating copy of the same facts
  const readoutOn = useGanttUi((state) => state.readouts > 0);
  const { settings } = instance;
  const occurrence = segment.occurrence;
  const event = occurrence.event;
  const hover = (on: boolean) => {
    const current = ui.get().hovered;
    if (on) {
      if (current?.key !== occurrence.key) ui.set({ hovered: occurrence as GanttOccurrence });
    } else if (current?.key === occurrence.key) ui.set({ hovered: null });
  };
  // a bar that unmounts under the pointer (a drop, a scale switch) never
  // fires pointerleave: release the readout here
  const occurrenceKey = occurrence.key;
  useEffect(
    () => () => {
      if (ui.get().hovered?.key === occurrenceKey) ui.set({ hovered: null });
    },
    [ui, occurrenceKey],
  );

  const isSelected = useGanttSelector<TData, boolean>((state) => state.selection.eventKeys.includes(occurrence.key), {
    calendar: instance,
  });
  const isDragging = useGanttSelector<TData, boolean>((state) => state.drag?.occurrence.key === occurrence.key, {
    calendar: instance,
  });
  // Which gesture owns this bar: a move hides the original (the smooth clone
  // stands in for it); a resize keeps it as a faint placeholder behind the
  // dashed preview so you can see the original extent.
  const dragKind = useGanttSelector<TData, string | null>(
    (state) => (state.drag?.occurrence.key === occurrence.key ? state.drag.kind : null),
    { calendar: instance },
  );
  // Hover-only range tooltip. Focus opens are ignored (the known button+
  // tooltip flash: clicking a bar opens a dialog, focus returns, and a
  // focus-triggered tooltip would pop). Hidden while dragging/resizing.
  const [tipOpen, setTipOpen] = useState(false);
  // Gated on tipOpen: with the tooltip closed the selector returns a stable
  // false, so gesture start/end doesn't re-render every mounted bar.
  const anyInteracting = useGanttSelector<TData, boolean>(
    (state) => tipOpen && (state.drag !== null || state.slotDraft !== null),
    { calendar: instance },
  );

  const progress = typeof event.progress === "number" ? Math.min(Math.max(Math.round(event.progress), 0), 100) : null;

  // A zero-duration occurrence is a MILESTONE: the button stays the
  // interactive shell (click, select, menu, move), the diamond replaces the
  // tinted bar body, and the view keeps the title outside.
  const milestone = occurrence.end.getTime() === occurrence.start.getTime();

  // The bar only LABELS its baseline (attributes, tooltip, aria); the ghost
  // itself is view-owned chrome, because its range differs from this bar's.
  const baseline = viewConfig.baselineBars ? resolveEventBaseline(event) : null;
  const baselineVariance = baseline ? getBaselineVariance(event) : null;

  const done = progress === 100 && !milestone;
  // Over marks a name needs its own ground, like a place name on a map: only as wide as the name.
  const plate = mode !== "default" && progress !== null && progress > 0;
  const defaultContent = (
    <span
      className={cn(
        "relative flex min-w-0 items-center gap-1",
        plate && "-mx-0.5 rounded-[min(var(--gantt-bar-radius),3px)] bg-(--gantt-bar-ground) px-1 py-0.5",
      )}
    >
      {done && <CheckIcon className="size-3 shrink-0 text-(--gantt-bar-ink)" aria-hidden="true" />}
      {occurrence.isRecurring && <RepeatIcon className="size-2.5 shrink-0 opacity-70" aria-hidden="true" />}
      <span className="truncate font-medium">{event.title}</span>
      {!occurrence.allDay && segment.isStart && (
        <span className="text-muted-foreground hidden truncate @[8rem]:inline">
          {settings.i18n.functions.formatEventTime(
            toZoned(occurrence.start, settings.timeZone),
            toZoned(occurrence.end, settings.timeZone),
            occurrence.allDay,
            settings.locale,
          )}
        </span>
      )}
    </span>
  );

  const renderProps = { occurrence, segment, isDragging, isSelected };
  const content =
    children ?? viewConfig.renderEvent?.(renderProps) ?? (labelOutside || milestone ? null : defaultContent);
  // Consumer-owned content owns the WHOLE inner visualization: the built-in
  // progress fill and done mark yield so custom bars start from a blank
  // canvas (progress stays readable via data-progress/data-completed).
  const consumerOwnsContent = children !== undefined || !!viewConfig.renderEvent;

  const timeLabel = settings.i18n.functions.formatEventTime(
    toZoned(occurrence.start, settings.timeZone),
    toZoned(occurrence.end, settings.timeZone),
    occurrence.allDay,
    settings.locale,
  );
  // Memoized: a second full formatEventTime per render would double the
  // bar's formatting cost, and it cannot wait for the tooltip because the
  // label also feeds aria-label. Keyed on the instants, not the baseline
  // object - resolveEventBaseline allocates a fresh one every render.
  const baselineStartMs = baseline?.start.getTime();
  const baselineEndMs = baseline?.end.getTime();
  const plannedLabel = useMemo(
    () =>
      baselineStartMs === undefined || baselineEndMs === undefined
        ? undefined
        : settings.i18n.labels.planned(
            settings.i18n.functions.formatEventTime(
              toZoned(new Date(baselineStartMs), settings.timeZone),
              toZoned(new Date(baselineEndMs), settings.timeZone),
              occurrence.allDay,
              settings.locale,
            ),
          ),
    [baselineStartMs, baselineEndMs, occurrence.allDay, settings.i18n, settings.timeZone, settings.locale],
  );
  // name the row too: the split-pane layout carries no grid semantics.
  // The prop path is O(1); the lookup fallback is memoized so external
  // GanttBar usage never flattens the tree per render.
  const fallbackRowTitle = useMemo(
    () =>
      rowTitleProp === undefined && event.resourceId
        ? flattenResources(settings.resources).find(({ resource }) => resource.id === event.resourceId)?.resource.title
        : undefined,
    [rowTitleProp, event.resourceId, settings.resources],
  );
  const rowTitle = rowTitleProp ?? fallbackRowTitle;

  const showResize = gestures.canResize(segment);
  const resizeHandles = showResize && (
    <>
      {segment.isStart && (
        <ResizeHandle edge="start" onPointerDown={(e) => gestures.beginResize(e, segment, "start")} />
      )}
      {segment.isEnd && <ResizeHandle edge="end" onPointerDown={(e) => gestures.beginResize(e, segment, "end")} />}
    </>
  );

  const Comp = asChild ? Slot : "button";

  const barButton = (
    <Comp
      type="button"
      data-slot="gantt-bar"
      data-milestone={milestone || undefined}
      data-all-day={occurrence.allDay || undefined}
      data-recurring={occurrence.isRecurring || undefined}
      data-selected={isSelected || undefined}
      data-dragging={isDragging || undefined}
      data-drag-kind={dragKind ?? undefined}
      data-past={occurrence.end.getTime() < Date.now() || undefined}
      data-label-outside={labelOutside || undefined}
      data-progress={progress ?? undefined}
      data-completed={progress === 100 || undefined}
      data-baseline={!!baseline || undefined}
      data-baseline-variance={baselineVariance ?? undefined}
      aria-label={settings.i18n.functions.formatEventAriaLabel({
        title: event.title,
        timeLabel,
        milestoneLabel: milestone ? settings.i18n.labels.milestone : undefined,
        rowTitle,
        progressLabel: progress !== null ? settings.i18n.labels.progress(progress) : undefined,
        plannedLabel,
        continues: segment.continuesBefore || segment.continuesAfter,
      })}
      style={
        {
          "--gantt-event-color": event.color ?? "var(--color-primary)",
          // A glass surface lets the grid through; a bar must not.
          "--gantt-solid": "oklch(from var(--gantt-surface, var(--color-background)) l c h / 1)",
          // Opaque: a line that passes behind the bar never crosses its name.
          "--gantt-bar-ground": "color-mix(in oklab, var(--gantt-event-color) 13%, var(--gantt-solid))",
          "--gantt-bar-ink": "color-mix(in oklab, var(--gantt-event-color) 72%, var(--color-foreground))",
        } as CSSProperties
      }
      onPointerDown={(e: React.PointerEvent) => {
        e.stopPropagation();
        gestures.beginMove(e, segment);
      }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        if (wasRecentDrag()) return;
        instance.api.selectEvent(occurrence.key);
        settings.onEventClick?.(occurrence, e);
      }}
      onDoubleClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        settings.onEventDoubleClick?.(occurrence, e);
      }}
      data-mode={mode}
      {...props}
      onPointerEnter={(e: React.PointerEvent<HTMLButtonElement>) => {
        hover(true);
        props.onPointerEnter?.(e);
      }}
      onPointerLeave={(e: React.PointerEvent<HTMLButtonElement>) => {
        hover(false);
        props.onPointerLeave?.(e);
      }}
      onFocus={(e: React.FocusEvent<HTMLButtonElement>) => {
        hover(true);
        props.onFocus?.(e);
      }}
      onBlur={(e: React.FocusEvent<HTMLButtonElement>) => {
        hover(false);
        props.onBlur?.(e);
      }}
      className={cn(
        "group/gantt-bar-group text-foreground @container relative flex w-full min-w-0 cursor-pointer touch-none items-center gap-1.5 overflow-hidden rounded-(--gantt-bar-radius) px-2 text-start text-2xs leading-none font-medium select-none",
        "transition-[background-color,box-shadow] duration-fast",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-(--gantt-surface,var(--color-background))",
        "bg-(--gantt-bar-ground) hover:[--gantt-bar-ground:color-mix(in_oklab,var(--gantt-event-color)_20%,var(--gantt-solid))]!",
        // the outline is a layer of its own, over the done part: the style's bar line where it has
        // one, else a hairline of the series colour
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1.5px_var(--chart-bar-line),inset_0_0_0_1px_color-mix(in_oklab,var(--gantt-event-color)_34%,transparent)] after:transition-[box-shadow] after:duration-fast",
        "hover:after:shadow-[inset_0_0_0_1.5px_var(--chart-bar-line),inset_0_0_0_1px_color-mix(in_oklab,var(--gantt-event-color)_60%,transparent)]",
        // move: hide the original (the smooth cursor clone represents it)
        "data-[drag-kind=move]:opacity-0",
        // resize: keep the original event exactly, just fade it to a soft
        // placeholder behind the dashed preview - no dramatic restyle
        "data-[drag-kind=resize-end]:opacity-40 data-[drag-kind=resize-start]:opacity-40",
        "data-selected:shadow-[0_0_0_3px_color-mix(in_oklab,var(--gantt-event-color)_24%,transparent)] data-selected:after:shadow-[inset_0_0_0_1.5px_var(--gantt-event-color)]",
        /* the diamond is the milestone's body, so the shell sheds its own
           tinted fill and centers the glyph on the instant */
        milestone &&
          "justify-center overflow-visible bg-transparent px-0 after:hidden data-selected:shadow-none focus-visible:ring-offset-0",
        segment.continuesBefore && "rounded-s-none",
        segment.continuesAfter && "rounded-e-none",
        viewConfig.classNames?.event,
        className,
      )}
    >
      {milestone && !consumerOwnsContent && (
        // the filled diamond IS the milestone's body - chrome, so a custom
        // renderEvent still starts from a blank canvas (data-milestone
        // keeps the fact readable there). The surface ring lifts it off the
        // grid like a chart's active dot.
        <span
          aria-hidden
          data-slot="gantt-bar-milestone"
          className={cn(
            "size-3 shrink-0 rotate-45 rounded-[min(var(--gantt-bar-radius),3px)] bg-(--gantt-event-color) shadow-[0_0_0_2px_var(--gantt-surface,var(--color-background)),inset_0_0_0_1.5px_var(--chart-bar-line)] transition-[scale] duration-(--nerve-release) ease-(--nerve-ease-release) group-hover/gantt-bar-group:scale-115 motion-reduced:transition-none",
            isSelected &&
              "shadow-[0_0_0_2px_var(--gantt-surface,var(--color-background)),0_0_0_3.5px_var(--gantt-event-color)]",
          )}
        />
      )}
      {progress !== null && !milestone && (
        // Chrome, not content: an absolutely-positioned layer BEHIND whatever
        // the bar renders, so a consumer bar (renderEvent) keeps its completion
        // fill instead of silently losing it. Drawn like a chart's bar, in the
        // page's render, with the solid end that says where the value stops.
        <span
          aria-hidden
          data-slot="gantt-bar-progress"
          data-full={progress === 100 || undefined}
          className="pointer-events-none absolute inset-y-0 start-0"
          style={{ width: `${progress}%` }}
        >
          <span className="absolute inset-0" style={fill} />
          {progress > 0 && progress < 100 && (
            <span className="absolute inset-y-0 end-0 w-0.5 bg-(--gantt-event-color)/50" />
          )}
        </span>
      )}
      {done && labelOutside && !consumerOwnsContent && (
        // done mark: completion chrome like the fill itself, so it shows
        // for outside-label bars too (where the inner content is empty)
        <CheckIcon className="relative size-3 shrink-0 text-(--gantt-bar-ink)" aria-hidden="true" />
      )}
      {content}
      {resizeHandles}
    </Comp>
  );

  // Consumer-owned right-click menu (headless): the primitive only wires the
  // ContextMenu; the items and their handlers come entirely from the block.
  const menu = viewConfig.renderEventMenu?.(renderProps);

  // The bar is simultaneously the tooltip trigger and (when a menu exists)
  // the context-menu trigger; Radix composes both via asChild. The tooltip
  // opens only on hover: Radix has no open reason, so focus opens (the known
  // button+tooltip flash) are suppressed at the trigger via preventDefault,
  // and press already closes the tooltip in Radix.
  const trigger = menu ? (
    <ContextMenuTrigger asChild>
      <TooltipTrigger asChild onFocus={(e) => e.preventDefault()}>
        {barButton}
      </TooltipTrigger>
    </ContextMenuTrigger>
  ) : (
    <TooltipTrigger asChild onFocus={(e) => e.preventDefault()}>
      {barButton}
    </TooltipTrigger>
  );

  const barTree = (
    <TooltipProvider delayDuration={500} skipDelayDuration={300}>
      <Tooltip open={tipOpen && !anyInteracting && !readoutOn} onOpenChange={(next: boolean) => setTipOpen(next)}>
        {trigger}
        {tipOpen && !anyInteracting && !readoutOn && (
          <TooltipContent side="top" className="pointer-events-none">
            <div className="font-medium">{event.title}</div>
            <div className="opacity-80">{timeLabel}</div>
            {plannedLabel && <div className="opacity-80">{plannedLabel}</div>}
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <GanttBarContext.Provider value={{ occurrence, segment, isDragging, isSelected }}>
      {menu ? (
        <ContextMenu>
          {barTree}
          <ContextMenuContent data-slot="gantt-bar-menu" className="min-w-44">
            {menu}
          </ContextMenuContent>
        </ContextMenu>
      ) : (
        barTree
      )}
    </GanttBarContext.Provider>
  );
}

export type { GanttBarContextValue, GanttBarProps, GanttMode, GanttUiState, GanttUiStore };
export {
  GANTT_COLORS,
  GanttBar,
  useGanttBarContext,
  useGanttFill,
  useGanttHovered,
  useGanttMode,
  useGanttUi,
  useGanttUiStore,
};
