"use client";
/**
 * Calendar planning — a team's week: events coloured by person, each person
 * shown or hidden by name (a column, chips on a phone), drag and resize to
 * reschedule, drag on an empty slot to add a block. A phone opens on the agenda. The fixtures are laid out on the current week;
 * pass yours through `people`/`events`. Needs `big-calendar.css` (see the
 * big-calendar item).
 *
 *   <CalendarPlanning people={team} events={plan} onEventsChange={save} />
 */
import { addDays, setHours, setMinutes, startOfWeek } from "date-fns";
import * as React from "react";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DragAndDropCalendar } from "@/registry/data/ui/big-calendar/big-calendar";

// ── Data ────────────────────────────────────────────────────────────────────

export interface PlanningPerson {
  id: string;
  name: string;
  color: string;
}

export interface PlanningEvent {
  id: string;
  title: string;
  person: string;
  start: Date;
  end: Date;
  allDay?: boolean;
}

const PEOPLE: PlanningPerson[] = [
  { id: "ana", name: "Ana Ruiz", color: "var(--cat-1)" },
  { id: "tom", name: "Tom Becker", color: "var(--cat-2)" },
  { id: "mei", name: "Mei Lin", color: "var(--cat-3)" },
  { id: "sam", name: "Sam Okafor", color: "var(--cat-7)" },
];

/** [person, title, weekday 0–4, start hour, hours] on the current week. */
const PLAN: [string, string, number, number, number][] = [
  ["ana", "Sprint planning", 0, 10, 1.5],
  ["tom", "Sprint planning", 0, 10, 1.5],
  ["mei", "User interviews", 0, 14, 2],
  ["sam", "On call", 1, 9, 8],
  ["ana", "API design review", 1, 11, 1],
  ["tom", "Pairing: billing export", 1, 14, 3],
  ["mei", "Prototype test", 2, 9.5, 1.5],
  ["ana", "Focus: SSO", 2, 13, 4],
  ["tom", "Customer call: Acme", 3, 15, 1],
  ["sam", "Incident review", 3, 10, 1],
  ["mei", "Design critique", 3, 16, 1],
  ["ana", "Demo prep", 4, 9, 2],
  ["tom", "Sprint demo", 4, 15, 1],
  ["sam", "Sprint demo", 4, 15, 1],
];

function thisWeek(): PlanningEvent[] {
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
  const at = (day: number, hour: number) =>
    setMinutes(setHours(addDays(monday, day), Math.floor(hour)), (hour % 1) * 60);
  return [
    {
      id: "offsite",
      title: "Team offsite",
      person: "ana",
      start: addDays(monday, 4),
      end: addDays(monday, 5),
      allDay: true,
    },
    ...PLAN.map(([person, title, day, hour, hours], i) => ({
      id: `p${i}`,
      title,
      person,
      start: at(day, hour),
      end: at(day, hour + hours),
    })),
  ];
}

// ── Presentation ────────────────────────────────────────────────────────────

export interface CalendarPlanningProps {
  title?: React.ReactNode;
  people?: PlanningPerson[];
  events?: PlanningEvent[];
  onEventsChange?: (events: PlanningEvent[]) => void;
  effect?: EffectProp;
  className?: string;
}

export function CalendarPlanning({
  title = "Team",
  people = PEOPLE,
  events: initial,
  onEventsChange,
  effect = "inherit",
  className,
}: CalendarPlanningProps) {
  const [events, setEvents] = React.useState(() => initial ?? thisWeek());
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  const colour = React.useMemo(() => new Map(people.map((p) => [p.id, p.color])), [people]);
  const commit = (next: PlanningEvent[]) => {
    setEvents(next);
    onEventsChange?.(next);
  };
  const move = ({ event, start, end }: { event: PlanningEvent; start: string | Date; end: string | Date }) =>
    commit(events.map((e) => (e.id === event.id ? { ...e, start: new Date(start), end: new Date(end) } : e)));
  const visible = events.filter((e) => !hidden.has(e.person));
  const firstShown = people.find((p) => !hidden.has(p.id));
  return (
    <div data-slot="calendar-planning" className={cn("flex min-w-0 flex-col gap-3 md:flex-row md:gap-4", className)}>
      <aside className="flex shrink-0 flex-wrap gap-1.5 md:w-44 md:flex-col md:gap-0.5">
        <h3 className="m-0 mb-1.5 px-1.5 text-xs font-medium text-muted-foreground max-md:sr-only">{title}</h3>
        {people.map((p) => {
          const id = `planning-${p.id}`;
          const hours = events
            .filter((e) => e.person === p.id && !e.allDay)
            .reduce((n, e) => n + (e.end.getTime() - e.start.getTime()) / 3_600_000, 0);
          return (
            <label
              key={p.id}
              htmlFor={id}
              className="relative flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-sm transition-colors duration-fast hover:bg-accent/50 max-md:h-8 max-md:rounded-full max-md:border max-md:border-line max-md:bg-card max-md:px-3 max-md:text-xs max-md:has-data-[state=unchecked]:bg-transparent max-md:has-data-[state=unchecked]:text-muted-foreground max-md:has-data-[state=unchecked]:line-through max-md:has-focus-visible:ring-2 max-md:has-focus-visible:ring-ring/50"
            >
              <Checkbox
                id={id}
                className="max-md:absolute max-md:inset-0 max-md:size-full max-md:opacity-0"
                checked={!hidden.has(p.id)}
                onCheckedChange={(on) =>
                  setHidden((s) => {
                    const next = new Set(s);
                    if (on) next.delete(p.id);
                    else next.add(p.id);
                    return next;
                  })
                }
              />
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full max-md:size-2"
                style={{ background: p.color }}
              />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              <span className="text-xs text-muted-foreground tabular-nums max-md:hidden">{hours} h</span>
            </label>
          );
        })}
      </aside>
      <div
        {...effectProps(effect)}
        className={cn(
          "min-w-0 flex-1 overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-2 shadow-(--card-shadow)",
          effectClass(effect),
        )}
      >
        <DragAndDropCalendar<PlanningEvent>
          events={visible}
          defaultView="work_week"
          views={["day", "work_week", "month", "agenda"]}
          scrollToTime={setHours(new Date(), 8)}
          effect={effect}
          onEventDrop={move}
          onEventResize={move}
          resizable
          selectable
          onSelectSlot={({ start, end }) =>
            firstShown &&
            commit([
              ...events,
              {
                id: `new-${events.length}`,
                title: "New block",
                person: firstShown.id,
                start: new Date(start),
                end: new Date(end),
              },
            ])
          }
          getEventColor={(e) => colour.get(e.person)}
          style={{ height: 620 }}
        />
      </div>
    </div>
  );
}
