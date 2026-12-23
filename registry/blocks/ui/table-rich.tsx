"use client";
/**
 * Table rich — a marketing campaigns table with rich cells: status badges,
 * budget burn as a progress bar (warning at 85 %, red past 100 %), a 14-day
 * clicks sparkline, the week's CTR change, revenue, the team as an avatar
 * stack and tags. Faceted filters (status, channel), a range (budget used), saved
 * views, a density switch, a column picker, and a bulk bar (pause, resume,
 * export, archive) on selection.
 *
 * Every column keeps its raw value (a number, an ISO date, an array), so sort
 * and filters work on the data; the cells only draw it. The fixtures at the top
 * are the only data: pass yours through `campaigns`, wire the callbacks.
 *
 *   <TableRich campaigns={rows} onStatusChange={(ids, status) => api.setStatus(ids, status)} />
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Download, Pause, Play, Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  AvatarStackCell,
  BadgeCell,
  DateCell,
  DeltaCell,
  MoneyCell,
  ProgressCell,
  SparklineCell,
  TagsCell,
} from "@/registry/data/ui/data-cells";
import { DataTable, type DataTableVariant } from "@/registry/data/ui/data-table/data-table";
import { type DataTableView, defineGrid } from "@/registry/data/ui/data-table/types";

// ── Data ────────────────────────────────────────────────────────────────────

export type CampaignStatus = "live" | "scheduled" | "paused" | "ended";
export type CampaignChannel = "search" | "social" | "email" | "display" | "video";

export interface Campaign {
  id: string;
  name: string;
  channel: CampaignChannel;
  status: CampaignStatus;
  /** Share of the budget spent, 0–100+ (sorts and filters as a number). */
  budgetUsed: number;
  budget: number;
  /** Clicks per day, oldest first. */
  clicks: number[];
  /** Click-through rate change over the last 7 days, in points of %. */
  ctrChange: number;
  revenue: number;
  team: string[];
  tags: string[];
  /** ISO date. */
  start: string;
}

const NAMES = [
  "Winter sale — boots",
  "Black Friday recap",
  "Spring catalogue teaser",
  "Loyalty points reminder",
  "New store: Lyon",
  "Running shoes retargeting",
  "Gift guide 2026",
  "App install push",
  "Cart abandonment",
  "Outdoor jackets launch",
  "Newsletter — December",
  "Brand awareness Q1",
  "Back to the gym",
  "Kids collection",
  "Free shipping weekend",
  "Clearance — last sizes",
  "VIP early access",
  "Rain gear (north)",
  "Student discount",
  "Referral programme",
  "Trail running series",
  "Yoga essentials",
  "Ski season opener",
  "Recycled denim",
];
const CHANNELS: CampaignChannel[] = ["search", "social", "email", "display", "video"];
const STATUSES: CampaignStatus[] = ["live", "live", "live", "scheduled", "paused", "live", "ended"];
const PEOPLE = ["Ana Ruiz", "Tom Becker", "Mei Lin", "Sam Okafor", "Lea Martin", "Omar Haddad", "Iris Novak"];
const TAGS = ["seasonal", "retargeting", "brand", "promo", "app", "b2c", "test"];

/** Deterministic, so every render shows the same campaigns. */
const CAMPAIGNS: Campaign[] = NAMES.map((name, i) => {
  const status = STATUSES[(i * 5) % STATUSES.length]!;
  const budget = 2_000 + ((i * 1_370) % 18_000);
  const used = status === "scheduled" ? 0 : Math.min(118, 18 + ((i * 37) % 100));
  const base = 80 + ((i * 53) % 400);
  return {
    id: `cmp-${i + 1}`,
    name,
    channel: CHANNELS[(i * 3) % CHANNELS.length]!,
    status,
    budgetUsed: used,
    budget,
    clicks:
      status === "scheduled"
        ? []
        : // A trend, a weekend dip and a little weather: what a fortnight of clicks looks like.
          Array.from({ length: 14 }, (_, d) =>
            Math.round(
              base *
                (1 +
                  ((i % 5) - 1.5) * (d / 26) -
                  ((d + i) % 7 > 4 ? 0.22 : 0) +
                  Math.sin(d * (1.3 + (i % 4) * 0.4) + i) * 0.09),
            ),
          ),
    ctrChange: status === "scheduled" ? 0 : Math.round((((i * 29) % 21) - 9) * 10) / 10,
    revenue: status === "scheduled" ? 0 : Math.round(((budget * used) / 100) * (1.2 + (i % 5) * 0.55)),
    team: PEOPLE.slice(i % 5, (i % 5) + 1 + (i % 4)),
    tags: [TAGS[i % TAGS.length]!, ...(i % 3 === 0 ? [TAGS[(i + 3) % TAGS.length]!] : [])],
    start: new Date(Date.UTC(2026, 9 + (i % 4), 1 + ((i * 7) % 27))).toISOString().slice(0, 10),
  };
});

// ── Presentation ────────────────────────────────────────────────────────────

const STATUS = {
  live: { label: "Live", tone: "success" },
  scheduled: { label: "Scheduled", tone: "info" },
  paused: { label: "Paused", tone: "warning" },
  ended: { label: "Ended", tone: "neutral" },
} as const;

const CHANNEL_LABEL: Record<CampaignChannel, string> = {
  search: "Search",
  social: "Social",
  email: "Email",
  display: "Display",
  video: "Video",
};

const profile = defineGrid<Campaign>({
  id: "campaigns",
  columns: {
    name: { type: "text", label: "Campaign", sort: true, search: true, hideable: false, width: 220 },
    status: {
      type: "enum",
      label: "Status",
      sort: true,
      filter: "multi",
      width: 120,
      options: [
        { value: "live", label: "Live", color: "green" },
        { value: "scheduled", label: "Scheduled", color: "sky" },
        { value: "paused", label: "Paused", color: "amber" },
        { value: "ended", label: "Ended", color: "grey" },
      ],
    },
    channel: {
      type: "enum",
      label: "Channel",
      filter: "multi",
      hidden: true,
      options: CHANNELS.map((c) => ({ value: c, label: CHANNEL_LABEL[c] })),
    },
    budgetUsed: { type: "number", label: "Budget used", sort: true, filter: "range", unit: "%", width: 150 },
    clicks: { type: "text", label: "Clicks · 14 d", width: 110 },
    ctrChange: { type: "number", label: "CTR 7 d", sort: true, width: 100 },
    revenue: { type: "number", label: "Revenue", sort: true, width: 110 },
    team: { type: "text", label: "Team", width: 110 },
    tags: { type: "text", label: "Tags", width: 150 },
    start: { type: "date", label: "Start", sort: true, hidden: true, width: 110 },
  },
  ops: { update: true, delete: true },
  defaultSort: { id: "revenue", desc: true },
  rowColor: () => null,
  density: "comfortable",
  pageSize: 10,
});

const VIEWS: DataTableView[] = [
  { id: "running", name: "Running", state: { filters: { status: ["live"] }, sort: { id: "budgetUsed", desc: true } } },
  { id: "overspent", name: "Over budget", state: { filters: { budgetUsed: [100, null] } } },
  { id: "social", name: "Social and video", state: { filters: { channel: ["social", "video"] } } },
];

export interface TableRichProps {
  campaigns?: Campaign[];
  /** Saved views; keep them in your store from `onViewsChange`. */
  views?: DataTableView[];
  onViewsChange?: (views: DataTableView[]) => void;
  onStatusChange?: (ids: string[], status: CampaignStatus) => Promise<void> | void;
  onArchive?: (ids: string[]) => Promise<void>;
  onExport?: (ids: string[]) => void;
  onCreate?: () => void;
  /** The campaigns are on their way: skeleton rows. */
  loading?: boolean;
  /** Dates and numbers. Default `"en-US"`. */
  locale?: string;
  /** Table framing variant. Default `"default"`. */
  variant?: DataTableVariant;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function TableRich({
  campaigns = CAMPAIGNS,
  views,
  onViewsChange,
  onStatusChange,
  onArchive,
  onExport,
  onCreate,
  loading = false,
  locale = "en-US",
  variant = "default",
  effect = "inherit",
  className,
}: TableRichProps) {
  const [rows, setRows] = React.useState(campaigns);
  const setStatus = (ids: string[], status: CampaignStatus) => {
    void onStatusChange?.(ids, status);
    setRows((all) => all.map((c) => (ids.includes(c.id) && c.status !== "ended" ? { ...c, status } : c)));
  };
  return (
    <DataTable
      profile={profile}
      data={rows}
      searchable
      selectable
      enableColumnVisibility
      enableDensity
      enableRowColor={false}
      loading={loading}
      locale={locale}
      label="Campaigns"
      variant={variant}
      effect={effect}
      // On a phone the filters and the actions share their lines.
      className={cn(
        "max-sm:[&_[data-slot=data-table-toolbar]]:justify-start max-sm:[&_[data-slot=data-table-toolbar]>div]:contents",
        className,
      )}
      {...(views ? { views } : { defaultViews: VIEWS })}
      onViewsChange={onViewsChange}
      labels={{ search: "Search campaigns…", empty: "No campaigns yet.", delete: "Archive" }}
      actions={
        <Button size="sm" onClick={onCreate}>
          <Plus /> New campaign
        </Button>
      }
      overrides={{
        cell: {
          name: (c) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{c.name}</span>
              <span className="truncate text-xs text-muted-foreground">{CHANNEL_LABEL[c.channel]}</span>
            </span>
          ),
          status: (c) => <BadgeCell value={c.status} options={STATUS} />,
          budgetUsed: (c) => (
            <ProgressCell
              value={c.budgetUsed}
              thresholds={{ warning: 85, danger: 100 }}
              showValue={(v) => `${Math.round(v)}%`}
            />
          ),
          clicks: (c) => <SparklineCell values={c.clicks} variant="area" tone="chart-2" />,
          ctrChange: (c) => <DeltaCell value={c.ctrChange} format={(n) => `${n.toFixed(1)} pt`} />,
          revenue: (c) => <MoneyCell value={c.revenue} locale={locale} />,
          team: (c) => <AvatarStackCell users={c.team.map((name) => ({ name }))} />,
          tags: (c) => <TagsCell tags={c.tags} max={1} />,
          start: (c) => <DateCell value={c.start} locale={locale} />,
        },
      }}
      onDelete={async (ids) => {
        await onArchive?.(ids);
        setRows((all) => all.filter((c) => !ids.includes(c.id)));
      }}
      bulkActions={(ids, clear) => (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setStatus(ids, "paused");
              clear();
            }}
          >
            <Pause /> Pause
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setStatus(ids, "live");
              clear();
            }}
          >
            <Play /> Resume
          </Button>
          <Button size="sm" variant="outline" onClick={() => onExport?.(ids)} className="max-sm:hidden">
            <Download /> Export
          </Button>
        </>
      )}
    />
  );
}
