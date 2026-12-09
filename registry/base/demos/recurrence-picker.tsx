import * as React from "react";

import { RecurrencePicker } from "@/registry/base/ui/recurrence-picker";

// A fixed start, so the preview is the same every day: Monday 11 January 2027, 10:00.
const START = new Date(2027, 0, 11, 10, 0);

export default function RecurrencePickerDemo() {
  const [rule, setRule] = React.useState("FREQ=WEEKLY;BYDAY=MO,WE");
  return (
    <div className="grid w-full max-w-md gap-3">
      <RecurrencePicker start={START} value={rule} onValueChange={setRule} showTime />
      <code className="text-xs break-all text-muted-foreground">{rule}</code>
    </div>
  );
}

export const variants = {
  "Monthly, nth weekday": () => (
    <RecurrencePicker start={new Date(2027, 0, 26, 9, 30)} defaultValue="FREQ=MONTHLY;BYDAY=-1TU;COUNT=6" />
  ),
  "Custom interval": () => (
    <RecurrencePicker start={START} defaultValue="FREQ=DAILY;INTERVAL=3;UNTIL=20270215T235959" />
  ),
  "Every weekday": () => (
    <RecurrencePicker start={START} defaultValue="FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" previewCount={3} />
  ),
  French: () => (
    <RecurrencePicker
      start={START}
      locale="fr-FR"
      defaultValue="FREQ=YEARLY"
      describe={() => "Chaque année le 11 janvier"}
      labels={{
        repeat: "Répéter",
        presets: {
          daily: "Chaque jour",
          weekdays: "En semaine",
          weekly: "Chaque semaine",
          monthly: "Chaque mois",
          yearly: "Chaque année",
          custom: "Personnalisé",
        },
        on: "Le",
        ends: "Fin",
        never: "Jamais",
        onDate: "Le",
        after: "Après",
        times: "fois",
        yearlyOn: (date) => `Le ${date}`,
      }}
    />
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "string", description: "An RRULE without DTSTART." },
  { name: "start", type: "Date", default: "today", description: "The anchor; its time of day is every occurrence's." },
  { name: "from", type: "Date", default: "now", description: "The preview lists occurrences after it." },
  { name: "previewCount", type: "number", default: "5" },
  { name: "showTime", type: "boolean", default: "false" },
  { name: "locale", type: "string", default: '"en-US"', description: "Day and month names, week order." },
  { name: "labels", type: "Partial<RecurrencePickerLabels>", description: "Every text, English by default." },
  {
    name: "getOccurrences",
    type: "(rule, start, { after, limit }) => Date[] | null",
    description: "Plug a full RRULE engine; the built-in one covers the presets.",
  },
  { name: "describe", type: "(rule) => string", description: "Replaces the English sentence." },
];
