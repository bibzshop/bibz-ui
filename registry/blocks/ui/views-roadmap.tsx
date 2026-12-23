"use client";

/**
 * ViewsRoadmap — Notion-style multi-view project database combining
 * `DataTable`, `Kanban`, `Gantt`, and `BigCalendar` behind one shared
 * `DataView` tab bar, search, faceted filters, sorting, and detail sheet.
 *
 * Moving a card in Kanban, editing inline in Table, or rescheduling on
 * Calendar updates the same shared task state across every view. The calendar
 * needs `big-calendar.css` (see the big-calendar item).
 *
 *   <ViewsRoadmap tasks={items} onTasksChange={save} />
 */
import { addDays, format, startOfWeek } from "date-fns";
import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";

import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "@/registry/base/ui/description-list";
import { Progress } from "@/registry/base/ui/progress";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { personInitials, personTone } from "@/registry/blocks/lib/person-tone";
import { PriorityMark } from "@/registry/blocks/lib/priority-mark";
import {
  Calendar,
  ChartGantt,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  Eye,
  Kanban as KanbanIcon,
  Table2,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DragAndDropCalendar } from "@/registry/data/ui/big-calendar/big-calendar";
import { DataTable } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";
import { type DataViewDefinition, DataViews } from "@/registry/data/ui/data-view";
import {
  Kanban,
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  type KanbanMove,
  KanbanOverlay,
  type KanbanValue,
} from "@/registry/data/ui/kanban";
import { Gantt } from "@/registry/gantt/ui/gantt/gantt";
import { GanttNav } from "@/registry/gantt/ui/gantt/gantt-nav";
import type { GanttEvent, GanttResource } from "@/registry/gantt/ui/gantt/gantt-types";
import { GanttView } from "@/registry/gantt/ui/gantt/gantt-view";

export type RoadmapStatus = "backlog" | "todo" | "in-progress" | "review" | "done";
export type RoadmapPriority = "urgent" | "high" | "medium" | "low";
export type RoadmapTaskArea = "platform" | "design" | "ai" | "growth";

export interface RoadmapTask {
  readonly id: string;
  readonly key: string;
  readonly title: string;
  readonly summary: string;
  readonly area: RoadmapTaskArea;
  readonly status: RoadmapStatus;
  readonly priority: RoadmapPriority;
  readonly owner: string;
  readonly progress: number;
  readonly start: Date;
  readonly end: Date;
}

const STATUS_META: Record<RoadmapStatus, { label: string; color: "grey" | "sky" | "blue" | "amber" | "green" }> = {
  backlog: { label: "Backlog", color: "grey" },
  todo: { label: "To do", color: "sky" },
  "in-progress": { label: "In progress", color: "blue" },
  review: { label: "In review", color: "amber" },
  done: { label: "Done", color: "green" },
};

const STATUS_ICON: Record<RoadmapStatus, React.ReactNode> = {
  backlog: <CircleDashed className="text-subtle-foreground" />,
  todo: <Circle className="text-info" />,
  "in-progress": <CircleDot className="text-warning" />,
  review: <Eye className="text-primary" />,
  done: <CircleCheck className="text-success" />,
};

const AREA_META: Record<RoadmapTaskArea, { label: string; token: string }> = {
  platform: { label: "Platform", token: "var(--cat-1)" },
  design: { label: "Design", token: "var(--cat-7)" },
  ai: { label: "AI", token: "var(--cat-3)" },
  growth: { label: "Growth", token: "var(--cat-2)" },
};

const PRIORITY_LABEL: Record<RoadmapPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const STATUS_ORDER: readonly RoadmapStatus[] = ["backlog", "todo", "in-progress", "review", "done"];

function seedTasks(): RoadmapTask[] {
  const anchor = startOfWeek(new Date(), { weekStartsOn: 1 });
  const span = (offsetDays: number, lenDays: number) => ({
    start: addDays(anchor, offsetDays),
    end: addDays(anchor, offsetDays + lenDays),
  });

  return [
    {
      id: "t1",
      key: "UI-201",
      title: "Dark mode for the web app",
      summary: "Every screen follows the system setting, with a switch in Appearance.",
      area: "design",
      status: "in-progress",
      priority: "urgent",
      owner: "Lea Martin",
      progress: 72,
      ...span(-3, 9),
    },
    {
      id: "t2",
      key: "UI-204",
      title: "Saved views on lists",
      summary: "Filters, sort and layout kept under a name, for one person or the team.",
      area: "platform",
      status: "review",
      priority: "high",
      owner: "Sam Okafor",
      progress: 88,
      ...span(-1, 6),
    },
    {
      id: "t3",
      key: "AI-118",
      title: "Sources in AI answers",
      summary: "Each answer links the pages it was written from.",
      area: "ai",
      status: "in-progress",
      priority: "high",
      owner: "Mei Lin",
      progress: 45,
      ...span(1, 8),
    },
    {
      id: "t4",
      key: "UI-209",
      title: "New icon set",
      summary: "One stroke width, two sizes, names shared with the design files.",
      area: "design",
      status: "done",
      priority: "medium",
      owner: "Lea Martin",
      progress: 100,
      ...span(-7, 5),
    },
    {
      id: "t5",
      key: "PLT-88",
      title: "EU data region",
      summary: "Workspaces choose where their files and backups live.",
      area: "platform",
      status: "todo",
      priority: "high",
      owner: "Tom Becker",
      progress: 10,
      ...span(4, 7),
    },
    {
      id: "t6",
      key: "GRW-41",
      title: "Template gallery",
      summary: "Twenty starting points, previewed before they are added.",
      area: "growth",
      status: "todo",
      priority: "medium",
      owner: "Ana Ruiz",
      progress: 15,
      ...span(6, 8),
    },
    {
      id: "t7",
      key: "AI-122",
      title: "Meeting summaries",
      summary: "A recap with decisions and owners, posted after each call.",
      area: "ai",
      status: "backlog",
      priority: "low",
      owner: "Mei Lin",
      progress: 0,
      ...span(11, 6),
    },
    {
      id: "t8",
      key: "PLT-93",
      title: "Faster search",
      summary: "First results under 200 ms on workspaces of a million pages.",
      area: "platform",
      status: "done",
      priority: "medium",
      owner: "Sam Okafor",
      progress: 100,
      ...span(-5, 4),
    },
    {
      id: "t9",
      key: "GRW-47",
      title: "Self-serve team preset export",
      summary: "A team copies its settings to a new workspace in one click.",
      area: "growth",
      status: "review",
      priority: "medium",
      owner: "Ana Ruiz",
      progress: 90,
      ...span(0, 5),
    },
  ];
}

const TABLE_PROFILE = defineGrid<RoadmapTask>({
  id: "views-roadmap",
  columns: {
    key: { type: "text", label: "Key", width: 92, sort: true },
    title: { type: "text", label: "Initiative", width: 240, sort: true, search: true },
    status: {
      type: "enum",
      label: "Status",
      width: 132,
      sort: true,
      edit: true,
      options: STATUS_ORDER.map((value) => ({
        value,
        label: STATUS_META[value].label,
        color: STATUS_META[value].color,
      })),
    },
    area: {
      type: "enum",
      label: "Area",
      width: 112,
      sort: true,
      options: (Object.keys(AREA_META) as RoadmapTaskArea[]).map((value) => ({
        value,
        label: AREA_META[value].label,
      })),
    },
    priority: {
      type: "enum",
      label: "Priority",
      width: 108,
      sort: true,
      options: (Object.keys(PRIORITY_LABEL) as RoadmapPriority[]).map((value) => ({
        value,
        label: PRIORITY_LABEL[value],
      })),
    },
    owner: { type: "text", label: "Owner", width: 148, sort: true },
    progress: { type: "number", label: "Progress", width: 128, align: "left", unit: "%", sort: true },
  },
  ops: { update: true },
  pageSize: 10,
});

/** The area's colour is the same dot in the table, on a card, and the bar of the Gantt and the calendar. */
function Area({ area }: { area: RoadmapTaskArea }) {
  return (
    <span className="inline-flex min-w-0 items-center align-middle gap-1.5">
      <span aria-hidden className="size-2 shrink-0 rounded-pill" style={{ background: AREA_META[area].token }} />
      <span className="truncate">{AREA_META[area].label}</span>
    </span>
  );
}

function Owner({ name, withName = true }: { name: string; withName?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center align-middle gap-2" title={withName ? undefined : name}>
      <Avatar size="xs">
        <AvatarFallback className={personTone(name)}>{personInitials(name)}</AvatarFallback>
      </Avatar>
      <span className={withName ? "truncate" : "sr-only"}>{name}</span>
    </span>
  );
}

function Done({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <Progress
        size="sm"
        value={value}
        tone={value === 100 ? "success" : "default"}
        aria-label="Progress"
        className="min-w-0 flex-1"
      />
      <span className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{value}%</span>
    </span>
  );
}

const TABLE_CELLS = {
  cell: {
    area: (t: RoadmapTask) => <Area area={t.area} />,
    priority: (t: RoadmapTask) => <PriorityMark priority={t.priority} withLabel />,
    owner: (t: RoadmapTask) => <Owner name={t.owner} />,
    progress: (t: RoadmapTask) => <Done value={t.progress} />,
  },
};

/** One card, on the board and in the hand. */
function TaskCard({ task }: { task: RoadmapTask }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex min-h-5 items-center gap-1.5 text-xs text-muted-foreground">
        <PriorityMark priority={task.priority} />
        <span className="font-mono">{task.key}</span>
        <span className="ml-auto flex">
          <Owner name={task.owner} withName={false} />
        </span>
      </div>
      <p className="m-0 text-sm leading-snug font-medium text-foreground">{task.title}</p>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Area area={task.area} />
        {task.progress > 0 && task.progress < 100 && <Done value={task.progress} className="ml-auto w-24" />}
      </div>
    </div>
  );
}

export interface ViewsRoadmapProps {
  tasks?: RoadmapTask[];
  title?: React.ReactNode;
  description?: React.ReactNode;
  defaultView?: "table" | "kanban" | "gantt" | "calendar";
  effect?: EffectProp;
  onTasksChange?: (tasks: RoadmapTask[]) => void;
  className?: string;
}

export function ViewsRoadmap({
  tasks: initialTasks,
  title = "Product roadmap",
  description,
  defaultView = "table",
  effect = "inherit",
  onTasksChange,
  className,
}: ViewsRoadmapProps) {
  const [tasks, setTasks] = React.useState<RoadmapTask[]>(() => initialTasks ?? seedTasks());
  const latest = React.useRef(tasks);

  const commit = React.useCallback(
    (updater: (prev: RoadmapTask[]) => RoadmapTask[]) => {
      // Computed outside the state updater, so onTasksChange runs once (StrictMode calls updaters twice).
      const next = updater(latest.current);
      latest.current = next;
      setTasks(next);
      onTasksChange?.(next);
    },
    [onTasksChange],
  );

  const updateTask = React.useCallback(
    (id: string, patch: Partial<RoadmapTask>) => {
      commit((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    },
    [commit],
  );

  const views = React.useMemo<DataViewDefinition<RoadmapTask>[]>(
    () => [
      {
        id: "table",
        label: "Table",
        icon: <Table2 className="size-3.5" />,
        kind: "stream",
        render: (ctx) => (
          <DataTable
            profile={TABLE_PROFILE}
            data={[...ctx.items]}
            getRowId={(r) => r.id}
            searchable={false}
            enableRowColor={false}
            label="Roadmap"
            overrides={TABLE_CELLS}
            locale="en-US"
            pagination={ctx.items.length > 10}
            effect={ctx.effect}
            onRowClick={(row) => ctx.openDetail(row)}
            onUpdate={async (id, field, value) => {
              updateTask(id, { [field]: value } as Partial<RoadmapTask>);
            }}
          />
        ),
      },
      {
        id: "kanban",
        label: "Kanban",
        icon: <KanbanIcon className="size-3.5" />,
        kind: "stream",
        render: (ctx) => {
          const boardValue: KanbanValue<RoadmapTask> = {
            backlog: [],
            todo: [],
            "in-progress": [],
            review: [],
            done: [],
          };
          for (const item of ctx.items) {
            boardValue[item.status]?.push(item);
          }
          const handleMove = ({ item, to }: KanbanMove<RoadmapTask>) => {
            const nextStatus = to as RoadmapStatus;
            updateTask(item.id, {
              status: nextStatus,
              progress: nextStatus === "done" ? 100 : item.progress,
            });
          };
          return (
            <Kanban
              value={boardValue}
              effect={ctx.effect}
              onValueChange={(nextBoard) => {
                commit((prev) => {
                  const statusById = new Map<string, RoadmapStatus>();
                  for (const s of STATUS_ORDER) {
                    for (const t of nextBoard[s] ?? []) statusById.set(t.id, s);
                  }
                  return prev.map((t) => {
                    const nextStatus = statusById.get(t.id);
                    if (!nextStatus || nextStatus === t.status) return t;
                    return { ...t, status: nextStatus, progress: nextStatus === "done" ? 100 : t.progress };
                  });
                });
              }}
              onCardMove={handleMove}
              getItemLabel={(item) => `${item.key} ${item.title}`}
              getColumnLabel={(c) => STATUS_META[c as RoadmapStatus]?.label ?? c}
            >
              <KanbanBoard label="Roadmap board" className="min-h-[26rem]">
                {STATUS_ORDER.map((status) => {
                  const colItems = boardValue[status] ?? [];
                  return (
                    <KanbanColumn key={status} id={status} label={STATUS_META[status].label}>
                      <KanbanColumnHeader title={STATUS_META[status].label} icon={STATUS_ICON[status]} />
                      <KanbanColumnContent empty="No tasks">
                        {colItems.map((task) => (
                          <KanbanCard
                            key={task.id}
                            id={task.id}
                            onClick={() => ctx.openDetail(task)}
                            className="cursor-pointer"
                          >
                            <TaskCard task={task} />
                          </KanbanCard>
                        ))}
                      </KanbanColumnContent>
                    </KanbanColumn>
                  );
                })}
              </KanbanBoard>
              <KanbanOverlay<RoadmapTask>>
                {(task) => (
                  <div className="rounded-(--card-radius) border border-line bg-card surface-card p-3">
                    <TaskCard task={task} />
                  </div>
                )}
              </KanbanOverlay>
            </Kanban>
          );
        },
      },
      {
        id: "gantt",
        label: "Gantt",
        icon: <ChartGantt className="size-3.5" />,
        kind: "stream",
        render: (ctx) => {
          const areaList = (Object.keys(AREA_META) as RoadmapTaskArea[]).filter((a) =>
            ctx.items.some((t) => t.area === a),
          );
          const resources: GanttResource[] = areaList.map((a) => ({
            id: a,
            title: AREA_META[a].label,
            children: ctx.items.filter((t) => t.area === a).map((t) => ({ id: t.id, title: t.title })),
          }));
          const events: GanttEvent[] = ctx.items.map((t) => ({
            id: t.id,
            title: t.title,
            start: t.start,
            end: t.end,
            allDay: true,
            resourceId: t.id,
            color: AREA_META[t.area].token,
            progress: t.progress,
          }));
          return (
            <div
              {...effectProps(ctx.effect)}
              className={cn(
                "overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised shadow-(--card-shadow)",
                effectClass(ctx.effect),
              )}
            >
              <Gantt
                key={`${ctx.items.length}-${ctx.items.map((i) => i.id).join(",")}`}
                defaultEvents={events}
                resources={resources}
                defaultScale="month"
                effect={ctx.effect}
                treePanel={{ width: 220 }}
                onEventsChange={(nextEvents) => {
                  const byId = new Map(nextEvents.map((e) => [e.id, e]));
                  commit((prev) =>
                    prev.map((t) => {
                      const upd = byId.get(t.id);
                      return upd ? { ...t, start: upd.start, end: upd.end } : t;
                    }),
                  );
                }}
                className="h-[460px] w-full"
              >
                <GanttNav />
                <GanttView />
              </Gantt>
            </div>
          );
        },
      },
      {
        id: "calendar",
        label: "Calendar",
        icon: <Calendar className="size-3.5" />,
        kind: "stream",
        render: (ctx) => (
          <div
            {...effectProps(ctx.effect)}
            className={cn(
              "overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised shadow-(--card-shadow)",
              effectClass(ctx.effect),
            )}
          >
            <DragAndDropCalendar<RoadmapTask>
              events={[...ctx.items]}
              defaultView="month"
              views={["month", "week", "agenda"]}
              resizable
              effect={ctx.effect}
              onSelectEvent={(e) => ctx.openDetail(e)}
              onEventDrop={({ event, start, end }) =>
                updateTask(event.id, { start: new Date(start), end: new Date(end) })
              }
              onEventResize={({ event, start, end }) =>
                updateTask(event.id, { start: new Date(start), end: new Date(end) })
              }
              getEventColor={(e) => AREA_META[e.area].token}
              style={{ height: 660 }}
            />
          </div>
        ),
      },
    ],
    [updateTask, commit],
  );

  return (
    <DataViews
      data-slot="views-roadmap"
      title={title}
      description={description}
      effect={effect}
      data={tasks}
      getRowId={(t) => t.id}
      views={views}
      defaultView={defaultView}
      searchPlaceholder="Search the roadmap…"
      searchBy={(t) => `${t.key} ${t.title} ${t.owner} ${t.area} ${t.summary}`}
      facets={[
        {
          id: "status",
          label: "Status",
          getValue: (t) => t.status,
          options: STATUS_ORDER.map((v) => ({ value: v, label: STATUS_META[v].label })),
        },
        {
          id: "area",
          label: "Area",
          getValue: (t) => t.area,
          options: (Object.keys(AREA_META) as RoadmapTaskArea[]).map((v) => ({ value: v, label: AREA_META[v].label })),
        },
        {
          id: "priority",
          label: "Priority",
          getValue: (t) => t.priority,
          options: (Object.keys(PRIORITY_LABEL) as RoadmapPriority[]).map((v) => ({
            value: v,
            label: PRIORITY_LABEL[v],
          })),
        },
      ]}
      sorts={[
        { id: "progress-desc", label: "Progress (high → low)", compare: (a, b) => b.progress - a.progress },
        { id: "start-asc", label: "Start date", compare: (a, b) => a.start.getTime() - b.start.getTime() },
        { id: "title-asc", label: "Title (A → Z)", compare: (a, b) => a.title.localeCompare(b.title) },
      ]}
      getDetailTitle={(t) => t.title}
      renderDetail={(task) => (
        <div className="flex flex-col gap-6 text-sm">
          <p className="m-0 text-pretty text-muted-foreground">{task.summary}</p>
          <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
            <legend className="mb-2 p-0 text-xs text-muted-foreground">Status</legend>
            {STATUS_ORDER.map((s) => (
              <ToggleChip
                key={s}
                pressed={task.status === s}
                onClick={() => updateTask(task.id, { status: s, progress: s === "done" ? 100 : task.progress })}
              >
                {STATUS_META[s].label}
              </ToggleChip>
            ))}
          </fieldset>
          <DescriptionList>
            <DescriptionItem>
              <DescriptionTerm>Key</DescriptionTerm>
              <DescriptionDetails className="tabular-nums">{task.key}</DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>Area</DescriptionTerm>
              <DescriptionDetails>
                <Area area={task.area} />
              </DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>Priority</DescriptionTerm>
              <DescriptionDetails>
                <PriorityMark priority={task.priority} withLabel />
              </DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>Owner</DescriptionTerm>
              <DescriptionDetails>
                <Owner name={task.owner} />
              </DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>Dates</DescriptionTerm>
              <DescriptionDetails className="tabular-nums">
                {format(task.start, "MMM d")} – {format(task.end, "MMM d")}
              </DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>Progress</DescriptionTerm>
              <DescriptionDetails>
                <Done value={task.progress} />
              </DescriptionDetails>
            </DescriptionItem>
          </DescriptionList>
        </div>
      )}
      className={className}
    />
  );
}
