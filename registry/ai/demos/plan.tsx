import { Plan, PlanContent, PlanHeader } from "@/registry/ai/ui/plan";
import { Badge } from "@/registry/base/ui/badge";
import { ListChecks } from "@/registry/core/lib/icons";

export default function PlanDemo() {
  return (
    <Plan defaultOpen className="w-full max-w-xl">
      <PlanHeader
        icon={<ListChecks className="size-4" />}
        title="Move sessions to Redis"
        description="4 steps · about 2 hours"
        action={
          <Badge variant="secondary" className="border-transparent bg-warning/18 text-warning-ink">
            Proposed
          </Badge>
        }
      />
      <PlanContent>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Add a Redis session store behind the existing interface.</li>
          <li>Write sessions to both stores for one release.</li>
          <li>Read from Redis, fall back to Postgres.</li>
          <li>Drop the Postgres table once no read misses.</li>
        </ol>
      </PlanContent>
    </Plan>
  );
}

export const props = [
  { name: "icon / title / description", type: "ReactNode / string / ReactNode", description: "PlanHeader." },
  { name: "action", type: "ReactNode", description: "PlanHeader: right side (badge, button)." },
  { name: "toggleLabel", type: "string", default: '"Toggle plan"' },
  { name: "effect", type: "ComponentEffect", description: "Plan: surface material; inherits the global effect." },
];
