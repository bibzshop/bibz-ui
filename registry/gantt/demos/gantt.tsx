import { addDays, startOfDay, startOfWeek } from "date-fns";
import { useMemo, useSyncExternalStore } from "react";

import { Gantt } from "@/registry/gantt/ui/gantt/gantt";
import { GanttNav } from "@/registry/gantt/ui/gantt/gantt-nav";
import type { GanttEvent, GanttResource } from "@/registry/gantt/ui/gantt/gantt-types";
import { GanttView } from "@/registry/gantt/ui/gantt/gantt-view";

/** A website relaunch: four phases, each a group of tasks. */
const RESOURCES: GanttResource[] = [
  {
    id: "discovery",
    title: "Discovery",
    color: "var(--chart-2)",
    children: [
      { id: "interviews", title: "User interviews" },
      { id: "audit", title: "Content audit" },
    ],
  },
  {
    id: "design",
    title: "Design",
    color: "var(--chart-1)",
    children: [
      { id: "wireframes", title: "Wireframes" },
      { id: "visual", title: "Visual design" },
      { id: "design-review", title: "Design sign-off" },
    ],
  },
  {
    id: "build",
    title: "Build",
    color: "var(--chart-3)",
    children: [
      { id: "frontend", title: "Front end" },
      { id: "cms", title: "CMS migration" },
      { id: "qa", title: "QA and accessibility" },
    ],
  },
  {
    id: "launch",
    title: "Launch",
    color: "var(--chart-5)",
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
  // series colours, as in the charts: one per phase
  const discovery = "var(--chart-2)";
  const design = "var(--chart-1)";
  const build = "var(--chart-3)";
  const launch = "var(--chart-5)";
  return [
    task("interviews", "User interviews", -30, 12, discovery, 100),
    task("audit", "Content audit", -24, 12, discovery, 100),
    task("wireframes", "Wireframes", -16, 12, design, 100, {
      baselineStart: day(-19),
      baselineEnd: day(-7),
      dependencies: ["task-interviews"],
    }),
    task("visual", "Visual design", -3, 16, design, 55, { dependencies: ["task-wireframes"] }),
    task("design-review", "Sign-off", 13, 0, design, 0, { dependencies: ["task-visual"] }),
    task("frontend", "Front end", 2, 26, build, 20),
    task("cms", "CMS migration", 11, 18, build, 0),
    task("qa", "QA and accessibility", 24, 12, build, 0, { dependencies: ["task-frontend"] }),
    task("beta", "Private beta", 33, 9, launch, 0, { dependencies: ["task-qa"] }),
    task("go-live", "Go live", 43, 0, launch, 0, { dependencies: ["task-beta"] }),
  ];
}

/** The hairline card the data family sits in: a 1px ring, no heavy shadow. */
const SHELL = "w-full overflow-hidden rounded-(--card-radius) bg-surface-raised shadow-[0_0_0_1px_var(--color-line)]";

const PHONE = "(max-width: 639px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const usePhone = () =>
  useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );

/** Fills the stage: the viewport minus the demo's padding, never a stub. */
const HEIGHT = "h-[clamp(480px,calc(100dvh-4rem),780px)] w-full";

export default function GanttDemo() {
  const phone = usePhone();
  const events = useMemo(() => buildSchedule(new Date()), []);
  return (
    <div className={SHELL}>
      <Gantt
        defaultEvents={events}
        resources={RESOURCES}
        defaultScale="quarter"
        defaultZoom={phone ? 0.25 : 0.5}
        zoomRange={phone ? { min: 0.25 } : undefined}
        treePanel={{ width: 200 }}
        className={HEIGHT}
      >
        <GanttNav />
        <GanttView />
      </Gantt>
    </div>
  );
}

export const layout = "padded";

function QuarterDither() {
  const phone = usePhone();
  const events = useMemo(() => buildSchedule(new Date()), []);
  return (
    <div className={SHELL}>
      <Gantt
        defaultEvents={events}
        resources={RESOURCES}
        defaultScale="quarter"
        defaultZoom={phone ? 0.25 : 0.5}
        zoomRange={phone ? { min: 0.25 } : undefined}
        treePanel={{ width: 160 }}
        mode="dither"
        className={HEIGHT}
      >
        <GanttNav />
        <GanttView />
      </Gantt>
    </div>
  );
}

export const variants = { "Quarter, dither": QuarterDither };

export const props = [
  { name: "resources", type: "GanttResource[]", description: "The tree of rows: groups with children, or flat lanes." },
  { name: "events / defaultEvents", type: "GanttEvent[]", description: "Controlled or uncontrolled bars." },
  { name: "defaultScale", type: '"day" | "week" | "month" | "quarter" | "year"', description: "The initial zoom." },
  {
    name: "treePanel",
    type: "{ width?: number }",
    description: "The resource tree on the left; folds away on a narrow gantt.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "dither"',
    description: "Bar fill, like ChartContainer's. Unset follows the theme's effect.",
  },
  { name: "apiRef", type: "RefObject<GanttApi>", description: "Imperative API: addEvent, getEvents, scroll…" },
  {
    name: "onEventsChange",
    type: "(events) => void",
    description: "Called with the new events after a move, resize or create.",
  },
];
