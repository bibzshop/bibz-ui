/**
 * The screen under the headline: a roastery's back office, made of library components and of
 * nothing else. It works (periods, rows to tick, an agent waiting for an answer), because what a
 * style changes is easier to judge on something you can use. Its state lives outside (`useRoastery`):
 * several copies of it, each in a style, are one and the same screen (`home/seams`).
 */
import { type ReactNode, useState } from "react";
import { Run, RunContent, RunRow, RunStep } from "@/registry/ai/ui/run";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import {
  ArrowUp,
  Bot,
  Calendar,
  FileText,
  Inbox,
  Package,
  Search,
  Send,
  Settings,
  Users,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { DeltaChip, Sparkline, type SparklineProps } from "@/registry/data/ui/micro-chart";

const PLACES = [
  { name: "Orders", icon: <Inbox />, count: 6 },
  { name: "Roasts", icon: <Calendar /> },
  { name: "Stock", icon: <Package />, count: 2 },
  { name: "Customers", icon: <Users /> },
  { name: "Invoices", icon: <FileText /> },
];

type Period = "7d" | "30d" | "90d";
const PERIODS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
] as const;

interface Figure {
  label: string;
  value: string;
  delta: number;
  /** A fall is good news. */
  invert?: boolean;
  points: readonly number[];
}
const FIGURES: Record<Period, readonly Figure[]> = {
  "7d": [
    { label: "Orders", value: "184", delta: 12, points: [18, 22, 21, 26, 24, 33, 40] },
    { label: "Roasted", value: "412 kg", delta: 4, points: [52, 61, 58, 63, 55, 60, 63] },
    { label: "Late", value: "3", delta: -40, invert: true, points: [6, 5, 5, 4, 4, 3, 3] },
  ],
  "30d": [
    { label: "Orders", value: "731", delta: 9, points: [150, 162, 158, 171, 180, 176, 184, 190] },
    { label: "Roasted", value: "1,690 kg", delta: 6, points: [380, 395, 402, 398, 410, 418, 409, 412] },
    { label: "Late", value: "14", delta: -22, invert: true, points: [6, 5, 7, 4, 5, 3, 4, 3] },
  ],
  "90d": [
    { label: "Orders", value: "2,146", delta: 21, points: [560, 590, 640, 655, 690, 702, 731] },
    { label: "Roasted", value: "4,980 kg", delta: 17, points: [1390, 1450, 1520, 1560, 1610, 1650, 1690] },
    { label: "Late", value: "51", delta: 8, invert: true, points: [12, 15, 19, 18, 21, 16, 14] },
  ],
};

const TONES = { Roasting: "info", Packed: "success", Late: "warning", New: "outline" } as const;
const ORDERS = [
  { id: "2184", who: "Café Loup", mark: "CL", what: "Yirgacheffe, 12 kg", state: "Roasting", total: "€318.00" },
  { id: "2183", who: "Mina Okafor", mark: "MO", what: "House blend, 2 kg", state: "Packed", total: "€46.00" },
  { id: "2182", who: "Atelier Sud", mark: "AS", what: "Huila, 24 kg", state: "Late", total: "€612.00" },
  { id: "2181", who: "Jonas Weil", mark: "JW", what: "Sidamo, 1 kg", state: "New", total: "€27.50" },
  { id: "2180", who: "Pension Rosa", mark: "PR", what: "Decaf, 6 kg", state: "Packed", total: "€141.00" },
] as const;

/** What the visitor did to the screen, shared by every copy of it. */
export function useRoastery() {
  const [at, setAt] = useState("Orders");
  const [period, setPeriod] = useState<Period>("7d");
  const [picked, setPicked] = useState<readonly string[]>(["2183"]);
  const [answer, setAnswer] = useState<"allowed" | "refused" | null>(null);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const [draft, setDraft] = useState("");
  return { at, setAt, period, setPeriod, picked, setPicked, answer, setAnswer, notes, setNotes, draft, setDraft };
}
type Roastery = ReturnType<typeof useRoastery>;

function Places({ s: { at, setAt } }: { s: Roastery }) {
  return (
    <nav aria-label="Roastery" className="hidden w-44 shrink-0 flex-col gap-0.5 border-r border-line p-3 xl:flex">
      <p className="px-2 pt-1 pb-3 text-sm type-display">Northbeam</p>
      {PLACES.map((p) => (
        <Button
          key={p.name}
          variant="ghost"
          size="sm"
          aria-current={at === p.name ? "page" : undefined}
          onClick={() => setAt(p.name)}
          className={cn(
            "justify-start px-2 font-normal text-muted-foreground",
            at === p.name && "bg-accent font-medium text-accent-foreground",
          )}
        >
          {p.icon}
          {p.name}
          {p.count && <span className="ml-auto text-xs text-muted-foreground tabular-nums">{p.count}</span>}
        </Button>
      ))}
      <Button variant="ghost" size="sm" className="mt-auto justify-start px-2 font-normal text-muted-foreground">
        <Settings />
        Settings
      </Button>
    </nav>
  );
}

function Figures({ period, mode }: { period: Period; mode: Marks }) {
  return (
    <dl className="grid grid-cols-3 divide-x divide-line border-y border-line">
      {FIGURES[period].map((f) => (
        <div key={f.label} className="min-w-0 px-3 py-3 sm:px-5 sm:py-4">
          <dt className="truncate text-xs text-muted-foreground">{f.label}</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-lg whitespace-nowrap tabular-nums type-display sm:text-2xl">{f.value}</span>
            <DeltaChip value={f.delta} {...(f.invert ? { invert: true } : {})} variant="text" />
          </dd>
          <dd className="mt-2 max-sm:hidden">
            <Sparkline
              values={f.points}
              variant="area"
              mode={mode}
              label={`${f.label} over ${period}`}
              className="h-9 w-full"
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Orders({ s: { picked, setPicked } }: { s: Roastery }) {
  const toggle = (id: string, on: boolean) => setPicked((l) => (on ? [...l, id] : l.filter((x) => x !== id)));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10 pl-4 sm:pl-5">
            <span className="sr-only">Pick</span>
          </TableHead>
          <TableHead>Customer</TableHead>
          <TableHead className="max-lg:hidden">Coffee</TableHead>
          <TableHead>State</TableHead>
          <TableHead className="pr-4 text-right max-sm:hidden sm:pr-5">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ORDERS.map((o) => (
          <TableRow key={o.id} data-state={picked.includes(o.id) ? "selected" : undefined}>
            <TableCell className="pl-4 sm:pl-5">
              <Checkbox
                aria-label={`Pick order ${o.id}`}
                checked={picked.includes(o.id)}
                onCheckedChange={(on) => toggle(o.id, on === true)}
              />
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-2.5 font-medium">
                <Avatar size="sm">
                  <AvatarFallback>{o.mark}</AvatarFallback>
                </Avatar>
                {o.who}
              </span>
            </TableCell>
            <TableCell className="text-muted-foreground max-lg:hidden">{o.what}</TableCell>
            <TableCell>
              <Badge variant={TONES[o.state]}>{o.state}</Badge>
            </TableCell>
            <TableCell className="pr-4 text-right tabular-nums max-sm:hidden sm:pr-5">{o.total}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Agent({ s: { answer, setAnswer, notes, setNotes, draft, setDraft } }: { s: Roastery }) {
  const end: ReactNode =
    answer === "allowed"
      ? "Ordered. It arrives Thursday, before the next Huila roast."
      : answer === "refused"
        ? "Nothing was ordered. Order 2182 stays late."
        : null;
  return (
    <section
      aria-label="Agent"
      className="flex min-w-0 flex-col border-line p-4 max-lg:border-t sm:p-5 lg:w-80 lg:shrink-0 lg:border-l"
    >
      <h3 className="flex items-center gap-2 text-sm type-display">
        <Bot className="size-4 text-muted-foreground" />
        Stock agent
      </h3>
      <p className="mt-3 text-sm text-pretty">
        Order 2182 is late: 9 kg of green Huila left, 24 needed. The importer has 60 kg.
      </p>
      <Run className="mt-3">
        <RunStep>
          <RunRow icon={<Search />} label="Checked the stock" detail="4 lots" status="done" />
          <RunContent>Huila: 9 kg. Yirgacheffe: 80 kg. Sidamo: 41 kg. Decaf: 22 kg.</RunContent>
        </RunStep>
        <RunRow static icon={<FileText />} label="Read the price list" status="done" />
        <RunRow
          static
          icon={<Package />}
          label="Order 60 kg, €498"
          status={answer === "allowed" ? "done" : answer === "refused" ? "stopped" : "approval"}
        />
      </Run>
      {end ? (
        <p role="status" className="mt-3 text-sm text-pretty text-muted-foreground">
          {end}{" "}
          <button
            type="button"
            className="cursor-pointer rounded-sm text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
            onClick={() => setAnswer(null)}
          >
            Undo
          </button>
        </p>
      ) : (
        <div className="mt-3 flex gap-2">
          <Button size="sm" onClick={() => setAnswer("allowed")}>
            Allow
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAnswer("refused")}>
            Refuse
          </Button>
        </div>
      )}
      {notes.map((n) => (
        <p key={n} className="mt-3 ml-auto w-fit max-w-[90%] rounded-lg bg-muted px-3 py-1.5 text-sm">
          {n}
        </p>
      ))}
      <form
        className="mt-auto flex gap-2 pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text) return;
          setNotes((l) => [...l.filter((n) => n !== text), text].slice(-2));
          setDraft("");
        }}
      >
        <Input
          aria-label="Answer the agent"
          placeholder="Answer the agent"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" size="icon" variant="outline" aria-label="Send">
          <ArrowUp />
        </Button>
      </form>
    </section>
  );
}

type Marks = NonNullable<SparklineProps["mode"]>;

export function Screen({
  s,
  marks,
}: {
  s: Roastery;
  /** What the curves are filled with: a chart asks the page, and a copy in another style is not the page. */
  marks: Marks;
}) {
  const { period, setPeriod } = s;
  return (
    <div className="flex min-h-[34rem] lg:h-[34rem] overflow-hidden rounded-(--card-radius) border border-line bg-card text-card-foreground shadow-md">
      <Places s={s} />
      <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
            <h2 className="mr-auto text-lg type-display">Orders</h2>
            <SegmentedControl label="Period" size="sm" options={PERIODS} value={period} onValueChange={setPeriod} />
            <Button size="sm" className="max-sm:hidden">
              <Send />
              Send invoices
            </Button>
          </div>
          <Figures period={period} mode={marks} />
          <Orders s={s} />
        </div>
        <Agent s={s} />
      </div>
    </div>
  );
}
