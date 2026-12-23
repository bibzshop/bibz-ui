"use client";
/**
 * Kanban CRM — a sales pipeline: the weighted forecast first, what is won against the
 * quarter's `target`, then deals by stage. Each column totals its amounts and shows its
 * odds, a close date turns red once it has passed, won deals are locked (`canMove`).
 * The fixtures at the top are the only data; pass yours through `deals`.
 *
 *   <KanbanCrm deals={byStage} onDealMove={({ item, to }) => updateStage(item.id, to)} />
 */
import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Progress } from "@/registry/base/ui/progress";
import { personTone } from "@/registry/blocks/lib/person-tone";
import { CircleCheck } from "@/registry/core/lib/icons";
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

/** Fixtures close around today, so the board always has a deal that is late and one due soon. */
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const DEALS: KanbanValue<Deal> = {
  lead: [
    { id: "d1", company: "Northwind Foods", contact: "Hana Ito", amount: 12_000, closeDate: inDays(66) },
    { id: "d2", company: "Bluebird Clinics", contact: "Omar Haddad", amount: 8_500, closeDate: inDays(80) },
    { id: "d3", company: "Kestrel Logistics", contact: "Iris Novak", amount: 21_000, closeDate: inDays(98) },
    { id: "d10", company: "Verdant Grocers", contact: "Sofia Berg", amount: 9_800, closeDate: inDays(107) },
  ],
  qualified: [
    { id: "d4", company: "Acme Robotics", contact: "Jonas Weber", amount: 46_000, closeDate: inDays(37) },
    { id: "d5", company: "Lumen Studio", contact: "Clara Diaz", amount: 6_200, closeDate: inDays(23) },
    { id: "d11", company: "Quill Publishing", contact: "Tom Reyes", amount: 18_300, closeDate: inDays(44) },
  ],
  proposal: [
    { id: "d6", company: "Harbor Bank", contact: "Priya Nair", amount: 88_000, closeDate: inDays(30) },
    { id: "d7", company: "Fjord Outdoor", contact: "Erik Lund", amount: 14_750, closeDate: inDays(5) },
    { id: "d12", company: "Meridian Health", contact: "Ana Ruiz", amount: 52_000, closeDate: inDays(20) },
  ],
  negotiation: [
    { id: "d8", company: "Atlas Insurance", contact: "Marc Dubois", amount: 120_000, closeDate: inDays(-4) },
    { id: "d13", company: "Cobalt Energy", contact: "Lars Holm", amount: 76_500, closeDate: inDays(0) },
  ],
  won: [
    { id: "d9", company: "Pine & Co", contact: "Lucy Grant", amount: 32_400, closeDate: inDays(-21) },
    { id: "d14", company: "Orchid Dental", contact: "Mei Chen", amount: 11_900, closeDate: inDays(-29) },
    { id: "d15", company: "Brightwave Media", contact: "Noah Fischer", amount: 27_000, closeDate: inDays(-35) },
  ],
};

/** The chance a deal at this stage closes, for the weighted forecast. */
const STAGES: Record<DealStage, { title: string; probability: number; ink: string }> = {
  lead: { title: "Lead", probability: 0.1, ink: "text-subtle-foreground" },
  qualified: { title: "Qualified", probability: 0.3, ink: "text-info" },
  proposal: { title: "Proposal", probability: 0.5, ink: "text-primary" },
  negotiation: { title: "Negotiation", probability: 0.75, ink: "text-warning" },
  won: { title: "Won", probability: 1, ink: "text-success" },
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

/** The odds of a stage, drawn: a pie that fills up on the way to the deal. */
function Odds({ value, className }: { value: number; className?: string }) {
  if (value >= 1) return <CircleCheck aria-hidden className={className} />;
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" className={cn("size-4", className)}>
      <circle cx="8" cy="8" r="6.25" strokeWidth="1.5" />
      <circle
        cx="8"
        cy="8"
        r="2"
        pathLength="100"
        strokeWidth="4"
        strokeDasharray={`${value * 100} 100`}
        transform="rotate(-90 8 8)"
      />
    </svg>
  );
}

/** When a deal should close: quiet, then a warning in its last week, red once it has passed. */
function CloseDate({ date, won }: { date: string; won: boolean }) {
  const at = new Date(date);
  const days = Math.round((at.getTime() - Date.parse(new Date().toISOString().slice(0, 10))) / 86_400_000);
  const late = !won && days < 0;
  return (
    <time
      dateTime={date}
      title={won ? `Won on ${day.format(at)}` : late ? `Should have closed on ${day.format(at)}` : undefined}
      className={cn(
        "ml-auto shrink-0 tabular-nums",
        late && "font-medium text-destructive",
        !won && days >= 0 && days < 7 && "font-medium text-warning",
      )}
    >
      {late ? `${-days}d late` : !won && days === 0 ? "Today" : day.format(at)}
    </time>
  );
}

function DealTile({ deal, won = false }: { deal: Deal; won?: boolean }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex min-w-0 items-center gap-2">
        {/* A company is a square, a person a disc. */}
        <Avatar size="xs" aria-hidden className="rounded-sm">
          <AvatarFallback className={cn("rounded-sm", personTone(deal.company))}>{deal.company[0]}</AvatarFallback>
        </Avatar>
        <p className="m-0 min-w-0 truncate font-medium">{deal.company}</p>
      </div>
      <p className="m-0 text-lg leading-none font-semibold tracking-tight tabular-nums">{money.format(deal.amount)}</p>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">{deal.contact}</span>
        <CloseDate date={deal.closeDate} won={won} />
      </div>
    </div>
  );
}

export interface KanbanCrmProps {
  deals?: KanbanValue<Deal>;
  onDealMove?: (move: KanbanMove<Deal>) => void;
  /** What the quarter should bring in: draws what is won against it. */
  target?: number;
  density?: KanbanDensity;
  effect?: EffectProp;
  className?: string;
}

export function KanbanCrm({
  deals = DEALS,
  onDealMove,
  target = 150_000,
  density = "default",
  effect = "inherit",
  className,
}: KanbanCrmProps) {
  const [value, setValue] = React.useState(deals);
  const title = (s: string) => STAGES[s as DealStage]?.title ?? s;
  const open = Object.entries(value).filter(([s]) => s !== "won");
  const openDeals = open.flatMap(([, list]) => list);
  const won = sum(value.won ?? []);
  const forecast = open.reduce((n, [s, list]) => n + sum(list) * (STAGES[s as DealStage]?.probability ?? 0), 0);
  return (
    <div data-slot="kanban-crm" className={cn("flex min-w-0 flex-col gap-5", className)}>
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="min-w-0">
          <h2 className="m-0 text-sm text-muted-foreground">Weighted forecast</h2>
          <p className="type-display m-0 mt-1 text-3xl leading-none font-heading tabular-nums">
            {money.format(forecast)}
          </p>
          <p className="m-0 mt-2 text-xs text-muted-foreground tabular-nums">
            {openDeals.length} open deals worth {money.format(sum(openDeals))}
          </p>
        </div>
        <div className="w-full sm:w-72">
          <p className="m-0 mb-2 flex items-baseline justify-between gap-3 text-xs text-muted-foreground tabular-nums">
            Won this quarter
            <span>
              <span className="text-sm font-medium text-foreground">{money.format(won)}</span>
              {target > 0 && ` of ${compact.format(target)}`}
            </span>
          </p>
          {target > 0 && <Progress tone="success" value={(won / target) * 100} aria-label="Won against the target" />}
        </div>
      </header>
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
                  icon={<Odds value={s.probability} className={s.ink} />}
                  meta={
                    <span className="ml-auto text-xs text-muted-foreground tabular-nums">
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
                      <DealTile deal={deal} won={stage === "won"} />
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
