import * as React from "react";

import { type Weekday, WeekdayPicker } from "@/registry/base/ui/weekday-picker";

export default function WeekdayPickerDemo() {
  const [days, setDays] = React.useState<Weekday[]>(["mon", "wed", "fri"]);
  return <WeekdayPicker label="Repeat on" value={days} onValueChange={setDays} />;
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
