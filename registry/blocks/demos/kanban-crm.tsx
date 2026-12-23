import { KanbanCrm } from "@/registry/blocks/ui/kanban-crm";

export const layout = "padded";

export default function KanbanCrmDemo() {
  return <KanbanCrm />;
}

export const variants = {
  Compact: () => <KanbanCrm density="compact" />,
  "A new quarter": () => <KanbanCrm deals={{ lead: [], qualified: [], proposal: [], negotiation: [], won: [] }} />,
};

export const props = [
  { name: "deals", type: "Record<DealStage, Deal[]>", description: "Deals by stage; default the fixtures." },
  { name: "onDealMove", type: "(move) => void", description: "Once per drop, for persistence." },
  { name: "target", type: "number", default: "150000", description: "What the quarter should bring in; 0 hides it." },
  { name: "density", type: '"default" | "compact"', default: '"default"' },
];
