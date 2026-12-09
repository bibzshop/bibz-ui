import * as React from "react";
import { ActivityHeatmap, type ActivityHeatmapDay } from "@/registry/data/ui/activity-heatmap";

export const layout = "padded";

function buildActivityFixture(totalDays: number, endIso = "2026-06-30"): ActivityHeatmapDay[] {
  const [y = 2026, m = 6, d = 30] = endIso.split("-").map(Number);
  const end = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const items: ActivityHeatmapDay[] = [];

  for (let i = totalDays - 1; i >= 0; i--) {
    const dt = new Date(end.getTime() - i * 86_400_000);
    const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
    const dow = dt.getUTCDay();
    const isWeekend = dow === 0 || dow === 6;
    // Deterministic hash pattern with realistic bursts and an active recent streak.
    const hash = ((i * 37 + 19) * 13) % 29;
    let count = 0;
    if (i < 9) {
      count = 3 + ((i * 5 + 2) % 11);
    } else if (!isWeekend && hash > 5) {
      count = Math.max(1, Math.round((hash - 4) * 0.65));
    } else if (isWeekend && hash > 18) {
      count = Math.max(1, Math.round((hash - 17) * 0.4));
    }
    const label = count >= 12 ? "Release sprint" : undefined;
    items.push({ date: iso, count, label });
  }
  return items;
}

const HALF_YEAR_DATA = buildActivityFixture(182);
const FULL_YEAR_DATA = buildActivityFixture(364);

export default function ActivityHeatmapDemo() {
  const [shape, setShape] = React.useState<"square" | "dot">("square");
  const [selected, setSelected] = React.useState<ActivityHeatmapDay | null>(null);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {selected
            ? `Selected ${selected.date}: ${selected.count} contributions`
            : "Click or press Enter on any day to inspect"}
        </span>
        <div
          role="group"
          aria-label="Heatmap cell shape"
          className="inline-flex h-7 items-center gap-0.5 rounded-(--button-radius) border border-line bg-muted p-0.5"
        >
          {(["square", "dot"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={shape === s}
              onClick={() => setShape(s)}
              className={
                shape === s
                  ? "h-full rounded-xs bg-surface-raised px-2.5 text-xs font-medium text-foreground capitalize shadow-xs"
                  : "h-full rounded-xs px-2.5 text-xs text-muted-foreground capitalize hover:text-foreground"
              }
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <ActivityHeatmap
        data={HALF_YEAR_DATA}
        shape={shape}
        weeks={26}
        selectedDate={selected?.date ?? null}
        formatCount={(c) => (c === 0 ? "No contributions" : `${c} ${c === 1 ? "contribution" : "contributions"}`)}
        onSelectDate={setSelected}
      />
    </div>
  );
}

export const variants = {
  Dither: () => <ActivityHeatmap data={HALF_YEAR_DATA} mode="dither" weeks={26} />,
  DotFill: () => <ActivityHeatmap data={HALF_YEAR_DATA} mode="dot" shape="dot" weeks={26} />,
  FillsItsCard: () => (
    <div className="flex h-96 w-full max-w-3xl">
      <ActivityHeatmap data={HALF_YEAR_DATA} weeks={26} className="h-full" />
    </div>
  ),
  DotMatrix: () => (
    <ActivityHeatmap
      data={HALF_YEAR_DATA}
      shape="dot"
      weeks={26}
      formatCount={(c) => (c === 0 ? "Idle" : `${c} commits`)}
    />
  ),
  FullYear: () => (
    <ActivityHeatmap data={FULL_YEAR_DATA} weeks={52} formatCount={(c) => (c === 0 ? "No deploys" : `${c} deploys`)} />
  ),
  FrenchLocale: () => (
    <ActivityHeatmap
      data={HALF_YEAR_DATA}
      weeks={26}
      locale="fr-FR"
      showSummary={false}
      legendLabels={{ less: "Moins", more: "Plus" }}
      formatCount={(c) => (c === 0 ? "Aucune activité" : `${c} actions`)}
    />
  ),
};

export const props = [
  {
    name: "data",
    type: "ActivityHeatmapDay[]",
    description: "Daily records `{ date: 'YYYY-MM-DD', count: number, label?: string }`.",
  },
  {
    name: "shape",
    type: '"square" | "dot"',
    default: '"square"',
    description: "Cell geometry: crisp rounded squares or circular dot-matrix cells.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "dither"',
    default: "active effect",
    description: "Cell fill: flat levels mixed from the colour, a dot matrix or a dither screen.",
  },
  {
    name: "color",
    type: "string",
    default: '"var(--chart-1)"',
    description: "CSS colour the intensity levels are mixed from.",
  },
  {
    name: "weeks",
    type: "number",
    default: "26",
    description: "Maximum weeks to display when `startDate` is omitted; a narrow card keeps the latest weeks that fit.",
  },
  {
    name: "showSummary",
    type: "boolean",
    default: "true",
    description: "Readout header: the total (or the inspected day), streaks and active days.",
  },
  {
    name: "showLegend",
    type: "boolean",
    default: "true",
    description: "Shows the `Less … More` quartile legend.",
  },
  {
    name: "locale",
    type: "string",
    default: '"en-US"',
    description: "BCP 47 locale for month, weekday, and tooltip date labels.",
  },
  {
    name: "onSelectDate",
    type: "(day: ActivityHeatmapDay) => void",
    description: "Called when a day is clicked or selected via keyboard.",
  },
];
