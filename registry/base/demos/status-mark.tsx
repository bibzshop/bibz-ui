import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { STATUS_MARK_STATUSES, StatusMark, type StatusMarkStatus } from "@/registry/base/ui/status-mark";

interface TaskItem {
  id: string;
  label: string;
  status: StatusMarkStatus;
  progress?: number;
}

const INITIAL_TASKS: TaskItem[] = [
  { id: "install", label: "Install workspace dependencies", status: "done" },
  { id: "typecheck", label: "Run strict TypeScript check", status: "running", progress: 0.68 },
  { id: "tests", label: "Execute Vitest suite", status: "pending" },
  { id: "bundle", label: "Publish registry artifacts", status: "pending" },
];

export default function StatusMarkDemo() {
  const [tasks, setTasks] = React.useState<TaskItem[]>(INITIAL_TASKS);

  const cycle = (id: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const nextIdx = (STATUS_MARK_STATUSES.indexOf(task.status) + 1) % STATUS_MARK_STATUSES.length;
        const next = STATUS_MARK_STATUSES[nextIdx] ?? "pending";
        return { ...task, status: next, progress: next === "running" ? 0.65 : undefined };
      }),
    );
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-(--card-radius) border border-line bg-surface-raised p-4 shadow-(--card-shadow)">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Agent pipeline</span>
        <Button size="sm" variant="ghost" onClick={() => setTasks(INITIAL_TASKS)}>
          Reset
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <button
              type="button"
              onClick={() => cycle(task.id)}
              className="flex w-full items-center rounded-(--button-radius) px-1.5 py-1 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <StatusMark status={task.status} progress={task.progress} label={task.label} strikethrough />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const variants = {
  "All states": () => (
    <div className="flex flex-wrap items-center gap-5">
      <StatusMark status="pending" label="Pending" />
      <StatusMark status="running" label="Running" />
      <StatusMark status="running" progress={0.72} label="72%" />
      <StatusMark status="done" label="Completed" strikethrough />
      <StatusMark status="failed" label="Failed" />
      <StatusMark status="cancelled" label="Cancelled" strikethrough />
    </div>
  ),
  "Glyphs only": () => (
    <div className="flex items-center gap-3">
      {STATUS_MARK_STATUSES.map((status) => (
        <StatusMark key={status} status={status} size={22} />
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "status",
    type: '"pending" | "running" | "done" | "failed" | "cancelled"',
    description: "Current lifecycle state.",
  },
  { name: "progress", type: "number", description: "0 to 1: draws a determinate progress arc when status is running." },
  { name: "label", type: "ReactNode", description: "Optional label rendered beside the glyph." },
  {
    name: "strikethrough",
    type: "boolean",
    default: "false",
    description: "Animates a strikethrough across label when done or cancelled.",
  },
  { name: "size", type: "number", default: "18", description: "Glyph width and height in pixels." },
];
