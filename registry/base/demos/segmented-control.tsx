import * as React from "react";

import { SegmentedControl, type SegmentedControlVariant } from "@/registry/base/ui/segmented-control";
import { LayoutGrid, List, Monitor, Moon, Rows3, Sun } from "@/registry/core/lib/icons";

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
        { value: "month", label: "Month", indicator: true, title: "Two new events" },
      ]}
    />
  );
}

function Framed({ variant }: { variant: SegmentedControlVariant }) {
  const [theme, setTheme] = React.useState<"light" | "dark" | "system">("dark");
  return (
    <SegmentedControl
      label={`Theme, ${variant}`}
      variant={variant}
      value={theme}
      onValueChange={setTheme}
      options={[
        { value: "light", label: "Light", icon: <Sun /> },
        { value: "dark", label: "Dark", icon: <Moon /> },
        { value: "system", label: "System", icon: <Monitor /> },
      ]}
    />
  );
}

export const variants = {
  Variants: () => (
    <div className="flex flex-col items-start gap-3">
      <Framed variant="default" />
      <Framed variant="outline" />
      <Framed variant="pills" />
    </div>
  ),
  "Icons only": () => {
    const [layout, setLayout] = React.useState<"grid" | "list" | "rows">("grid");
    return (
      <div className="flex items-center gap-3">
        {(["sm", "md"] as const).map((size) => (
          <SegmentedControl
            key={size}
            label={`Layout, ${size}`}
            size={size}
            iconOnly
            value={layout}
            onValueChange={setLayout}
            options={[
              { value: "grid", label: "Grid", icon: <LayoutGrid /> },
              { value: "list", label: "List", icon: <List />, indicator: true },
              { value: "rows", label: "Rows", icon: <Rows3 />, unavailable: "Not available on this plan" },
            ]}
          />
        ))}
      </div>
    );
  },
  Stretch: () => {
    const [plan, setPlan] = React.useState<"month" | "year">("year");
    return (
      <div className="w-full max-w-80">
        <SegmentedControl
          label="Billing"
          stretch
          value={plan}
          onValueChange={setPlan}
          options={[
            { value: "month", label: "Monthly" },
            { value: "year", label: "Yearly, two months free" },
          ]}
        />
      </div>
    );
  },
  Disabled: () => (
    <SegmentedControl
      label="Units"
      disabled
      value={"metric" as "metric" | "imperial"}
      onValueChange={() => {}}
      options={[
        { value: "metric", label: "Metric" },
        { value: "imperial", label: "Imperial" },
      ]}
    />
  ),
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
