/**
 * Dashboard: a strip of figures over one chart
 * Add: chart number-ticker segmented-control
 * One frame split by hairlines rather than a card per number; one large chart rather than six small ones. The full screen (sidebar, periods, figures that select the chart): the `dashboard-shell` template. A grid the user rearranges: `dashboard`.
 */
import * as React from "react";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/registry/data/ui/chart";
import { NumberTicker } from "@/registry/motion/ui/number-ticker";

const FIGURES = [
  { label: "Revenue", value: 48250, format: { style: "currency", currency: "USD", maximumFractionDigits: 0 } },
  { label: "Sign-ups", value: 1284 },
  { label: "Activation", value: 0.62, format: { style: "percent" } },
] satisfies { label: string; value: number; format?: Intl.NumberFormatOptions }[];

const VISITORS = {
  week: [
    { label: "Mon", visitors: 4200 },
    { label: "Tue", visitors: 4800 },
    { label: "Wed", visitors: 5100 },
    { label: "Thu", visitors: 4700 },
    { label: "Fri", visitors: 5600 },
  ],
  month: [
    { label: "Week 1", visitors: 21400 },
    { label: "Week 2", visitors: 23900 },
    { label: "Week 3", visitors: 22700 },
    { label: "Week 4", visitors: 24400 },
  ],
};
// Chart colours are the palette's ramp: `var(--chart-1)` to `var(--chart-5)`.
const config = { visitors: { label: "Visitors", color: "var(--chart-1)" } } satisfies ChartConfig;

export default function Dashboard() {
  const [period, setPeriod] = React.useState<keyof typeof VISITORS>("week");
  return (
    <main className="mx-auto max-w-5xl p-4 md:p-6">
      <dl className="grid divide-line rounded-(--card-radius) border border-line bg-card max-sm:divide-y sm:grid-cols-3 sm:divide-x">
        {FIGURES.map((figure) => (
          <div key={figure.label} className="px-5 py-4">
            <dt className="text-sm text-muted-foreground">{figure.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums type-display">
              <NumberTicker value={figure.value} format={figure.format} locale="en-US" />
            </dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="visitors" className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 id="visitors" className="font-medium">
            Visitors
          </h2>
          <SegmentedControl
            size="sm"
            label="Period"
            value={period}
            onValueChange={setPeriod}
            options={[
              { value: "week", label: "Week" },
              { value: "month", label: "Month" },
            ]}
          />
        </div>
        <ChartContainer config={config} className="mt-4 aspect-auto h-72 w-full">
          <BarChart data={VISITORS[period]}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="visitors" fill="var(--color-visitors)" radius={4} />
          </BarChart>
        </ChartContainer>
      </section>
    </main>
  );
}
