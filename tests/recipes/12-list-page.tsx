/**
 * List page: filters, selection, bulk actions, empty state
 * Add: page-header filter-bar action-bar checkbox relative-time empty button
 * For a list you draw yourself. `FilterBar` edits conditions and `filterItems` applies them; `ActionBar` floats in once something is selected and leaves with Escape. Columns to sort and edit: `data-table`. Thousands of rows: `virtual-list`.
 */
import * as React from "react";
import { ActionBar } from "@/registry/base/ui/action-bar";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/base/ui/empty";
import { PageHeader, PageHeaderActions, PageHeaderHeading, PageHeaderTitle } from "@/registry/base/ui/page-header";
import { RelativeTime } from "@/registry/base/ui/relative-time";
import { Archive, CircleDot, Plus } from "@/registry/core/lib/icons";
import {
  FilterBar,
  type FilterCondition,
  type FilterField,
  filterItems,
} from "@/registry/data/ui/filter-bar/filter-bar";

interface Report {
  id: string;
  title: string;
  status: "draft" | "sent";
  updatedAt: string;
}

const FIELDS: FilterField<Report>[] = [
  {
    id: "status",
    label: "Status",
    type: "select",
    icon: <CircleDot />,
    options: [
      { value: "draft", label: "Draft" },
      { value: "sent", label: "Sent" },
    ],
  },
  { id: "title", label: "Title", type: "text", operators: ["contains"] },
];

export default function ReportsPage() {
  const [reports, setReports] = React.useState<Report[]>([
    { id: "r1", title: "November revenue", status: "sent", updatedAt: "2026-12-02T09:10:00Z" },
    { id: "r2", title: "Churn by plan", status: "draft", updatedAt: "2026-12-18T15:42:00Z" },
    { id: "r3", title: "Support load", status: "draft", updatedAt: "2026-12-20T08:05:00Z" },
  ]);
  const [filters, setFilters] = React.useState<FilterCondition[]>([]);
  const [selected, setSelected] = React.useState<string[]>([]);
  const shown = filterItems(reports, filters, FIELDS);
  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
      <PageHeader>
        <PageHeaderHeading>
          <PageHeaderTitle>Reports</PageHeaderTitle>
          <PageHeaderActions>
            <Button size="sm">
              <Plus /> New report
            </Button>
          </PageHeaderActions>
        </PageHeaderHeading>
      </PageHeader>
      <FilterBar fields={FIELDS} value={filters} onValueChange={setFilters} />
      {shown.length ? (
        <ul aria-label="Reports" className="divide-y divide-line border-y border-line">
          {shown.map((report) => (
            <li key={report.id}>
              <label
                htmlFor={report.id}
                className="flex min-h-12 items-center gap-3 px-2 text-sm transition-colors duration-fast hover:bg-accent has-data-[state=checked]:bg-selected"
              >
                <Checkbox
                  id={report.id}
                  checked={selected.includes(report.id)}
                  onCheckedChange={(on) =>
                    setSelected((all) => (on === true ? [...all, report.id] : all.filter((id) => id !== report.id)))
                  }
                />
                <span className="min-w-0 flex-1 truncate font-medium">{report.title}</span>
                <RelativeTime date={report.updatedAt} locale="en-US" className="text-xs text-muted-foreground" />
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{filters.length ? "No report meets these filters" : "No reports yet"}</EmptyTitle>
            <EmptyDescription>
              {filters.length ? "Remove a filter to see more." : "The first one takes a minute."}
            </EmptyDescription>
          </EmptyHeader>
          {filters.length ? (
            <EmptyContent>
              <Button size="sm" variant="outline" onClick={() => setFilters([])}>
                Clear filters
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      )}
      <ActionBar count={selected.length} onClear={() => setSelected([])}>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setReports((all) => all.filter((report) => !selected.includes(report.id)));
            setSelected([]);
          }}
        >
          <Archive /> Archive
        </Button>
      </ActionBar>
    </main>
  );
}
