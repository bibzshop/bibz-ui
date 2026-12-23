import { Spotlight } from "@/registry/motion/ui/spotlight";

const plans = [
  { name: "Starter", price: "$0", note: "Three projects and a week of history." },
  { name: "Team", price: "$12", note: "Unlimited projects, roles and approvals." },
  { name: "Scale", price: "$28", note: "Single sign-on, audit log, a named contact." },
];

export default function SpotlightDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      {plans.map((plan) => (
        <Spotlight
          key={plan.name}
          className="rounded-(--card-radius) border border-line bg-surface-raised p-6 shadow-(--card-shadow)"
        >
          <div className="font-medium">{plan.name}</div>
          <div className="mt-6 text-3xl font-semibold tabular-nums type-display">{plan.price}</div>
          <p className="text-sm text-muted-foreground">per seat, per month</p>
          <p className="mt-6 border-t border-line pt-4 text-sm text-pretty text-muted-foreground">{plan.note}</p>
        </Spotlight>
      ))}
    </div>
  );
}

export const variants = {
  "Large, no border": () => (
    <Spotlight
      size={500}
      intensity={0.35}
      border={false}
      className="grid h-56 w-full max-w-xl place-items-center rounded-(--card-radius) bg-muted"
    >
      <span className="text-2xl font-semibold type-display">Winter collection</span>
    </Spotlight>
  ),
};

export const props = [
  { name: "size", type: "number", default: "280", description: "px, the light's radius." },
  { name: "intensity", type: "number", default: "0.14", description: "Strength of the accent light, 0–1." },
  { name: "border", type: "boolean", default: "true", description: "Light the edge where the pointer passes." },
  { name: "asChild", type: "boolean", default: "false" },
];
