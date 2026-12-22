"use client";
/**
 * Kanban issues — an issue tracker board: five workflow columns, cards with a
 * key, a priority, labels and assignee avatars, a drag overlay. The fixtures
 * at the top are the only data; replace them with yours (`issues` prop).
 *
 *   <KanbanIssues issues={byStatus} onIssueMove={({ item, to }) => save(item.id, to)} />
 */
import * as React from "react";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  Eye,
  Minus,
} from "@/registry/core/lib/icons";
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

const COLUMNS: Record<IssueStatus, { title: string; icon: React.ReactNode; line: string }> = {
  backlog: { title: "Backlog", icon: <CircleDashed className="text-subtle-foreground" />, line: "border-line-strong" },
  todo: { title: "To do", icon: <Circle className="text-info" />, line: "border-info" },
  "in-progress": { title: "In progress", icon: <CircleDot className="text-warning" />, line: "border-warning" },
  review: { title: "In review", icon: <Eye className="text-primary" />, line: "border-primary" },
  done: { title: "Done", icon: <CircleCheck className="text-success" />, line: "border-success" },
};

const PRIORITY: Record<IssuePriority, { label: string; icon: React.ReactNode }> = {
  urgent: { label: "Urgent", icon: <AlertTriangle className="text-destructive" /> },
  high: { label: "High", icon: <ArrowUp className="text-warning" /> },
  medium: { label: "Medium", icon: <Minus className="text-muted-foreground" /> },
  low: { label: "Low", icon: <ArrowDown className="text-subtle-foreground" /> },
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

function IssueTile({ issue, className }: { issue: Issue; className?: string }) {
  const priority = PRIORITY[issue.priority];
  return (
    <div className={cn("relative flex flex-col gap-2", className)}>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
        <span className="font-mono">{issue.key}</span>
        <span className="ml-auto inline-flex items-center gap-1" title={`Priority: ${priority.label}`}>
          {priority.icon}
          <span className="sr-only">Priority: {priority.label}</span>
        </span>
      </div>
      <p className="m-0 font-medium leading-snug">{issue.title}</p>
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="flex min-w-0 flex-wrap gap-1">
          {issue.labels.map((l) => (
            <Badge key={l} variant="outline" className="px-1.5 text-2xs">
              {l}
            </Badge>
          ))}
        </div>
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {issue.points !== undefined && (
            <span className="text-xs text-muted-foreground tabular-nums" title={`${issue.points} points`}>
              {issue.points}
              <span className="sr-only"> points</span>
            </span>
          )}
          {issue.assignees.length > 0 && (
            <AvatarGroup size="sm" className="-space-x-1">
              {issue.assignees.map((a) => (
                <Avatar key={a} title={a}>
                  <AvatarFallback>{initials(a)}</AvatarFallback>
                </Avatar>
              ))}
            </AvatarGroup>
          )}
        </span>
      </div>
    </div>
  );
}

export interface KanbanIssuesProps {
  issues?: KanbanValue<Issue>;
  onIssueMove?: (move: KanbanMove<Issue>) => void;
  density?: KanbanDensity;
  effect?: EffectProp;
  className?: string;
}

export function KanbanIssues({
  issues = ISSUES,
  onIssueMove,
  density = "default",
  effect = "inherit",
  className,
}: KanbanIssuesProps) {
  const [value, setValue] = React.useState(issues);
  const title = (c: string) => COLUMNS[c as IssueStatus]?.title ?? c;
  return (
    <Kanban
      value={value}
      onValueChange={setValue}
      onCardMove={onIssueMove}
      density={density}
      effect={effect}
      getItemLabel={(i) => `${i.key} ${i.title}`}
      getColumnLabel={title}
    >
      <KanbanBoard data-slot="kanban-issues" label="Issues" className={cn("min-h-[36rem]", className)}>
        {Object.entries(value).map(([status, items]) => {
          const column = COLUMNS[status as IssueStatus];
          return (
            <KanbanColumn key={status} id={status} label={title(status)}>
              <KanbanColumnHeader title={column.title} icon={column.icon} lineClassName={column.line} />
              <KanbanColumnContent empty="No issues">
                {items.map((issue) => (
                  <KanbanCard key={issue.id} id={issue.id}>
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
  );
}
