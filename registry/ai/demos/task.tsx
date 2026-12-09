import { Task, TaskContent, TaskItem, TaskTrigger } from "@/registry/ai/ui/task";
import { Badge } from "@/registry/base/ui/badge";
import { Bot, FileSearch } from "@/registry/core/lib/icons";

export default function TaskDemo() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <Task defaultOpen>
        <TaskTrigger
          icon={<Bot className="size-4" />}
          title="Reviewer"
          subtitle="Read the diff of #491"
          meta={
            <Badge variant="secondary" className="border-transparent bg-success/12 text-success">
              Done
            </Badge>
          }
        />
        <TaskContent>
          <TaskItem>Read 3 files: orders.spec.ts, fixtures/orders.ts, CHANGELOG.md</TaskItem>
          <TaskItem>No blocking issue; suggested a changelog line.</TaskItem>
        </TaskContent>
      </Task>
      <Task>
        <TaskTrigger icon={<FileSearch className="size-4" />} title="Search usages of currency" subtitle="12 files" />
        <TaskContent>
          <TaskItem>packages/api/src/orders/serializer.ts</TaskItem>
        </TaskContent>
      </Task>
    </div>
  );
}

export const props = [
  { name: "icon / title / subtitle", type: "ReactNode / string / string", description: "TaskTrigger." },
  { name: "meta", type: "ReactNode", description: "TaskTrigger: the state, inside the trigger." },
  { name: "actions", type: "ReactNode", description: "TaskTrigger: buttons outside the trigger." },
  { name: "effect", type: "ComponentEffect", description: "Task: surface material; inherits the global effect." },
];
