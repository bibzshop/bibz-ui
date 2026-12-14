"use client";
/**
 * Kanban CRM — a sales pipeline: deals by stage, each column totalling its
 * amounts, a weighted forecast on top, won deals locked in place (`canMove`).
 * The fixtures at the top are the only data; pass yours through `deals`.
 *
 *   <KanbanCrm deals={byStage} onDealMove={({ item, to }) => updateStage(item.id, to)} />
 */
import * as React from "react";
import { Building2, CalendarClock, Trophy } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  Kanban,
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHeader,
  type KanbanDensity,
  type KanbanMove,
  KanbanOverlay,
  type KanbanValue,
} from "@/registry/data/ui/kanban";

// ── Data ────────────────────────────────────────────────────────────────────

export type DealStage = "lead" | "qualified" | "proposal" | "negotiation" | "won";

export interface Deal {
  id: string;
  company: string;
  contact: string;
  /** In the pipeline's currency. */
  amount: number;
  /** ISO date. */
  closeDate: string;
}

const DEALS: KanbanValue<Deal> = {
  lead: [
    { id: "d1", company: "Northwind Foods", contact: "Hana Ito", amount: 12_000, closeDate: "2027-02-27" },
    { id: "d2", company: "Bluebird Clinics", contact: "Omar Haddad", amount: 8_500, closeDate: "2027-03-13" },
    { id: "d3", company: "Kestrel Logistics", contact: "Iris Novak", amount: 21_000, closeDate: "2027-03-31" },
    { id: "d10", company: "Verdant Grocers", contact: "Sofia Berg", amount: 9_800, closeDate: "2027-04-09" },
  ],
  qualified: [
    { id: "d4", company: "Acme Robotics", contact: "Jonas Weber", amount: 46_000, closeDate: "2027-01-29" },
    { id: "d5", company: "Lumen Studio", contact: "Clara Diaz", amount: 6_200, closeDate: "2027-01-15" },
    { id: "d11", company: "Quill Publishing", contact: "Tom Reyes", amount: 18_300, closeDate: "2027-02-05" },
  ],
  proposal: [
    { id: "d6", company: "Harbor Bank", contact: "Priya Nair", amount: 88_000, closeDate: "2027-01-22" },
    { id: "d7", company: "Fjord Outdoor", contact: "Erik Lund", amount: 14_750, closeDate: "2026-12-30" },
    { id: "d12", company: "Meridian Health", contact: "Ana Ruiz", amount: 52_000, closeDate: "2027-01-12" },
  ],
  negotiation: [
    { id: "d8", company: "Atlas Insurance", contact: "Marc Dubois", amount: 120_000, closeDate: "2026-12-19" },
    { id: "d13", company: "Cobalt Energy", contact: "Lars Holm", amount: 76_500, closeDate: "2026-12-23" },
  ],
  won: [
    { id: "d9", company: "Pine & Co", contact: "Lucy Grant", amount: 32_400, closeDate: "2026-12-02" },
    { id: "d14", company: "Orchid Dental", contact: "Mei Chen", amount: 11_900, closeDate: "2026-11-24" },
    { id: "d15", company: "Brightwave Media", contact: "Noah Fischer", amount: 27_000, closeDate: "2026-11-18" },
  ],
};

/** The chance a deal at this stage closes, for the weighted forecast. */
const STAGES: Record<DealStage, { title: string; probability: number; line: string }> = {
  lead: { title: "Lead", probability: 0.1, line: "border-line-strong" },
  qualified: { title: "Qualified", probability: 0.3, line: "border-info" },
  proposal: { title: "Proposal", probability: 0.5, line: "border-primary" },
  negotiation: { title: "Negotiation", probability: 0.75, line: "border-warning" },
  won: { title: "Won", probability: 1, line: "border-success" },
};

// ── Presentation ────────────────────────────────────────────────────────────

const money = new Intl.NumberFormat("en", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});
const day = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });
const sum = (deals: Deal[]) => deals.reduce((n, d) => n + d.amount, 0);

function DealTile({ deal }: { deal: Deal }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:text-subtle-foreground">
        <Building2 aria-hidden />
        <span className="min-w-0 truncate font-medium">{deal.company}</span>
      </div>
      <p className="m-0 text-lg font-semibold tabular-nums">{money.format(deal.amount)}</p>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
        <span className="min-w-0 truncate">{deal.contact}</span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1">
          <CalendarClock aria-hidden />
          {day.format(new Date(deal.closeDate))}
        </span>
      </div>
    </div>
  );
}

export interface KanbanCrmProps {
  deals?: KanbanValue<Deal>;
  onDealMove?: (move: KanbanMove<Deal>) => void;
  density?: KanbanDensity;
  effect?: EffectProp;
  className?: string;
}

export function KanbanCrm({
  deals = DEALS,
  onDealMove,
  density = "default",
  effect = "inherit",
  className,
}: KanbanCrmProps) {
  const [value, setValue] = React.useState(deals);
  const title = (s: string) => STAGES[s as DealStage]?.title ?? s;
  const open = Object.entries(value).filter(([s]) => s !== "won");
  const forecast = open.reduce((n, [s, list]) => n + sum(list) * (STAGES[s as DealStage]?.probability ?? 0), 0);
  return (
    <div data-slot="kanban-crm" className={cn("flex min-w-0 flex-col gap-3", className)}>
      <dl className="m-0 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Open pipeline</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">{money.format(sum(open.flatMap(([, l]) => l)))}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Weighted forecast</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">{money.format(forecast)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Won this quarter</dt>
          <dd className="m-0 inline-flex items-center gap-1.5 text-lg font-semibold text-success tabular-nums">
            <Trophy aria-hidden className="size-4" />
            {money.format(sum(value.won ?? []))}
          </dd>
        </div>
      </dl>
      <Kanban
        value={value}
        onValueChange={setValue}
        onCardMove={onDealMove}
        canMove={(_, from) => from !== "won"}
        density={density}
        effect={effect}
        getItemLabel={(d) => `${d.company}, ${money.format(d.amount)}`}
        getColumnLabel={title}
      >
        <KanbanBoard label="Sales pipeline" className="min-h-[34rem]">
          {Object.entries(value).map(([stage, items]) => {
            const s = STAGES[stage as DealStage];
            return (
              <KanbanColumn key={stage} id={stage} label={s.title}>
                <KanbanColumnHeader
                  title={s.title}
                  lineClassName={s.line}
                  meta={
                    <span className="ml-auto text-xs font-medium text-muted-foreground tabular-nums">
                      {compact.format(sum(items))}
                    </span>
                  }
                />
                <KanbanColumnContent empty="No deals">
                  {items.map((deal) => (
                    <KanbanCard
                      key={deal.id}
                      id={deal.id}
                      disabled={stage === "won"}
                      className={cn(stage === "won" && "cursor-default active:cursor-default")}
                    >
                      <DealTile deal={deal} />
                    </KanbanCard>
                  ))}
                </KanbanColumnContent>
              </KanbanColumn>
            );
          })}
        </KanbanBoard>
        <KanbanOverlay<Deal>>
          {(deal) => (
            <div className="rounded-(--card-radius) border border-line bg-card surface-card p-3 text-sm text-card-foreground">
              <DealTile deal={deal} />
            </div>
          )}
        </KanbanOverlay>
      </Kanban>
    </div>
  );
}
