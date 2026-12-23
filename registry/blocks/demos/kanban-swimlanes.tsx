import { KanbanSwimlanes } from "@/registry/blocks/ui/kanban-swimlanes";

export const layout = "padded";

export default function KanbanSwimlanesDemo() {
  return <KanbanSwimlanes />;
}

export const variants = {
  "Stories may change epic": () => <KanbanSwimlanes crossLanes density="compact" />,
};

export const props = [
  { name: "stories", type: "Record<string, Story[]>", description: "Stories by column; default the fixtures." },
  { name: "epics", type: "Epic[]", description: "One lane each, in this order." },
  { name: "crossLanes", type: "boolean", default: "false", description: "Let a story be dropped into another epic." },
  { name: "density", type: '"default" | "compact"', default: '"default"' },
];
