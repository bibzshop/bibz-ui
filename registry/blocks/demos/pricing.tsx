import { Pricing } from "@/registry/blocks/ui/pricing";

export const layout = "fullscreen";

export default function PricingDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <Pricing currentPlan="free" onSelectPlan={() => {}} />
    </div>
  );
}

export const variants = {
  "Comparison open": () => <Pricing defaultComparisonOpen faq={[]} />,
  "Plans only, monthly": () => <Pricing defaultBilling="monthly" comparison={[]} faq={[]} />,
};

export const props = [
  {
    name: "plans",
    type: "PricingPlan[]",
    description:
      "Name, description, monthly and yearly price per seat (`null`: custom), CTA, features, `highlighted`, `badge`.",
  },
  {
    name: "comparison",
    type: "{ group, label, values: { [planId]: boolean | string } }[]",
    description: "The comparison table, folded at first; `[]` hides it.",
  },
  { name: "defaultComparisonOpen", type: "boolean", default: "false" },
  { name: "faq", type: "{ question, answer }[]", description: "The accordion; `[]` hides it." },
  { name: "billing / defaultBilling / onBillingChange", type: '"monthly" | "yearly"', default: '"yearly"' },
  { name: "currentPlan", type: "string", description: "Its button reads “Your plan”, disabled." },
  { name: "onSelectPlan", type: "(planId, billing) => void" },
  { name: "currency", type: "string", default: '"€"' },
  { name: "title / description", type: "ReactNode" },
];
