"use client";
/**
 * Gantt roadmap — a product roadmap over four quarters: one group per
 * product area, initiatives as bars with progress, launches as milestones
 * (start = end), a year scale in quarters and a legend of the areas. Dates are laid
 * out from the current quarter so the plan always reads as "now and next".
 * The fixtures at the top are the only data; pass yours through `areas`/`items`.
 *
 *   <GanttRoadmap areas={areas} items={initiatives} onItemsChange={save} />
 */
import { addMonths, startOfQuarter } from "date-fns";
import * as React from "react";
import { Gantt } from "@/registry/gantt/ui/gantt/gantt";
import { GanttNav } from "@/registry/gantt/ui/gantt/gantt-nav";
import type { GanttEvent, GanttResource } from "@/registry/gantt/ui/gantt/gantt-types";
import { GanttView } from "@/registry/gantt/ui/gantt/gantt-view";

// ── Data ────────────────────────────────────────────────────────────────────

/** A product area: a colour and the rows of its initiatives. */
export interface RoadmapArea {
  id: string;
  title: string;
  color: string;
  initiatives: { id: string; title: string }[];
}

/** An initiative on the plan, in months from the start of the current quarter. */
export interface RoadmapItem {
  initiative: string;
  title: string;
  /** Start, in months from the current quarter (0 = its first day). */
  from: number;
  /** Length in months; 0 is a milestone. */
  months: number;
  progress: number;
}

const AREAS: RoadmapArea[] = [
  {
    id: "platform",
    title: "Platform",
    color: "var(--cat-1)",
    initiatives: [
      { id: "sso", title: "Enterprise SSO" },
      { id: "regions", title: "EU and US data regions" },
      { id: "api-v2", title: "Public API v2" },
    ],
  },
  {
    id: "product",
    title: "Product",
    color: "var(--cat-7)",
    initiatives: [
      { id: "automations", title: "Automations" },
      { id: "mobile", title: "Mobile app" },
      { id: "ai-assist", title: "AI assistant" },
    ],
  },
  {
    id: "growth",
    title: "Growth",
    color: "var(--cat-3)",
    initiatives: [
      { id: "self-serve", title: "Self-serve billing" },
      { id: "templates", title: "Template gallery" },
    ],
  },
  {
    id: "launches",
    title: "Launches",
    color: "var(--primary)",
    initiatives: [
      { id: "beta", title: "Public beta" },
      { id: "ga", title: "General availability" },
    ],
  },
];

const ITEMS: RoadmapItem[] = [
  { initiative: "sso", title: "Enterprise SSO", from: -1, months: 3, progress: 70 },
  { initiative: "regions", title: "Data regions", from: 1, months: 4, progress: 15 },
  { initiative: "api-v2", title: "Public API v2", from: 4, months: 5, progress: 0 },
  { initiative: "automations", title: "Automations", from: 0, months: 4, progress: 35 },
  { initiative: "mobile", title: "Mobile app", from: 3, months: 6, progress: 0 },
  { initiative: "ai-assist", title: "AI assistant", from: 6, months: 5, progress: 0 },
  { initiative: "self-serve", title: "Self-serve billing", from: -2, months: 3, progress: 90 },
  { initiative: "templates", title: "Template gallery", from: 5, months: 3, progress: 0 },
  { initiative: "beta", title: "Public beta", from: 3, months: 0, progress: 0 },
  { initiative: "ga", title: "GA", from: 9, months: 0, progress: 0 },
];

// ── Presentation ────────────────────────────────────────────────────────────

function toEvents(areas: RoadmapArea[], items: RoadmapItem[], anchor: Date): GanttEvent[] {
  const colour = new Map(areas.flatMap((a) => a.initiatives.map((i) => [i.id, a.color] as const)));
  return items.map((item, n) => {
    const start = addMonths(anchor, item.from);
    return {
      id: `roadmap-${n}-${item.initiative}`,
      title: item.title,
      start,
      end: addMonths(start, item.months),
      allDay: true,
      resourceId: item.initiative,
      color: colour.get(item.initiative) ?? "var(--primary)",
      progress: item.progress,
    };
  });
}

export interface GanttRoadmapProps {
  areas?: RoadmapArea[];
  items?: RoadmapItem[];
  onItemsChange?: (events: GanttEvent[]) => void;
}

export function GanttRoadmap({ areas = AREAS, items = ITEMS, onItemsChange }: GanttRoadmapProps) {
  const events = React.useMemo(() => toEvents(areas, items, startOfQuarter(new Date())), [areas, items]);
  const resources = React.useMemo<GanttResource[]>(
    () => areas.map((a) => ({ id: a.id, title: a.title, children: a.initiatives })),
    [areas],
  );
  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-muted-foreground">
        {areas.map((a) => (
          <li key={a.id} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: a.color }} />
            {a.title}
          </li>
        ))}
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rotate-45 border border-foreground/60" />
          Milestone
        </li>
      </ul>
      <div className="w-full overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)">
        <Gantt
          defaultEvents={events}
          resources={resources}
          defaultScale="year"
          treePanel={{ width: 220 }}
          onEventsChange={onItemsChange}
          className="h-[480px] w-full"
        >
          <GanttNav />
          <GanttView />
        </Gantt>
      </div>
    </div>
  );
}
