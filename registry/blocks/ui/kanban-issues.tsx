"use client";
/**
 * Kanban issues — an issue tracker board: a cycle and how far it is, the faces of the
 * team (press one to see only that person's work, the rest steps back), five workflow
 * columns, cards with a key, a priority, labels and assignees. The fixtures at the top
 * are the only data; replace them with yours (`issues` prop).
 *
 *   <KanbanIssues issues={byStatus} onIssueMove={({ item, to }) => save(item.id, to)} />
 */
import * as React from "react";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Progress } from "@/registry/base/ui/progress";
import { personInitials, personTone } from "@/registry/blocks/lib/person-tone";
import { PriorityMark } from "@/registry/blocks/lib/priority-mark";
import { Circle, CircleCheck, CircleDashed, CircleDot, Eye } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  Kanban,
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  type KanbanDensity,
  type KanbanMove,
  KanbanOverlay,
  type KanbanValue,
} from "@/registry/data/ui/kanban";

// ── Data ────────────────────────────────────────────────────────────────────

export type IssuePriority = "urgent" | "high" | "medium" | "low";
export type IssueStatus = "backlog" | "todo" | "in-progress" | "review" | "done";

export interface Issue {
  id: string;
  key: string;
  title: string;
  priority: IssuePriority;
  labels: string[];
  assignees: string[];
  points?: number;
}

const ISSUES: KanbanValue<Issue> = {
  backlog: [
    {
      id: "i1",
      key: "WEB-142",
      title: "Saved filters on the issues list",
      priority: "low",
      labels: ["Feature"],
      assignees: [],
    },
    {
      id: "i2",
      key: "WEB-139",
      title: "Audit log retention setting",
      priority: "medium",
      labels: ["Admin"],
      assignees: ["Mei Lin"],
      points: 3,
    },
    {
      id: "i10",
      key: "WEB-155",
      title: "Dark mode for the public changelog",
      priority: "low",
      labels: ["Design"],
      assignees: ["Lea Martin"],
    },
    {
      id: "i11",
      key: "API-95",
      title: "Bulk-archive endpoint for projects",
      priority: "medium",
      labels: ["API"],
      assignees: [],
      points: 3,
    },
  ],
  todo: [
    {
      id: "i3",
      key: "API-88",
      title: "Paginate the /members endpoint",
      priority: "high",
      labels: ["API", "Performance"],
      assignees: ["Sam Okafor"],
      points: 5,
    },
    {
      id: "i4",
      key: "WEB-151",
      title: "Empty state for new workspaces",
      priority: "medium",
      labels: ["Design"],
      assignees: ["Lea Martin", "Mei Lin"],
      points: 2,
    },
    {
      id: "i5",
      key: "MOB-23",
      title: "Push notification opt-in screen",
      priority: "low",
      labels: ["Mobile"],
      assignees: ["Tom Becker"],
    },
    {
      id: "i12",
      key: "WEB-158",
      title: "Duplicate a page into another workspace",
      priority: "medium",
      labels: ["Feature"],
      assignees: ["Mei Lin"],
      points: 3,
    },
  ],
  "in-progress": [
    {
      id: "i6",
      key: "API-91",
      title: "Webhook signatures fail after key rotation",
      priority: "urgent",
      labels: ["Bug", "API"],
      assignees: ["Ana Ruiz"],
      points: 3,
    },
    {
      id: "i7",
      key: "WEB-147",
      title: "Keyboard shortcuts cheat sheet",
      priority: "medium",
      labels: ["Feature"],
      assignees: ["Lea Martin"],
      points: 2,
    },
    {
      id: "i13",
      key: "MOB-19",
      title: "Offline queue for comments",
      priority: "high",
      labels: ["Mobile", "Bug"],
      assignees: ["Tom Becker"],
      points: 5,
    },
    {
      id: "i14",
      key: "WEB-149",
      title: "Slow search on workspaces over 5k pages",
      priority: "urgent",
      labels: ["Bug", "Performance"],
      assignees: ["Sam Okafor", "Ana Ruiz"],
      points: 5,
    },
  ],
  review: [
    {
      id: "i8",
      key: "WEB-133",
      title: "Migrate settings to the new form kit",
      priority: "high",
      labels: ["Tech debt"],
      assignees: ["Tom Becker", "Ana Ruiz"],
      points: 8,
    },
    {
      id: "i15",
      key: "API-93",
      title: "Return 429 with Retry-After on rate limit",
      priority: "medium",
      labels: ["API"],
      assignees: ["Sam Okafor"],
      points: 2,
    },
    {
      id: "i16",
      key: "WEB-137",
      title: "Tooltip delay on the toolbar",
      priority: "low",
      labels: ["Design"],
      assignees: ["Lea Martin"],
      points: 1,
    },
  ],
  done: [
    {
      id: "i9",
      key: "API-80",
      title: "Rate limits per API token",
      priority: "high",
      labels: ["API"],
      assignees: ["Sam Okafor"],
      points: 5,
    },
    {
      id: "i17",
      key: "WEB-130",
      title: "Export a page as Markdown",
      priority: "medium",
      labels: ["Feature"],
      assignees: ["Mei Lin"],
      points: 3,
    },
    {
      id: "i18",
      key: "MOB-17",
      title: "Fix crash when opening a deleted link",
      priority: "urgent",
      labels: ["Bug", "Mobile"],
      assignees: ["Tom Becker"],
      points: 2,
    },
    {
      id: "i19",
      key: "API-77",
      title: "Webhook retries with backoff",
      priority: "high",
      labels: ["API"],
      assignees: ["Ana Ruiz"],
      points: 5,
    },
  ],
};

// ── Presentation ────────────────────────────────────────────────────────────

const COLUMNS: Record<IssueStatus, { title: string; icon: React.ReactNode }> = {
  backlog: { title: "Backlog", icon: <CircleDashed className="text-subtle-foreground" /> },
  todo: { title: "To do", icon: <Circle className="text-info" /> },
  "in-progress": { title: "In progress", icon: <CircleDot className="text-warning" /> },
  review: { title: "In review", icon: <Eye className="text-primary" /> },
  done: { title: "Done", icon: <CircleCheck className="text-success" /> },
};

function IssueTile({ issue, className }: { issue: Issue; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex min-h-6 items-center gap-1.5 text-xs text-muted-foreground">
        <PriorityMark priority={issue.priority} />
        <span className="font-mono whitespace-nowrap">{issue.key}</span>
        {issue.assignees.length > 0 && (
          <AvatarGroup size="sm" className="ml-auto [--avatar-ground:var(--card)]">
            {issue.assignees.map((a) => (
              <Avatar key={a} title={a}>
                <AvatarFallback className={personTone(a)}>{personInitials(a)}</AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
        )}
      </div>
      <p className="m-0 leading-snug font-medium">{issue.title}</p>
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="flex min-w-0 flex-wrap gap-1">
          {issue.labels.map((l) => (
            <Badge key={l} size="sm" variant={l === "Bug" ? "danger" : "outline"}>
              {l}
            </Badge>
          ))}
        </div>
        {issue.points !== undefined && (
          <span
            className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums"
            title={`${issue.points} points`}
          >
            {issue.points}
            <span aria-hidden> pt</span>
            <span className="sr-only"> points</span>
          </span>
        )}
      </div>
    </div>
  );
}

export interface KanbanIssuesProps {
  issues?: KanbanValue<Issue>;
  onIssueMove?: (move: KanbanMove<Issue>) => void;
  title?: React.ReactNode;
  /** One line under the title: the dates, the goal. */
  subtitle?: React.ReactNode;
  density?: KanbanDensity;
  effect?: EffectProp;
  className?: string;
}

export function KanbanIssues({
  issues = ISSUES,
  onIssueMove,
  title = "Cycle 24",
  subtitle = "Ends in 5 days",
  density = "default",
  effect = "inherit",
  className,
}: KanbanIssuesProps) {
  const [value, setValue] = React.useState(issues);
  /** Whose work is in the light; the board keeps every card, so a drop still lands where it shows. */
  const [person, setPerson] = React.useState<string | null>(null);
  const columnTitle = (c: string) => COLUMNS[c as IssueStatus]?.title ?? c;
  const all = Object.values(value).flat();
  const people = [...new Set(all.flatMap((i) => i.assignees))];
  const points = (list: Issue[]) => list.reduce((n, i) => n + (i.points ?? 0), 0);
  const [done, total] = [points(value.done ?? []), points(all)];
  return (
    <div data-slot="kanban-issues" className={cn("flex min-w-0 flex-col gap-4", className)}>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="mr-auto min-w-0">
          <h2 className="type-display m-0 text-lg leading-tight font-heading">{title}</h2>
          <p className="m-0 mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {total > 0 && (
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground tabular-nums">
            <Progress size="sm" value={(done / total) * 100} aria-label="Points done" className="w-28" />
            {done} of {total} points
          </div>
        )}
        <fieldset className="m-0 flex min-w-0 items-center gap-1 border-0 p-0">
          <legend className="sr-only">Show the work of</legend>
          {people.map((name) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-pressed={person === name}
              onClick={() => setPerson((p) => (p === name ? null : name))}
              className={cn(
                "press rounded-full p-0.5 ring-2 ring-transparent transition-[opacity,box-shadow] duration-fast outline-none hover:ring-line-strong focus-visible:ring-ring aria-pressed:ring-primary",
                person !== null && person !== name && "opacity-50 hover:opacity-100",
              )}
            >
              <span className="sr-only">{name}</span>
              <Avatar size="sm" aria-hidden>
                <AvatarFallback className={personTone(name)}>{personInitials(name)}</AvatarFallback>
              </Avatar>
            </button>
          ))}
        </fieldset>
      </header>
      <Kanban
        value={value}
        onValueChange={setValue}
        onCardMove={onIssueMove}
        density={density}
        effect={effect}
        getItemLabel={(i) => `${i.key} ${i.title}`}
        getColumnLabel={columnTitle}
      >
        <KanbanBoard label="Issues" className="min-h-[36rem]">
          {Object.entries(value).map(([status, items]) => {
            const column = COLUMNS[status as IssueStatus];
            return (
              <KanbanColumn key={status} id={status} label={columnTitle(status)}>
                <KanbanColumnHeader title={column.title} icon={column.icon} />
                <KanbanColumnContent empty="No issues">
                  {items.map((issue) => (
                    <KanbanCard
                      key={issue.id}
                      id={issue.id}
                      className={cn(person !== null && !issue.assignees.includes(person) && "opacity-35")}
                    >
                      <IssueTile issue={issue} />
                    </KanbanCard>
                  ))}
                </KanbanColumnContent>
              </KanbanColumn>
            );
          })}
        </KanbanBoard>
        <KanbanOverlay<Issue>>
          {(issue) => (
            <div className="rounded-(--card-radius) border border-line bg-card surface-card p-3 text-sm text-card-foreground">
              <IssueTile issue={issue} />
            </div>
          )}
        </KanbanOverlay>
      </Kanban>
    </div>
  );
}
