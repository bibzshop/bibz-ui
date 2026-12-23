import "@/registry/data/ui/big-calendar/big-calendar.css";
import { CalendarPlanning } from "@/registry/blocks/ui/calendar-planning";

export const layout = "padded";

export default function CalendarPlanningDemo() {
  return <CalendarPlanning />;
}

export const props = [
  {
    name: "people",
    type: "PlanningPerson[]",
    description: "Who is on the plan, with a colour and an optional `capacity` in hours a week.",
  },
  {
    name: "events",
    type: "PlanningEvent[]",
    description: "The blocks on the calendar; default laid out on this week.",
  },
  {
    name: "onEventsChange",
    type: "(events: PlanningEvent[]) => void",
    description: "Every move, resize or new block.",
  },
  { name: "title", type: "ReactNode", default: '"Team"', description: "Heading of the people column." },
];
