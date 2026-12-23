"use client";
/**
 * Pricing — a finished pricing page: a monthly / yearly switch (with the
 * yearly saving), a grid of plans with one highlighted, the price per seat,
 * the call to action and the feature list, in one frame; then a comparison
 * table, folded until asked for, and an FAQ in an accordion. The plans, the comparison and the FAQ are
 * fixtures at the top; pass yours as props.
 *
 *   <Pricing plans={PLANS} comparison={ROWS} faq={FAQ} currentPlan="free"
 *     onSelectPlan={(id, billing) => checkout(id, billing)} />
 */
import * as React from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/base/ui/accordion";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { Check, ChevronDown, Minus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

// ── Data ────────────────────────────────────────────────────────────────────

export type Billing = "monthly" | "yearly";

export interface PricingPlan {
  id: string;
  name: string;
  description: string;
  /** Per seat per month, billed monthly; `null` for "talk to us". */
  monthly: number | null;
  /** Per seat per month, billed yearly. */
  yearly: number | null;
  cta: string;
  /** The line above the features: "Everything in Team, plus:". */
  includes?: string;
  features: string[];
  highlighted?: boolean;
  badge?: string;
}

export interface PricingComparisonRow {
  group: string;
  label: string;
  /** Per plan id: `true` (included), `false` (not), or a value ("10 GB"). */
  values: Record<string, boolean | string>;
}

export interface PricingFaq {
  question: string;
  answer: string;
}

const PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Free",
    description: "For a small team trying things out.",
    monthly: 0,
    yearly: 0,
    cta: "Start for free",
    features: ["Up to 3 members", "100 pages", "7 days of page history", "Community support"],
  },
  {
    id: "team",
    name: "Team",
    description: "For teams that write things down.",
    monthly: 12,
    yearly: 10,
    cta: "Start a 14-day trial",
    includes: "Everything in Free, plus:",
    features: ["Unlimited members and pages", "90 days of page history", "Guests and public pages", "Integrations"],
    highlighted: true,
    badge: "Most popular",
  },
  {
    id: "business",
    name: "Business",
    description: "For companies with many teams.",
    monthly: 20,
    yearly: 16,
    cta: "Start a 14-day trial",
    includes: "Everything in Team, plus:",
    features: ["SAML single sign-on", "Unlimited page history", "Private teamspaces", "Priority support"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "For security reviews and scale.",
    monthly: null,
    yearly: null,
    cta: "Talk to sales",
    includes: "Everything in Business, plus:",
    features: ["SCIM provisioning", "Audit log and retention", "EU or US data residency", "A dedicated manager"],
  },
];

const COMPARISON: PricingComparisonRow[] = [
  {
    group: "Workspace",
    label: "Members",
    values: { free: "3", team: "Unlimited", business: "Unlimited", enterprise: "Unlimited" },
  },
  {
    group: "Workspace",
    label: "Pages",
    values: { free: "100", team: "Unlimited", business: "Unlimited", enterprise: "Unlimited" },
  },
  {
    group: "Workspace",
    label: "File uploads",
    values: { free: "5 MB", team: "1 GB", business: "5 GB", enterprise: "Custom" },
  },
  {
    group: "Workspace",
    label: "Page history",
    values: { free: "7 days", team: "90 days", business: "Unlimited", enterprise: "Unlimited" },
  },
  { group: "Collaboration", label: "Guests", values: { free: false, team: true, business: true, enterprise: true } },
  {
    group: "Collaboration",
    label: "Public pages",
    values: { free: false, team: true, business: true, enterprise: true },
  },
  {
    group: "Collaboration",
    label: "Private teamspaces",
    values: { free: false, team: false, business: true, enterprise: true },
  },
  {
    group: "Security",
    label: "SAML single sign-on",
    values: { free: false, team: false, business: true, enterprise: true },
  },
  {
    group: "Security",
    label: "SCIM provisioning",
    values: { free: false, team: false, business: false, enterprise: true },
  },
  {
    group: "Security",
    label: "Audit log",
    values: { free: false, team: false, business: "90 days", enterprise: "Unlimited" },
  },
  {
    group: "Support",
    label: "Support",
    values: { free: "Community", team: "Email", business: "Priority", enterprise: "Dedicated" },
  },
];

const FAQ: PricingFaq[] = [
  {
    question: "How does the trial work?",
    answer:
      "You get every Team or Business feature for 14 days, no card needed. At the end, choose a plan or stay on Free; nothing is deleted.",
  },
  {
    question: "What counts as a seat?",
    answer:
      "Every member of the workspace. Guests (up to 100 on Team, 250 on Business) are free and only see the pages shared with them.",
  },
  {
    question: "Can I switch plans later?",
    answer:
      "Yes, at any time from Settings → Billing. Upgrades apply now and are prorated; downgrades apply at the end of the current period.",
  },
  {
    question: "Do you offer discounts for non-profits and schools?",
    answer:
      "Non-profits and accredited schools get 50% off Team and Business. Write to us from your organisation’s email.",
  },
  {
    question: "Which payment methods do you accept?",
    answer:
      "Cards (Visa, Mastercard, American Express) and SEPA direct debit. Yearly plans can also be paid by bank transfer.",
  },
];

// ── Presentation ────────────────────────────────────────────────────────────

export interface PricingProps {
  plans?: PricingPlan[];
  comparison?: PricingComparisonRow[];
  faq?: PricingFaq[];
  /** Shows the comparison from the start. */
  defaultComparisonOpen?: boolean;
  billing?: Billing;
  defaultBilling?: Billing;
  onBillingChange?: (billing: Billing) => void;
  /** The plan the viewer is on: its button reads "Current plan". */
  currentPlan?: string;
  onSelectPlan?: (planId: string, billing: Billing) => void;
  /** e.g. "€", put before the amount. */
  currency?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function Pricing({
  plans = PLANS,
  comparison = COMPARISON,
  faq = FAQ,
  defaultComparisonOpen = false,
  billing: billingProp,
  defaultBilling = "yearly",
  onBillingChange,
  currentPlan,
  onSelectPlan,
  currency = "€",
  title = "Pay for the people who write",
  description = "Reading is free on every plan. Start with three writers and no card.",
  effect = "inherit",
  className,
}: PricingProps) {
  const [innerBilling, setInnerBilling] = React.useState(defaultBilling);
  const billing = billingProp ?? innerBilling;
  const setBilling = (next: Billing) => {
    if (billingProp === undefined) setInnerBilling(next);
    onBillingChange?.(next);
  };
  const saving = React.useMemo(() => {
    const ratios = plans
      .filter((p) => p.monthly && p.yearly != null)
      .map((p) => 1 - (p.yearly ?? 0) / (p.monthly ?? 1));
    return ratios.length ? Math.round(Math.max(...ratios) * 100) : 0;
  }, [plans]);
  const groups = [...new Set(comparison.map((r) => r.group))];

  return (
    <div
      data-slot="pricing"
      {...effectProps(effect)}
      className={cn("@container/pricing w-full text-foreground", effectClass(effect), className)}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 @3xl/pricing:gap-16 @3xl/pricing:px-8 @3xl/pricing:py-20">
        <header
          data-slot="pricing-header"
          className="grid gap-6 @3xl/pricing:grid-cols-[minmax(0,1fr)_auto] @3xl/pricing:items-end @3xl/pricing:gap-12"
        >
          <div className="grid gap-4">
            <h1 className="type-display max-w-[16ch] text-[clamp(2.25rem,6cqi,4.5rem)] leading-[1.02] font-heading text-balance">
              {title}
            </h1>
            <p className="max-w-[46ch] text-pretty text-muted-foreground @3xl/pricing:text-lg">{description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 @3xl/pricing:flex-col @3xl/pricing:items-end @3xl/pricing:gap-2">
            <SegmentedControl
              label="Billing period"
              size="md"
              value={billing}
              onValueChange={setBilling}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ]}
            />
            {saving ? (
              <span className="text-sm text-muted-foreground tabular-nums">Save up to {saving}% yearly</span>
            ) : null}
          </div>
        </header>

        <section
          data-slot="pricing-plans"
          aria-label="Plans"
          className="grid rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card @2xl/pricing:grid-cols-2 @5xl/pricing:my-5 @5xl/pricing:grid-cols-4"
        >
          {plans.map((plan) => {
            const price = billing === "yearly" ? plan.yearly : plan.monthly;
            const current = plan.id === currentPlan;
            return (
              <article
                key={plan.id}
                aria-label={plan.name}
                data-slot="pricing-plan"
                data-highlighted={plan.highlighted || undefined}
                className={cn(
                  "relative row-span-4 grid grid-rows-subgrid gap-y-6 border-line p-6",
                  plan.highlighted
                    ? // One plan stands out of the frame: a level up, taller than its neighbours.
                      "z-1 -m-px rounded-(--card-radius) border bg-surface-overlay shadow-overlay surface-overlay @5xl/pricing:-my-5 @5xl/pricing:py-11"
                    : // A rule between two plans, none against the one that stands out.
                      "not-first:border-t @2xl/pricing:even:border-s @2xl/pricing:[&:nth-child(2)]:border-t-0 @5xl/pricing:border-s-0 @5xl/pricing:border-t-0 @5xl/pricing:[:not([data-highlighted])+&]:border-s",
                )}
              >
                <div className="space-y-1.5">
                  <h2 className="flex items-center gap-2 type-display text-lg font-heading">
                    {plan.name}
                    {plan.badge ? (
                      <Badge variant="soft" size="sm" className="font-sans">
                        {plan.badge}
                      </Badge>
                    ) : null}
                  </h2>
                  <p className="text-sm text-pretty text-muted-foreground">{plan.description}</p>
                </div>
                <div className="space-y-2">
                  <p className="flex items-baseline gap-1.5">
                    <span className="type-display text-5xl leading-none font-heading tabular-nums">
                      {price === null ? "Custom" : <NumberRoll value={price} prefix={currency} />}
                    </span>
                    {price ? <span className="text-sm text-muted-foreground">a seat, a month</span> : null}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {price === null
                      ? "Invoiced yearly"
                      : price === 0
                        ? "Free forever"
                        : billing === "yearly"
                          ? `${currency}${price * 12} a seat, billed yearly`
                          : "Billed monthly"}
                  </p>
                </div>
                <Button
                  size="lg"
                  className="w-full"
                  variant={plan.highlighted ? "default" : "outline"}
                  disabled={current}
                  onClick={() => onSelectPlan?.(plan.id, billing)}
                >
                  {current ? "Your plan" : plan.cta}
                </Button>
                <div className="space-y-3 text-sm">
                  {plan.includes ? <p className="text-muted-foreground">{plan.includes}</p> : null}
                  <ul className="space-y-2">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>

        {comparison.length ? (
          <Collapsible
            data-slot="pricing-comparison"
            defaultOpen={defaultComparisonOpen}
            className="-mt-6 @3xl/pricing:-mt-10"
          >
            <div className="flex justify-center">
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" className="group/compare">
                  Compare every feature
                  <ChevronDown
                    aria-hidden
                    className="transition-transform duration-fast ease-standard group-data-[state=open]/compare:rotate-180 motion-reduced:transition-none"
                  />
                </Button>
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              <div className="pt-6">
                <Table aria-label="Every feature by plan" className="min-w-[40rem]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="sticky start-0 z-10 w-1/3 bg-background @3xl/pricing:bg-transparent">
                        <span className="sr-only">Feature</span>
                      </TableHead>
                      {plans.map((p) => (
                        <TableHead key={p.id} className={cn("text-center", p.highlighted && "text-primary")}>
                          {p.name}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groups.map((group) => (
                      <React.Fragment key={group}>
                        <TableRow className="hover:bg-transparent">
                          <TableCell
                            colSpan={plans.length + 1}
                            className="pt-6 text-xs font-medium text-muted-foreground"
                          >
                            {group}
                          </TableCell>
                        </TableRow>
                        {comparison
                          .filter((r) => r.group === group)
                          .map((row) => (
                            <TableRow key={row.label}>
                              <TableCell className="sticky start-0 z-10 bg-background font-medium @3xl/pricing:bg-transparent">
                                {row.label}
                              </TableCell>
                              {plans.map((p) => {
                                const v = row.values[p.id];
                                return (
                                  <TableCell key={p.id} className="text-center">
                                    {v === true ? (
                                      <Check aria-label="Included" className="mx-auto size-4 text-primary" />
                                    ) : v === false || v === undefined ? (
                                      <Minus
                                        aria-label="Not included"
                                        className="mx-auto size-4 text-subtle-foreground"
                                      />
                                    ) : (
                                      <span className="text-sm">{v}</span>
                                    )}
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ))}
                      </React.Fragment>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CollapsibleContent>
          </Collapsible>
        ) : null}

        {faq.length ? (
          <section
            data-slot="pricing-faq"
            aria-labelledby="pricing-faq"
            className="grid w-full gap-8 @3xl/pricing:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <div className="flex flex-col gap-2">
              <h2 id="pricing-faq" className="type-display text-3xl leading-tight font-heading">
                Questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Something else?{" "}
                <a href="#contact" className="font-medium text-foreground underline underline-offset-4">
                  Write to us
                </a>
                .
              </p>
            </div>
            <Accordion type="single" collapsible>
              {faq.map((item, i) => (
                <AccordionItem key={item.question} value={`faq-${i}`}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ) : null}
      </div>
    </div>
  );
}
