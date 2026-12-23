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
import { ActivityIcon, TrendingUpIcon, UsersIcon, ZapIcon } from "@/registry/core/lib/icons";
import { type ChartConfig, ChartContainer } from "@/registry/data/ui/chart";

export const layout = "center";

export default function StatCardDemo() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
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
        <StatCardSparkline bleed values={[820, 932, 901, 934, 1090, 1130, 1112, 1240, 1190, 1310, 1385, 1420]} />
      </StatCard>
      <StatCard>
        <StatCardHeader>
          <StatCardLabel>p95 latency</StatCardLabel>
          <StatCardIcon>
            <ZapIcon />
          </StatCardIcon>
        </StatCardHeader>
        <StatCardValue>
          184 <small>ms</small>
        </StatCardValue>
        <StatCardHelper>
          <StatCardDelta locale="en-US" value={12} invert /> vs last week
        </StatCardHelper>
        <StatCardSparkline bleed values={[161, 158, 149, 152, 166, 158, 160, 171, 168, 174, 170, 184]} />
      </StatCard>
      <StatCard>
        <StatCardHeader>
          <StatCardLabel>Uptime</StatCardLabel>
          <StatCardIcon>
            <ActivityIcon />
          </StatCardIcon>
        </StatCardHeader>
        <StatCardValue>
          99.98<small>%</small>
        </StatCardValue>
        <StatCardHelper>
          <StatCardDelta locale="en-US" value={0} /> vs last month
        </StatCardHelper>
        <StatCardSparkline
          bleed
          values={[99.98, 99.99, 99.99, 99.98, 99.99, 99.92, 99.97, 99.99, 99.98, 99.99, 99.98]}
        />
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
  Featured: () => (
    <StatCard variant="featured" className="w-full max-w-sm">
      <StatCardHeader>
        <StatCardLabel>Revenue, second quarter</StatCardLabel>
        <StatCardIcon>
          <TrendingUpIcon />
        </StatCardIcon>
      </StatCardHeader>
      <StatCardValue>$482,300</StatCardValue>
      <StatCardHelper>
        <StatCardDelta locale="en-US" value={14.6} /> $61,400 more than the first quarter
      </StatCardHelper>
      <StatCardSparkline bleed values={[28, 31, 30, 34, 33, 38, 41, 39, 44, 43, 49, 52, 58]} />
    </StatCard>
  ),
  "Compact, interactive": () => (
    <div className="grid w-full max-w-xl grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3">
      {(
        [
          ["Open", "38", -9.5],
          ["Waiting on you", "6", 20],
          ["Solved today", "71", 3.1],
        ] as const
      ).map(([label, value, delta]) => (
        <StatCard key={label} variant="compact" interactive asChild>
          <a href="#tickets">
            <StatCardLabel>{label}</StatCardLabel>
            <div className="flex items-center justify-between gap-2">
              <StatCardValue>{value}</StatCardValue>
              <StatCardDelta locale="en-US" value={delta} invert={label !== "Solved today"} />
            </div>
          </a>
        </StatCard>
      ))}
    </div>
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
  {
    name: "variant",
    type: '"default" | "compact" | "featured"',
    default: '"default"',
    description: "Density, and the one number that stands out.",
  },
  {
    name: "bleed",
    type: "boolean",
    default: "false",
    description: "StatCardChart, StatCardSparkline: reach the card's edges.",
  },
];
