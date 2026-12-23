import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/registry/ai/ui/tool";

const input = { query: "weather Lisbon tomorrow", units: "metric" };
const output = { city: "Lisbon", date: "2026-12-09", high: 17, low: 11, summary: "Sunny spells, light wind" };

export default function ToolDemo() {
  return (
    <Tool defaultOpen variant="card" className="max-w-xl">
      <ToolHeader type="tool-get_weather" detail="Lisbon, tomorrow" state="output-available" duration={1300} />
      <ToolContent>
        <ToolInput input={input} />
        <ToolOutput output={output} errorText={undefined} />
      </ToolContent>
    </Tool>
  );
}

export const variants = {
  Running: () => (
    <Tool className="max-w-xl">
      <ToolHeader type="tool-search_files" detail="currency" state="input-available" />
    </Tool>
  ),
  Error: () => (
    <Tool defaultOpen className="max-w-xl">
      <ToolHeader type="tool-read_file" detail="config.prod.json" state="output-error" />
      <ToolContent>
        <ToolInput input={{ path: "src/config.prod.json" }} />
        <ToolOutput output={undefined} errorText="ENOENT: no such file or directory" />
      </ToolContent>
    </Tool>
  ),
  Approval: () => (
    <Tool className="max-w-xl">
      <ToolHeader type="tool-delete_branch" state="approval-requested" title="Delete branch" />
    </Tool>
  ),
};

export const props = [
  { name: "type", type: "string", description: 'ToolHeader: "tool-<name>"; the name is shown.' },
  {
    name: "state",
    type: '"input-streaming" | "input-available" | "output-available" | "output-error" | "approval-requested" | …',
  },
  {
    name: "detail / duration",
    type: "ReactNode / number (ms)",
    description: "ToolHeader: after the name; on the right.",
  },
  { name: "labels", type: "Partial<Record<ToolState, string>>", description: "ToolHeader: the state names." },
  {
    name: "variant",
    type: '"row" | "card"',
    default: '"row"',
    description: "Tool: `card` boxes one that stands alone.",
  },
  { name: "input / output / errorText", type: "unknown / unknown / string" },
  { name: "effect", type: "ComponentEffect", description: "Tool: the card's material; inherits the global effect." },
];
