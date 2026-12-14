import * as React from "react";

import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { Filter } from "@/registry/core/lib/icons";

const filters = [
  { id: "open", label: "Open", count: 12 },
  { id: "mine", label: "Assigned to me", count: 3 },
  { id: "late", label: "Late", count: 1 },
];

export default function ToggleChipDemo() {
  const [on, setOn] = React.useState<string[]>(["open"]);
  const toggle = (id: string) => setOn((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  return (
    <div className="flex flex-wrap gap-1.5">
      {filters.map((f) => (
        <ToggleChip key={f.id} size="md" pressed={on.includes(f.id)} count={f.count} onClick={() => toggle(f.id)}>
          {f.label}
        </ToggleChip>
      ))}
    </div>
  );
}

export const variants = {
  Tones: () => (
    <div className="flex flex-wrap gap-1.5">
      <ToggleChip pressed>Neutral</ToggleChip>
      <ToggleChip pressed tone="accent" icon={<Filter />}>
        Accent
      </ToggleChip>
      <ToggleChip pressed tone="warning">
        Warning
      </ToggleChip>
      <ToggleChip pressed={false}>Off</ToggleChip>
      <ToggleChip disabled>Disabled</ToggleChip>
    </div>
  ),
};

export const props = [
  { name: "pressed", type: "boolean", description: "Sets aria-pressed; leave it out for a plain chip." },
  { name: "tone", type: '"neutral" | "accent" | "warning"', default: '"neutral"' },
  { name: "icon", type: "ReactNode" },
  { name: "count", type: "number", description: "A counter after the label." },
];
