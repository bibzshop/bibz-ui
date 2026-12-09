/**
 * BigCalendar — the event-grid calendar (month, week, work week, day, agenda)
 * on react-big-calendar, themed by `big-calendar.css` (import it once in your
 * main stylesheet). A date-fns localizer is built in; pass `localizer` for
 * another locale or week start (`createBigCalendarLocalizer`).
 * `DragAndDropCalendar` adds moving and resizing events (`onEventDrop`,
 * `onEventResize`).
 *
 *   <BigCalendar events={events} defaultView="week" style={{ height: 640 }} />
 *
 * This is the event grid; the day / range picker is the base `calendar`.
 */
import type * as React from "react";
import { format, getDay, parse, startOfWeek } from "date-fns";
import type { Locale } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { Calendar, type CalendarProps, dateFnsLocalizer, type DateLocalizer, type Event } from "react-big-calendar";
import dragAndDropExport, { type withDragAndDropProps } from "react-big-calendar/lib/addons/dragAndDrop";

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

export type BigCalendarProps<TEvent extends object = Event, TResource extends object = object> = Omit<
  CalendarProps<TEvent, TResource>,
  "localizer"
> & { localizer?: DateLocalizer };

export function BigCalendar<TEvent extends object = Event, TResource extends object = object>({
  localizer = defaultLocalizer,
  ...props
}: BigCalendarProps<TEvent, TResource>) {
  return <Calendar<TEvent, TResource> localizer={localizer} {...props} />;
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

export function DragAndDropCalendar<TEvent extends object = Event, TResource extends object = object>({
  localizer = defaultLocalizer,
  ...props
}: DragAndDropCalendarProps<TEvent, TResource>) {
  const Typed = DnDCalendar as unknown as React.ComponentType<
    CalendarProps<TEvent, TResource> & withDragAndDropProps<TEvent, TResource>
  >;
  return <Typed localizer={localizer} {...props} />;
}

export type { Event as BigCalendarEvent, View as BigCalendarView } from "react-big-calendar";
