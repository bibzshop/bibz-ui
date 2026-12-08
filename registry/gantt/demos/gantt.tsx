import { addDays, startOfDay, startOfWeek } from "date-fns";
import { useMemo } from "react";

import { Gantt } from "@/registry/gantt/ui/gantt/gantt";
import { GanttNav } from "@/registry/gantt/ui/gantt/gantt-nav";
import type { GanttEvent, GanttResource } from "@/registry/gantt/ui/gantt/gantt-types";
import { GanttView } from "@/registry/gantt/ui/gantt/gantt-view";

/** A website relaunch: four phases, each a group of tasks. */
const RESOURCES: GanttResource[] = [
  {
    id: "discovery",
    title: "Discovery",
    children: [
      { id: "interviews", title: "User interviews" },
      { id: "audit", title: "Content audit" },
    ],
  },
  {
    id: "design",
    title: "Design",
    children: [
      { id: "wireframes", title: "Wireframes" },
      { id: "visual", title: "Visual design" },
      { id: "design-review", title: "Design sign-off" },
    ],
  },
  {
    id: "build",
    title: "Build",
    children: [
      { id: "frontend", title: "Front end" },
      { id: "cms", title: "CMS migration" },
      { id: "qa", title: "QA and accessibility" },
    ],
  },
  {
    id: "launch",
    title: "Launch",
    children: [
      { id: "beta", title: "Private beta" },
      { id: "go-live", title: "Go live" },
    ],
  },
];

/** Offsets straddle today, so done, running and planned work all show. */
function buildSchedule(anchor: Date): GanttEvent[] {
  const week = startOfWeek(startOfDay(anchor), { weekStartsOn: 1 });
  const day = (offset: number) => addDays(week, offset);
  const task = (
    resourceId: string,
    title: string,
    from: number,
    days: number,
    color: string,
    progress: number,
    extra: Partial<GanttEvent> = {},
  ): GanttEvent => ({
    id: `task-${resourceId}`,
    title,
    start: day(from),
    end: day(from + days),
    allDay: true,
    resourceId,
    color,
    progress,
    ...extra,
  });
  return [
    task("interviews", "User interviews", -42, 12, "var(--cat-1)", 100),
    task("audit", "Content audit", -35, 14, "var(--cat-1)", 100),
    task("wireframes", "Wireframes", -24, 14, "var(--cat-7)", 100, {
      baselineStart: day(-28),
      baselineEnd: day(-14),
    }),
    task("visual", "Visual design", -12, 19, "var(--cat-7)", 70),
    task("design-review", "Sign-off", 8, 0, "var(--cat-7)", 0),
    task("frontend", "Front end", 0, 28, "var(--cat-3)", 25),
    task("cms", "CMS migration", 10, 21, "var(--cat-4)", 0),
    task("qa", "QA and accessibility", 24, 14, "var(--cat-2)", 0),
    task("beta", "Private beta", 35, 10, "var(--primary)", 0),
    task("go-live", "Go live", 46, 0, "var(--primary)", 0),
  ];
}

export default function GanttDemo() {
  const events = useMemo(() => buildSchedule(new Date()), []);
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)">
      <Gantt
        defaultEvents={events}
        resources={RESOURCES}
        defaultScale="quarter"
        treePanel={{ width: 200 }}
        className="h-[460px] w-full"
      >
        <GanttNav />
        <GanttView />
      </Gantt>
    </div>
  );
}

export const layout = "padded";

function MonthScale() {
  const events = useMemo(() => buildSchedule(new Date()), []);
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised">
      <Gantt
        defaultEvents={events}
        resources={RESOURCES}
        defaultScale="month"
        treePanel={{ width: 160 }}
        className="h-[360px] w-full"
      >
        <GanttNav />
        <GanttView />
      </Gantt>
    </div>
  );
}

export const variants = { "Month scale": MonthScale };

export const props = [
  { name: "resources", type: "GanttResource[]", description: "The tree of rows: groups with children, or flat lanes." },
  { name: "events / defaultEvents", type: "GanttEvent[]", description: "Controlled or uncontrolled bars." },
  { name: "defaultScale", type: '"day" | "week" | "month" | "quarter" | "year"', description: "The initial zoom." },
  { name: "treePanel", type: "{ width?: number }", description: "The resource tree on the left." },
  { name: "apiRef", type: "RefObject<GanttApi>", description: "Imperative API: addEvent, getEvents, scroll…" },
  {
    name: "onEventsChange",
    type: "(events) => void",
    description: "Called with the new events after a move, resize or create.",
  },
];
