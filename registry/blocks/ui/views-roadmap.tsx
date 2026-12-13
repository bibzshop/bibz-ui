"use client";

/**
 * ViewsRoadmap — Notion-style multi-view project database combining
 * `DataTable`, `Kanban`, `Gantt`, and `BigCalendar` behind one shared
 * `DataView` tab bar, search, faceted filters, sorting, and detail sheet.
 *
 * Moving a card in Kanban, editing inline in Table, or rescheduling on
 * Calendar updates the same shared task state across every view.
 *
 *   <ViewsRoadmap tasks={items} onTasksChange={save} />
 */
import { addDays, format, startOfWeek } from "date-fns";
import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Calendar, ChartGantt, Kanban as KanbanIcon, Table2 } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DragAndDropCalendar } from "@/registry/data/ui/big-calendar/big-calendar";
import { DataTable } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";
import { DataViews, type DataViewDefinition } from "@/registry/data/ui/data-view";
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

const AREA_META: Record<
  RoadmapTaskArea,
  { label: string; token: string; color: "violet" | "blue" | "amber" | "green" }
> = {
  platform: { label: "Platform", token: "var(--cat-1)", color: "blue" },
  design: { label: "Design", token: "var(--cat-7)", color: "violet" },
  ai: { label: "AI", token: "var(--cat-3)", color: "amber" },
  growth: { label: "Growth", token: "var(--cat-2)", color: "green" },
};

const PRIORITY_META: Record<RoadmapPriority, { label: string; color: "red" | "amber" | "blue" | "grey" }> = {
  urgent: { label: "Urgent", color: "red" },
  high: { label: "High", color: "amber" },
  medium: { label: "Medium", color: "blue" },
  low: { label: "Low", color: "grey" },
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
      title: "WebGL2 spatial morph shader",
      summary: "Single zero-dep shader morphing continuously between Constellation sheet and Fibonacci sphere.",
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
      title: "Multi-view DataView orchestrator",
      summary: "Notion-style view tabs sharing filters, search, sorting, selection and detail drawer.",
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
      title: "Streaming tool-call citations",
      summary: "Render live source chips inline as retrieval results stream into the composer.",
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
      title: "SandAway Canvas2D grain engine",
      summary: "Pixel-sampled sand disintegration and reformation for images and arbitrary DOM cards.",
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
      title: "Zero-downtime registry CDN cache",
      summary: "Edge-cache built shadcn JSON payloads with immutable version hashes.",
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
      title: "Interactive template showcase",
      summary: "Side-by-side Notion-style workspace combos with live theme & effect switcher.",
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
      title: "Keyboard command palette actions",
      summary: "Jump between views, toggle filters, and trigger AI summaries from Cmd+K.",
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
      title: "Server-side cursor pagination hook",
      summary: "Abort-safe fetcher adapter shared between DataTable and DataView.",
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
      summary: "Export active palette, skin, icons and typography as a shareable registry item.",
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
        color: AREA_META[value].color,
      })),
    },
    priority: {
      type: "enum",
      label: "Priority",
      width: 108,
      sort: true,
      options: (Object.keys(PRIORITY_META) as RoadmapPriority[]).map((value) => ({
        value,
        label: PRIORITY_META[value].label,
        color: PRIORITY_META[value].color,
      })),
    },
    owner: { type: "text", label: "Owner", width: 128, sort: true },
    progress: { type: "number", label: "Progress", width: 96, unit: "%", sort: true },
  },
  ops: { update: true },
  pageSize: 10,
});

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
  description = "Switch seamlessly between Table, Kanban, Gantt, and Calendar over one live dataset.",
  defaultView = "table",
  effect = "inherit",
  onTasksChange,
  className,
}: ViewsRoadmapProps) {
  const [tasks, setTasks] = React.useState<RoadmapTask[]>(() => initialTasks ?? seedTasks());

  const commit = React.useCallback(
    (updater: (prev: RoadmapTask[]) => RoadmapTask[]) => {
      setTasks((prev) => {
        const next = updater(prev);
        onTasksChange?.(next);
        return next;
      });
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
                      <KanbanColumnHeader title={STATUS_META[status].label} />
                      <KanbanColumnContent empty="No tasks">
                        {colItems.map((task) => (
                          <KanbanCard
                            key={task.id}
                            id={task.id}
                            onClick={() => ctx.openDetail(task)}
                            className="cursor-pointer"
                          >
                            <div className="flex flex-col gap-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] text-muted-foreground">{task.key}</span>
                                <span
                                  className="size-2 rounded-full"
                                  style={{ background: AREA_META[task.area].token }}
                                  title={AREA_META[task.area].label}
                                />
                              </div>
                              <p className="text-xs font-medium leading-snug text-foreground">{task.title}</p>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                <span className="truncate">{task.owner}</span>
                                <span className="font-mono tabular-nums">{task.progress}%</span>
                              </div>
                            </div>
                          </KanbanCard>
                        ))}
                      </KanbanColumnContent>
                    </KanbanColumn>
                  );
                })}
              </KanbanBoard>
              <KanbanOverlay<RoadmapTask>>
                {(task) => (
                  <div className="rounded-(--card-radius) border border-primary/40 bg-surface-raised surface-raised p-3 shadow-lg">
                    <span className="font-mono text-[10px] text-muted-foreground">{task.key}</span>
                    <p className="mt-1 text-xs font-medium text-foreground">{task.title}</p>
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
            title: `${t.key} · ${t.title}`,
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
              "overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-2 shadow-(--card-shadow)",
              effectClass(ctx.effect),
            )}
          >
            <DragAndDropCalendar<RoadmapTask>
              events={[...ctx.items]}
              defaultView="month"
              views={["month", "week", "day"]}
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
              style={{ height: 520 }}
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
      searchPlaceholder="Filter initiatives, keys, owners..."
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
          options: (Object.keys(PRIORITY_META) as RoadmapPriority[]).map((v) => ({
            value: v,
            label: PRIORITY_META[v].label,
          })),
        },
      ]}
      sorts={[
        { id: "progress-desc", label: "Progress (high → low)", compare: (a, b) => b.progress - a.progress },
        { id: "start-asc", label: "Start date", compare: (a, b) => a.start.getTime() - b.start.getTime() },
        { id: "title-asc", label: "Title (A → Z)", compare: (a, b) => a.title.localeCompare(b.title) },
      ]}
      getDetailTitle={(t) => `${t.key} — ${t.title}`}
      renderDetail={(task) => (
        <div className="flex flex-col gap-4 text-sm">
          <p className="text-muted-foreground">{task.summary}</p>
          <div className="grid grid-cols-2 gap-3 rounded-(--card-radius) border border-line bg-surface-sunken/50 surface-sunken p-3 text-xs">
            <div>
              <span className="text-muted-foreground">Area</span>
              <p className="mt-0.5 font-medium text-foreground">{AREA_META[task.area].label}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Owner</span>
              <p className="mt-0.5 font-medium text-foreground">{task.owner}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Window</span>
              <p className="mt-0.5 font-mono text-foreground">
                {format(task.start, "MMM d")} – {format(task.end, "MMM d")}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Progress</span>
              <p className="mt-0.5 font-mono text-foreground">{task.progress}%</p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">Move status</span>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_ORDER.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={task.status === s ? "default" : "outline"}
                  className="h-7 text-xs"
                  onClick={() => updateTask(task.id, { status: s, progress: s === "done" ? 100 : task.progress })}
                >
                  {STATUS_META[s].label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
      className={className}
    />
  );
}
