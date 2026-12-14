import { Button } from "@/registry/base/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/base/ui/tooltip";
import { Copy, Pencil, Plus, Trash2 } from "@/registry/core/lib/icons";

const actions = [
  { label: "Add to library", icon: Plus },
  { label: "Rename", icon: Pencil },
  { label: "Duplicate", icon: Copy },
  { label: "Move to trash", icon: Trash2 },
];

export default function TooltipDemo() {
  return (
    <TooltipProvider>
      <div className="flex items-center gap-2 pt-10">
        {actions.map(({ label, icon: Icon }) => (
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" aria-label={label}>
                <Icon />
              </Button>
            </TooltipTrigger>
            <TooltipContent sideOffset={6}>{label}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
