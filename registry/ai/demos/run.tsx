import { useEffect, useState } from "react";

import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/registry/ai/ui/reasoning";
import { Run, RunContent, RunRow, type RunStatus, RunStep } from "@/registry/ai/ui/run";
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/registry/ai/ui/task";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/registry/ai/ui/tool";
import { Button } from "@/registry/base/ui/button";
import { Bot, FilePen, FileText, Rocket, Terminal } from "@/registry/core/lib/icons";

export default function RunDemo() {
  return (
    <Run className="w-full max-w-xl">
      <Reasoning duration={8}>
        <ReasoningTrigger />
        <ReasoningContent>
          The fixture still sends `currency`, the serializer now reads `currencyCode`. Fix the fixture, then run the
          suite.
        </ReasoningContent>
      </Reasoning>
      <Tool>
        <ToolHeader
          type="tool-read"
          title="Read"
          detail="packages/api/orders.spec.ts"
          icon={<FileText />}
          state="output-available"
          duration={400}
        />
        <ToolContent>
          <ToolInput input={{ path: "packages/api/orders.spec.ts" }} />
        </ToolContent>
      </Tool>
      <RunStep>
        <RunRow icon={<FilePen />} verb="Edited" label="fixtures/orders.ts" detail="+3 −3" status="done" />
        <RunContent>Renamed `currency` to `currencyCode` in three orders.</RunContent>
      </RunStep>
      <Tool defaultOpen>
        <ToolHeader
          type="tool-bash"
          title="pnpm test orders"
          icon={<Terminal />}
          state="output-available"
          duration={6200}
        />
        <ToolContent>
          <ToolOutput output={{ passed: 42, failed: 0, duration: "5.8s" }} errorText={undefined} />
        </ToolContent>
      </Tool>
      <Task>
        <TaskTrigger icon={<Bot />} title="Reviewer" subtitle="Reads the diff" status="running" meta="12s" />
        <TaskContent>
          <TaskItem>Read 3 files</TaskItem>
        </TaskContent>
      </Task>
      <RunRow
        static
        icon={<Rocket />}
        label="Open the pull request"
        status="approval"
        actions={
          <Button size="xs" className="ml-1">
            Allow
          </Button>
        }
      />
    </Run>
  );
}

const STATUSES: RunStatus[] = ["queued", "running", "done", "failed", "approval", "stopped"];

function StatusesDemo() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % 6), 1200);
    return () => clearInterval(id);
  }, []);
  return (
    <Run className="w-full max-w-sm">
      {["Install", "Build", "Test", "Deploy"].map((label, i) => (
        <RunRow key={label} static label={label} status={i < step ? "done" : i === step ? "running" : "queued"} />
      ))}
    </Run>
  );
}

export const variants = {
  Statuses: () => (
    <Run className="w-full max-w-sm">
      {STATUSES.map((status) => (
        <RunRow key={status} static label={status[0]?.toUpperCase() + status.slice(1)} status={status} />
      ))}
    </Run>
  ),
  "Live pipeline": StatusesDemo,
  "On its own": () => (
    <RunStep variant="card" className="w-full max-w-md">
      <RunRow icon={<Terminal />} label="pnpm build" meta="14s" status="done" />
      <RunContent>39 pages, 1.2 MB.</RunContent>
    </RunStep>
  ),
};

export const props = [
  {
    name: "icon / verb / label / detail",
    type: "ReactNode",
    description: "RunRow: the gutter, then one line of text.",
  },
  { name: "meta", type: "ReactNode", description: "RunRow: right side, a duration or a badge." },
  { name: "status", type: '"queued" | "running" | "done" | "failed" | "approval" | "stopped"', description: "RunRow." },
  { name: "actions", type: "ReactNode", description: "RunRow: buttons on the row, outside its trigger." },
  { name: "static", type: "boolean", default: "false", description: "RunRow: nothing to open." },
  { name: "variant", type: '"row" | "card"', default: '"row"', description: "RunStep: box a step that stands alone." },
];
