import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/registry/base/ui/popover";
import { SlidersHorizontal } from "@/registry/core/lib/icons";

export default function PopoverDemo() {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [open, setOpen] = React.useState(false);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (trigger.current?.offsetParent && !trigger.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div className="flex h-72 items-start">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button ref={trigger} variant="outline">
            <SlidersHorizontal /> Dimensions
          </Button>
        </PopoverTrigger>
        <PopoverContent onOpenAutoFocus={(event) => event.preventDefault()}>
          <PopoverHeader>
            <PopoverTitle>Dimensions</PopoverTitle>
            <PopoverDescription>The size of the selected layer.</PopoverDescription>
          </PopoverHeader>
          <div className="mt-4 grid grid-cols-3 items-center gap-3">
            <Label htmlFor="popover-width">Width</Label>
            <Input id="popover-width" defaultValue="1280 px" className="col-span-2 h-8" />
            <Label htmlFor="popover-height">Height</Label>
            <Input id="popover-height" defaultValue="720 px" className="col-span-2 h-8" />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export const props = [
  { name: "open", type: "boolean", description: "Controlled state, with `onOpenChange`." },
  { name: "side", type: '"top" | "right" | "bottom" | "left"', default: '"bottom"', description: "On PopoverContent." },
  { name: "align", type: '"start" | "center" | "end"', default: '"center"', description: "On PopoverContent." },
  { name: "sideOffset", type: "number", default: "4", description: "On PopoverContent." },
  {
    name: "collisionPadding",
    type: "number",
    default: "8",
    description: "On PopoverContent: how close it may come to the window's edge.",
  },
  { name: "PopoverAnchor", type: "part", description: "Anchors the content to something other than the trigger." },
];
