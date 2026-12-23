import { Run } from "@/registry/ai/ui/run";
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/registry/ai/ui/task";
import { Button } from "@/registry/base/ui/button";
import { Bot, FileSearch, TestTube } from "@/registry/core/lib/icons";

export default function TaskDemo() {
  return (
    <Run className="w-full max-w-xl">
      <Task defaultOpen>
        <TaskTrigger icon={<Bot />} title="Reviewer" subtitle="Read the diff of #491" status="done" meta="41s" />
        <TaskContent>
          <TaskItem>Read 3 files: orders.spec.ts, fixtures/orders.ts, CHANGELOG.md</TaskItem>
          <TaskItem>No blocking issue; suggested a changelog line.</TaskItem>
        </TaskContent>
      </Task>
      <Task>
        <TaskTrigger icon={<FileSearch />} title="Explorer" subtitle="Usages of currency" status="done" meta="12s" />
        <TaskContent>
          <TaskItem>packages/api/src/orders/serializer.ts</TaskItem>
        </TaskContent>
      </Task>
      <Task>
        <TaskTrigger
          icon={<TestTube />}
          title="Tester"
          subtitle="Writing the regression test"
          status="running"
          actions={
            <Button variant="ghost" size="xs">
              Stop
            </Button>
          }
        />
        <TaskContent>
          <TaskItem>Reproduced the failure on the old fixture.</TaskItem>
        </TaskContent>
      </Task>
    </Run>
  );
}

export const variants = {
  "On its own": () => (
    <Task variant="card" className="w-full max-w-md">
      <TaskTrigger icon={<Bot />} title="Reviewer" subtitle="Read the diff of #491" status="done" />
      <TaskContent>
        <TaskItem>No blocking issue.</TaskItem>
      </TaskContent>
    </Task>
  ),
};

export const props = [
  { name: "icon / title / subtitle", type: "ReactNode / string / string", description: "TaskTrigger." },
  { name: "status", type: "RunStatus", description: "TaskTrigger: its mark, on the right." },
  { name: "meta", type: "ReactNode", description: "TaskTrigger: a duration or a badge." },
  { name: "actions", type: "ReactNode", description: "TaskTrigger: buttons outside the trigger." },
  { name: "variant", type: '"row" | "card"', default: '"row"', description: "Task: box one that stands alone." },
];
