import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { ChevronsUpDown } from "@/registry/core/lib/icons";

export default function CollapsibleDemo() {
  return (
    <Collapsible className="flex w-72 flex-col gap-2">
      <div className="flex items-center justify-between gap-4 px-2">
        <span className="text-sm font-semibold">3 starred repositories</span>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Show all starred repositories">
            <ChevronsUpDown />
          </Button>
        </CollapsibleTrigger>
      </div>
      <div className="rounded-(--field-radius) border px-4 py-2 font-mono text-sm">radix-ui/primitives</div>
      <CollapsibleContent className="flex flex-col gap-2">
        <div className="rounded-(--field-radius) border px-4 py-2 font-mono text-sm">shadcn-ui/ui</div>
        <div className="rounded-(--field-radius) border px-4 py-2 font-mono text-sm">bibzshop/bibz-ui</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
