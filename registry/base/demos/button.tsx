import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Loader2, Mail, Plus, Trash2 } from "@/registry/core/lib/icons";

export default function ButtonDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Button</Button>
      <Button variant="outline">
        <Mail /> Login with email
      </Button>
      <Button variant="secondary">
        Next <ArrowRight />
      </Button>
    </div>
  );
}

export const variants = {
  Variants: () => (
    <div className="flex flex-wrap gap-2">
      <Button>Default</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>
      <Button variant="destructive">
        <Trash2 /> Delete
      </Button>
    </div>
  ),
  Sizes: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="xs">Extra small</Button>
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon-sm" aria-label="Add">
        <Plus />
      </Button>
      <Button size="icon" aria-label="Add">
        <Plus />
      </Button>
    </div>
  ),
  Loading: () => (
    <Button disabled>
      <Loader2 className="animate-spin" /> Please wait
    </Button>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "secondary" | "outline" | "ghost" | "link" | "destructive"',
    default: '"default"',
  },
  {
    name: "size",
    type: '"default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg"',
    default: '"default"',
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Render the child element (a link) with the button's look.",
  },
];
