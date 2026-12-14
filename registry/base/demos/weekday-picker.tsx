import * as React from "react";

import { type Weekday, WeekdayPicker } from "@/registry/base/ui/weekday-picker";

export default function WeekdayPickerDemo() {
  const [days, setDays] = React.useState<Weekday[]>(["mon", "wed", "fri"]);
  return (
    <div className="grid gap-2">
      <span className="text-sm leading-none font-medium">Send the report on</span>
      <WeekdayPicker label="Send the report on" value={days} onValueChange={setDays} />
      <p className="text-sm text-muted-foreground">Delivered at 9:00 on the selected days.</p>
    </div>
  );
}

export const variants = {
  French: () => {
    const [days, setDays] = React.useState<Weekday[]>(["sat", "sun"]);
    return <WeekdayPicker label="Jours" value={days} onValueChange={setDays} locale="fr-FR" />;
  },
};

export const props = [
  { name: "label", type: "string", description: "Required group name." },
  { name: "value / onValueChange", type: "Weekday[] / (value: Weekday[]) => void" },
  { name: "locale", type: "string", default: '"en-US"', description: "Day names and the first day of the week." },
];
