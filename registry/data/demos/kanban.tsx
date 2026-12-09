import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Circle, CircleCheck, CircleDashed, CircleDot } from "@/registry/core/lib/icons";
import {
  Kanban,
  KanbanBoard,
  KanbanCard,
  KanbanCardHandle,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  KanbanLane,
  KanbanLaneHeaders,
  KanbanOverlay,
  type KanbanValue,
} from "@/registry/data/ui/kanban";

export const layout = "padded";

type Status = "backlog" | "todo" | "doing" | "done";

interface Task {
  id: string;
  title: string;
  tag: string;
  owner: string;
}

const COLUMNS: Record<Status, { title: string; icon: React.ReactNode; line: string }> = {
  backlog: { title: "Backlog", icon: <CircleDashed className="text-subtle-foreground" />, line: "border-line-strong" },
  todo: { title: "To do", icon: <Circle className="text-info" />, line: "border-info" },
  doing: { title: "In progress", icon: <CircleDot className="text-warning" />, line: "border-warning" },
  done: { title: "Done", icon: <CircleCheck className="text-success" />, line: "border-success" },
};

const TASKS: KanbanValue<Task> = {
  backlog: [
    { id: "t1", title: "Rate-limit the public search endpoint", tag: "API", owner: "AR" },
    { id: "t2", title: "Dark mode for the billing emails", tag: "Design", owner: "ML" },
  ],
  todo: [
    { id: "t3", title: "Export invoices as CSV", tag: "Billing", owner: "TB" },
    { id: "t4", title: "Retry failed webhooks with backoff", tag: "API", owner: "SO" },
    { id: "t5", title: "Onboarding checklist on the dashboard", tag: "Growth", owner: "LM" },
  ],
  doing: [
    { id: "t6", title: "Migrate sessions to the new store", tag: "Infra", owner: "SO" },
    { id: "t7", title: "Keyboard shortcuts for the inbox", tag: "Product", owner: "ML" },
  ],
  done: [],
};

const titleOf = (column: string) => COLUMNS[column as Status]?.title ?? column;

function TaskBody({ task }: { task: Task }) {
  return (
    <>
      <p className="font-medium leading-snug">{task.title}</p>
      <div className="mt-2 flex items-center justify-between">
        <Badge variant="secondary">{task.tag}</Badge>
        <span className="grid size-6 place-items-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
          {task.owner}
        </span>
      </div>
    </>
  );
}

function Header({ column }: { column: string }) {
  const c = COLUMNS[column as Status];
  return <KanbanColumnHeader title={c.title} icon={c.icon} lineClassName={c.line} />;
}

export default function KanbanDemo() {
  const [tasks, setTasks] = React.useState(TASKS);
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set());
  const [last, setLast] = React.useState("Drag a card, or focus one and press Space.");
  return (
    <div className="flex flex-col gap-3">
      <Kanban
        value={tasks}
        onValueChange={setTasks}
        getItemLabel={(t) => t.title}
        getColumnLabel={titleOf}
        onCardMove={({ item, to, index }) => setLast(`"${item.title}" → ${titleOf(to)}, position ${index + 1}`)}
      >
        <KanbanBoard label="Sprint 42" className="min-h-96">
          {Object.entries(tasks).map(([column, items]) => (
            <KanbanColumn
              key={column}
              id={column}
              label={titleOf(column)}
              collapsed={collapsed.has(column)}
              onCollapsedChange={(fold) =>
                setCollapsed((s) => {
                  const next = new Set(s);
                  if (fold) next.add(column);
                  else next.delete(column);
                  return next;
                })
              }
            >
              <Header column={column} />
              <KanbanColumnContent empty="Drop a card here">
                {items.map((task) => (
                  <KanbanCard key={task.id} id={task.id}>
                    <TaskBody task={task} />
                  </KanbanCard>
                ))}
              </KanbanColumnContent>
            </KanbanColumn>
          ))}
        </KanbanBoard>
        <KanbanOverlay<Task>>
          {(task) => (
            <div className="rounded-(--card-radius) bg-surface-raised shadow-[0_0_0_1px_var(--color-line)] p-3 text-sm text-card-foreground">
              <TaskBody task={task} />
            </div>
          )}
        </KanbanOverlay>
      </Kanban>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {last}
      </p>
    </div>
  );
}

const PEOPLE = ["Ana Ruiz", "Sam Okafor"] as const;
interface LaneTask extends Task {
  assignee: string;
}
const LANE_TASKS: KanbanValue<LaneTask> = {
  todo: [
    { id: "l1", title: "Audit log export", tag: "API", owner: "AR", assignee: "Ana Ruiz" },
    { id: "l2", title: "Session store failover", tag: "Infra", owner: "SO", assignee: "Sam Okafor" },
    { id: "l3", title: "Status page copy", tag: "Docs", owner: "AR", assignee: "Ana Ruiz" },
  ],
  doing: [{ id: "l4", title: "Webhook retries", tag: "API", owner: "SO", assignee: "Sam Okafor" }],
  done: [{ id: "l5", title: "Search rate limits", tag: "API", owner: "AR", assignee: "Ana Ruiz" }],
};

function Swimlanes() {
  const [tasks, setTasks] = React.useState(LANE_TASKS);
  const [folded, setFolded] = React.useState<Set<string>>(new Set());
  const columns = Object.keys(tasks);
  return (
    <Kanban
      value={tasks}
      onValueChange={setTasks}
      lanes={[...PEOPLE]}
      getLane={(t) => t.assignee}
      setLane={(t, assignee) => ({ ...t, assignee, owner: assignee === "Ana Ruiz" ? "AR" : "SO" })}
      getItemLabel={(t) => t.title}
      getColumnLabel={titleOf}
    >
      <KanbanBoard label="Team board">
        <KanbanLaneHeaders>
          {columns.map((c) => (
            <KanbanColumnHeader
              key={c}
              column={c}
              title={titleOf(c)}
              icon={COLUMNS[c as Status].icon}
              lineClassName={COLUMNS[c as Status].line}
            />
          ))}
        </KanbanLaneHeaders>
        {PEOPLE.map((person) => (
          <KanbanLane
            key={person}
            id={person}
            title={person}
            collapsed={folded.has(person)}
            onCollapsedChange={(fold) =>
              setFolded((s) => {
                const next = new Set(s);
                if (fold) next.add(person);
                else next.delete(person);
                return next;
              })
            }
          >
            {columns.map((c) => (
              <KanbanColumn key={c} id={c} label={titleOf(c)}>
                <KanbanColumnContent empty="Nothing here">
                  {(tasks[c] ?? [])
                    .filter((t) => t.assignee === person)
                    .map((t) => (
                      <KanbanCard key={t.id} id={t.id}>
                        <TaskBody task={t} />
                      </KanbanCard>
                    ))}
                </KanbanColumnContent>
              </KanbanColumn>
            ))}
          </KanbanLane>
        ))}
      </KanbanBoard>
    </Kanban>
  );
}

function ColumnReorder() {
  const [tasks, setTasks] = React.useState(TASKS);
  const [order, setOrder] = React.useState(Object.keys(TASKS));
  return (
    <Kanban
      value={tasks}
      onValueChange={setTasks}
      columns={order}
      onColumnsChange={setOrder}
      getItemLabel={(t) => t.title}
      getColumnLabel={titleOf}
    >
      <KanbanBoard label="Reorderable board">
        {order.map((column) => (
          <KanbanColumn key={column} id={column} label={titleOf(column)}>
            <Header column={column} />
            <KanbanColumnContent>
              {(tasks[column] ?? []).map((t) => (
                <KanbanCard key={t.id} id={t.id}>
                  <TaskBody task={t} />
                </KanbanCard>
              ))}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </KanbanBoard>
    </Kanban>
  );
}

function CustomCard() {
  return (
    <Kanban defaultValue={TASKS} getItemLabel={(t) => t.title}>
      {({ value }) => (
        <KanbanBoard label="Cards from the base Card">
          {Object.entries(value).map(([column, items]) => (
            <KanbanColumn key={column} id={column} label={titleOf(column)}>
              <Header column={column} />
              <KanbanColumnContent>
                {items.map((t) => (
                  <KanbanCard key={t.id} id={t.id} asChild>
                    <Card className="gap-2 py-3">
                      <CardHeader className="px-3">
                        <CardTitle className="text-sm">{t.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="flex items-center gap-2 px-3 text-xs text-muted-foreground">
                        <Badge variant="outline">{t.tag}</Badge>
                        <span className="ml-auto">{t.owner}</span>
                      </CardContent>
                    </Card>
                  </KanbanCard>
                ))}
              </KanbanColumnContent>
            </KanbanColumn>
          ))}
        </KanbanBoard>
      )}
    </Kanban>
  );
}

function DragHandle() {
  return (
    <Kanban defaultValue={TASKS} getItemLabel={(t) => t.title}>
      {({ value }) => (
        <KanbanBoard label="Drag by the grip">
          {Object.entries(value).map(([column, items]) => (
            <KanbanColumn key={column} id={column} label={titleOf(column)}>
              <Header column={column} />
              <KanbanColumnContent>
                {items.map((t) => (
                  <KanbanCard key={t.id} id={t.id} className="flex cursor-auto items-start gap-2 active:cursor-auto">
                    <KanbanCardHandle className="-ml-1" />
                    <p className="min-w-0 flex-1 select-text font-medium leading-snug">{t.title}</p>
                  </KanbanCard>
                ))}
              </KanbanColumnContent>
            </KanbanColumn>
          ))}
        </KanbanBoard>
      )}
    </Kanban>
  );
}

export const variants = {
  Swimlanes,
  "Column reorder": ColumnReorder,
  "Custom card (asChild)": CustomCard,
  "Drag handle": DragHandle,
};

export const props = [
  { name: "Kanban.value / defaultValue", type: "Record<string, T[]>", description: "Cards by column; T has an id." },
  { name: "Kanban.onValueChange", type: "(value) => void", description: "Every move while dragging; Escape reverts." },
  { name: "Kanban.onCardMove", type: "({ item, from, to, index, value }) => void", description: "Once per drop." },
  { name: "Kanban.canMove", type: "(item, from, to) => boolean", description: "Refuse a column for a card." },
  {
    name: "Kanban.columns / onColumnsChange",
    type: "string[]",
    description: "Column order; set the callback to reorder.",
  },
  { name: "Kanban.lanes / getLane / setLane", type: "string[] / (item) => string", description: "Swimlanes." },
  { name: "Kanban.getItemLabel / getColumnLabel", type: "(…) => string", description: "Screen-reader names." },
  { name: "KanbanBoard.label", type: "string", description: "Accessible name of the board." },
  { name: "KanbanBoard.fill", type: "boolean", default: "false", description: "Columns scroll on their own." },
  { name: "KanbanColumn.id", type: "string", description: "A key of the value." },
  { name: "KanbanColumn.collapsed / onCollapsedChange", type: "boolean", description: "Fold to a strip." },
  { name: "KanbanColumn.narrow", type: "boolean", default: "false", description: "Fixed width." },
  { name: "KanbanColumnHeader.title / icon / count / meta / lineClassName", type: "ReactNode / string" },
  { name: "KanbanColumnContent.empty", type: "ReactNode", default: '"No items"' },
  { name: "KanbanCard.id / asChild", type: "id / boolean", description: "Wraps any element." },
  { name: "KanbanOverlay.children", type: "(item) => ReactNode", description: "Follows the pointer." },
  { name: "KanbanLane.id / title / collapsed", type: "string / ReactNode / boolean" },
];
