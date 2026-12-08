import { Button } from "@/registry/base/ui/button";
import { Plus } from "@/registry/core/lib/icons";
import { DitherEmptyState } from "@/registry/fx/ui/dither-empty-state";

export default function DitherEmptyStateDemo() {
  return (
    <DitherEmptyState title="No sessions yet" description="Start one to see its activity here.">
      <div className="mt-2">
        <Button size="sm">
          <Plus /> New session
        </Button>
      </div>
    </DitherEmptyState>
  );
}

export const variants = {
  "Title only": () => <DitherEmptyState title="Nothing matches this filter" />,
  Solid: () => <DitherEmptyState title="Inbox zero" description="Everything is read." dither={false} />,
};

export const props = [
  { name: "title", type: "string" },
  { name: "description", type: "string" },
  { name: "children", type: "ReactNode", description: "Actions, under the text." },
  { name: "dither", type: "boolean", default: "true", description: "Dithered motif or a solid square." },
];
