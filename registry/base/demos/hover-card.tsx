import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/registry/base/ui/hover-card";
import { CalendarDays } from "@/registry/core/lib/icons";

export default function HoverCardDemo() {
  const trigger = React.useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = React.useState(false);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (trigger.current?.offsetParent && !trigger.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div className="h-56 max-w-sm text-sm leading-6 text-muted-foreground">
      The release notes were written by{" "}
      <HoverCard open={open} onOpenChange={setOpen} openDelay={300}>
        <HoverCardTrigger
          ref={trigger}
          href="#grace"
          className="font-medium text-foreground underline decoration-line-strong underline-offset-4 outline-none hover:decoration-current focus-visible:rounded-xs focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Grace Hopper
        </HoverCardTrigger>
        <HoverCardContent className="w-72">
          <div className="flex gap-3">
            <Avatar size="lg">
              <AvatarFallback>GH</AvatarFallback>
            </Avatar>
            <div className="min-w-0 text-sm">
              <p className="font-medium">Grace Hopper</p>
              <p className="mt-0.5 text-pretty text-muted-foreground">Compilers, standards, and the odd moth.</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" /> Joined December 2026
              </p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>{" "}
      and checked by two editors before going out.
    </div>
  );
}

export const props = [
  { name: "openDelay", type: "number", default: "700", description: "On HoverCard: milliseconds before it opens." },
  { name: "closeDelay", type: "number", default: "300", description: "On HoverCard." },
  { name: "side", type: '"top" | "right" | "bottom" | "left"', default: '"bottom"', description: "On Content." },
  { name: "align", type: '"start" | "center" | "end"', default: '"center"', description: "On Content." },
];
