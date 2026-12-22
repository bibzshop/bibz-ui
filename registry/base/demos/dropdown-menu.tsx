import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { ChevronDown, Copy, Link2, Pencil, Share2, Trash2 } from "@/registry/core/lib/icons";

export default function DropdownMenuDemo() {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  const [pinned, setPinned] = React.useState(true);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (trigger.current?.offsetParent && !trigger.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div className="flex h-80 items-start">
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button ref={trigger} variant="outline">
            Roadmap.md <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuItem>
              <Pencil /> Rename <DropdownMenuShortcut>↵</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Copy /> Duplicate <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Share2 /> Share
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem>
                  <Link2 /> Copy link
                </DropdownMenuItem>
                <DropdownMenuItem inset>Invite by email…</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={pinned} onCheckedChange={setPinned}>
            Pin to the sidebar
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem inset disabled>
            Restore a version
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">
            <Trash2 /> Move to trash <DropdownMenuShortcut>⌫</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

const sorts = ["Last edited", "Name", "Size"];

export const variants = {
  "Radio group": () => {
    const [sort, setSort] = React.useState("Last edited");
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            Sort: {sort} <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
            {sorts.map((value) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {value}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  },
};

export const props = [
  { name: "side", type: '"top" | "right" | "bottom" | "left"', default: '"bottom"', description: "On Content." },
  { name: "align", type: '"start" | "center" | "end"', default: '"center"', description: "On Content." },
  { name: "variant", type: '"default" | "destructive"', default: '"default"', description: "On Item." },
  {
    name: "inset",
    type: "boolean",
    default: "false",
    description: "On Item, Label and SubTrigger: lines the text up with rows that have an icon.",
  },
  {
    name: "onSelect",
    type: "(event: Event) => void",
    description: "On Item: the action. `event.preventDefault()` keeps the menu open.",
  },
  { name: "modal", type: "boolean", default: "true", description: "`false` leaves the page scrollable behind." },
];
