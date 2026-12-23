import { Bar, BarChart } from "recharts";

import {
  StatCard,
  StatCardChart,
  StatCardDelta,
  StatCardHeader,
  StatCardHelper,
  StatCardIcon,
  StatCardLabel,
  StatCardSparkline,
  StatCardValue,
} from "@/registry/base/ui/stat-card";
import { ActivityIcon, UsersIcon, ZapIcon } from "@/registry/core/lib/icons";
import { type ChartConfig, ChartContainer } from "@/registry/data/ui/chart";

export const layout = "center";

export default function StatCardDemo() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-4">
      <StatCard>
        <StatCardHeader>
          <StatCardLabel>Active users</StatCardLabel>
          <StatCardIcon>
            <UsersIcon />
          </StatCardIcon>
        </StatCardHeader>
        <StatCardValue>12,480</StatCardValue>
        <StatCardHelper>
          <StatCardDelta locale="en-US" value={8.2} /> vs last month
        </StatCardHelper>
        <StatCardSparkline values={[8, 9, 8.5, 10, 11, 10.4, 12, 12.5]} />
      </StatCard>
      <StatCard>
        <StatCardHeader>
          <StatCardLabel>p95 latency</StatCardLabel>
          <StatCardIcon>
            <ZapIcon />
          </StatCardIcon>
        </StatCardHeader>
        <StatCardValue>184 ms</StatCardValue>
        <StatCardHelper>
          <StatCardDelta locale="en-US" value={12} invert /> vs last week
        </StatCardHelper>
        <StatCardSparkline values={[150, 152, 149, 160, 171, 168, 184]} className="text-destructive" />
      </StatCard>
      <StatCard>
        <StatCardHeader>
          <StatCardLabel>Uptime</StatCardLabel>
          <StatCardIcon>
            <ActivityIcon />
          </StatCardIcon>
        </StatCardHeader>
        <StatCardValue>99.98%</StatCardValue>
        <StatCardHelper>
          <StatCardDelta locale="en-US" value={0} /> vs last month
        </StatCardHelper>
        <StatCardSparkline values={[99.9, 99.99, 99.98, 99.97, 99.98, 99.98]} className="text-chart-2" />
      </StatCard>
    </div>
  );
}

const WEEK = [
  { day: "Mon", orders: 42 },
  { day: "Tue", orders: 58 },
  { day: "Wed", orders: 51 },
  { day: "Thu", orders: 66 },
  { day: "Fri", orders: 74 },
  { day: "Sat", orders: 39 },
  { day: "Sun", orders: 30 },
];
const orders = { orders: { label: "Orders", color: "var(--chart-1)" } } satisfies ChartConfig;

export const variants = {
  Minimal: () => (
    <StatCard className="w-56">
      <StatCardLabel>Revenue</StatCardLabel>
      <StatCardValue>$48.2k</StatCardValue>
      <StatCardDelta locale="en-US" value={-3.4} />
    </StatCard>
  ),
  "With a chart": () => (
    <StatCard className="w-72">
      <StatCardHeader>
        <StatCardLabel>Orders this week</StatCardLabel>
        <StatCardDelta locale="en-US" value={5.1} />
      </StatCardHeader>
      <StatCardValue>360</StatCardValue>
      <StatCardHelper>Peak on Friday</StatCardHelper>
      <StatCardChart>
        <ChartContainer config={orders} className="aspect-auto h-20 w-full">
          <BarChart data={WEEK}>
            <Bar dataKey="orders" fill="var(--color-orders)" radius={2} />
          </BarChart>
        </ChartContainer>
      </StatCardChart>
    </StatCard>
  ),
  "Custom tone": () => (
    <StatCard className="w-56">
      <StatCardLabel>Open incidents</StatCardLabel>
      <StatCardValue>3</StatCardValue>
      <StatCardHelper>
        <StatCardDelta trend="up" tone="negative">
          +2
        </StatCardDelta>
        since yesterday
      </StatCardHelper>
    </StatCard>
  ),
};

export const props = [
  { name: "value", type: "number", description: "StatCardDelta: the change; its sign sets the trend." },
  { name: "format", type: "(value: number) => string", default: "signed %", description: "StatCardDelta." },
  { name: "locale", type: "string", description: "StatCardDelta: locale of the default format." },
  { name: "trend", type: '"up" | "down" | "flat"', description: "StatCardDelta: overrides the sign." },
  { name: "tone", type: '"positive" | "negative" | "neutral"', description: "StatCardDelta: overrides the colour." },
  { name: "invert", type: "boolean", default: "false", description: "StatCardDelta: down is good news." },
  { name: "values", type: "number[]", description: "StatCardSparkline: the series, oldest first." },
  { name: "area", type: "boolean", default: "true", description: "StatCardSparkline: fill under the line." },
  { name: "bleed", type: "boolean", default: "false", description: "StatCardChart: reach the card's edges." },
];
