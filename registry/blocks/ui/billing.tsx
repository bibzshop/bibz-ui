"use client";

/**
 * Billing — the billing page of a workspace: the plan in one sentence, what was used against how much of
 * the period is gone, the next invoice line by line before it is charged, how it is paid, and the past
 * invoices.
 *
 *   <Billing plan={plan} usage={usage} upcoming={upcoming} paymentMethod={card} invoices={invoices}
 *     onChangePlan={…} onUpdatePayment={…} onDownloadInvoice={(id) => …} />
 *
 * Props: `plan` (`{ name, price, interval, renewsAt, seats?, cancelled? }`), `usage`
 * (`{ id, label, value, limit, unit? }[]`) with `period` (`{ start, end }`), `upcoming`
 * (`{ date, lines, tax? }`; the total is computed), `paymentMethod` (`{ brand, last4, expires }`,
 * `null` when there is none), `invoices`, `pastDue` (what is owed: the page opens on it), `currency`,
 * `locale`, `visibleInvoices` (5), `loading`, `error` with `onRetry`, and the callbacks. An action
 * without its callback is not shown. Amounts are plain numbers, not cents.
 * Parts: Billing, BillingUsage, BillingReceipt, BillingPayment, BillingInvoices, BillingSection.
 */
import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { IconButton } from "@/registry/base/ui/icon-button";
import { elapsedPercent, PaceBar, PaceBarTrack, PaceBarVerdict } from "@/registry/base/ui/pace-bar";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { CreditCard, Download, TriangleAlert } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface BillingPlan {
  name: string;
  price: number;
  interval: "month" | "year";
  renewsAt: Date;
  seats?: { used: number; total: number };
  /** Cancelled: it ends at `renewsAt` instead of renewing. */
  cancelled?: boolean;
}
export interface BillingUsageItem {
  id: string;
  label: string;
  value: number;
  limit: number;
  /** After the figures: "GB", "runs". */
  unit?: string;
}
export interface BillingUpcoming {
  date: Date;
  lines: { label: string; detail?: string; amount: number }[];
  tax?: { label: string; amount: number };
}
export interface BillingPaymentMethod {
  brand: string;
  last4: string;
  /** "08/28". */
  expires: string;
  /** Expired or refused. */
  problem?: string;
}
export type BillingInvoiceStatus = "paid" | "open" | "failed" | "refunded";
export interface BillingInvoice {
  id: string;
  number: string;
  date: Date;
  amount: number;
  status: BillingInvoiceStatus;
}

const STATUS: Record<
  BillingInvoiceStatus,
  { label: string; variant: "secondary" | "info" | "destructive" | "outline" }
> = {
  paid: { label: "Paid", variant: "secondary" },
  open: { label: "Open", variant: "info" },
  failed: { label: "Failed", variant: "destructive" },
  refunded: { label: "Refunded", variant: "outline" },
};

interface Formats {
  money: (amount: number) => string;
  number: (value: number) => string;
  date: (date: Date, short?: boolean) => string;
}
function useFormats(locale: string | undefined, currency: string): Formats {
  return React.useMemo(() => {
    const money = new Intl.NumberFormat(locale, { style: "currency", currency });
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const long = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric" });
    const full = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" });
    return {
      money: (amount) => money.format(amount),
      number: (value) => number.format(value),
      date: (date, short) => (short ? full : long).format(date),
    };
  }, [locale, currency]);
}

export interface BillingSectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  action?: React.ReactNode;
}

/** A title, what can be done at its right, and the content. No box. */
export function BillingSection({ title, action, className, children, ...props }: BillingSectionProps) {
  const id = React.useId();
  return (
    <section
      data-slot="billing-section"
      aria-labelledby={id}
      className={cn("min-w-0 border-t border-line pt-5", className)}
      {...props}
    >
      <header className="mb-4 flex min-h-8 items-center justify-between gap-4">
        <h2 id={id} className="font-medium">
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** One line per measure: the figures, the bar, and a word only when it goes too fast. */
export function BillingUsage({
  items,
  elapsed,
  format,
  className,
  ...props
}: React.ComponentProps<"ul"> & {
  items: BillingUsageItem[];
  /** The share of the period gone, 0 to 100. */
  elapsed: number;
  format: (value: number) => string;
}) {
  return (
    <ul data-slot="billing-usage" className={cn("grid gap-6", className)} {...props}>
      {items.map((item) => (
        <li key={item.id}>
          <PaceBar value={item.value} target={item.limit} elapsed={elapsed} label={item.label}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
              <span>{item.label}</span>
              <span className="tabular-nums">
                <span className="font-medium">{format(item.value)}</span>
                <span className="text-muted-foreground">
                  {" "}
                  / {format(item.limit)}
                  {item.unit ? ` ${item.unit}` : ""}
                </span>
              </span>
            </div>
            <PaceBarTrack />
            {(item.value / item.limit) * 100 - elapsed > 10 || item.value > item.limit ? (
              <p className="text-xs">
                <PaceBarVerdict />
              </p>
            ) : null}
          </PaceBar>
        </li>
      ))}
    </ul>
  );
}

/** The invoice to come, as the receipt it will be. */
export function BillingReceipt({
  upcoming,
  money,
  date,
  cancelled,
  className,
  ...props
}: React.ComponentProps<"section"> & {
  upcoming: BillingUpcoming;
  money: (amount: number) => string;
  date: (date: Date) => string;
  cancelled?: boolean;
}) {
  const total = upcoming.lines.reduce((sum, line) => sum + line.amount, 0) + (upcoming.tax?.amount ?? 0);
  const row = "flex items-baseline justify-between gap-4";
  return (
    <section
      data-slot="billing-receipt"
      aria-label="Next invoice"
      className={cn(
        "h-fit rounded-(--card-radius) border border-line bg-surface-raised p-5 text-sm shadow-(--card-shadow) surface-raised",
        className,
      )}
      {...props}
    >
      <header className={row}>
        <h2 className="font-medium">{cancelled ? "Last invoice" : "Next invoice"}</h2>
        <p className="text-muted-foreground">{date(upcoming.date)}</p>
      </header>
      <dl className="mt-4 grid gap-3 border-t border-dashed border-line-strong pt-4">
        {upcoming.lines.map((line) => (
          <div key={line.label} className={row}>
            <dt className="min-w-0">
              {line.label}
              {line.detail ? <span className="block text-xs text-muted-foreground">{line.detail}</span> : null}
            </dt>
            <dd className="tabular-nums">{money(line.amount)}</dd>
          </div>
        ))}
        {upcoming.tax ? (
          <div className={cn(row, "text-muted-foreground")}>
            <dt>{upcoming.tax.label}</dt>
            <dd className="tabular-nums">{money(upcoming.tax.amount)}</dd>
          </div>
        ) : null}
        <div className={cn(row, "mt-1 border-t border-dashed border-line-strong pt-4")}>
          <dt className="font-medium">Total</dt>
          <dd className="text-xl font-heading tabular-nums">{money(total)}</dd>
        </div>
      </dl>
    </section>
  );
}

/** The card on file, or the lack of one. */
export function BillingPayment({
  method,
  email,
  onUpdate,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  method: BillingPaymentMethod | null;
  email?: string;
  onUpdate?: () => void;
}) {
  return (
    <div data-slot="billing-payment" className={cn("flex items-center gap-4 text-sm", className)} {...props}>
      <span
        aria-hidden
        className="flex h-10 w-16 shrink-0 flex-col justify-between rounded-md bg-inverse p-1.5 text-inverse-foreground"
      >
        <CreditCard className="size-3.5" />
        <span className="self-end text-2xs leading-none tabular-nums">{method?.last4}</span>
      </span>
      <div className="min-w-0 flex-1">
        {method ? (
          <>
            <p className="font-medium">
              {method.brand} ending in {method.last4}
            </p>
            <p className={cn("text-xs", method.problem ? "text-destructive" : "text-muted-foreground")}>
              {method.problem ?? `Expires ${method.expires}`}
              {email && !method.problem ? `, receipts to ${email}` : null}
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">No card on file</p>
            <p className="text-xs text-muted-foreground">Add one before the plan renews.</p>
          </>
        )}
      </div>
      {onUpdate ? (
        <Button size="sm" variant="outline" onClick={onUpdate}>
          {method ? "Replace" : "Add a card"}
        </Button>
      ) : null}
    </div>
  );
}

export function BillingInvoices({
  invoices,
  money,
  date,
  visible = 5,
  onDownload,
}: {
  invoices: BillingInvoice[];
  money: (amount: number) => string;
  date: (date: Date) => string;
  /** How many before "Show all". */
  visible?: number;
  onDownload?: (id: string) => void;
}) {
  const [all, setAll] = React.useState(false);
  if (invoices.length === 0)
    return <p className="pb-2 text-sm text-muted-foreground">Your first invoice will be here after the plan renews.</p>;
  return (
    <div data-slot="billing-invoices" className="@max-md/billing:[&_td]:px-1.5 @max-md/billing:[&_th]:px-1.5">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead className="hidden @2xl/billing:table-cell">Number</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            {onDownload ? (
              <TableHead className="w-10">
                <span className="sr-only">Download</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {(all ? invoices : invoices.slice(0, visible)).map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell className="whitespace-nowrap">{date(invoice.date)}</TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums @2xl/billing:table-cell">
                {invoice.number}
              </TableCell>
              <TableCell>
                <Badge variant={STATUS[invoice.status].variant}>{STATUS[invoice.status].label}</Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">{money(invoice.amount)}</TableCell>
              {onDownload ? (
                <TableCell className="py-1 text-right">
                  <IconButton label={`Download ${invoice.number}`} size="sm" onClick={() => onDownload(invoice.id)}>
                    <Download />
                  </IconButton>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {invoices.length > visible ? (
        <Button variant="ghost" size="sm" className="mt-2" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${invoices.length}`}
        </Button>
      ) : null}
    </div>
  );
}

export interface BillingProps extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  plan?: BillingPlan;
  usage?: BillingUsageItem[];
  period?: { start: Date; end: Date };
  upcoming?: BillingUpcoming | null;
  paymentMethod?: BillingPaymentMethod | null;
  /** Where receipts go. */
  email?: string;
  invoices?: BillingInvoice[];
  visibleInvoices?: number;
  /** A failed charge: the amount, and the day the workspace becomes read-only. */
  pastDue?: { amount: number; until: Date } | null;
  /** ISO code. */
  currency?: string;
  locale?: string;
  /** Today, for the pace of the usage. */
  now?: Date;
  loading?: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  onChangePlan?: () => void;
  onCancelPlan?: () => void;
  onResumePlan?: () => void;
  onUpdatePayment?: () => void;
  onPay?: () => void;
  onDownloadInvoice?: (id: string) => void;
}

export function Billing({
  title = "Billing",
  plan,
  usage = [],
  period,
  upcoming,
  paymentMethod = null,
  email,
  invoices = [],
  visibleInvoices,
  pastDue,
  currency = "USD",
  locale,
  now,
  loading = false,
  error,
  onRetry,
  onChangePlan,
  onCancelPlan,
  onResumePlan,
  onUpdatePayment,
  onPay,
  onDownloadInvoice,
  className,
  ...props
}: BillingProps) {
  const f = useFormats(locale, currency);
  const elapsed = period ? elapsedPercent(period.start, period.end, now) : 0;
  let body: React.ReactNode;
  if (error)
    body = (
      <Empty role="alert">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <TriangleAlert />
          </EmptyMedia>
          <EmptyTitle>Billing did not load</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        {onRetry ? (
          <EmptyContent>
            <Button variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    );
  else if (loading || !plan)
    body = (
      <div className="grid gap-10 @4xl/billing:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid content-start gap-8">
          <div className="grid gap-3">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="grid gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-2.5 w-full" />
            </div>
          ))}
        </div>
        <Skeleton className="h-64 rounded-(--card-radius)" />
      </div>
    );
  else
    body = (
      <>
        {pastDue ? (
          <Alert variant="destructive" className="mb-8">
            <TriangleAlert />
            <AlertTitle>{f.money(pastDue.amount)} could not be charged</AlertTitle>
            <AlertDescription>
              <p>The workspace becomes read-only on {f.date(pastDue.until)}. Nothing is deleted.</p>
              {onPay || onUpdatePayment ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {onPay ? (
                    <Button size="sm" onClick={onPay}>
                      Pay now
                    </Button>
                  ) : null}
                  {onUpdatePayment ? (
                    <Button size="sm" variant="outline" onClick={onUpdatePayment}>
                      Use another card
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="grid gap-x-14 gap-y-10 @4xl/billing:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid min-w-0 content-start gap-10">
            <section data-slot="billing-plan" aria-label="Plan" className="grid gap-4">
              <p className="type-display text-3xl leading-tight font-heading text-balance @2xl/billing:text-4xl">
                {plan.name},{" "}
                <span className="tabular-nums">
                  {f.money(plan.price)} a {plan.interval}
                </span>
              </p>
              <p className="-mt-2 text-sm text-muted-foreground">
                {plan.cancelled ? "Ends" : "Renews"} on {f.date(plan.renewsAt)}
                {plan.seats ? `. ${plan.seats.used} of ${plan.seats.total} seats taken` : ""}.
              </p>
              <div className="flex flex-wrap gap-2">
                {plan.cancelled && onResumePlan ? (
                  <Button onClick={onResumePlan}>Keep the plan</Button>
                ) : onChangePlan ? (
                  <Button variant={pastDue && onPay ? "outline" : "default"} onClick={onChangePlan}>
                    Change plan
                  </Button>
                ) : null}
                {!plan.cancelled && onCancelPlan ? (
                  <Button variant="ghost" onClick={onCancelPlan}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            </section>
            {usage.length ? (
              <BillingSection
                title="Usage this period"
                action={
                  period ? (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {f.date(period.start)} to {f.date(period.end)}
                    </p>
                  ) : null
                }
              >
                <BillingUsage items={usage} elapsed={elapsed} format={f.number} />
              </BillingSection>
            ) : null}
          </div>
          {upcoming ? (
            <BillingReceipt upcoming={upcoming} money={f.money} date={(d) => f.date(d)} cancelled={plan.cancelled} />
          ) : null}
        </div>
        <div className="mt-10 grid grid-cols-1 gap-10">
          <BillingSection title="Paid with">
            <BillingPayment method={paymentMethod} email={email} onUpdate={onUpdatePayment} />
          </BillingSection>
          <BillingSection title="Invoices">
            <BillingInvoices
              invoices={invoices}
              money={f.money}
              date={(d) => f.date(d, true)}
              visible={visibleInvoices}
              onDownload={onDownloadInvoice}
            />
          </BillingSection>
        </div>
      </>
    );
  return (
    <div data-slot="billing" className={cn("@container/billing w-full text-foreground", className)} {...props}>
      <div
        aria-busy={loading || undefined}
        className="mx-auto w-full max-w-5xl px-4 py-6 @3xl/billing:px-8 @3xl/billing:py-10"
      >
        <h1 className="type-display mb-8 border-b border-line pb-4 text-lg font-heading">{title}</h1>
        {body}
      </div>
    </div>
  );
}
