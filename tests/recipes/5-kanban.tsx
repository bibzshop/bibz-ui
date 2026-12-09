/**
 * Kanban board: columns of any card, drag and drop, persistence on drop
 * Add: kanban badge
 * The value is `Record<columnId, Item[]>`. `onValueChange` moves cards live; `onCardMove` fires once on drop: save there. A ready-made board: the `kanban-issues` template.
 */
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import {
  Kanban,
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  KanbanOverlay,
  type KanbanValue,
} from "@/registry/data/ui/kanban";

interface Task {
  id: string;
  title: string;
  tag: string;
}

const TITLES: Record<string, string> = { todo: "To do", doing: "In progress", done: "Done" };

export default function TaskBoard() {
  const [tasks, setTasks] = React.useState<KanbanValue<Task>>({
    todo: [{ id: "t1", title: "Export invoices as CSV", tag: "Billing" }],
    doing: [{ id: "t2", title: "Keyboard shortcuts", tag: "Product" }],
    done: [],
  });
  return (
    <Kanban
      value={tasks}
      onValueChange={setTasks}
      getItemLabel={(t) => t.title}
      onCardMove={({ item, to, index }) => console.info("save", item.id, to, index)}
    >
      <KanbanBoard label="Tasks">
        {Object.entries(tasks).map(([column, items]) => (
          <KanbanColumn key={column} id={column} label={TITLES[column]}>
            <KanbanColumnHeader title={TITLES[column]} />
            <KanbanColumnContent empty="Drop a card here">
              {items.map((task) => (
                <KanbanCard key={task.id} id={task.id}>
                  <p className="font-medium">{task.title}</p>
                  <Badge variant="secondary">{task.tag}</Badge>
                </KanbanCard>
              ))}
            </KanbanColumnContent>
          </KanbanColumn>
        ))}
      </KanbanBoard>
      <KanbanOverlay<Task>>
        {(task) => <div className="rounded-(--card-radius) border border-line bg-card p-3">{task.title}</div>}
      </KanbanOverlay>
    </Kanban>
  );
}
