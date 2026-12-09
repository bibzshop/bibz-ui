import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Circle, CircleCheck, CircleDashed, CircleDot } from "@/registry/core/lib/icons";
import { KanbanBoard, KanbanCard, KanbanColumn, KanbanGroup } from "@/registry/data/ui/kanban";

export const layout = "padded";

type Status = "backlog" | "todo" | "doing" | "done";

interface Task {
  id: string;
  title: string;
  tag: string;
  owner: string;
  status: Status;
}

const COLUMNS: { id: Status; title: string; icon: React.ReactNode; line: string }[] = [
  {
    id: "backlog",
    title: "Backlog",
    icon: <CircleDashed className="text-subtle-foreground" />,
    line: "border-line-strong",
  },
  { id: "todo", title: "To do", icon: <Circle className="text-info" />, line: "border-info" },
  { id: "doing", title: "In progress", icon: <CircleDot className="text-warning" />, line: "border-warning" },
  { id: "done", title: "Done", icon: <CircleCheck className="text-success" />, line: "border-success" },
];

const TASKS: Task[] = [
  { id: "t1", title: "Rate-limit the public search endpoint", tag: "API", owner: "AR", status: "backlog" },
  { id: "t2", title: "Dark mode for the billing emails", tag: "Design", owner: "ML", status: "backlog" },
  { id: "t3", title: "Export invoices as CSV", tag: "Billing", owner: "TB", status: "todo" },
  { id: "t4", title: "Retry failed webhooks with backoff", tag: "API", owner: "SO", status: "todo" },
  { id: "t5", title: "Onboarding checklist on the dashboard", tag: "Growth", owner: "LM", status: "todo" },
  { id: "t6", title: "Migrate sessions to the new store", tag: "Infra", owner: "SO", status: "doing" },
  { id: "t7", title: "Keyboard shortcuts for the inbox", tag: "Product", owner: "ML", status: "doing" },
  { id: "t8", title: "Fix timezone drift in reports", tag: "Bug", owner: "AR", status: "done" },
];

function TaskCard({ task, ...rest }: { task: Task } & React.ComponentProps<typeof KanbanCard>) {
  return (
    <KanbanCard {...rest}>
      <p className="font-medium leading-snug">{task.title}</p>
      <div className="mt-2 flex items-center justify-between">
        <Badge variant="secondary">{task.tag}</Badge>
        <span className="grid size-6 place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
          {task.owner}
        </span>
      </div>
    </KanbanCard>
  );
}

export default function KanbanDemo() {
  const [tasks, setTasks] = React.useState(TASKS);
  const [dragged, setDragged] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<Status | null>(null);
  const [collapsed, setCollapsed] = React.useState<Set<Status>>(new Set());

  const drop = (status: Status) => {
    if (dragged) setTasks((all) => all.map((t) => (t.id === dragged ? { ...t, status } : t)));
    setDragged(null);
    setOver(null);
  };

  return (
    <KanbanBoard label="Sprint 42" className="min-h-96">
      {COLUMNS.map((col) => {
        const cards = tasks.filter((t) => t.status === col.id);
        return (
          <KanbanColumn
            key={col.id}
            columnId={col.id}
            title={col.title}
            count={cards.length}
            icon={col.icon}
            lineClassName={col.line}
            highlighted={over === col.id}
            collapsed={collapsed.has(col.id)}
            onToggle={() =>
              setCollapsed((s) => {
                const next = new Set(s);
                if (!next.delete(col.id)) next.add(col.id);
                return next;
              })
            }
            toggleLabel="Collapse column"
            emptyLabel="Drop a card here"
            onDragOver={(e) => {
              e.preventDefault();
              setOver(col.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
            }}
            onDrop={() => drop(col.id)}
          >
            {cards.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                draggable
                dragging={dragged === t.id}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  setDragged(t.id);
                }}
                onDragEnd={() => {
                  setDragged(null);
                  setOver(null);
                }}
              />
            ))}
          </KanbanColumn>
        );
      })}
    </KanbanBoard>
  );
}

export const variants = {
  "Groups and narrow columns": () => (
    <KanbanBoard label="Release">
      {COLUMNS.slice(1).map((col) => {
        const cards = TASKS.filter((t) => t.status === col.id);
        return (
          <KanbanColumn
            key={col.id}
            columnId={col.id}
            title={col.title}
            count={cards.length}
            icon={col.icon}
            lineClassName={col.line}
            narrow
          >
            <KanbanGroup title="This week" count={cards.length}>
              {cards.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </KanbanGroup>
          </KanbanColumn>
        );
      })}
    </KanbanBoard>
  ),
};

export const props = [
  { name: "KanbanBoard.label", type: "string", description: "Accessible name of the board." },
  {
    name: "KanbanBoard.fill",
    type: "boolean",
    default: "false",
    description: "Take the remaining height; columns scroll.",
  },
  { name: "KanbanColumn.columnId", type: "string" },
  { name: "KanbanColumn.title", type: "string" },
  { name: "KanbanColumn.count", type: "number", description: "0 shows the empty state." },
  { name: "KanbanColumn.icon", type: "ReactNode" },
  { name: "KanbanColumn.lineClassName", type: "string", description: "Colour of the rule under the header." },
  { name: "KanbanColumn.emptyLabel", type: "string", default: '"No items"' },
  { name: "KanbanColumn.collapsed / onToggle", type: "boolean / () => void", description: "Collapsible header." },
  {
    name: "KanbanColumn.narrow",
    type: "boolean",
    default: "false",
    description: "Fixed width instead of an equal share.",
  },
  { name: "KanbanColumn.highlighted", type: "boolean", default: "false", description: "Marks a drop target." },
  { name: "KanbanCard.dragging", type: "boolean", default: "false" },
];
