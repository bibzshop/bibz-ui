import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from "@/registry/base/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Archive, ChevronDown, ChevronLeft, ChevronRight, Copy, Minus, Plus, Trash2 } from "@/registry/core/lib/icons";

/** The main action, and the rest of its family behind the arrow. */
function SplitButton() {
  return (
    <ButtonGroup>
      <Button>Merge pull request</Button>
      <ButtonGroupSeparator />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" aria-label="Other ways to merge">
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>Squash and merge</DropdownMenuItem>
          <DropdownMenuItem>Rebase and merge</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}

export default function ButtonGroupDemo() {
  return (
    <div className="flex flex-col items-center gap-5">
      <SplitButton />
      <ButtonGroup>
        <Button variant="outline">
          <Archive /> Archive
        </Button>
        <Button variant="outline">
          <Copy /> Duplicate
        </Button>
        <Button variant="outline" size="icon" aria-label="Delete">
          <Trash2 />
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="outline" size="icon-sm" aria-label="Previous page">
          <ChevronLeft />
        </Button>
        <ButtonGroupText className="h-8 px-3 tabular-nums">3 of 12</ButtonGroupText>
        <Button variant="outline" size="icon-sm" aria-label="Next page">
          <ChevronRight />
        </Button>
      </ButtonGroup>
    </div>
  );
}

export const variants = {
  "With text": () => (
    <ButtonGroup>
      <ButtonGroupText>https://</ButtonGroupText>
      <Button variant="outline">bibz.dev</Button>
      <Button variant="outline" size="icon" aria-label="Copy the address">
        <Copy />
      </Button>
    </ButtonGroup>
  ),
  Vertical: () => {
    const [zoom, setZoom] = React.useState(100);
    return (
      <div className="flex items-center gap-3">
        <ButtonGroup orientation="vertical">
          <Button
            variant="outline"
            size="icon"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(200, z + 25))}
          >
            <Plus />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(25, z - 25))}
          >
            <Minus />
          </Button>
        </ButtonGroup>
        <span className="w-12 text-sm text-muted-foreground tabular-nums">{zoom}%</span>
      </div>
    );
  },
};

export const props = [
  { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"' },
  {
    name: "ButtonGroupSeparator",
    type: "part",
    description: "The seam of a split button: it takes the colour of the label it cuts.",
  },
  { name: "ButtonGroupText", type: "part", description: "Words joined to the buttons: a prefix, a page number." },
];
