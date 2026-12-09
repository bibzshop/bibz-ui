/**
 * Chart card: a hairline chart whose header reads the hovered point
 * Add: chart number-roll
 * `ChartScrub` reports the hovered index (mouse, touch, arrow keys); the readout rolls to it. Last year is the dashed line. `reveal` draws the chart in on first view; `useChartMotion()` tweens data changes.
 */
import * as React from "react";
import { Area, CartesianGrid, ComposedChart, Line, XAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartPatternDefs,
  chartActiveDot,
  chartWash,
  useChartMode,
  useChartMotion,
} from "@/registry/data/ui/chart";
import {
  ChartCard,
  ChartCardHeader,
  ChartDelta,
  ChartKey,
  ChartKeyItem,
  ChartReadout,
  ChartReadoutCompare,
  ChartReadoutFigure,
  ChartReadoutLabel,
  ChartReadoutValue,
  ChartScrub,
} from "@/registry/data/ui/chart-parts";

const ROWS = [
  { month: "Jan", current: 38200, previous: 33100 },
  { month: "Feb", current: 41800, previous: 35800 },
  { month: "Mar", current: 40100, previous: 37200 },
  { month: "Apr", current: 46900, previous: 36400 },
  { month: "May", current: 52300, previous: 41900 },
  { month: "Jun", current: 49800, previous: 44300 },
];
const config = {
  current: { label: "This year", color: "var(--chart-1)" },
  previous: { label: "Last year", color: "var(--foreground)" },
} satisfies ChartConfig;
const EUR = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const total = (key: "current" | "previous") => ROWS.reduce((s, r) => s + r[key], 0);

export default function RevenueCard() {
  const [index, setIndex] = React.useState<number | null>(null);
  const mode = useChartMode();
  const motion = useChartMotion();
  const row = index == null ? null : ROWS[index];
  const value = row ? row.current : total("current");
  const before = row ? row.previous : total("previous");
  return (
    <ChartCard className="m-6">
      <ChartCardHeader>
        <ChartReadout>
          <ChartReadoutLabel>{row ? `Revenue in ${row.month}` : "Revenue, first half"}</ChartReadoutLabel>
          <ChartReadoutFigure>
            <ChartReadoutValue value={value} format={EUR} from={0} />
            <ChartDelta value={((value - before) / before) * 100} />
          </ChartReadoutFigure>
          <ChartReadoutCompare>{`${new Intl.NumberFormat("en", EUR).format(before)} last year`}</ChartReadoutCompare>
        </ChartReadout>
        <ChartKey>
          <ChartKeyItem color="var(--chart-1)">This year</ChartKeyItem>
          <ChartKeyItem color="var(--foreground)" swatch="dashed">
            Last year
          </ChartKeyItem>
        </ChartKey>
      </ChartCardHeader>
      <ChartContainer config={config} reveal="wipe" className="aspect-auto h-56 w-full">
        <ComposedChart data={ROWS} margin={{ top: 8, right: 8, left: 8 }}>
          <ChartPatternDefs />
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
          <ChartScrub onIndexChange={setIndex} />
          <Line
            dataKey="previous"
            type="monotone"
            stroke="var(--color-previous)"
            strokeOpacity={0.3}
            strokeDasharray="4 5"
            strokeWidth={2}
            dot={false}
            activeDot={false}
            {...motion}
          />
          <Area
            dataKey="current"
            type="monotone"
            stroke="var(--color-current)"
            strokeWidth={2}
            fill={chartWash("current", mode)}
            activeDot={chartActiveDot}
            {...motion}
          />
        </ComposedChart>
      </ChartContainer>
    </ChartCard>
  );
}
