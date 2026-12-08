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
}

/** Monday 7 December 2026, so the demo always opens on a populated week. */
const at = (day: number, h: number, m = 0) => new Date(2026, 11, 7 + day, h, m);
const WEEK = at(0, 0);

const MEETINGS: Meeting[] = [
  { id: 1, title: "Team offsite", start: at(4, 0), end: at(5, 0), allDay: true },
  ...[0, 1, 2, 3, 4].map((d) => ({ id: 10 + d, title: "Stand-up", start: at(d, 9, 30), end: at(d, 9, 45) })),
  { id: 2, title: "Design review: billing", start: at(0, 11), end: at(0, 12) },
  { id: 3, title: "Lunch with Mei", start: at(1, 12, 30), end: at(1, 13, 30) },
  { id: 4, title: "Sprint planning", start: at(2, 14), end: at(2, 16) },
  { id: 5, title: "1:1 Tom", start: at(3, 10), end: at(3, 10, 30) },
  { id: 6, title: "Customer call: Acme", start: at(3, 15), end: at(3, 16) },
  { id: 7, title: "Release 4.2", start: at(9, 0), end: at(10, 0), allDay: true },
  { id: 8, title: "Quarterly review", start: at(15, 14), end: at(15, 17) },
  { id: 9, title: "Dentist", start: at(-3, 8), end: at(-3, 9) },
];

export default function BigCalendarDemo() {
  return (
    <BigCalendar<Meeting>
      events={MEETINGS}
      defaultDate={WEEK}
      defaultView="week"
      scrollToTime={at(0, 8)}
      style={{ height: 640 }}
    />
  );
}

export const variants = {
  Month: () => <BigCalendar<Meeting> events={MEETINGS} defaultDate={WEEK} style={{ height: 560 }} />,
  Agenda: () => (
    <BigCalendar<Meeting> events={MEETINGS} defaultDate={WEEK} defaultView="agenda" style={{ height: 420 }} />
  ),
  "Drag and drop": () => {
    const [events, setEvents] = React.useState(MEETINGS);
    const move = ({ event, start, end }: { event: Meeting; start: string | Date; end: string | Date }) =>
      setEvents((all) =>
        all.map((e) => (e.id === event.id ? { ...e, start: new Date(start), end: new Date(end) } : e)),
      );
    return (
      <DragAndDropCalendar<Meeting>
        events={events}
        defaultDate={WEEK}
        defaultView="week"
        scrollToTime={at(0, 8)}
        onEventDrop={move}
        onEventResize={move}
        resizable
        style={{ height: 560 }}
      />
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
  { name: "…", type: "CalendarProps", description: "Every react-big-calendar prop passes through." },
];
