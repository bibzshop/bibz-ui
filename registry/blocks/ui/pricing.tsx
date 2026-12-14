"use client";
/**
 * Pricing — a finished pricing page: a monthly / yearly switch (with the
 * yearly saving), a grid of plans with one highlighted, the price per seat,
 * the call to action and the feature list; then a comparison table grouped by
 * area and an FAQ in an accordion. The plans, the comparison and the FAQ are
 * fixtures at the top; pass yours as props.
 *
 *   <Pricing plans={PLANS} comparison={ROWS} faq={FAQ} currentPlan="free"
 *     onSelectPlan={(id, billing) => checkout(id, billing)} />
 */
import * as React from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/base/ui/accordion";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { Check, Minus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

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
  billing: billingProp,
  defaultBilling = "yearly",
  onBillingChange,
  currentPlan,
  onSelectPlan,
  currency = "€",
  title = "Simple pricing for teams of every size",
  description = "Start free. Upgrade when your team needs more history, more control or more security.",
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
      className={cn("@container/pricing w-full bg-background text-foreground", effectClass(effect), className)}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 @3xl/pricing:px-8 @3xl/pricing:py-16">
        <header data-slot="pricing-header" className="flex flex-col items-center gap-5 text-center">
          <h1 className="type-display max-w-2xl text-3xl leading-tight font-semibold tracking-tight text-balance @3xl/pricing:text-5xl">
            {title}
          </h1>
          <p className="max-w-xl text-base text-pretty text-muted-foreground">{description}</p>
          <div className="flex items-center gap-3">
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
              <Badge variant={billing === "yearly" ? "default" : "secondary"}>Save up to {saving}%</Badge>
            ) : null}
          </div>
        </header>

        <section
          data-slot="pricing-plans"
          aria-label="Plans"
          className="grid gap-x-4 gap-y-4 @2xl/pricing:grid-cols-2 @5xl/pricing:grid-cols-4"
        >
          {plans.map((plan) => {
            const price = billing === "yearly" ? plan.yearly : plan.monthly;
            const current = plan.id === currentPlan;
            return (
              <Card
                key={plan.id}
                data-slot="pricing-plan"
                data-highlighted={plan.highlighted || undefined}
                className={cn(
                  "relative row-span-4 grid grid-rows-subgrid gap-y-5",
                  plan.highlighted && "border-primary ring-1 ring-primary",
                )}
              >
                <CardHeader className="gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                    {plan.badge ? <Badge>{plan.badge}</Badge> : null}
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-1">
                  {price === null ? (
                    <p className="type-display text-4xl font-semibold tracking-tight">Custom</p>
                  ) : (
                    <p className="flex items-baseline gap-1">
                      <span className="type-display text-4xl font-semibold tracking-tight tabular-nums">
                        {currency}
                        {price}
                      </span>
                      <span className="text-sm text-muted-foreground">/ seat / month</span>
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {price === null
                      ? "Volume pricing, invoiced yearly"
                      : price === 0
                        ? "Free forever"
                        : billing === "yearly"
                          ? `Billed yearly: ${currency}${price * 12} per seat`
                          : "Billed monthly"}
                  </p>
                </CardContent>
                <CardContent>
                  <Button
                    className="w-full"
                    variant={plan.highlighted ? "default" : "outline"}
                    disabled={current}
                    onClick={() => onSelectPlan?.(plan.id, billing)}
                  >
                    {current ? "Current plan" : plan.cta}
                  </Button>
                </CardContent>
                <CardFooter className="flex-col items-start gap-3 border-t border-line pt-5">
                  {plan.includes ? <p className="text-sm font-medium">{plan.includes}</p> : null}
                  <ul className="flex flex-col gap-2 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </CardFooter>
              </Card>
            );
          })}
        </section>

        {comparison.length ? (
          <section data-slot="pricing-comparison" aria-labelledby="pricing-compare" className="flex flex-col gap-6">
            <h2 id="pricing-compare" className="type-display text-center text-2xl font-semibold tracking-tight">
              Compare plans
            </h2>
            <div className="overflow-x-auto rounded-(--card-radius) border border-line">
              <Table className="min-w-[40rem]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky start-0 z-10 w-1/3 bg-background">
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
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableCell colSpan={plans.length + 1} className="text-xs font-semibold text-muted-foreground">
                          {group}
                        </TableCell>
                      </TableRow>
                      {comparison
                        .filter((r) => r.group === group)
                        .map((row) => (
                          <TableRow key={row.label}>
                            <TableCell className="sticky start-0 z-10 bg-background font-medium">{row.label}</TableCell>
                            {plans.map((p) => {
                              const v = row.values[p.id];
                              return (
                                <TableCell key={p.id} className="text-center">
                                  {v === true ? (
                                    <Check aria-label="Included" className="mx-auto size-4 text-primary" />
                                  ) : v === false || v === undefined ? (
                                    <Minus
                                      aria-label="Not included"
                                      className="mx-auto size-4 text-muted-foreground/60"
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
          </section>
        ) : null}

        {faq.length ? (
          <section
            data-slot="pricing-faq"
            aria-labelledby="pricing-faq"
            className="mx-auto grid w-full max-w-5xl gap-8 @3xl/pricing:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <div className="flex flex-col gap-2">
              <h2 id="pricing-faq" className="type-display text-2xl font-semibold tracking-tight">
                Questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Something else?{" "}
                <a href="#contact" className="font-medium text-foreground underline underline-offset-4">
                  Write to us
                </a>
                , a person answers within a day.
              </p>
            </div>
            <Accordion type="single" collapsible defaultValue="faq-0">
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
