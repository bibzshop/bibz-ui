import { Button } from "@/registry/base/ui/button";
import { Plus } from "@/registry/core/lib/icons";
import { DitherEmptyState } from "@/registry/fx/ui/dither-empty-state";

export default function DitherEmptyStateDemo() {
  return (
    <DitherEmptyState title="A quiet place, for now" description="Sessions show up here as soon as one starts.">
      <Button>
        <Plus /> Start a session
      </Button>
    </DitherEmptyState>
  );
}

export const layout = "center";

export const variants = {
  "A title is enough": () => <DitherEmptyState title="Nothing matches this filter" />,
  "A solid disc": () => <DitherEmptyState title="Inbox zero" description="Everything is read." dither={false} />,
};

export const props = [
  { name: "title", type: "string" },
  { name: "description", type: "string" },
  { name: "children", type: "ReactNode", description: "Actions, under the text." },
  { name: "dither", type: "boolean", default: "true", description: "Dots or a solid disc." },
];
