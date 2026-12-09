/**
 * Dashboard: stat cards with animated numbers and a chart
 * Add: card chart number-ticker
 * Chart colours are the palette's ramp (`var(--chart-1)`…`--chart-5`). A grid the user rearranges: the `dashboard` component; a full example: the `dashboard-analytics` template.
 */
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/registry/data/ui/chart";
import { NumberTicker } from "@/registry/motion/ui/number-ticker";

const STATS = [
  { label: "Revenue", value: 48250, format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 } },
  { label: "Sign-ups", value: 1284 },
  { label: "Activation", value: 0.62, format: { style: "percent" } },
] satisfies { label: string; value: number; format?: Intl.NumberFormatOptions }[];

const WEEK = [
  { day: "Mon", visitors: 4200 },
  { day: "Tue", visitors: 4800 },
  { day: "Wed", visitors: 5100 },
  { day: "Thu", visitors: 4700 },
  { day: "Fri", visitors: 5600 },
];
const config = { visitors: { label: "Visitors", color: "var(--chart-1)" } } satisfies ChartConfig;

export default function Dashboard() {
  return (
    <div className="grid gap-4 p-6 sm:grid-cols-3">
      {STATS.map((s) => (
        <Card key={s.label}>
          <CardHeader>
            <CardDescription>{s.label}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">
              <NumberTicker value={s.value} format={s.format} />
            </CardTitle>
          </CardHeader>
        </Card>
      ))}
      <Card className="sm:col-span-3">
        <CardHeader>
          <CardTitle>Traffic</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={config} className="aspect-auto h-64 w-full">
            <BarChart data={WEEK}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="visitors" fill="var(--color-visitors)" radius={4} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
