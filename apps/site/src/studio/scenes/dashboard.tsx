/** The stage's dashboard: a rail, three figures, a chart and a table. */
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Progress } from "@/registry/base/ui/progress";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  StatCard,
  StatCardChart,
  StatCardDelta,
  StatCardHeader,
  StatCardHelper,
  StatCardLabel,
  StatCardValue,
} from "@/registry/base/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { BarChart3, Inbox, LayoutDashboard, Package, Plus, Settings, Users } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { SparkBars, Sparkline } from "@/registry/data/ui/micro-chart";

const RAIL = [
  { icon: LayoutDashboard, label: "Overview", on: true },
  { icon: Inbox, label: "Orders", count: 12 },
  { icon: Package, label: "Products" },
  { icon: Users, label: "Customers" },
  { icon: BarChart3, label: "Reports" },
  { icon: Settings, label: "Settings" },
] as const;

const STATS = [
  {
    label: "Revenue",
    value: "$48,240",
    delta: 14.2,
    tone: "chart-1",
    values: [28, 34, 31, 44, 48, 52, 49, 63, 71, 78],
  },
  {
    label: "New customers",
    value: "1,204",
    delta: 6.8,
    tone: "chart-2",
    values: [40, 46, 49, 51, 57, 62, 60, 68, 74, 81],
  },
  {
    label: "Refund rate",
    value: "1.8%",
    delta: -0.4,
    tone: "chart-3",
    values: [48, 46, 44, 45, 42, 39, 41, 37, 36, 33],
  },
] as const;

const SALES = {
  week: [42, 58, 51, 74, 66, 92, 81],
  month: [30, 44, 38, 52, 61, 48, 57, 70, 64, 78, 72, 88, 81, 94, 86, 97],
} as const;

const ORDERS = [
  { id: "#4821", who: "Ada Lindqvist", state: "Paid", tone: "success", total: "$240.00" },
  { id: "#4820", who: "Malik Kone", state: "Pending", tone: "warning", total: "$86.50" },
  { id: "#4819", who: "Jun Sato", state: "Shipped", tone: "info", total: "$1,120.00" },
  { id: "#4818", who: "Lena Fischer", state: "Refunded", tone: "destructive", total: "$59.00" },
] as const;

const GOALS = [
  { label: "Sales", value: 82 },
  { label: "Returning customers", value: 64 },
  { label: "Reviews answered", value: 37 },
] as const;

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("");

export function DashboardScene() {
  const [span, setSpan] = useState<keyof typeof SALES>("month");
  return (
    <div className="flex min-h-full">
      <div className="hidden w-52 shrink-0 flex-col gap-0.5 border-r border-line bg-surface-base p-3 surface-base @4xl:flex">
        <div className="mb-3 flex items-center gap-2 px-2 py-1.5 text-sm font-semibold">
          <span className="grid size-6 place-items-center rounded-(--button-radius) bg-primary text-xs text-primary-foreground">
            N
          </span>
          Northwind
        </div>
        {RAIL.map((r) => (
          <div
            key={r.label}
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-(--nav-radius) px-2 text-sm text-muted-foreground",
              "on" in r && "bg-selected font-medium text-selected-foreground",
            )}
          >
            <r.icon className="size-4" />
            {r.label}
            {"count" in r && <span className="ml-auto text-xs tabular-nums">{r.count}</span>}
          </div>
        ))}
      </div>

      <div data-enter className="min-w-0 flex-1 space-y-4 p-4 @3xl:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-2xl font-semibold type-display">Overview</h2>
          <SegmentedControl<keyof typeof SALES>
            label="Period"
            size="sm"
            value={span}
            onValueChange={setSpan}
            options={[
              { value: "week", label: "Week" },
              { value: "month", label: "Month" },
            ]}
          />
          <Button size="sm">
            <Plus /> New order
          </Button>
        </div>

        <div className="grid gap-4 @xl:grid-cols-3">
          {STATS.map((s) => (
            <StatCard key={s.label} interactive>
              <StatCardHeader>
                <StatCardLabel>{s.label}</StatCardLabel>
              </StatCardHeader>
              <StatCardValue>{s.value}</StatCardValue>
              <StatCardHelper>
                <StatCardDelta value={s.delta} invert={s.delta < 0} />
              </StatCardHelper>
              <StatCardChart>
                <Sparkline values={s.values} variant="area" tone={s.tone} label={`${s.label}, last ten weeks`} />
              </StatCardChart>
            </StatCard>
          ))}
        </div>

        <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Sales</CardTitle>
              <CardDescription>Orders per day</CardDescription>
              <CardAction>
                <Badge variant="success" dot>
                  Live
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent>
              <SparkBars
                values={SALES[span]}
                tone="chart-1"
                highlight="max"
                label="Orders per day"
                className="flex h-40 w-full gap-1.5"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Goals</CardTitle>
              <CardDescription>This quarter</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {GOALS.map((g) => (
                <div key={g.label} className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-2">
                    {g.label}
                    <span className="text-muted-foreground tabular-nums">{g.value}%</span>
                  </div>
                  <Progress value={g.value} size="sm" aria-label={g.label} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Latest orders</CardTitle>
            <CardAction>
              <Button size="sm" variant="outline">
                See all
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="hidden @md:table-cell">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead numeric>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ORDERS.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="hidden text-muted-foreground tabular-nums @md:table-cell">{o.id}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <Avatar size="sm" className="hidden @md:flex">
                          <AvatarFallback>{initials(o.who)}</AvatarFallback>
                        </Avatar>
                        <span className="truncate">{o.who}</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={o.tone}>{o.state}</Badge>
                    </TableCell>
                    <TableCell numeric>{o.total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
