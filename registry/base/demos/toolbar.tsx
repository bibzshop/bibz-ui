import * as React from "react";

import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarLink,
  ToolbarSeparator,
  ToolbarToggleGroup,
  ToolbarToggleItem,
} from "@/registry/base/ui/toolbar";
import {
  Bold,
  Eraser,
  Hand,
  Italic,
  MousePointer2,
  Pencil,
  Redo2,
  Share2,
  Square,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  Type,
  Underline,
  Undo2,
} from "@/registry/core/lib/icons";

export default function ToolbarDemo() {
  const [align, setAlign] = React.useState("start");
  return (
    <Toolbar aria-label="Formatting" className="max-w-full overflow-x-auto [&>*]:shrink-0">
      <ToolbarGroup aria-label="History">
        <ToolbarButton size="icon-sm" aria-label="Undo">
          <Undo2 />
        </ToolbarButton>
        <ToolbarButton size="icon-sm" aria-label="Redo">
          <Redo2 />
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarToggleGroup type="multiple" defaultValue={["bold"]} aria-label="Text style">
        <ToolbarToggleItem value="bold" aria-label="Bold">
          <Bold />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="italic" aria-label="Italic">
          <Italic />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="underline" aria-label="Underline">
          <Underline />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="strike" aria-label="Strikethrough">
          <Strikethrough />
        </ToolbarToggleItem>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarToggleGroup
        type="single"
        value={align}
        onValueChange={(next) => next && setAlign(next)}
        aria-label="Alignment"
      >
        <ToolbarToggleItem value="start" aria-label="Align left">
          <TextAlignStart />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="center" aria-label="Align center">
          <TextAlignCenter />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="end" aria-label="Align right">
          <TextAlignEnd />
        </ToolbarToggleItem>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarLink href="#history" className="whitespace-nowrap">
        Edited 2 min ago
      </ToolbarLink>
      <ToolbarButton variant="default" className="ms-1">
        <Share2 />
        Share
      </ToolbarButton>
    </Toolbar>
  );
}

export const variants = {
  Vertical: () => (
    <Toolbar orientation="vertical" aria-label="Canvas tools">
      <ToolbarToggleGroup type="single" defaultValue="select" aria-label="Tool">
        <ToolbarToggleItem value="select" aria-label="Select">
          <MousePointer2 />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="hand" aria-label="Pan">
          <Hand />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="pencil" aria-label="Draw">
          <Pencil />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="shape" aria-label="Shape">
          <Square />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="text" aria-label="Text">
          <Type />
        </ToolbarToggleItem>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton size="icon-sm" aria-label="Clear canvas">
        <Eraser />
      </ToolbarButton>
    </Toolbar>
  ),
  Outline: () => (
    <Toolbar aria-label="Review">
      <ToolbarToggleGroup type="single" defaultValue="all" aria-label="Filter">
        <ToolbarToggleItem value="all" variant="outline">
          All
        </ToolbarToggleItem>
        <ToolbarToggleItem value="open" variant="outline">
          Open
        </ToolbarToggleItem>
        <ToolbarToggleItem value="done" variant="outline">
          Done
        </ToolbarToggleItem>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton variant="outline">Export</ToolbarButton>
      <ToolbarButton disabled>Archive</ToolbarButton>
    </Toolbar>
  ),
};

export const props = [
  {
    name: "orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Which arrow keys move between the controls.",
  },
  {
    name: "loop",
    type: "boolean",
    default: "true",
    description: "Arrow keys wrap from the last control to the first.",
  },
  { name: "dir", type: '"ltr" | "rtl"', description: "Reading direction; Left and Right swap in RTL." },
  { name: "effect", type: "EffectProp", description: "Material surface effect modifier." },
  {
    name: "ToolbarButton variant / size",
    type: "ButtonVariant / ButtonSize",
    default: '"ghost" / "sm"',
    description: "The look of a button, from `button`.",
  },
  {
    name: "ToolbarToggleGroup type",
    type: '"single" | "multiple"',
    description: "One pressed toggle, or several; `value` is a string or a string array.",
  },
  {
    name: "ToolbarToggleItem variant / size",
    type: '"default" | "outline" / "default" | "sm" | "lg"',
    default: '"default" / "sm"',
    description: "The look of a toggle, from `toggle`.",
  },
];

export const layout = "center";
