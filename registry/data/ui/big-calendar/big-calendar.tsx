/**
 * BigCalendar — the event-grid calendar (month, week, work week, day, agenda)
 * on react-big-calendar, themed by `big-calendar.css` (import it once in your
 * main stylesheet). A date-fns localizer is built in; pass `localizer` for
 * another locale or week start (`createBigCalendarLocalizer`).
 * `DragAndDropCalendar` adds moving and resizing events (`onEventDrop`,
 * `onEventResize`).
 *
 * It speaks the data family's language: a reading header (the period, and
 * the number of events in it on a `NumberRoll`), the views as a pill with a
 * sliding indicator, navigation that slides the way time moved, hairline
 * grids, events tinted in their series colour (`color` on the event, or
 * `getEventColor`), and `mode="dot" | "dither"` fills that follow the theme's
 * effect. Below `compactWidth` (its container's width, 560px by default) it
 * opens on `compactView` (the agenda) and a month folds its events into dots.
 *
 *   <BigCalendar events={events} defaultView="week" style={{ height: 640 }} />
 *
 * This is the event grid; the day / range picker is the base `calendar`.
 */

import type { Locale } from "date-fns";
import { format, getDay, parse, startOfWeek } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { motion } from "motion/react";
import * as React from "react";
import {
  Calendar,
  type CalendarProps,
  type DateLocalizer,
  type DateRange,
  dateFnsLocalizer,
  type Event,
  type Formats,
  type NavigateAction,
  type ToolbarProps,
  type View,
} from "react-big-calendar";
import dragAndDropExport, { type withDragAndDropProps } from "react-big-calendar/lib/addons/dragAndDrop";

import { Button } from "@/registry/base/ui/button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

/** A date-fns localizer for one locale; `weekStartsOn` overrides the locale's (0 = Sunday). */
export function createBigCalendarLocalizer(
  locale: Locale = enUS,
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6,
): DateLocalizer {
  const culture = locale.code ?? "en-US";
  return dateFnsLocalizer({
    format,
    parse,
    getDay,
    startOfWeek: (date: Date) =>
      startOfWeek(date, { locale, weekStartsOn: weekStartsOn ?? locale.options?.weekStartsOn }),
    locales: { [culture]: locale },
  });
}

const defaultLocalizer = createBigCalendarLocalizer();

type Culture = string | string[] | undefined;
const fmt = (date: Date, pattern: string, culture: Culture, localizer?: DateLocalizer) =>
  localizer ? localizer.format(date, pattern, culture as string) : format(date, pattern);

/** Ranges written as a person would ("December 7 – 13"), no zero-padded days. */
const range =
  (first: string, sameMonth: string, other: string) =>
  ({ start, end }: DateRange, culture?: Culture, localizer?: DateLocalizer) => {
    const same = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
    return `${fmt(start, first, culture, localizer)} – ${fmt(end, same ? sameMonth : other, culture, localizer)}`;
  };

/** The headers in the data family's register; a caller's `formats` win key by key. */
const BIBZ_FORMATS: Formats = {
  dayFormat: "EEE d",
  weekdayFormat: "EEE",
  dateFormat: "d",
  timeGutterFormat: "h a",
  dayHeaderFormat: "EEEE, MMMM d",
  dayRangeHeaderFormat: range("MMMM d", "d", "MMMM d"),
  agendaHeaderFormat: range("MMM d", "d, yyyy", "MMM d, yyyy"),
  agendaDateFormat: "EEE, MMM d",
  agendaTimeRangeFormat: ({ start, end }: DateRange, culture?: Culture, localizer?: DateLocalizer) =>
    `${fmt(start, "h:mm", culture, localizer)} – ${fmt(end, "h:mm a", culture, localizer)}`,
};

export type BigCalendarMode = "default" | "dot" | "dither";

interface BigCalendarOwnProps<TEvent extends object> {
  localizer?: DateLocalizer;
  /** Event fill, like `ChartContainer`'s. Unset follows the theme's effect. */
  mode?: BigCalendarMode;
  /** Material effect modifier (also feeds `mode` when `mode` is omitted). Default `"inherit"`. */
  effect?: EffectProp;
  /** An event's series colour; default `event.color`, then `var(--chart-1)`. */
  getEventColor?: (event: TEvent) => string | undefined;
  /** The view a narrow calendar opens on, until a view is picked; false keeps `defaultView`. */
  compactView?: View | false;
  /** Container width (px) under which the calendar is compact. Default 560. */
  compactWidth?: number;
  /** The word after the header's rolling count. Default "event" / "events". */
  countLabel?: (count: number) => string;
}

export type BigCalendarProps<TEvent extends object = Event, TResource extends object = object> = Omit<
  CalendarProps<TEvent, TResource>,
  "localizer"
> &
  BigCalendarOwnProps<TEvent>;

interface ToolbarContextValue {
  count: number;
  countLabel: (count: number) => string;
}

const defaultCountLabel = (count: number) => (count === 1 ? "event" : "events");

const ToolbarContext = React.createContext<ToolbarContextValue>({ count: 0, countLabel: defaultCountLabel });

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

type Accessor<TEvent> = keyof TEvent | ((event: TEvent) => unknown) | undefined;

function readDate<TEvent extends object>(event: TEvent, accessor: Accessor<TEvent>, fallback: string): Date | null {
  const raw =
    typeof accessor === "function"
      ? accessor(event)
      : (event as Record<string, unknown>)[(accessor as string | undefined) ?? fallback];
  if (raw instanceof Date) return raw;
  if (typeof raw === "string" || typeof raw === "number") return new Date(raw);
  return null;
}

/** The period a view shows, for the header's count (the month, not its 6-week grid). */
function viewRange(
  localizer: DateLocalizer,
  view: View,
  date: Date,
  agendaLength: number,
  culture: string,
): [Date, Date] {
  if (view === "month") return [localizer.startOf(date, "month"), localizer.endOf(date, "month")];
  const day = localizer.startOf(date, "day");
  if (view === "day") return [day, localizer.endOf(date, "day")];
  if (view === "agenda") return [day, localizer.endOf(localizer.add(day, agendaLength - 1, "day"), "day")];
  const back = (date.getDay() - localizer.startOfWeek(culture) + 7) % 7;
  const start = localizer.add(day, -back, "day");
  return [start, localizer.endOf(localizer.add(start, 6, "day"), "day")];
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return (
    document.documentElement.dataset.motion === "reduced" ||
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * The shared machinery of both calendars: date and view kept here (still
 * controlled when the caller passes them), the compact switch, the header's
 * count, the series colours and the slide on navigation.
 */
function useBibzCalendar<TEvent extends object, TResource extends object>(props: BigCalendarProps<TEvent, TResource>) {
  const {
    localizer = defaultLocalizer,
    mode: modeProp,
    effect: effectProp = "inherit",
    getEventColor,
    compactView = "agenda",
    compactWidth = 560,
    countLabel = defaultCountLabel,
    date: dateProp,
    defaultDate,
    view: viewProp,
    defaultView,
    onNavigate,
    onView,
    components,
    eventPropGetter,
    formats,
    messages,
    views = ["month", "week", "day", "agenda"],
    ...rest
  } = props;

  const activeEffect = useActiveEffect(effectProp);
  const mode: BigCalendarMode =
    modeProp ?? (activeEffect === "dot" ? "dot" : activeEffect === "dither" ? "dither" : "default");

  const rootRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const compact = width > 0 && width < compactWidth;

  const [innerDate, setInnerDate] = React.useState<Date>(() => (defaultDate ? new Date(defaultDate) : new Date()));
  const date = dateProp ? new Date(dateProp) : innerDate;
  const [pickedView, setPickedView] = React.useState<View | null>(null);
  const viewNames = (
    Array.isArray(views) ? views : (Object.keys(views) as View[]).filter((name) => views[name])
  ) as View[];
  const view: View =
    viewProp ??
    pickedView ??
    (compact && compactView && viewNames.includes(compactView)
      ? compactView
      : (defaultView ?? viewNames[0] ?? "month"));

  // which way time moved, read by the slide below
  const travel = React.useRef<{ dir: number; kind: "date" | "view" } | null>(null);

  const handleNavigate = (next: Date, nextView: View, action: NavigateAction) => {
    travel.current = { dir: Math.sign(next.getTime() - date.getTime()), kind: "date" };
    if (dateProp === undefined) setInnerDate(next);
    onNavigate?.(next, nextView, action);
  };
  const handleView = (next: View) => {
    travel.current = { dir: 0, kind: "view" };
    if (viewProp === undefined) setPickedView(next);
    onView?.(next);
  };

  const dateKey = date.getTime();
  // biome-ignore lint/correctness/useExhaustiveDependencies: replays on a date or view change only
  React.useLayoutEffect(() => {
    const move = travel.current;
    travel.current = null;
    if (!move || prefersReducedMotion()) return;
    const body = rootRef.current?.querySelector<HTMLElement>(".rbc-month-view, .rbc-time-view, .rbc-agenda-view");
    if (!body) return;
    const from =
      move.kind === "date" && move.dir !== 0
        ? { transform: `translateX(${move.dir * 24}px)`, opacity: 0 }
        : { transform: "translateY(6px) scale(0.995)", opacity: 0 };
    body.animate([from, { transform: "none", opacity: 1 }], { duration: 260, easing: EASE_OUT });
  }, [dateKey, view]);

  // The library puts table roles on a time grid that is no table: its "row" holds no cell.
  React.useLayoutEffect(() => {
    const parts = rootRef.current?.querySelectorAll(
      ".rbc-time-view :is([role=row], [role=rowgroup], [role=columnheader])",
    );
    for (const el of parts ?? []) {
      el.removeAttribute("role");
      el.removeAttribute("aria-sort");
    }
  });

  const agendaLength = (rest as { length?: number }).length ?? 30;
  const { events, startAccessor, endAccessor, culture } = rest;
  const count = React.useMemo(() => {
    const [start, end] = viewRange(localizer, view, date, agendaLength, culture ?? "");
    let n = 0;
    for (const event of events ?? []) {
      const from = readDate(event, startAccessor as Accessor<TEvent>, "start");
      const to = readDate(event, endAccessor as Accessor<TEvent>, "end") ?? from;
      if (from && to && from <= end && to >= start) n += 1;
    }
    return n;
  }, [localizer, view, date, agendaLength, events, startAccessor, endAccessor, culture]);

  const toolbarValue = React.useMemo<ToolbarContextValue>(() => ({ count, countLabel }), [count, countLabel]);

  const mergedComponents = React.useMemo(() => ({ toolbar: BigCalendarToolbar, ...components }), [components]);
  const mergedMessages = React.useMemo(() => ({ allDay: "All day", ...messages }), [messages]);
  const mergedFormats = React.useMemo(() => ({ ...BIBZ_FORMATS, ...formats }), [formats]);

  const propGetter = React.useCallback(
    (event: TEvent, start: Date, end: Date, isSelected: boolean) => {
      const own = eventPropGetter?.(event, start, end, isSelected) ?? {};
      const color =
        getEventColor?.(event) ?? ((event as { color?: unknown }).color as string | undefined) ?? "var(--chart-1)";
      return {
        ...own,
        className: cn("bibz-event", own.className),
        style: { "--event-series": color, ...own.style } as React.CSSProperties,
      };
    },
    [eventPropGetter, getEventColor],
  );

  return {
    rootRef,
    rootProps: {
      "data-slot": "big-calendar",
      "data-mode": mode,
      "data-compact": compact || undefined,
      ...effectProps(effectProp),
      className: cn("bibz-big-calendar @container/big-calendar", effectClass(effectProp)),
    },
    toolbarValue,
    calendarProps: {
      ...rest,
      localizer,
      date,
      view,
      views,
      onNavigate: handleNavigate,
      onView: handleView,
      components: mergedComponents,
      formats: mergedFormats,
      messages: mergedMessages,
      eventPropGetter: propGetter,
    },
  };
}

export function BigCalendar<TEvent extends object = Event, TResource extends object = object>(
  props: BigCalendarProps<TEvent, TResource>,
) {
  const { rootRef, rootProps, toolbarValue, calendarProps } = useBibzCalendar(props);
  return (
    <div ref={rootRef} {...rootProps}>
      <ToolbarContext.Provider value={toolbarValue}>
        <Calendar<TEvent, TResource> {...(calendarProps as CalendarProps<TEvent, TResource>)} />
      </ToolbarContext.Provider>
    </div>
  );
}

const VIEW_KEYS = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];

/**
 * The header in the chart family's grammar: the view as a small label, the
 * period large, the number of events in it rolling underneath; then the
 * period controls and the views as a pill radiogroup with a sliding
 * indicator. Replace it through `components.toolbar`, hide it with
 * `toolbar={false}`.
 */
export function BigCalendarToolbar<TEvent extends object = Event, TResource extends object = object>({
  label,
  view,
  views,
  onNavigate,
  onView,
  localizer,
}: ToolbarProps<TEvent, TResource>) {
  const { count, countLabel } = React.useContext(ToolbarContext);
  const preset = useMotionPreset();
  const pill = `${React.useId()}-view`;
  const messages = localizer.messages;
  const names = (Array.isArray(views) ? views : (Object.keys(views) as View[])) as View[];
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!VIEW_KEYS.includes(e.key)) return;
    e.preventDefault();
    const index = names.indexOf(view);
    const last = names.length - 1;
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? last
          : e.key === "ArrowRight" || e.key === "ArrowDown"
            ? (index + 1) % names.length
            : (index - 1 + names.length) % names.length;
    const target = names[next];
    if (!target) return;
    onView(target);
    refs.current[next]?.focus();
  };

  return (
    <div
      data-slot="big-calendar-toolbar"
      className="border-line flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b px-4 pt-4 pb-3 @md/big-calendar:px-5 @md/big-calendar:pt-5"
    >
      <div className="min-w-0">
        <div className="text-muted-foreground text-xs leading-5 @md/big-calendar:text-[0.8125rem]">
          {messages[view] ?? view}
        </div>
        <div
          aria-live="polite"
          className="text-foreground truncate text-[1.375rem] leading-8 font-medium tracking-[-0.03em] @md/big-calendar:text-[1.625rem]"
        >
          {label}
        </div>
        <div className="text-muted-foreground flex items-center gap-1 text-2xs leading-5 tabular-nums @md/big-calendar:text-xs">
          <NumberRoll value={count} from={0} className="text-foreground items-center font-medium" />
          <span>{countLabel(count)}</span>
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-1.5 @2xl/big-calendar:w-auto">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={String(messages.previous ?? "Previous")}
            onClick={() => onNavigate("PREV")}
          >
            <ChevronLeftIcon className="size-4" aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onNavigate("TODAY")}>
            {messages.today ?? "Today"}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={String(messages.next ?? "Next")}
            onClick={() => onNavigate("NEXT")}
          >
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>
        {names.length > 1 && (
          <div
            role="radiogroup"
            aria-label="View"
            data-slot="big-calendar-views"
            onKeyDown={onKeyDown}
            className="bg-muted/60 relative ms-auto inline-flex h-7 shrink-0 items-center rounded-full p-0.5 shadow-[inset_0_0_0_1px_var(--color-line-subtle)]"
          >
            {names.map((name, index) => {
              const active = name === view;
              return (
                <button
                  key={name}
                  ref={(el) => {
                    refs.current[index] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  data-active={active || undefined}
                  onClick={() => onView(name)}
                  className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 data-active:text-foreground relative h-6 rounded-full px-2.5 text-xs font-medium transition-colors duration-base outline-none focus-visible:ring-2"
                >
                  {active && (
                    <motion.span
                      aria-hidden
                      layoutId={pill}
                      className="bg-surface-raised surface-raised absolute inset-0 rounded-full shadow-[0_0_0_1px_var(--color-line)]"
                      transition={preset.reduced ? { duration: 0 } : preset.spring.snappy}
                    />
                  )}
                  <span className="relative">{messages[name] ?? name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The addon ships only as Babel CJS: an ESM bundler may hand the default import
 * the whole `module.exports` while the typings promise the function. Take
 * `.default` when it is there.
 */
const withDragAndDrop: typeof dragAndDropExport =
  (dragAndDropExport as unknown as { default?: typeof dragAndDropExport }).default ?? dragAndDropExport;

const DnDCalendar = withDragAndDrop(Calendar as React.ComponentType<CalendarProps<object, object>>);

export type DragAndDropCalendarProps<
  TEvent extends object = Event,
  TResource extends object = object,
> = BigCalendarProps<TEvent, TResource> & withDragAndDropProps<TEvent, TResource>;

export function DragAndDropCalendar<TEvent extends object = Event, TResource extends object = object>(
  props: DragAndDropCalendarProps<TEvent, TResource>,
) {
  const { rootRef, rootProps, toolbarValue, calendarProps } = useBibzCalendar<TEvent, TResource>(props);
  const Typed = DnDCalendar as unknown as React.ComponentType<
    CalendarProps<TEvent, TResource> & withDragAndDropProps<TEvent, TResource>
  >;
  return (
    <div ref={rootRef} {...rootProps}>
      <ToolbarContext.Provider value={toolbarValue}>
        <Typed {...(calendarProps as CalendarProps<TEvent, TResource> & withDragAndDropProps<TEvent, TResource>)} />
      </ToolbarContext.Provider>
    </div>
  );
}

export type { Event as BigCalendarEvent, View as BigCalendarView } from "react-big-calendar";
