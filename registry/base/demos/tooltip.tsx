import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Kbd } from "@/registry/base/ui/kbd";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Copy, Pencil, Plus, Trash2 } from "@/registry/core/lib/icons";

const actions = [
  { label: "Add to library", icon: Plus },
  { label: "Rename", icon: Pencil },
  { label: "Duplicate", icon: Copy },
  { label: "Move to trash", icon: Trash2 },
];

export default function TooltipDemo() {
  const bar = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState<string | null>(null);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (bar.current?.offsetParent && !bar.current.closest("[inert]")) setOpen("Rename");
  }, []);
  return (
    <TooltipProvider>
      <div
        ref={bar}
        className="flex items-center gap-1 rounded-(--card-radius) border bg-card p-1 shadow-(--card-shadow)"
      >
        {actions.map(({ label, icon: Icon }) => (
          <Tooltip
            key={label}
            open={open === label}
            onOpenChange={(next) => setOpen((current) => (next ? label : current === label ? null : current))}
          >
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={label}>
                <Icon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}

const sides = ["top", "right", "bottom", "left"] as const;

export const variants = {
  Sides: () => (
    <TooltipProvider>
      <div className="flex flex-wrap justify-center gap-2">
        {sides.map((side) => (
          <Tooltip key={side}>
            <TooltipTrigger asChild>
              <Button variant="outline" className="capitalize">
                {side}
              </Button>
            </TooltipTrigger>
            <TooltipContent side={side}>On the {side}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  ),
  "With a shortcut": () => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline">Search</Button>
      </TooltipTrigger>
      <TooltipContent className="flex items-center gap-2">
        Search everything <Kbd>⌘K</Kbd>
      </TooltipContent>
    </Tooltip>
  ),
};

export const props = [
  {
    name: "delayDuration",
    type: "number",
    default: "300",
    description: "On TooltipProvider or Tooltip: milliseconds before the first one opens.",
  },
  {
    name: "skipDelayDuration",
    type: "number",
    default: "300",
    description: "On TooltipProvider: how long after one closes the next still opens at once.",
  },
  { name: "side", type: '"top" | "right" | "bottom" | "left"', default: '"top"', description: "On TooltipContent." },
  { name: "sideOffset", type: "number", default: "2", description: "On TooltipContent." },
];
