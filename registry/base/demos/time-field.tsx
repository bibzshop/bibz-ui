import * as React from "react";

import { TimeField } from "@/registry/base/ui/time-field";

export default function TimeFieldDemo() {
  const [value, setValue] = React.useState("09:30");
  return (
    <div className="flex items-center gap-3 text-sm">
      <TimeField value={value} onChange={setValue} label="Start time" />
      <span className="text-muted-foreground">{value || "No time"}</span>
    </div>
  );
}

export const variants = {
  Disabled: () => <TimeField value="" onChange={() => {}} disabled disabledHint="Pick a date first" />,
};

export const props = [
  { name: "value", type: "string", description: '"HH:MM", or "" for no time.' },
  { name: "onChange", type: "(value: string) => void" },
  { name: "label", type: "string", default: '"Time"' },
  { name: "disabledHint", type: "string", description: "Tooltip while disabled." },
  { name: "hoursLabel / minutesLabel", type: "string", default: '"Hours" / "Minutes"' },
];
