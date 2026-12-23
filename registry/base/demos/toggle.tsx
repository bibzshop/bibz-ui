import * as React from "react";

import { Toggle } from "@/registry/base/ui/toggle";
import { Bell, Bold, Italic, Pin, Underline } from "@/registry/core/lib/icons";

export default function ToggleDemo() {
  return (
    <div className="flex items-center gap-1">
      <Toggle aria-label="Bold" defaultPressed>
        <Bold />
      </Toggle>
      <Toggle aria-label="Italic">
        <Italic />
      </Toggle>
      <Toggle aria-label="Underline">
        <Underline />
      </Toggle>
    </div>
  );
}

function Watch() {
  const [on, setOn] = React.useState(true);
  return (
    <Toggle variant="outline" pressed={on} onPressedChange={setOn}>
      <Bell /> {on ? "Watching" : "Watch"}
    </Toggle>
  );
}

export const variants = {
  Outline: () => (
    <div className="flex items-center gap-2">
      <Watch />
      <Toggle variant="outline">
        <Pin /> Pin
      </Toggle>
    </div>
  ),
  Sizes: () => (
    <div className="flex items-center gap-2">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Toggle key={size} size={size} variant="outline" defaultPressed={size === "default"}>
          <Pin /> Pin
        </Toggle>
      ))}
    </div>
  ),
  Disabled: () => (
    <div className="flex items-center gap-2">
      <Toggle aria-label="Bold" disabled defaultPressed>
        <Bold />
      </Toggle>
      <Toggle aria-label="Italic" disabled>
        <Italic />
      </Toggle>
      <Toggle variant="outline" disabled>
        <Pin /> Pin
      </Toggle>
    </div>
  ),
};

export const props = [
  { name: "variant", type: '"default" | "outline"', default: '"default"' },
  { name: "size", type: '"default" | "sm" | "lg"', default: '"default"' },
  { name: "pressed / onPressedChange", type: "boolean / (pressed: boolean) => void" },
];
