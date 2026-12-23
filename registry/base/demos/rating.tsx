import * as React from "react";

import { FieldTitle } from "@/registry/base/ui/field";
import { Rating } from "@/registry/base/ui/rating";
import { Heart } from "@/registry/core/lib/icons";

const WORDS = ["Not rated", "Poor", "Fair", "Good", "Very good", "Exceptional"];

export default function RatingDemo() {
  const [value, setValue] = React.useState(3);
  return (
    <div className="grid gap-2">
      <FieldTitle>How was your stay at Hotel Lumen?</FieldTitle>
      <div className="flex items-center gap-3">
        {/* The first star starts where the question starts. */}
        <Rating label="Your rating" value={value} onValueChange={setValue} size="lg" className="-ms-0.5" />
        <span className="text-[0.8125rem] leading-5 text-muted-foreground">{WORDS[value] ?? ""}</span>
      </div>
    </div>
  );
}

export const variants = {
  "Half steps": () => <Rating label="Score" defaultValue={3.5} allowHalf />,
  "Read-only": () => (
    <div className="flex items-center gap-2 text-sm">
      <Rating label="Average" value={4.5} readOnly size="sm" />
      <span>
        <span className="font-medium tabular-nums">4.5</span>{" "}
        <span className="text-muted-foreground">from 128 reviews</span>
      </span>
    </div>
  ),
  "Any icon": () => (
    <Rating
      label="Love"
      defaultValue={2}
      max={3}
      icon={Heart}
      className="**:data-[slot=rating-fill]:text-destructive"
    />
  ),
  Disabled: () => <Rating label="Rating" defaultValue={2} disabled />,
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "number", default: "0", description: "0 = not rated." },
  { name: "max", type: "number", default: "5" },
  { name: "allowHalf", type: "boolean", default: "false" },
  { name: "readOnly", type: "boolean", default: "false", description: "An image with a label, no controls." },
  { name: "clearable", type: "boolean", default: "true", description: "Clicking the current value clears it." },
  { name: "icon", type: "ComponentType", default: "Star" },
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"' },
  { name: "label / getValueLabel", type: "string / (value, max) => string", default: '"Rating" / "3 out of 5"' },
];
