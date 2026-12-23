import * as React from "react";

import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { Clock, Flame, Truck, User } from "@/registry/core/lib/icons";

const filters = [
  { id: "open", label: "Open", count: 12 },
  { id: "mine", label: "Assigned to me", count: 3 },
  { id: "late", label: "Late", count: 1 },
];

export default function ToggleChipDemo() {
  const [on, setOn] = React.useState<string[]>(["open"]);
  const toggle = (id: string) => setOn((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((f) => (
        <ToggleChip key={f.id} size="md" pressed={on.includes(f.id)} count={f.count} onClick={() => toggle(f.id)}>
          {f.label}
        </ToggleChip>
      ))}
    </div>
  );
}

const TONES = ["neutral", "primary", "accent", "subtle", "warning"] as const;

export const variants = {
  "With icons": () => {
    const [on, setOn] = React.useState("today");
    return (
      <div className="flex flex-wrap gap-2">
        {[
          { id: "today", label: "Leaves today", icon: <Truck /> },
          { id: "waiting", label: "Waiting", icon: <Clock /> },
          { id: "mine", label: "Mine", icon: <User /> },
          { id: "urgent", label: "Urgent", icon: <Flame /> },
        ].map((f) => (
          <ToggleChip key={f.id} size="lg" icon={f.icon} pressed={on === f.id} onClick={() => setOn(f.id)}>
            {f.label}
          </ToggleChip>
        ))}
      </div>
    );
  },
  Tones: () => (
    <div className="grid gap-2">
      {[true, false].map((pressed) => (
        <div key={String(pressed)} className="flex flex-wrap gap-2">
          {TONES.map((tone) => (
            <ToggleChip key={tone} size="md" pressed={pressed} tone={tone} className="capitalize">
              {tone}
            </ToggleChip>
          ))}
        </div>
      ))}
    </div>
  ),
  Disabled: () => (
    <div className="flex gap-2">
      <ToggleChip size="md" pressed disabled count={4}>
        Archived
      </ToggleChip>
      <ToggleChip size="md" pressed={false} disabled>
        Spam
      </ToggleChip>
    </div>
  ),
};

export const props = [
  { name: "pressed", type: "boolean", description: "Sets aria-pressed; leave it out for a plain chip." },
  { name: "tone", type: '"neutral" | "primary" | "accent" | "subtle" | "warning"', default: '"neutral"' },
  { name: "icon", type: "ReactNode" },
  { name: "count", type: "number", description: "A counter after the label." },
];
