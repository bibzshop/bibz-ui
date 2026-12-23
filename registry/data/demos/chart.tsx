import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  type PieSectorShapeProps,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  Sector,
  XAxis,
  YAxis,
} from "recharts";
import { RENDERS } from "@/registry/core/lib/engine/render";
import {
  ChartArea,
  ChartBar,
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  type ChartMode,
  ChartPatternDefs,
  ChartTooltip,
  ChartTooltipContent,
  chartActiveDot,
  chartFill,
  chartWash,
  useChartCurve,
  useChartMode,
  useChartMotion,
} from "@/registry/data/ui/chart";
import {
  ChartAt,
  ChartCard,
  ChartCardHeader,
  ChartDelta,
  ChartEmpty,
  ChartKey,
  ChartKeyItem,
  ChartReadout,
  ChartReadoutCompare,
  ChartReadoutFigure,
  ChartReadoutLabel,
  ChartReadoutValue,
  ChartScrub,
  ChartSwitch,
  useChartIndex,
} from "@/registry/data/ui/chart-parts";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

export const layout = "padded";

/* ── shared ───────────────────────────────────────────────────────────── */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const EUR: Intl.NumberFormatOptions = { style: "currency", currency: "EUR", maximumFractionDigits: 0 };
const compact = (style: "currency" | "decimal" = "decimal") =>
  new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
    ...(style === "currency" ? { style, currency: "EUR" } : {}),
  });
const pct = (a: number, b: number) => (b === 0 ? 0 : ((a - b) / b) * 100);
const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);

const MODES = RENDERS.map((r) => ({ value: r.id as ChartMode, label: r.name }));

const axisX = { tickLine: false, axisLine: false, tickMargin: 8, minTickGap: 14 } as const;
const axisY = { tickLine: false, axisLine: false, width: 40, tickCount: 4 } as const;

/* ── year over year ───────────────────────────────────────────────────── */

type MetricId = "revenue" | "orders" | "aov";

const METRICS: Record<
  MetricId,
  { label: string; current: number[]; previous: number[]; format: Intl.NumberFormatOptions; total: "sum" | "average" }
> = {
  revenue: {
    label: "Revenue",
    current: [38200, 41800, 40100, 46900, 52300, 49800, 57400, 61200, 63900],
    previous: [33100, 35800, 37200, 36400, 41900, 44300, 43800, 47100, 50200, 52800, 58900, 66400],
    format: EUR,
    total: "sum",
  },
  orders: {
    label: "Orders",
    current: [612, 668, 640, 731, 802, 774, 861, 902, 948],
    previous: [560, 590, 611, 598, 676, 702, 690, 731, 770, 801, 884, 972],
    format: { maximumFractionDigits: 0 },
    total: "sum",
  },
  aov: {
    label: "Average order",
    current: [62.4, 62.6, 62.7, 64.2, 65.2, 64.3, 66.7, 67.8, 67.4],
    previous: [59.1, 60.7, 60.9, 60.9, 62, 63.1, 63.5, 64.4, 65.2, 65.9, 66.6, 68.3],
    format: { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 },
    total: "average",
  },
};

const yoyConfig = {
  current: { label: "This year", color: "var(--chart-1)" },
  previous: { label: "Last year", color: "var(--foreground)" },
} satisfies ChartConfig;

function YearOverYearChart({ mode: modeProp, compactCard = false }: { mode?: ChartMode; compactCard?: boolean }) {
  const mode = useChartMode(modeProp);
  const [metricId, setMetricId] = React.useState<MetricId>("revenue");
  const at = useChartIndex();
  const curve = useChartCurve();
  const motion = useChartMotion();
  const metric = METRICS[metricId];
  const n = metric.current.length;
  const rows = MONTHS.map((month, i) => ({ month, current: metric.current[i], previous: metric.previous[i] }));
  const fold = (xs: number[]) => (metric.total === "sum" ? sum(xs) : sum(xs) / xs.length);
  const tick = compact(metric.format.style === "currency" ? "currency" : "decimal");

  return (
    <ChartCard>
      <ChartCardHeader>
        <ChartAt index={at}>
          {(index) => {
            const now = index != null && index < n ? index : null;
            const value =
              now != null ? metric.current[now]! : index != null ? metric.previous[index]! : fold(metric.current);
            const before = now != null ? metric.previous[now]! : fold(metric.previous.slice(0, n));
            return (
              <ChartReadout>
                <ChartReadoutLabel>
                  {index == null
                    ? `${metric.label}, year to date`
                    : `${metric.label} in ${MONTH_NAMES[index]}${now == null ? ", last year" : ""}`}
                </ChartReadoutLabel>
                <ChartReadoutFigure>
                  <ChartReadoutValue value={value} format={metric.format} locale="en" from={0} />
                  {index == null || now != null ? <ChartDelta locale="en" value={pct(value, before)} /> : null}
                </ChartReadoutFigure>
                <ChartReadoutCompare>
                  {index != null && now == null
                    ? "No data yet this year"
                    : `${new Intl.NumberFormat("en", metric.format).format(before)} ${now != null ? `in ${MONTH_NAMES[now]} last year` : "same period last year"}`}
                </ChartReadoutCompare>
              </ChartReadout>
            );
          }}
        </ChartAt>
        {!compactCard && (
          <ChartSwitch
            aria-label="Measure"
            value={metricId}
            onValueChange={setMetricId}
            options={[
              { value: "revenue", label: "Revenue" },
              { value: "orders", label: "Orders" },
              { value: "aov", label: "Avg order" },
            ]}
          />
        )}
      </ChartCardHeader>
      <ChartKey>
        <ChartKeyItem color="var(--chart-1)">This year</ChartKeyItem>
        <ChartKeyItem color="var(--foreground)" swatch="dashed">
          Last year
        </ChartKeyItem>
      </ChartKey>
      <ChartContainer
        config={yoyConfig}
        mode={mode}
        reveal="wipe"
        className={compactCard ? "aspect-auto h-40 w-full" : "aspect-auto h-52 w-full @md/chart-card:h-64"}
      >
        <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <ChartPatternDefs />
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" {...axisX} />
          <YAxis {...axisY} hide={compactCard} tickFormatter={(v: number) => tick.format(v)} />
          <ChartScrub onIndexChange={at.set} />
          <Line
            dataKey="previous"
            type={curve}
            stroke="var(--color-previous)"
            strokeOpacity={0.35}
            strokeWidth={1.5}
            strokeDasharray="4 5"
            dot={false}
            activeDot={{ ...chartActiveDot, fill: "var(--muted-foreground)" }}
            {...motion}
          />
          <Area
            dataKey="current"
            type={curve}
            stroke="var(--color-current)"
            strokeWidth={2}
            fill={chartWash("current", mode)}
            dot={(p: { cx?: number; cy?: number; index?: number }) =>
              p.index === n - 1 && p.cx != null && p.cy != null ? (
                <circle key="last" cx={p.cx} cy={p.cy} r={3.5} fill="var(--color-current)" />
              ) : (
                <g key={p.index} />
              )
            }
            activeDot={chartActiveDot}
            {...motion}
          />
        </ComposedChart>
      </ChartContainer>
    </ChartCard>
  );
}

/* ── period bars ──────────────────────────────────────────────────────── */

type Period = "day" | "week" | "month";

const PERIODS: Record<Period, { labels: string[]; values: number[]; unit: string; title: string }> = {
  day: {
    labels: ["Nov 28", "29", "30", "Dec 1", "2", "3", "4", "5", "6", "7", "8", "9"],
    values: [1840, 2120, 1680, 2410, 2650, 2380, 2890, 3120, 2240, 1920, 3310, 3580],
    unit: "day",
    title: "last 12 days",
  },
  week: {
    labels: ["W38", "W39", "W40", "W41", "W42", "W43", "W44", "W45", "W46", "W47", "W48", "W49"],
    values: [14200, 15100, 13900, 16800, 17400, 16200, 18900, 19600, 18100, 20400, 21900, 23200],
    unit: "week",
    title: "last 12 weeks",
  },
  month: {
    labels: MONTHS,
    values: [52100, 55800, 54300, 61200, 66900, 63800, 71400, 75200, 78900, 74100, 82600, 88400],
    unit: "month",
    title: "last 12 months",
  },
};

const earningsConfig = { earnings: { label: "Earnings", color: "var(--chart-2)" } } satisfies ChartConfig;

function EarningsChart({ mode: modeProp, compactCard = false }: { mode?: ChartMode; compactCard?: boolean }) {
  const [period, setPeriod] = React.useState<Period>("day");
  const at = useChartIndex();
  const motion = useChartMotion();
  const data = PERIODS[period];
  const rows = data.labels.map((label, i) => ({ label, earnings: data.values[i]! }));

  return (
    <ChartCard>
      <ChartCardHeader>
        <ChartAt index={at}>
          {(index) => {
            const value = index == null ? sum(data.values) : (data.values[index] ?? 0);
            const prev = index == null ? null : data.values[index - 1];
            return (
              <ChartReadout>
                <ChartReadoutLabel>
                  {index == null ? `Earnings, ${data.title}` : `Earnings, ${data.unit} of ${data.labels[index]}`}
                </ChartReadoutLabel>
                <ChartReadoutFigure>
                  <ChartReadoutValue value={value} format={EUR} locale="en" from={0} />
                  <ChartDelta locale="en" value={prev != null ? pct(value, prev) : 14.2} />
                </ChartReadoutFigure>
                <ChartReadoutCompare>
                  {index == null
                    ? `${new Intl.NumberFormat("en", EUR).format(sum(data.values) / data.values.length)} per ${data.unit} on average`
                    : prev != null
                      ? `vs ${new Intl.NumberFormat("en", EUR).format(prev)} the ${data.unit} before`
                      : `First ${data.unit} in view`}
                </ChartReadoutCompare>
              </ChartReadout>
            );
          }}
        </ChartAt>
        {!compactCard && (
          <ChartSwitch
            aria-label="Period"
            value={period}
            onValueChange={setPeriod}
            options={[
              { value: "day", label: "Daily" },
              { value: "week", label: "Weekly" },
              { value: "month", label: "Monthly" },
            ]}
          />
        )}
      </ChartCardHeader>
      <ChartContainer
        config={earningsConfig}
        mode={modeProp}
        reveal="rise"
        className={compactCard ? "aspect-auto h-40 w-full" : "aspect-auto h-52 w-full @md/chart-card:h-60"}
      >
        <BarChart data={rows} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap="24%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" {...axisX} />
          <YAxis {...axisY} hide={compactCard} tickFormatter={(v: number) => compact("currency").format(v)} />
          <ChartScrub onIndexChange={at.set} />
          <Bar
            dataKey="earnings"
            fill="var(--color-earnings)"
            shape={<ChartBar lead={rows.length - 1} />}
            {...motion}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}

/* ── stacked areas ────────────────────────────────────────────────────── */

const CHANNEL_KEYS = ["organic", "paid", "referral"] as const;
type Channel = (typeof CHANNEL_KEYS)[number];
const channelConfig = {
  organic: { label: "Organic", color: "var(--chart-1)" },
  paid: { label: "Paid", color: "var(--chart-3)" },
  referral: { label: "Referral", color: "var(--chart-5)" },
} satisfies ChartConfig;

const WEEKS = Array.from({ length: 12 }, (_, i) => ({
  week: `W${38 + i}`,
  organic: Math.round(4200 + i * 210 + Math.sin(i * 1.3) * 380),
  paid: Math.round(2600 + Math.cos(i * 0.9) * 520 + (i > 7 ? 600 : 0)),
  referral: Math.round(900 + i * 60 + Math.sin(i * 2.1) * 140),
}));

function StackedChart({ mode: modeProp }: { mode?: ChartMode }) {
  const [stack, setStack] = React.useState<"absolute" | "expand">("absolute");
  const [shown, setShown] = React.useState<Record<Channel, boolean>>({ organic: true, paid: true, referral: true });
  const at = useChartIndex();
  const motion = useChartMotion();
  const visible = CHANNEL_KEYS.filter((k) => shown[k]);

  return (
    <ChartCard>
      <ChartCardHeader>
        <ChartAt index={at}>
          {(index) => {
            const row = WEEKS[index ?? WEEKS.length - 1]!;
            const total = sum(visible.map((k) => row[k]));
            return (
              <ChartReadout>
                <ChartReadoutLabel>
                  {index == null ? "Visits, this week" : `Visits, week ${row.week.slice(1)}`}
                </ChartReadoutLabel>
                <ChartReadoutFigure>
                  <ChartReadoutValue value={total} locale="en" from={0} />
                </ChartReadoutFigure>
                <ChartReadoutCompare>
                  {visible
                    .map((k) => `${channelConfig[k].label} ${Math.round((row[k] / (total || 1)) * 100)}%`)
                    .join(" · ") || "No channel selected"}
                </ChartReadoutCompare>
              </ChartReadout>
            );
          }}
        </ChartAt>
        <ChartSwitch
          aria-label="Stacking"
          value={stack}
          onValueChange={setStack}
          options={[
            { value: "absolute", label: "Visits" },
            { value: "expand", label: "Share" },
          ]}
        />
      </ChartCardHeader>
      <ChartKey>
        {CHANNEL_KEYS.map((k) => (
          <ChartKeyItem
            key={k}
            color={channelConfig[k].color}
            swatch="dot"
            pressed={shown[k]}
            onPressedChange={(on) => setShown((s) => ({ ...s, [k]: on }))}
          >
            {channelConfig[k].label}
          </ChartKeyItem>
        ))}
      </ChartKey>
      <ChartContainer
        config={channelConfig}
        mode={modeProp}
        reveal="wipe"
        className="aspect-auto h-52 w-full @md/chart-card:h-64"
      >
        <AreaChart data={WEEKS} stackOffset={stack === "expand" ? "expand" : "none"} margin={{ top: 8, right: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="week" {...axisX} />
          <YAxis
            {...axisY}
            tickFormatter={(v: number) => (stack === "expand" ? `${Math.round(v * 100)}%` : compact().format(v))}
          />
          <ChartScrub onIndexChange={at.set} />
          {CHANNEL_KEYS.map((k) => (
            <ChartArea key={k} dataKey={k} stackId="visits" hide={!shown[k]} {...motion} />
          ))}
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  );
}

/* ── donut ────────────────────────────────────────────────────────────── */

const SPEND = [
  { key: "payroll", value: 48200 },
  { key: "cloud", value: 18900 },
  { key: "marketing", value: 12400 },
  { key: "office", value: 6100 },
  { key: "other", value: 3800 },
];
const spendConfig = {
  payroll: { label: "Payroll", color: "var(--chart-1)" },
  cloud: { label: "Cloud", color: "var(--chart-2)" },
  marketing: { label: "Marketing", color: "var(--chart-3)" },
  office: { label: "Office", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
} satisfies ChartConfig;
type SpendKey = keyof typeof spendConfig;

function DonutChart({ mode: modeProp }: { mode?: ChartMode }) {
  const mode = useChartMode(modeProp);
  const [index, setIndex] = React.useState<number | null>(null);
  const motion = useChartMotion(900);
  const total = sum(SPEND.map((s) => s.value));
  const focus = index == null ? null : SPEND[index];

  return (
    <ChartCard>
      <ChartReadout>
        <ChartReadoutLabel>Spend by category, November</ChartReadoutLabel>
      </ChartReadout>
      <div className="flex flex-col items-center gap-5 @md/chart-card:flex-row @md/chart-card:items-center">
        <div className="relative aspect-square w-48 shrink-0 @md/chart-card:w-52">
          <ChartContainer config={spendConfig} mode={mode} className="aspect-square size-full">
            <PieChart>
              <ChartScrub onIndexChange={setIndex} />
              <Pie
                data={SPEND}
                dataKey="value"
                nameKey="key"
                innerRadius="70%"
                outerRadius="94%"
                paddingAngle={2}
                cornerRadius={4}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                shape={({ key: reactKey, ...props }: PieSectorShapeProps) => {
                  const key = (props.payload as { key: SpendKey }).key;
                  return (
                    <Sector
                      key={reactKey ?? undefined}
                      {...props}
                      outerRadius={props.isActive ? Number(props.outerRadius) + 4 : props.outerRadius}
                      fill={chartFill(key, mode)}
                      fillOpacity={index == null || props.isActive ? 1 : 0.35}
                      className="transition-[fill-opacity] duration-base"
                    />
                  );
                }}
                {...motion}
              />
            </PieChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
            <span className="text-xs text-muted-foreground">
              {focus ? spendConfig[focus.key as SpendKey].label : "Total"}
            </span>
            <NumberRoll
              value={focus ? focus.value : total}
              format={EUR}
              locale="en"
              from={0}
              duration={700}
              className="text-[22px] leading-none font-medium tracking-[-0.03em]"
            />
            <span className="text-2xs text-muted-foreground tabular-nums">
              {focus ? `${Math.round((focus.value / total) * 100)}% of spend` : "5 categories"}
            </span>
          </div>
        </div>
        <ul className="grid w-full max-w-72 min-w-0 flex-1 gap-0.5 text-[13px]">
          {SPEND.map((s, i) => (
            <li
              key={s.key}
              onMouseEnter={() => setIndex(i)}
              onMouseLeave={() => setIndex(null)}
              className="flex items-center gap-2 rounded-sm px-1.5 py-1 transition-colors duration-fast data-[on=true]:bg-muted"
              data-on={index === i}
            >
              <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--chart-${i + 1})` }} />
              <span className="min-w-0 flex-1 truncate">{spendConfig[s.key as SpendKey].label}</span>
              <span className="text-muted-foreground tabular-nums">{Math.round((s.value / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}

/* ── radial ───────────────────────────────────────────────────────────── */

const GOALS = [
  { key: "stand", value: 92 },
  { key: "move", value: 74 },
  { key: "focus", value: 58 },
];
const goalsConfig = {
  stand: { label: "Stand", color: "var(--chart-1)" },
  move: { label: "Move", color: "var(--chart-2)" },
  focus: { label: "Focus", color: "var(--chart-4)" },
} satisfies ChartConfig;

function RadialChart({ mode: modeProp }: { mode?: ChartMode }) {
  const mode = useChartMode(modeProp);
  const motion = useChartMotion(1100);
  const average = Math.round(sum(GOALS.map((g) => g.value)) / GOALS.length);
  // Recharts draws the first row inside: reversed, the list reads from the outer ring in.
  const rows = GOALS.map((g) => ({ ...g, fill: chartFill(g.key, mode) })).reverse();
  return (
    <ChartCard>
      <ChartReadout>
        <ChartReadoutLabel>Daily goals</ChartReadoutLabel>
      </ChartReadout>
      <div className="flex flex-col items-center gap-5 @md/chart-card:flex-row">
        <div className="relative aspect-square w-48 shrink-0">
          <ChartContainer config={goalsConfig} mode={mode} className="aspect-square size-full">
            <RadialBarChart
              data={rows}
              innerRadius="38%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              barSize={14}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar dataKey="value" background cornerRadius={6} {...motion} />
            </RadialBarChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <NumberRoll
              value={average}
              suffix="%"
              from={0}
              className="text-[22px] leading-none font-medium tracking-[-0.03em]"
            />
            <span className="mt-1 text-2xs text-muted-foreground">on average</span>
          </div>
        </div>
        <ChartKey className="flex-col items-start gap-2 text-[13px]">
          {GOALS.map((g) => (
            <ChartKeyItem key={g.key} color={goalsConfig[g.key as keyof typeof goalsConfig].color} swatch="dot">
              <span className="text-foreground">{goalsConfig[g.key as keyof typeof goalsConfig].label}</span>
              <span className="tabular-nums">{g.value}%</span>
            </ChartKeyItem>
          ))}
        </ChartKey>
      </div>
    </ChartCard>
  );
}

/* ── two measures: one chart each, on the same months ─────────────────── */

const COMBO = MONTHS.map((month, i) => ({
  month,
  orders: Math.round(620 + i * 34 + Math.sin(i) * 60),
  rate: Number((2.1 + i * 0.08 + Math.cos(i * 1.4) * 0.25).toFixed(2)),
}));
const comboConfig = {
  orders: { label: "Orders", color: "var(--chart-2)" },
  rate: { label: "Conversion", color: "var(--chart-1)" },
} satisfies ChartConfig;

function TwoMeasuresChart({ mode: modeProp }: { mode?: ChartMode }) {
  const at = useChartIndex();
  const curve = useChartCurve();
  const motion = useChartMotion();
  return (
    <ChartCard>
      <ChartCardHeader>
        <ChartAt index={at}>
          {(index) => {
            const i = index ?? COMBO.length - 1;
            const row = COMBO[i]!;
            const before = COMBO[i - 1];
            return (
              <ChartReadout>
                <ChartReadoutLabel>{`Orders in ${MONTH_NAMES[i]}`}</ChartReadoutLabel>
                <ChartReadoutFigure>
                  <ChartReadoutValue value={row.orders} locale="en" from={0} />
                  {before ? <ChartDelta locale="en" value={pct(row.orders, before.orders)} /> : null}
                </ChartReadoutFigure>
                <ChartReadoutCompare>{`${row.rate.toFixed(2)}% of visits converted`}</ChartReadoutCompare>
              </ChartReadout>
            );
          }}
        </ChartAt>
        <ChartKey>
          <ChartKeyItem color="var(--chart-2)" swatch="bar">
            Orders
          </ChartKeyItem>
          <ChartKeyItem color="var(--chart-1)">Conversion</ChartKeyItem>
        </ChartKey>
      </ChartCardHeader>
      <ChartContainer
        config={comboConfig}
        mode={modeProp}
        reveal="rise"
        className="aspect-auto h-40 w-full @md/chart-card:h-48"
      >
        <BarChart data={COMBO} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" hide />
          <YAxis {...axisY} />
          <ChartScrub onIndexChange={at.set} />
          <Bar dataKey="orders" fill="var(--color-orders)" shape={<ChartBar />} {...motion} />
        </BarChart>
      </ChartContainer>
      <ChartContainer config={comboConfig} mode={modeProp} reveal="wipe" className="aspect-auto h-28 w-full">
        <LineChart data={COMBO} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          {/* `scale="band"` puts each point under the middle of its bar. */}
          <XAxis dataKey="month" scale="band" {...axisX} />
          <YAxis {...axisY} tickCount={3} tickFormatter={(v: number) => `${v}%`} />
          <ChartScrub onIndexChange={at.set} />
          <Line
            dataKey="rate"
            type={curve}
            stroke="var(--color-rate)"
            strokeWidth={2}
            dot={false}
            activeDot={chartActiveDot}
            {...motion}
          />
        </LineChart>
      </ChartContainer>
    </ChartCard>
  );
}

/* ── demos ────────────────────────────────────────────────────────────── */

export default function ChartDemo() {
  const [mode, setMode] = React.useState<ChartMode | "page">("page");
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] text-muted-foreground">Drawn in</span>
        <ChartSwitch
          aria-label="Render of the chart"
          value={mode}
          onValueChange={setMode}
          options={[{ value: "page" as const, label: "Page" }, ...MODES]}
        />
      </div>
      <YearOverYearChart mode={mode === "page" ? undefined : mode} />
    </div>
  );
}

const TRAFFIC = MONTHS.slice(0, 8).map((month, i) => ({
  month,
  desktop: [186, 305, 237, 173, 209, 264, 291, 318][i]!,
  mobile: [80, 200, 120, 190, 130, 140, 178, 226][i]!,
}));
const visitors = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-4)" },
} satisfies ChartConfig;

const TELEMETRY = [
  { metric: "Latency", current: 86, baseline: 68 },
  { metric: "Throughput", current: 92, baseline: 74 },
  { metric: "Cache", current: 78, baseline: 82 },
  { metric: "Uptime", current: 98, baseline: 94 },
  { metric: "Security", current: 88, baseline: 79 },
  { metric: "Efficiency", current: 81, baseline: 70 },
];
const telemetryConfig = {
  current: { label: "Current", color: "var(--chart-1)" },
  baseline: { label: "Baseline", color: "var(--chart-2)" },
} satisfies ChartConfig;

export const variants = {
  "Period bars": () => <EarningsChart />,
  "Stacked areas": () => <StackedChart />,
  Donut: () => <DonutChart />,
  Radial: () => <RadialChart />,
  "Two measures": () => <TwoMeasuresChart />,
  Empty: () => (
    <ChartCard>
      <ChartCardHeader>
        <ChartReadout>
          <ChartReadoutLabel>Revenue</ChartReadoutLabel>
        </ChartReadout>
      </ChartCardHeader>
      <ChartEmpty className="aspect-auto h-56">No sale yet. The first one draws the chart.</ChartEmpty>
    </ChartCard>
  ),
  "Every mode": () => (
    <div className="@container flex w-full flex-col gap-5">
      {MODES.map((m) => (
        <section key={m.value} className="flex min-w-0 flex-col gap-2">
          <span className="text-[13px] text-muted-foreground">{m.label}</span>
          <div className="grid gap-3 @2xl:grid-cols-2">
            <YearOverYearChart mode={m.value} compactCard />
            <EarningsChart mode={m.value} compactCard />
          </div>
        </section>
      ))}
    </div>
  ),
  "Classic tooltip": () => (
    <ChartContainer config={visitors} className="aspect-auto h-64 w-full">
      <LineChart data={TRAFFIC} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line dataKey="desktop" type="monotone" stroke="var(--color-desktop)" strokeWidth={2} dot={false} />
        <Line dataKey="mobile" type="monotone" stroke="var(--color-mobile)" strokeWidth={2} dot={false} />
        <ChartLegend content={<ChartLegendContent />} />
      </LineChart>
    </ChartContainer>
  ),
  Radar: () => (
    <ChartContainer config={telemetryConfig} mode="halftone" className="mx-auto aspect-auto h-80 w-full max-w-md">
      <RadarChart data={TELEMETRY} outerRadius="78%">
        <PolarGrid />
        <PolarAngleAxis dataKey="metric" />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Radar
          dataKey="current"
          fill={chartFill("current", "halftone")}
          stroke="var(--color-current)"
          strokeWidth={2}
          fillOpacity={1}
        />
        {/* The reference is an outline on top: two fills would hide each other. */}
        <Radar dataKey="baseline" fill="none" stroke="var(--color-baseline)" strokeWidth={2} strokeDasharray="4 4" />
        <ChartLegend content={<ChartLegendContent />} />
      </RadarChart>
    </ChartContainer>
  ),
};

export const props = [
  {
    name: "config",
    type: "ChartConfig",
    description:
      "Series by key: `label`, `icon`, and `color` (or `theme: { light, dark }`) exposed as `--color-<key>`.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "pixel" | "dither" | "halftone" | "lines" | "noise"',
    default: "the page's render",
    description: "What the marks are made of. Solid fills become marks by themselves; `useChartMode()` reads it.",
  },
  {
    name: "reveal",
    type: '"wipe" | "rise" | false',
    default: "false",
    description: "Draws the chart in the first time it is in view (left to right, or up from the baseline).",
  },
  {
    name: "useChartMotion",
    type: "(duration?: number) => props",
    description: "Recharts animation props that tween data changes in 420 ms; off under reduced motion.",
  },
  {
    name: "chartWash / chartFill",
    type: "(key: string, mode?: ChartMode) => string",
    description:
      "Fill under a line, fading by colour or by density (needs `<ChartPatternDefs />`) / a series' colour or its marks.",
  },
  {
    name: "ChartCard / ChartCardHeader",
    type: "component",
    description: "A card in the style's card roles, its own container query; header row for readout and actions.",
  },
  {
    name: "ChartEmpty",
    type: "component",
    description: "Stands in for `ChartContainer` when there is no data; give it the same size.",
  },
  {
    name: "ChartReadout…",
    type: "component",
    description:
      "`ChartReadoutLabel`, `ChartReadoutFigure`, `ChartReadoutValue` (NumberRoll), `ChartDelta`, `ChartReadoutCompare`.",
  },
  {
    name: "ChartScrub",
    type: "{ onIndexChange: (i: number | null) => void }",
    description: "Box-less tooltip that reports the hovered index and draws the gliding hairline cursor.",
  },
  {
    name: "ChartSwitch",
    type: "{ options, value, onValueChange }",
    description: "The segmented control as a radiogroup: same tray, same travelling mark.",
  },
  {
    name: "ChartKeyItem",
    type: '{ color, swatch?: "line" | "dashed" | "dot" | "bar", pressed?, onPressedChange? }',
    description: "Legend entry; becomes a toggle with `onPressedChange`.",
  },
  { name: "chartActiveDot", type: "object", description: "Active dot ringed in the card surface." },
  {
    name: "ChartBar",
    type: "{ lead?: number, horizontal?: boolean }",
    description: "A Bar's `shape`: the style's corner, a solid cap in a render, neighbours that step back on hover.",
  },
  {
    name: "ChartArea / ChartPatternDefs / DotBarShape",
    type: "component",
    description: "An Area in the style's hand, the defs of `chartWash`, an LED column for a Bar's `shape`.",
  },
  {
    name: "useChartIndex / ChartAt",
    type: "() => ChartIndex",
    description: "The hovered index outside React: `ChartScrub` writes it, only the `ChartAt` that reads it renders.",
  },
];
