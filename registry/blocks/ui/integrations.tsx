"use client";

/**
 * Integrations — what the workspace is connected to, then what it could be. What works is one
 * list, a row each with its state; what is left to connect is quieter, two by two. A row opens its
 * settings in a sheet: address, signing secret, sync, a test.
 *
 * Props: `items` / `defaultItems` / `onItemsChange` (`IntegrationItem[]`), `onTestConnection`,
 * `defaultSelectedId`, `loading`, `title`, `description`.
 */
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { ConfirmDialog } from "@/registry/base/ui/confirm-dialog";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { Field, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { SearchInput } from "@/registry/base/ui/search-input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/registry/base/ui/sheet";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { Spinner } from "@/registry/base/ui/spinner";
import { Switch } from "@/registry/base/ui/switch";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import {
  Bot,
  CircleAlert,
  CircleCheck,
  Cpu,
  Database,
  GitBranch,
  Layers,
  MessageSquare,
  SearchX,
  Shield,
  Terminal,
  Webhook,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DitherVeil, DitherVeilContent, DitherVeilCopy, DitherVeilTrigger } from "@/registry/fx/ui/dither-veil";

export type IntegrationCategory = "Data" | "Messaging" | "Auth" | "CI/CD" | "AI";
export type IntegrationStatus = "connected" | "disconnected" | "degraded";
export type IntegrationIconKey =
  "database" | "message" | "shield" | "git" | "bot" | "webhook" | "terminal" | "layers" | "cpu";

export interface IntegrationItem {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  scopes: string[];
  connected: boolean;
  status: IntegrationStatus;
  endpoint: string;
  webhookSecret: string;
  autoSync: boolean;
  lastSyncAt?: string;
  iconKey: IntegrationIconKey;
}

export interface IntegrationsProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Controlled integrations catalog. */
  items?: IntegrationItem[];
  /** Uncontrolled initial catalog. */
  defaultItems?: IntegrationItem[];
  /** Called whenever a connection or configuration changes. */
  onItemsChange?: (items: IntegrationItem[]) => void;
  /** Runs behind “Test connection”; without it there is no such button. */
  onTestConnection?: (item: IntegrationItem) => Promise<{ ok: boolean; detail: string }>;
  /** The integration whose settings are open at first. */
  defaultSelectedId?: string | null;
  title?: string;
  /** Placeholders instead of the catalogue. */
  loading?: boolean;
  description?: string;
}

export const INTEGRATION_CATEGORIES: readonly IntegrationCategory[] = ["Data", "Messaging", "Auth", "CI/CD", "AI"];

export const DEFAULT_INTEGRATIONS: IntegrationItem[] = [
  {
    id: "postgres-cdc",
    name: "Postgres",
    category: "Data",
    description: "Copies every change of the database into your tables.",
    scopes: ["replication:read", "schema:inspect"],
    connected: true,
    status: "connected",
    endpoint: "https://cdc.internal.halden.io/v1/stream",
    webhookSecret: "whsec_pg_91c4e08a3b7f2d6e5a1084c9b2e7f4a1",
    autoSync: true,
    lastSyncAt: "1m ago",
    iconKey: "database",
  },
  {
    id: "slack-ops",
    name: "Slack",
    category: "Messaging",
    description: "Incidents, approvals and releases, in the right channel.",
    scopes: ["chat:write", "channels:read"],
    connected: true,
    status: "connected",
    endpoint: "https://hooks.slack.example/services/T09/B84/ops",
    webhookSecret: "whsec_sl_4f8a2c19e0b73d56a2c4f8e1093b7d2a",
    autoSync: true,
    lastSyncAt: "4m ago",
    iconKey: "message",
  },
  {
    id: "oidc-sso",
    name: "Single sign-on",
    category: "Auth",
    description: "One sign-in for everyone, with groups kept in sync.",
    scopes: ["directory:read", "sso:enforce", "scim:write"],
    connected: true,
    status: "connected",
    endpoint: "https://idp.halden.example/.well-known/openid-configuration",
    webhookSecret: "whsec_id_7a3c9e12b4f80d61e5a2c9b048f7d3e6",
    autoSync: true,
    lastSyncAt: "12m ago",
    iconKey: "shield",
  },
  {
    id: "github-actions",
    name: "GitHub Actions",
    category: "CI/CD",
    description: "Checks and previews on every pull request.",
    scopes: ["checks:write", "deployments:write", "repo:status"],
    connected: true,
    status: "degraded",
    endpoint: "https://api.github.example/app/installations/49102",
    webhookSecret: "whsec_gh_2e6d9a04c8f1b375d2e8a4c6f109b5d7",
    autoSync: false,
    lastSyncAt: "38m ago",
    iconKey: "git",
  },
  {
    id: "model-gateway",
    name: "Model gateway",
    category: "AI",
    description: "One address for every model, with a budget.",
    scopes: ["inference:run", "usage:read"],
    connected: false,
    status: "disconnected",
    endpoint: "https://gateway.ai.halden.io/v1/responses",
    webhookSecret: "whsec_ai_8b1f4d62e9a0c357b4d8f2e6a1c903b5",
    autoSync: false,
    iconKey: "bot",
  },
  {
    id: "snowflake-sink",
    name: "Warehouse",
    category: "Data",
    description: "Sends usage and billing to the warehouse every hour.",
    scopes: ["warehouse:write", "tables:create"],
    connected: false,
    status: "disconnected",
    endpoint: "https://ingest.warehouse.example/v2/batches",
    webhookSecret: "whsec_wh_5c9e1b37a4d2f806c1e5b9a3d7f204c8",
    autoSync: false,
    iconKey: "layers",
  },
  {
    id: "webhook-relay",
    name: "Event relay",
    category: "Messaging",
    description: "Signed webhooks that retry until they arrive.",
    scopes: ["events:subscribe", "webhooks:sign"],
    connected: false,
    status: "disconnected",
    endpoint: "https://relay.partner.example/hooks/v1",
    webhookSecret: "whsec_ev_3d7a0c58f2e4b916d3a7c5e8f024b6d9",
    autoSync: true,
    iconKey: "webhook",
  },
  {
    id: "gpu-runners",
    name: "Build runners",
    category: "CI/CD",
    description: "Fast machines for your builds, gone when they end.",
    scopes: ["runners:scale", "cache:read"],
    connected: false,
    status: "disconnected",
    endpoint: "https://runners.halden.io/api/v1/dispatch",
    webhookSecret: "whsec_rn_6f2b8d41c9e0a735f6b2d8c4e1a907f3",
    autoSync: true,
    iconKey: "cpu",
  },
  {
    id: "audit-stream",
    name: "Audit log",
    category: "Data",
    description: "Who did what, sent to your security tool.",
    scopes: ["audit:read", "export:write"],
    connected: true,
    status: "connected",
    endpoint: "https://siem.halden.io/ingest/audit",
    webhookSecret: "whsec_au_4c8e1a07d3f9b256e0a4c8d2f7b1e593",
    autoSync: true,
    lastSyncAt: "2m ago",
    iconKey: "database",
  },
];

const ICONS: Record<IntegrationIconKey, React.ComponentType<{ className?: string }>> = {
  database: Database,
  message: MessageSquare,
  shield: Shield,
  git: GitBranch,
  bot: Bot,
  webhook: Webhook,
  terminal: Terminal,
  layers: Layers,
  cpu: Cpu,
};

function IntegrationMark({ item, className }: { item: IntegrationItem; className?: string }) {
  const Icon = ICONS[item.iconKey];
  return (
    <span
      data-slot="integration-mark"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-(--field-radius) border border-line bg-surface-raised surface-raised",
        item.connected ? "text-foreground" : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

function StatusLine({ item }: { item: IntegrationItem }) {
  if (!item.connected) return null;
  const degraded = item.status === "degraded";
  return (
    <span className={cn("flex items-center gap-1.5 text-xs", degraded ? "text-warning" : "text-muted-foreground")}>
      <span aria-hidden className={cn("size-1.5 rounded-pill", degraded ? "bg-warning" : "bg-success")} />
      {degraded ? "Slow to answer" : "Working"}
      {item.lastSyncAt ? (
        <span className="text-muted-foreground">
          <span aria-hidden>· </span>synced {item.lastSyncAt}
        </span>
      ) : null}
    </span>
  );
}

export function Integrations({
  items: itemsProp,
  defaultItems = DEFAULT_INTEGRATIONS,
  onItemsChange,
  onTestConnection,
  defaultSelectedId = null,
  title = "Integrations",
  description = "Connect the tools your team already uses.",
  loading = false,
  effect = "inherit",
  className,
  ...props
}: IntegrationsProps) {
  const [uncontrolled, setUncontrolled] = React.useState<IntegrationItem[]>(defaultItems);
  const items = itemsProp ?? uncontrolled;
  const patch = (id: string, change: Partial<IntegrationItem>) => {
    const next = items.map((item) => (item.id === id ? { ...item, ...change } : item));
    if (itemsProp === undefined) setUncontrolled(next);
    onItemsChange?.(next);
  };
  const [category, setCategory] = React.useState<IntegrationCategory | "All">("All");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(defaultSelectedId);
  const selected = items.find((item) => item.id === selectedId);

  const needle = query.trim().toLowerCase();
  const shown = items.filter(
    (item) =>
      (category === "All" || item.category === category) &&
      (!needle || item.name.toLowerCase().includes(needle) || item.description.toLowerCase().includes(needle)),
  );
  // What needs a look comes first.
  const connected = shown
    .filter((item) => item.connected)
    .sort((a, b) => Number(b.status === "degraded") - Number(a.status === "degraded"));
  const available = shown.filter((item) => !item.connected);

  const row = (item: IntegrationItem) => (
    <li
      key={item.id}
      data-slot="integrations-tile"
      className="relative flex min-w-0 items-center gap-3.5 p-4 transition-colors duration-fast hover:bg-accent/40"
    >
      <IntegrationMark item={item} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <h4 className="text-sm font-medium">
          <button
            type="button"
            className="cursor-pointer text-start outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
            onClick={() => setSelectedId(item.id)}
          >
            {item.name}
          </button>
        </h4>
        <p className="line-clamp-2 text-sm text-pretty text-muted-foreground">{item.description}</p>
        {item.connected ? (
          <div className="pt-1 @3xl/integrations:hidden">
            <StatusLine item={item} />
          </div>
        ) : null}
      </div>
      {item.connected ? (
        <div className="shrink-0 @max-3xl/integrations:hidden">
          <StatusLine item={item} />
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="relative z-10"
          aria-label={`Connect ${item.name}`}
          onClick={() => {
            patch(item.id, { connected: true, status: "connected", lastSyncAt: "just now" });
            setSelectedId(item.id);
          }}
        >
          Connect
        </Button>
      )}
    </li>
  );

  return (
    <section
      data-slot="integrations"
      aria-label={title}
      {...effectProps(effect)}
      className={cn("@container/integrations mx-auto w-full max-w-5xl space-y-6", effectClass(effect), className)}
      {...props}
    >
      <header className="flex flex-col gap-4 @xl/integrations:flex-row @xl/integrations:items-end @xl/integrations:justify-between">
        <div className="space-y-1">
          <h2 className="type-display text-3xl leading-tight font-heading">{title}</h2>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        <SearchInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search"
          aria-label="Search integrations"
          className="@xl/integrations:w-60"
        />
      </header>
      <div role="group" aria-label="Kind" className="flex flex-wrap gap-1.5">
        {(["All", ...INTEGRATION_CATEGORIES] as const).map((name) => (
          <ToggleChip key={name} size="md" pressed={category === name} onClick={() => setCategory(name)}>
            {name}
          </ToggleChip>
        ))}
      </div>

      {loading ? (
        <Card role="status" padding="none" className="divide-y divide-line overflow-hidden">
          <span className="sr-only">Loading</span>
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex items-center gap-3.5 p-4">
              <Skeleton className="size-10" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </Card>
      ) : shown.length === 0 ? (
        <Empty variant="dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX />
            </EmptyMedia>
            <EmptyTitle>No integration matches</EmptyTitle>
            <EmptyDescription>Anything with a webhook can still be connected through the event relay.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Show all
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          {connected.length > 0 ? (
            <section aria-label="Connected" className="space-y-3">
              <h3 className="type-display text-lg font-heading">Connected</h3>
              <Card padding="none" className="overflow-hidden">
                <ul className="divide-y divide-line">{connected.map(row)}</ul>
              </Card>
            </section>
          ) : null}
          {available.length > 0 ? (
            <section aria-label="Available" className="space-y-1 pt-4">
              <h3 className="type-display text-lg font-heading">Available</h3>
              <ul className="-mx-4 grid @3xl/integrations:grid-cols-2">{available.map(row)}</ul>
            </section>
          ) : null}
        </>
      )}

      <Sheet open={selected !== undefined} onOpenChange={(open) => (open ? undefined : setSelectedId(null))}>
        {selected ? (
          <IntegrationSettings
            key={selected.id}
            item={selected}
            onChange={(change) => patch(selected.id, change)}
            onClose={() => setSelectedId(null)}
            {...(onTestConnection ? { onTest: onTestConnection } : {})}
          />
        ) : null}
      </Sheet>
    </section>
  );
}

function IntegrationSettings({
  item,
  onChange,
  onClose,
  onTest,
}: {
  item: IntegrationItem;
  onChange: (change: Partial<IntegrationItem>) => void;
  onClose: () => void;
  onTest?: (item: IntegrationItem) => Promise<{ ok: boolean; detail: string }>;
}) {
  const id = React.useId();
  const [endpoint, setEndpoint] = React.useState(item.endpoint);
  const [autoSync, setAutoSync] = React.useState(item.autoSync);
  const [test, setTest] = React.useState<{ ok: boolean; detail: string } | "running">();
  const [leaving, setLeaving] = React.useState(false);
  const changed = endpoint.trim() !== item.endpoint || autoSync !== item.autoSync;
  const valid = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(endpoint.trim());

  const run = async () => {
    if (!onTest) return;
    if (!valid) {
      setTest({ ok: false, detail: "This is not a web address." });
      return;
    }
    setTest("running");
    try {
      setTest(await onTest({ ...item, endpoint: endpoint.trim(), autoSync }));
    } catch {
      setTest({ ok: false, detail: "No answer. Check the address, then try again." });
    }
  };

  return (
    <SheetContent className="w-full sm:max-w-md">
      <SheetHeader className="flex-row items-center gap-3">
        <IntegrationMark item={item} />
        <div className="min-w-0 flex-1 space-y-0.5 pe-8">
          <SheetTitle>{item.name}</SheetTitle>
          <SheetDescription>{item.connected ? <StatusLine item={item} /> : "Not connected"}</SheetDescription>
        </div>
      </SheetHeader>
      <SheetBody>
        <form
          id={`${id}-form`}
          className="space-y-6 py-2"
          onSubmit={(event) => {
            event.preventDefault();
            onChange({ endpoint: endpoint.trim(), autoSync });
            onClose();
          }}
        >
          <p className="text-sm text-pretty text-muted-foreground">{item.description}</p>
          <Field>
            <FieldLabel htmlFor={`${id}-endpoint`}>Address</FieldLabel>
            <Input
              id={`${id}-endpoint`}
              type="url"
              value={endpoint}
              aria-invalid={!valid || undefined}
              onChange={(event) => {
                setEndpoint(event.target.value);
                setTest(undefined);
              }}
            />
          </Field>
          {onTest ? (
            <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={test === "running"}
                onClick={() => void run()}
              >
                {test === "running" ? <Spinner /> : null}
                Test connection
              </Button>
              <span role="status" className="text-sm">
                {test && test !== "running" ? (
                  <span className={cn("flex items-center gap-1.5", test.ok ? "text-success" : "text-destructive")}>
                    {test.ok ? <CircleCheck className="size-4" /> : <CircleAlert className="size-4" />}
                    {test.detail}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}
          <label htmlFor={`${id}-sync`} className="flex cursor-pointer items-center justify-between gap-4 text-sm">
            <span className="grid gap-0.5">
              <span className="font-medium">Keep in sync</span>
              <span className="text-muted-foreground">Otherwise it runs only when you ask.</span>
            </span>
            <Switch id={`${id}-sync`} checked={autoSync} onCheckedChange={setAutoSync} />
          </label>
          <div className="grid gap-2">
            <span className="text-sm font-medium">Signing secret</span>
            <DitherVeil
              value={item.webhookSecret}
              className="max-w-full rounded-(--field-radius) bg-surface-sunken p-1"
            >
              <DitherVeilContent className="min-w-0 flex-1 px-2 py-1 font-mono text-xs break-all">
                {item.webhookSecret}
              </DitherVeilContent>
              <DitherVeilTrigger className="size-7" />
              <DitherVeilCopy className="size-7" />
            </DitherVeil>
          </div>
          <div className="grid gap-2">
            <span className="text-sm font-medium">It can</span>
            <div className="flex flex-wrap gap-1.5">
              {item.scopes.map((scope) => (
                <Badge key={scope} variant="secondary">
                  {scope}
                </Badge>
              ))}
            </div>
          </div>
        </form>
      </SheetBody>
      <SheetFooter className="flex-row justify-between">
        {item.connected ? (
          <Button type="button" variant="ghost" onClick={() => setLeaving(true)}>
            Disconnect
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange({ connected: true, status: "connected", lastSyncAt: "just now" })}
          >
            Connect
          </Button>
        )}
        <Button type="submit" form={`${id}-form`} disabled={!changed || !valid}>
          Save
        </Button>
      </SheetFooter>
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        tone="danger"
        title={`Disconnect ${item.name}?`}
        description="It stops at once. Its settings are kept for the next time."
        confirmLabel="Disconnect"
        onConfirm={() => {
          onChange({ connected: false, status: "disconnected" });
          onClose();
        }}
      />
    </SheetContent>
  );
}
