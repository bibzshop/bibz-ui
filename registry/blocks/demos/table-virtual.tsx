import { TableVirtual } from "@/registry/blocks/ui/table-virtual";

export const layout = "padded";

export default function TableVirtualDemo() {
  return <TableVirtual height="min(34rem, 70svh)" />;
}

export const props = [
  { name: "logs", type: "LogEntry[]", description: "The rows; default 10,000 generated entries." },
  { name: "height", type: "string | number", default: '"32rem"', description: "The scroll box's max height." },
  {
    name: "onCopy",
    type: "(entries) => void",
    description: "Copy on the selection; default JSON lines to the clipboard.",
  },
  { name: "loading", type: "boolean", default: "false" },
  { name: "locale", type: "string", default: '"en-US"' },
];
