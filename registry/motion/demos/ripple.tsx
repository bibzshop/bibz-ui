import { Button } from "@/registry/base/ui/button";
import { Bell } from "@/registry/core/lib/icons";
import { Ripple } from "@/registry/motion/ui/ripple";

export default function RippleDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Ripple asChild opacity={0.14}>
        <button
          type="button"
          className="flex w-full items-center gap-4 rounded-(--card-radius) border border-line bg-surface-raised p-4 text-start shadow-(--card-shadow) outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
            <Bell className="size-5" />
          </span>
          <span>
            <span className="block font-medium">Turn on reminders</span>
            <span className="block text-sm text-muted-foreground">Ten minutes before each class</span>
          </span>
        </button>
      </Ripple>
      <div className="grid grid-cols-2 gap-3">
        <Ripple asChild>
          <Button size="lg" variant="outline">
            Not now
          </Button>
        </Ripple>
        <Ripple asChild opacity={0.3}>
          <Button size="lg">Book the class</Button>
        </Ripple>
      </div>
    </div>
  );
}

export const variants = {
  "Slow, strong": () => (
    <Ripple asChild opacity={0.4} duration={1200}>
      <Button size="lg">Press me</Button>
    </Ripple>
  ),
};

export const props = [
  { name: "opacity", type: "number", default: "0.22", description: "The wave's opacity at its start." },
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 1.4." },
  { name: "asChild", type: "boolean", default: "false", description: "Put the ripple on the child itself." },
];
