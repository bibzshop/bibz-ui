import { Card } from "@/registry/base/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { ChevronDownIcon } from "@/registry/core/lib/icons";

const LINES = [
  { label: "3 nights, double room", price: "€372.00" },
  { label: "Breakfast for two", price: "€54.00" },
  { label: "City tax", price: "€9.60" },
];

export default function CollapsibleDemo() {
  return (
    <Card padding="none" className="w-full max-w-sm overflow-hidden">
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-3 px-5 py-4 text-left outline-none transition-colors duration-fast hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset">
          <span className="flex-1">
            <span className="block text-sm font-medium">Total for your stay</span>
            <span className="block text-xs text-muted-foreground">Taxes included, nothing to pay today</span>
          </span>
          <span className="type-display text-lg tabular-nums">€435.60</span>
          <ChevronDownIcon
            aria-hidden
            className="size-4 text-muted-foreground transition-[rotate] duration-(--nerve-release) ease-(--nerve-ease-release) group-data-[state=open]:rotate-180 motion-reduced:transition-none"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <dl className="mx-5 flex flex-col gap-2.5 border-t border-line py-4 text-sm">
            {LINES.map(({ label, price }) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="tabular-nums">{price}</dd>
              </div>
            ))}
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

export const props = [
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / false" },
  { name: "disabled", type: "boolean", default: "false" },
  { name: "asChild", type: "boolean", default: "false", description: "On CollapsibleTrigger: your own button." },
];
