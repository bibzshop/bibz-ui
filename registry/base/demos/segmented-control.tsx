import * as React from "react";

import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { LayoutGrid, List, Rows3 } from "@/registry/core/lib/icons";

export default function SegmentedControlDemo() {
  const [view, setView] = React.useState<"day" | "week" | "month">("week");
  return (
    <SegmentedControl
      label="Range"
      value={view}
      onValueChange={setView}
      options={[
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month", indicator: true },
      ]}
    />
  );
}

export const variants = {
  "Icons only": () => {
    const [layout, setLayout] = React.useState<"grid" | "list" | "rows">("grid");
    return (
      <SegmentedControl
        label="Layout"
        size="sm"
        iconOnly
        value={layout}
        onValueChange={setLayout}
        options={[
          { value: "grid", label: "Grid", icon: <LayoutGrid /> },
          { value: "list", label: "List", icon: <List /> },
          { value: "rows", label: "Rows", icon: <Rows3 />, unavailable: "Not available on this plan" },
        ]}
      />
    );
  },
  Stretch: () => {
    const [plan, setPlan] = React.useState<"free" | "pro" | "team">("pro");
    return (
      <div className="w-80">
        <SegmentedControl
          label="Plan"
          stretch
          value={plan}
          onValueChange={setPlan}
          options={[
            { value: "free", label: "Free" },
            { value: "pro", label: "Pro" },
            { value: "team", label: "Team" },
          ]}
        />
      </div>
    );
  },
};

export const props = [
  { name: "label", type: "string", description: "Required: the group's accessible name." },
  {
    name: "options",
    type: "SegmentedOption[]",
    description: "value, label, icon, title, unavailable, disabled, indicator.",
  },
  { name: "value / onValueChange", type: "V / (value: V) => void" },
  { name: "size", type: '"sm" | "md"', default: '"md"' },
  { name: "iconOnly", type: "boolean", default: "false" },
  { name: "stretch", type: "boolean", default: "false" },
];
