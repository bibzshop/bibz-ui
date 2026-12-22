import "@/registry/data/ui/big-calendar/big-calendar.css";
import { ViewsRoadmap } from "@/registry/blocks/ui/views-roadmap";

export default function ViewsRoadmapDemo() {
  return <ViewsRoadmap defaultView="table" />;
}

export const layout = "padded";

export const variants = {
  Kanban: () => <ViewsRoadmap defaultView="kanban" />,
  Gantt: () => <ViewsRoadmap defaultView="gantt" />,
  Calendar: () => <ViewsRoadmap defaultView="calendar" />,
};

export const props = [
  {
    name: "tasks",
    type: "RoadmapTask[]",
    description: "Initial tasks shared across Table, Kanban, Gantt, and Calendar.",
  },
  {
    name: "defaultView",
    type: '"table" | "kanban" | "gantt" | "calendar"',
    default: '"table"',
    description: "Opening view tab.",
  },
  {
    name: "onTasksChange",
    type: "(tasks: RoadmapTask[]) => void",
    description: "Fires whenever any view edits or reschedules a task.",
  },
];
