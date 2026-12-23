import { KanbanIssues } from "@/registry/blocks/ui/kanban-issues";

export const layout = "padded";

export default function KanbanIssuesDemo() {
  return <KanbanIssues />;
}

export const variants = {
  Compact: () => <KanbanIssues density="compact" title="Triage" subtitle="Everything filed since Monday" />,
};

export const props = [
  { name: "issues", type: "Record<IssueStatus, Issue[]>", description: "Issues by status; default the fixtures." },
  { name: "onIssueMove", type: "(move) => void", description: "Once per drop, for persistence." },
  { name: "title", type: "ReactNode", default: '"Cycle 24"' },
  { name: "subtitle", type: "ReactNode", description: "One line under the title." },
  { name: "density", type: '"default" | "compact"', default: '"default"' },
];
