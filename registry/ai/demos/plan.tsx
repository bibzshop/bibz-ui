import { useEffect, useState } from "react";

import { Plan, PlanContent, PlanHeader, PlanStep, PlanSteps } from "@/registry/ai/ui/plan";
import { Button } from "@/registry/base/ui/button";
import { ListChecks } from "@/registry/core/lib/icons";

const steps = [
  "Add a Redis session store behind the existing interface.",
  "Write sessions to both stores for one release.",
  "Read from Redis, fall back to Postgres.",
  "Drop the Postgres table once no read misses.",
];

export default function PlanDemo() {
  return (
    <Plan defaultOpen className="w-full max-w-xl">
      <PlanHeader
        icon={<ListChecks />}
        title="Move sessions to Redis"
        description="4 steps · about 2 hours"
        action={<Button size="xs">Approve</Button>}
      />
      <PlanContent>
        <PlanSteps>
          {steps.map((step) => (
            <PlanStep key={step}>{step}</PlanStep>
          ))}
        </PlanSteps>
      </PlanContent>
    </Plan>
  );
}

function InProgressDemo() {
  const [at, setAt] = useState(1);
  useEffect(() => {
    const id = setInterval(() => setAt((n) => (n + 1) % (steps.length + 1)), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <Plan defaultOpen className="w-full max-w-xl">
      <PlanHeader
        icon={<ListChecks />}
        title="Move sessions to Redis"
        description={`${at} of ${steps.length}`}
        status={at === steps.length ? "done" : "running"}
      />
      <PlanContent>
        <PlanSteps>
          {steps.map((step, i) => (
            <PlanStep key={step} status={i < at ? "done" : i === at ? "running" : "queued"}>
              {step}
            </PlanStep>
          ))}
        </PlanSteps>
      </PlanContent>
    </Plan>
  );
}

export const variants = { "In progress": InProgressDemo };

export const props = [
  { name: "icon / title / description", type: "ReactNode / string / ReactNode", description: "PlanHeader." },
  { name: "action", type: "ReactNode", description: "PlanHeader: right side (badge, button)." },
  { name: "status", type: "RunStatus", description: "PlanHeader and PlanStep: a mark instead of the number." },
  { name: "toggleLabel", type: "string", description: "PlanHeader: the toggle's name; the title by default." },
  { name: "variant", type: '"card" | "row"', default: '"card"', description: "Plan: `row` puts it in a run." },
  { name: "effect", type: "ComponentEffect", description: "Plan: surface material; inherits the global effect." },
];
