import * as React from "react";

import { type Weekday, WeekdayPicker } from "@/registry/base/ui/weekday-picker";

const NAMES: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};
const ORDER = Object.keys(NAMES) as Weekday[];
const list = new Intl.ListFormat("en-US");

export default function WeekdayPickerDemo() {
  const [days, setDays] = React.useState<Weekday[]>(["mon", "wed", "fri"]);
  const names = ORDER.filter((day) => days.includes(day)).map((day) => NAMES[day]);
  return (
    <div className="grid gap-2.5">
      <span className="text-sm leading-none font-medium">Send the report on</span>
      <WeekdayPicker label="Send the report on" value={days} onValueChange={setDays} />
      <p className="max-w-72 text-sm text-pretty text-muted-foreground">
        {names.length === 7
          ? "Every day at 9:00."
          : names.length > 0
            ? `${list.format(names)}, at 9:00.`
            : "Never sent."}
      </p>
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
