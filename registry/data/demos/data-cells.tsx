import type * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import {
  AvatarStackCell,
  BadgeCell,
  BarsCell,
  BooleanCell,
  DateCell,
  DeltaCell,
  ImageCell,
  LinkCell,
  MoneyCell,
  NumberCell,
  ProgressCell,
  RatingCell,
  RelativeTimeCell,
  RingCell,
  SparklineCell,
  TagsCell,
  UserCell,
  ValueCell,
} from "@/registry/data/ui/data-cells";

export const layout = "padded";

const NOW = new Date("2026-12-08T12:00:00Z");

const STATUS = {
  live: { label: "Live", tone: "success" },
  review: { label: "In review", tone: "warning" },
  paused: { label: "Paused", tone: "neutral" },
  failed: { label: "Failed", tone: "destructive" },
} as const;

const ROWS = [
  {
    name: "Checkout redesign",
    owner: "Mei Lin",
    status: "live",
    progress: 92,
    trend: [12, 14, 13, 18, 22, 25, 31],
    delta: 14.2,
    revenue: 182_400,
    team: ["Mei Lin", "Tom Becker", "Ana Ruiz", "Sam Okafor"],
    tags: ["web", "payments"],
    rating: 4.5,
    updated: "2026-12-08T09:12:00Z",
  },
  {
    name: "Mobile onboarding",
    owner: "Sam Okafor",
    status: "review",
    progress: 64,
    trend: [30, 28, 26, 27, 25, 22, 21],
    delta: -6.8,
    revenue: 48_900,
    team: ["Sam Okafor", "Lea Martin"],
    tags: ["ios", "android", "growth", "a/b"],
    rating: 3.5,
    updated: "2026-12-07T16:40:00Z",
  },
  {
    name: "Search relevance",
    owner: "Omar Haddad",
    status: "failed",
    progress: 18,
    trend: [5, 6, 6, 5, 7, 6, 6],
    delta: 0,
    revenue: 0,
    team: ["Omar Haddad"],
    tags: ["ml"],
    rating: 2,
    updated: "2026-11-29T11:05:00Z",
  },
];

export default function DataCellsDemo() {
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) bg-surface-raised shadow-[0_0_0_1px_var(--color-line)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-40">Progress</TableHead>
            <TableHead>7 days</TableHead>
            <TableHead className="text-right">Change</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead>Team</TableHead>
            <TableHead>Tags</TableHead>
            <TableHead>Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ROWS.map((r) => (
            <TableRow key={r.name}>
              <TableCell>
                <UserCell name={r.name} description={r.owner} />
              </TableCell>
              <TableCell>
                <BadgeCell value={r.status} options={STATUS} />
              </TableCell>
              <TableCell>
                <ProgressCell value={r.progress} tone={r.progress < 25 ? "destructive" : "primary"} />
              </TableCell>
              <TableCell>
                <SparklineCell values={r.trend} tone={r.delta < 0 ? "destructive" : "success"} />
              </TableCell>
              <TableCell className="text-right">
                <DeltaCell value={r.delta} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyCell value={r.revenue} />
              </TableCell>
              <TableCell>
                <AvatarStackCell users={r.team.map((name) => ({ name }))} />
              </TableCell>
              <TableCell>
                <TagsCell tags={r.tags} max={2} />
              </TableCell>
              <TableCell>
                <RelativeTimeCell value={r.updated} now={NOW} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Gallery({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid w-full max-w-xl grid-cols-[9rem_1fr] items-center gap-x-6 gap-y-3 text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const variants = {
  "Progress fills": () => (
    <Gallery
      items={[
        ["default", <ProgressCell key="a" value={72} mode="default" roll />],
        ["dot", <ProgressCell key="b" value={72} mode="dot" roll />],
        ["dither", <ProgressCell key="c" value={72} mode="dither" roll />],
        [
          "dither, over threshold",
          <ProgressCell key="d" value={93} mode="dither" thresholds={{ warning: 75, danger: 90 }} />,
        ],
      ]}
    />
  ),
  "Every cell": () => (
    <Gallery
      items={[
        ["ProgressCell", <ProgressCell key="p" value={78} thresholds={{ warning: 75, danger: 90 }} />],
        ["RingCell", <RingCell key="r" value={42} />],
        ["SparklineCell", <SparklineCell key="s" values={[3, 5, 4, 8, 7, 11]} variant="area" />],
        ["BarsCell", <BarsCell key="b" values={[4, 7, 3, 9, 6, 12]} highlight="max" />],
        ["DeltaCell", <DeltaCell key="d" value={-4.3} invert />],
        ["BadgeCell", <BadgeCell key="bc" value="review" options={STATUS} />],
        ["UserCell", <UserCell key="u" name="Ana Ruiz" description="ana@northwind.dev" />],
        [
          "AvatarStackCell",
          <AvatarStackCell
            key="a"
            users={["Ana Ruiz", "Tom Becker", "Mei Lin", "Sam Okafor", "Lea Martin"].map((name) => ({ name }))}
          />,
        ],
        ["RatingCell", <RatingCell key="ra" value={3.5} showValue />],
        ["MoneyCell", <MoneyCell key="m" value={-1290.5} currency="USD" signed />],
        ["NumberCell (compact)", <NumberCell key="n" value={1_284_000} compact />],
        ["NumberCell (unit)", <NumberCell key="nu" value={182} unit="ms" />],
        [
          "ValueCell (threshold)",
          <ValueCell key="v" value={1340} thresholds={{ warning: 500, danger: 1000 }} format={(n) => `${n} ms`} />,
        ],
        ["DateCell", <DateCell key="dt" value="2026-12-08T09:12:00Z" format="datetime" />],
        ["RelativeTimeCell", <RelativeTimeCell key="rt" value="2026-12-06T09:12:00Z" now={NOW} />],
        ["BooleanCell", <BooleanCell key="bo" value />],
        ["BooleanCell (dot)", <BooleanCell key="bd" value={false} variant="dot" labels={{ false: "Disabled" }} />],
        [
          "LinkCell",
          <LinkCell key="l" href="https://example.com/docs">
            Docs
          </LinkCell>,
        ],
        [
          "ImageCell",
          <ImageCell
            key="i"
            alt="Swatch"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4' fill='%23999'/%3E%3Crect width='2' height='2' fill='%23ccc'/%3E%3C/svg%3E"
          />,
        ],
        ["TagsCell", <TagsCell key="t" tags={[{ label: "urgent", tone: "destructive" }, "backend", "q1", "infra"]} />],
        ["Empty value", <MoneyCell key="e" value={null} />],
      ]}
    />
  ),
};

export const props = [
  {
    name: "mode / roll (ProgressCell)",
    type: '"default" | "dot" | "dither" / boolean',
    description: "Bar fill (follows the active effect when omitted) and an odometer percentage.",
  },
  {
    name: "value",
    type: "number | string | Date | null",
    description: "The raw value: the table sorts and filters on it, the cell only formats it. Empty shows a dash.",
  },
  {
    name: "ProgressCell",
    type: "{ value, max?, tone?, thresholds?, showValue?, layout? }",
    description: "A meter and its percentage; `thresholds` switch to warning / destructive ink.",
  },
  { name: "SparklineCell / BarsCell", type: "{ values: number[], tone?, variant? | highlight? }" },
  { name: "DeltaCell", type: "{ value, invert?, format? }", description: "Up is good unless `invert`." },
  {
    name: "BadgeCell",
    type: "{ value, options?: Record<value, { label?, tone? }>, dot? }",
    description: "An enum as a badge; unknown values show themselves, neutral.",
  },
  { name: "UserCell", type: "{ name, description?, src? }" },
  { name: "AvatarStackCell", type: "{ users: { name, src? }[], max? }", default: "max 3" },
  { name: "RatingCell", type: "{ value, max?, showValue? }", default: "max 5" },
  { name: "MoneyCell", type: "{ value, currency?, locale?, compact?, signed? }", default: 'currency "EUR"' },
  { name: "NumberCell", type: "{ value, compact?, precision?, unit?, locale? }" },
  { name: "DateCell", type: '{ value, format?: "date" | "datetime" | "time" | Intl options, locale? }' },
  { name: "RelativeTimeCell", type: "{ value, now?, locale? }", description: '"3 hours ago"; the full date on hover.' },
  { name: "BooleanCell", type: '{ value, variant?: "icon" | "text" | "dot", labels? }' },
  { name: "LinkCell", type: "{ href, external?, asChild? }", description: "Never triggers the row click." },
  { name: "ImageCell", type: '{ src, alt?, size?, shape?: "square" | "circle" }' },
  { name: "TagsCell", type: "{ tags: (string | { label, tone? })[], max?, tones? }" },
  { name: "RingCell / ValueCell", type: "{ value, max?, thresholds? }" },
];
