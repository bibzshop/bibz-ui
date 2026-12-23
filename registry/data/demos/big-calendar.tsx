import * as React from "react";
import "@/registry/data/ui/big-calendar/big-calendar.css";
import { BigCalendar, DragAndDropCalendar } from "@/registry/data/ui/big-calendar/big-calendar";

export const layout = "padded";

interface Meeting {
  id: number;
  title: string;
  start: Date;
  end: Date;
  allDay?: boolean;
  /** A series colour, as in the charts: one per kind of meeting. */
  color?: string;
}

const TEAM = "var(--chart-3)";
const PRODUCT = "var(--chart-1)";
const CLIENT = "var(--chart-2)";
const LIFE = "var(--chart-5)";

/** Monday 7 December 2026, so the demo always opens on a populated week. */
const at = (day: number, h: number, m = 0) => new Date(2026, 11, 7 + day, h, m);
const WEEK = at(0, 0);
/** The demo's own clock: Wednesday, late morning, so today and the current time show. */
const now = () => at(2, 11, 20);

const MEETINGS: Meeting[] = [
  { id: 1, title: "Team offsite", start: at(4, 0), end: at(5, 0), allDay: true, color: TEAM },
  ...[0, 1, 2, 3, 4].map((d) => ({
    id: 10 + d,
    title: "Stand-up",
    start: at(d, 9, 30),
    end: at(d, 10),
    color: TEAM,
  })),
  { id: 2, title: "Design review: billing", start: at(0, 11), end: at(0, 12), color: PRODUCT },
  { id: 3, title: "Lunch with Mei", start: at(1, 12, 30), end: at(1, 13, 30), color: LIFE },
  { id: 4, title: "Sprint planning", start: at(2, 14), end: at(2, 16), color: TEAM },
  { id: 5, title: "1:1 Tom", start: at(3, 10, 30), end: at(3, 11), color: TEAM },
  { id: 6, title: "Customer call: Acme", start: at(3, 15), end: at(3, 16), color: CLIENT },
  { id: 16, title: "Roadmap draft", start: at(1, 15), end: at(1, 17), color: PRODUCT },
  { id: 17, title: "Pricing workshop", start: at(4, 13), end: at(4, 15, 30), color: PRODUCT },
  { id: 7, title: "Release 4.2", start: at(9, 0), end: at(10, 0), allDay: true, color: PRODUCT },
  { id: 8, title: "Quarterly review", start: at(15, 14), end: at(15, 17), color: CLIENT },
  { id: 9, title: "Dentist", start: at(-3, 8), end: at(-3, 9), color: LIFE },
  { id: 18, title: "Board prep", start: at(9, 9), end: at(9, 10), color: CLIENT },
  { id: 19, title: "Hiring sync", start: at(9, 11), end: at(9, 12), color: TEAM },
  { id: 20, title: "Demo day", start: at(9, 15), end: at(9, 17), color: PRODUCT },
];

/** The hairline card the data family sits in: a 1px ring, no heavy shadow. */
const SHELL = "w-full overflow-hidden rounded-(--card-radius) bg-surface-raised shadow-[0_0_0_1px_var(--color-line)]";

export default function BigCalendarDemo() {
  return (
    <div className={SHELL}>
      <BigCalendar<Meeting>
        getNow={now}
        events={MEETINGS}
        defaultDate={WEEK}
        defaultView="week"
        scrollToTime={at(0, 8)}
        style={{ height: 680 }}
      />
    </div>
  );
}

export const variants = {
  Month: () => (
    <div className={SHELL}>
      <BigCalendar<Meeting>
        getNow={now}
        events={MEETINGS}
        defaultDate={WEEK}
        compactView={false}
        style={{ height: 600 }}
      />
    </div>
  ),
  "Day, dot matrix": () => (
    <div className={SHELL}>
      <BigCalendar<Meeting>
        getNow={now}
        events={MEETINGS}
        defaultDate={at(3, 0)}
        defaultView="day"
        compactView={false}
        mode="dot"
        scrollToTime={at(3, 9)}
        style={{ height: 600 }}
      />
    </div>
  ),
  Agenda: () => (
    <div className={SHELL}>
      <BigCalendar<Meeting>
        getNow={now}
        events={MEETINGS}
        defaultDate={WEEK}
        defaultView="agenda"
        style={{ height: 460 }}
      />
    </div>
  ),
  "Drag and drop": () => {
    const [events, setEvents] = React.useState(MEETINGS);
    const move = ({ event, start, end }: { event: Meeting; start: string | Date; end: string | Date }) =>
      setEvents((all) =>
        all.map((e) => (e.id === event.id ? { ...e, start: new Date(start), end: new Date(end) } : e)),
      );
    return (
      <div className={SHELL}>
        <DragAndDropCalendar<Meeting>
          getNow={now}
          events={events}
          defaultDate={at(1, 0)}
          defaultView="day"
          compactView={false}
          scrollToTime={at(1, 9)}
          onEventDrop={move}
          onEventResize={move}
          resizable
          style={{ height: 600 }}
        />
      </div>
    );
  },
};

export const props = [
  { name: "events", type: "TEvent[]", description: "Each with `title`, `start`, `end` and optionally `allDay`." },
  {
    name: "localizer",
    type: "DateLocalizer",
    default: "en-US date-fns",
    description: "From `createBigCalendarLocalizer(locale, weekStartsOn)`.",
  },
  { name: "defaultView / view", type: '"month" | "week" | "work_week" | "day" | "agenda"', default: '"month"' },
  {
    name: "onSelectEvent / onSelectSlot",
    type: "(event) => void / (slot) => void",
    description: "With `selectable` for drawing new events.",
  },
  {
    name: "onEventDrop / onEventResize",
    type: "({ event, start, end }) => void",
    description: "DragAndDropCalendar only.",
  },
  {
    name: "color / getEventColor",
    type: "string / (event) => string",
    default: "var(--chart-1)",
    description: "The event's series colour: tint, ring, accent and agenda dot.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "dither"',
    description: "Event fill, like ChartContainer's. Unset follows the theme's effect.",
  },
  {
    name: "compactView / compactWidth",
    type: "View | false / number",
    default: '"agenda" / 560',
    description: "Under this container width the calendar opens on this view; a month shows dots.",
  },
  { name: "…", type: "CalendarProps", description: "Every react-big-calendar prop passes through." },
];
