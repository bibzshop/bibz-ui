import * as React from "react";
import { Billing, type BillingInvoice, type BillingPlan, type BillingUsageItem } from "@/registry/blocks/ui/billing";

export const layout = "fullscreen";

const NOW = new Date(2026, 11, 22);
const PERIOD = { start: new Date(2026, 11, 1), end: new Date(2027, 0, 1) };
const PLAN: BillingPlan = {
  name: "Team",
  price: 168,
  interval: "month",
  renewsAt: PERIOD.end,
  seats: { used: 14, total: 14 },
};
const USAGE: BillingUsageItem[] = [
  { id: "runs", label: "Agent runs", value: 1_840, limit: 2_000, unit: "runs" },
  { id: "storage", label: "Storage", value: 62.4, limit: 100, unit: "GB" },
  { id: "guests", label: "Guests", value: 23, limit: 100 },
];
const UPCOMING = {
  date: PERIOD.end,
  lines: [
    { label: "Team plan", detail: "14 seats at $12", amount: 168 },
    { label: "Extra runs", detail: "Estimate: 700 at $0.02", amount: 14 },
  ],
  tax: { label: "VAT 20%", amount: 36.4 },
};
const FIRST = {
  ...UPCOMING,
  lines: UPCOMING.lines.slice(0, 1),
  tax: { label: "VAT 20%", amount: 33.6 },
};
const CARD = { brand: "Visa", last4: "4242", expires: "08/28" };
const INVOICES: BillingInvoice[] = Array.from({ length: 9 }, (_, i) => ({
  id: `inv-${i}`,
  number: `FN-2026-${String(12 - i).padStart(4, "0")}`,
  date: new Date(2026, 11 - i, 1),
  amount: i < 3 ? 201.6 : i < 6 ? 172.8 : 144,
  status: i === 4 ? "refunded" : "paid",
}));

const common = {
  usage: USAGE,
  period: PERIOD,
  now: NOW,
  upcoming: UPCOMING,
  paymentMethod: CARD,
  email: "accounts@halden.io",
  invoices: INVOICES,
  locale: "en-US",
  onChangePlan: () => {},
  onUpdatePayment: () => {},
  onDownloadInvoice: () => {},
};

function LiveBilling() {
  const [cancelled, setCancelled] = React.useState(false);
  return (
    <Billing
      {...common}
      plan={{ ...PLAN, cancelled }}
      onCancelPlan={() => setCancelled(true)}
      onResumePlan={() => setCancelled(false)}
    />
  );
}

export default function BillingDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <LiveBilling />
    </div>
  );
}

export const variants = {
  "Payment failed": () => (
    <Billing
      {...common}
      plan={PLAN}
      usage={[]}
      paymentMethod={{ ...CARD, problem: "Refused by the bank on December 1" }}
      pastDue={{ amount: 201.6, until: new Date(2027, 0, 8) }}
      invoices={[{ ...(INVOICES[0] as BillingInvoice), status: "failed" }, ...INVOICES.slice(1, 3)]}
      onPay={() => {}}
    />
  ),
  "First month": () => (
    <Billing {...common} plan={PLAN} usage={[]} upcoming={FIRST} paymentMethod={null} invoices={[]} />
  ),
  Loading: () => <Billing loading />,
  Error: () => <Billing error="The payment provider did not answer." onRetry={() => {}} />,
};

export const props = [
  {
    name: "plan",
    type: "{ name, price, interval, renewsAt, seats?, cancelled? }",
    description: "Said in one sentence.",
  },
  {
    name: "usage / period / now",
    type: "{ id, label, value, limit, unit? }[] / { start, end } / Date",
    description: "The mark on each bar is today: a bar past it goes faster than the calendar.",
  },
  { name: "upcoming", type: "{ date, lines, tax? } | null", description: "The next invoice; its total is computed." },
  { name: "paymentMethod / email", type: "{ brand, last4, expires, problem? } | null / string" },
  { name: "invoices / visibleInvoices", type: "BillingInvoice[] / number", default: "[] / 5" },
  { name: "pastDue", type: "{ amount, until } | null", description: "A failed charge: the page opens on it." },
  {
    name: "currency / locale",
    type: "string",
    default: '"USD" / the browser’s',
    description: "Amounts are plain numbers.",
  },
  {
    name: "onChangePlan / onCancelPlan / onResumePlan / onUpdatePayment / onPay / onDownloadInvoice",
    type: "function",
    description: "Each action shows only when it has its callback.",
  },
  { name: "loading / error / onRetry", type: "boolean / ReactNode / () => void" },
];
