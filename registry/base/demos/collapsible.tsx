import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { ChevronDownIcon } from "@/registry/core/lib/icons";

const REPOSITORIES = ["radix-ui/primitives", "shadcn-ui/ui", "bibzshop/bibz-ui"];

export default function CollapsibleDemo() {
  return (
    <Collapsible
      defaultOpen
      className="w-80 max-w-full rounded-(--card-radius) border bg-card shadow-(--card-shadow) surface-card"
    >
      <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2 rounded-[inherit] px-4 py-3 text-left text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <span className="flex-1">Starred repositories</span>
        <span className="text-xs font-normal text-muted-foreground tabular-nums">{REPOSITORIES.length}</span>
        <ChevronDownIcon
          aria-hidden
          className="size-4 text-muted-foreground transition-transform duration-base ease-standard group-data-[state=open]:rotate-180 motion-reduced:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="border-t border-line p-2">
          {REPOSITORIES.map((name) => (
            <li key={name} className="px-2 py-1.5 text-sm text-muted-foreground">
              {name}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

export const props = [
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / false" },
  { name: "disabled", type: "boolean", default: "false" },
  { name: "asChild", type: "boolean", default: "false", description: "On CollapsibleTrigger: your own button." },
];
