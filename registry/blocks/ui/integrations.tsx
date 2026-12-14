"use client";

/**
 * Integrations — third-party integrations catalog and connection hub block.
 *
 * Features: category filter tabs (`All`, `Data`, `Messaging`, `Auth`, `CI/CD`,
 * `AI`), search input, connected counter & live `StatusCapsule` hub pill,
 * responsive cards with vector badge mark, scope tags, connect/disconnect
 * switch, and an interactive configuration panel with API endpoint, masked
 * webhook secret via `DitherVeil`, auto-sync toggle, and live test-connection
 * feedback via `StatusCapsule`.
 *
 * Props: `items`, `defaultItems`, `onItemsChange`, `onTestConnection`,
 * `defaultSelectedId`, `title`, `description`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { StatusCapsule, type StatusCapsuleStatus } from "@/registry/base/ui/status-capsule";
import { Switch } from "@/registry/base/ui/switch";
import {
  Bot,
  Check,
  Cpu,
  Database,
  GitBranch,
  Layers,
  MessageSquare,
  Plug,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Terminal,
  Webhook,
  X,
  Zap,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DitherVeil, DitherVeilContent, DitherVeilCopy, DitherVeilTrigger } from "@/registry/fx/ui/dither-veil";

export type IntegrationCategory = "Data" | "Messaging" | "Auth" | "CI/CD" | "AI";
export type IntegrationStatus = "connected" | "disconnected" | "degraded";
export type IntegrationIconKey =
  | "database"
  | "message"
  | "shield"
  | "git"
  | "bot"
  | "webhook"
  | "terminal"
  | "layers"
  | "cpu";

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
  /** Optional custom async connection probe returning `{ ok, detail }`. */
  onTestConnection?: (item: IntegrationItem) => Promise<{ ok: boolean; detail: string }>;
  /** Optional integration ID opened in the configuration panel on mount. */
  defaultSelectedId?: string | null;
  title?: string;
  description?: string;
}

export const INTEGRATION_CATEGORIES: readonly IntegrationCategory[] = ["Data", "Messaging", "Auth", "CI/CD", "AI"];

export const DEFAULT_INTEGRATIONS: IntegrationItem[] = [
  {
    id: "postgres-cdc",
    name: "Postgres CDC",
    category: "Data",
    description: "Stream logical replication slots into analytics tables with sub-second lag.",
    scopes: ["replication:read", "schema:inspect"],
    connected: true,
    status: "connected",
    endpoint: "https://cdc.internal.bibzshop.dev/v1/stream",
    webhookSecret: "whsec_pg_91c4e08a3b7f2d6e5a1084c9b2e7f4a1",
    autoSync: true,
    lastSyncAt: "1m ago",
    iconKey: "database",
  },
  {
    id: "slack-ops",
    name: "Slack Alerts",
    category: "Messaging",
    description: "Route incident alerts, approval gates, and deployment digests to channels.",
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
    name: "Enterprise OIDC",
    category: "Auth",
    description: "Federate SAML/OIDC sign-in, SCIM group sync, and hardware key policies.",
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
    description: "Sync pull request checks, preview environments, and release artifacts.",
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
    name: "AI Model Gateway",
    category: "AI",
    description: "Unified routing, token budgeting, and semantic caching across LLM providers.",
    scopes: ["inference:run", "usage:read"],
    connected: false,
    status: "disconnected",
    endpoint: "https://gateway.ai.bibzshop.dev/v1/responses",
    webhookSecret: "whsec_ai_8b1f4d62e9a0c357b4d8f2e6a1c903b5",
    autoSync: false,
    iconKey: "bot",
  },
  {
    id: "snowflake-sink",
    name: "Warehouse Sink",
    category: "Data",
    description: "Batch-load immutable audit logs and metered billing snapshots hourly.",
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
    name: "Event Relay",
    category: "Messaging",
    description: "Signed outbound webhooks with automatic retries and dead-letter replay.",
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
    name: "Build Runners",
    category: "CI/CD",
    description: "Ephemeral sandboxed runners with remote layer cache and artifact signing.",
    scopes: ["runners:scale", "cache:read"],
    connected: false,
    status: "disconnected",
    endpoint: "https://runners.bibzshop.dev/api/v1/dispatch",
    webhookSecret: "whsec_rn_6f2b8d41c9e0a735f6b2d8c4e1a907f3",
    autoSync: true,
    iconKey: "cpu",
  },
  {
    id: "audit-stream",
    name: "Audit Log Stream",
    category: "Data",
    description: "Ship tamper-evident audit events to your SIEM with batching and signed payloads.",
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

function IntegrationMark({ iconKey, connected }: { iconKey: IntegrationIconKey; connected: boolean }) {
  const Icon =
    iconKey === "database"
      ? Database
      : iconKey === "message"
        ? MessageSquare
        : iconKey === "shield"
          ? Shield
          : iconKey === "git"
            ? GitBranch
            : iconKey === "bot"
              ? Bot
              : iconKey === "webhook"
                ? Webhook
                : iconKey === "terminal"
                  ? Terminal
                  : iconKey === "layers"
                    ? Layers
                    : Cpu;

  return (
    <span
      data-slot="integration-mark"
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-(--button-radius) border transition-colors",
        connected
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-line bg-surface-sunken surface-sunken text-muted-foreground",
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}

interface ProbeState {
  status: StatusCapsuleStatus;
  label: string;
  detail?: string;
}

const IDLE_PROBE: ProbeState = { status: "idle", label: "Not tested" };

function initialProbeFor(item: IntegrationItem | null): ProbeState {
  if (!item?.connected) return IDLE_PROBE;
  if (item.status === "degraded") return { status: "warning", label: "Degraded", detail: "High latency" };
  return { status: "success", label: "Healthy", detail: item.lastSyncAt ?? "Synced" };
}

export function Integrations({
  items: itemsProp,
  defaultItems = DEFAULT_INTEGRATIONS,
  onItemsChange,
  onTestConnection,
  defaultSelectedId = null,
  title = "Integrations",
  description = "Connect data pipelines, identity providers, messaging channels, and CI runners.",
  effect = "inherit",
  className,
  ...props
}: IntegrationsProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState<IntegrationItem[]>(defaultItems);
  const isControlled = itemsProp !== undefined;
  const items = isControlled ? itemsProp : uncontrolled;

  const updateItems = React.useCallback(
    (updater: (prev: IntegrationItem[]) => IntegrationItem[]) => {
      const next = updater(items);
      if (!isControlled) setUncontrolled(next);
      onItemsChange?.(next);
    },
    [items, isControlled, onItemsChange],
  );

  const [category, setCategory] = React.useState<IntegrationCategory | "All">("All");
  const [connectedOnly, setConnectedOnly] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(defaultSelectedId);

  // Configuration panel draft state
  const selectedItem = React.useMemo(() => items.find((i) => i.id === selectedId) ?? null, [items, selectedId]);
  const [draftEndpoint, setDraftEndpoint] = React.useState(selectedItem?.endpoint ?? "");
  const [draftAutoSync, setDraftAutoSync] = React.useState(selectedItem?.autoSync ?? false);
  const [probe, setProbe] = React.useState<ProbeState>(() => initialProbeFor(selectedItem));
  const [savedFeedback, setSavedFeedback] = React.useState(false);
  const lastSelectedIdRef = React.useRef<string | null>(selectedId);

  const probeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (probeTimerRef.current) clearTimeout(probeTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    if (lastSelectedIdRef.current === selectedId) return;
    lastSelectedIdRef.current = selectedId;
    if (!selectedItem) return;
    setDraftEndpoint(selectedItem.endpoint);
    setDraftAutoSync(selectedItem.autoSync);
    setProbe(initialProbeFor(selectedItem));
    setSavedFeedback(false);
  }, [selectedId, selectedItem]);

  const categoryCounts = React.useMemo(() => {
    const counts: Record<IntegrationCategory | "All", number> = {
      All: items.length,
      Data: 0,
      Messaging: 0,
      Auth: 0,
      "CI/CD": 0,
      AI: 0,
    };
    for (const item of items) counts[item.category] += 1;
    return counts;
  }, [items]);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (connectedOnly && !item.connected) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.scopes.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [items, category, connectedOnly, query]);

  const connectedCount = items.filter((i) => i.connected).length;
  const degradedCount = items.filter((i) => i.connected && i.status === "degraded").length;

  const hubCapsule: { status: StatusCapsuleStatus; label: string; detail: string } =
    connectedCount === 0
      ? { status: "idle", label: "No active links", detail: `0/${items.length}` }
      : degradedCount > 0
        ? {
            status: "warning",
            label: `${degradedCount} degraded`,
            detail: `${connectedCount}/${items.length} connected`,
          }
        : {
            status: "success",
            label: "All healthy",
            detail: `${connectedCount}/${items.length} connected`,
          };

  const handleToggleConnect = (item: IntegrationItem, nextConnected: boolean) => {
    updateItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              connected: nextConnected,
              status: nextConnected ? "connected" : "disconnected",
              lastSyncAt: nextConnected ? "Just now" : entry.lastSyncAt,
            }
          : entry,
      ),
    );
  };

  const handleSaveConfig = () => {
    if (!selectedItem) return;
    updateItems((prev) =>
      prev.map((entry) =>
        entry.id === selectedItem.id
          ? {
              ...entry,
              endpoint: draftEndpoint.trim() || entry.endpoint,
              autoSync: draftAutoSync,
              lastSyncAt: entry.connected ? "Just now" : entry.lastSyncAt,
            }
          : entry,
      ),
    );
    setSavedFeedback(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleTestConnection = async () => {
    if (!selectedItem) return;
    const candidate: IntegrationItem = {
      ...selectedItem,
      endpoint: draftEndpoint.trim(),
      autoSync: draftAutoSync,
    };
    setProbe({ status: "running", label: "Pinging endpoint…" });

    if (onTestConnection) {
      try {
        const res = await onTestConnection(candidate);
        setProbe({
          status: res.ok ? "success" : "error",
          label: res.ok ? "Connected" : "Failed",
          detail: res.detail,
        });
        if (res.ok) {
          updateItems((prev) =>
            prev.map((e) =>
              e.id === selectedItem.id ? { ...e, connected: true, status: "connected", lastSyncAt: "Just now" } : e,
            ),
          );
        }
      } catch {
        setProbe({ status: "error", label: "Probe failed", detail: "Network error" });
      }
      return;
    }

    if (probeTimerRef.current) clearTimeout(probeTimerRef.current);
    probeTimerRef.current = setTimeout(() => {
      const validUrl = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(candidate.endpoint);
      if (!validUrl) {
        setProbe({ status: "error", label: "Invalid URL", detail: "Use https://" });
        return;
      }
      setProbe({ status: "success", label: "200 OK", detail: "38ms" });
      updateItems((prev) =>
        prev.map((e) =>
          e.id === selectedItem.id
            ? { ...e, endpoint: candidate.endpoint, connected: true, status: "connected", lastSyncAt: "Just now" }
            : e,
        ),
      );
    }, 450);
  };

  const handleRotateSecret = () => {
    if (!selectedItem) return;
    const suffix = Math.abs((selectedItem.webhookSecret.length * 37 + Date.now()) % 999999)
      .toString(16)
      .padStart(6, "0");
    const prefix = selectedItem.webhookSecret.slice(0, 9);
    const rotated = `${prefix}${suffix}a4c9e2f17b8d03e652a9c4`;
    updateItems((prev) => prev.map((e) => (e.id === selectedItem.id ? { ...e, webhookSecret: rotated } : e)));
  };

  return (
    <section
      data-slot="integrations"
      {...effectProps(effect)}
      className={cn(
        "overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised shadow-(--card-shadow)",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
            <StatusCapsule status={hubCapsule.status} label={hubCapsule.label} detail={hubCapsule.detail} size="sm" />
          </div>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations…"
              aria-label="Search integrations"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <button
            type="button"
            aria-pressed={connectedOnly}
            onClick={() => setConnectedOnly((v) => !v)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
              connectedOnly
                ? "border-primary/40 bg-primary/10 text-foreground"
                : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
            )}
          >
            <Plug className="size-3" />
            Connected
          </button>
        </div>
      </div>

      {/* Category filter tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 border-b border-line bg-surface-sunken/50 surface-sunken px-5 py-2.5"
        role="tablist"
        aria-label="Filter integrations by category"
      >
        {(["All", ...INTEGRATION_CATEGORIES] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(cat)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
                active
                  ? "border-primary/30 bg-primary text-primary-foreground"
                  : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
              )}
            >
              {cat}
              <span className="opacity-75 tabular-nums">{categoryCounts[cat]}</span>
            </button>
          );
        })}
      </div>

      {/* Main split workspace: catalog grid + interactive configuration panel */}
      <div className={cn("grid", selectedItem ? "lg:grid-cols-[minmax(0,1fr)_360px]" : "grid-cols-1")}>
        {/* Catalog grid */}
        <div className="p-5">
          {filteredItems.length > 0 ? (
            <div className={cn("grid gap-3.5", selectedItem ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3")}>
              {filteredItems.map((item) => {
                const isSelected = selectedId === item.id;
                return (
                  <div
                    key={item.id}
                    data-slot="integrations-card"
                    data-connected={item.connected ? "true" : "false"}
                    className={cn(
                      "flex flex-col justify-between gap-3.5 rounded-(--card-radius) border p-4 transition-colors",
                      isSelected ? "border-primary bg-primary/5" : "border-line bg-background/60 hover:bg-muted/25",
                    )}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <IntegrationMark iconKey={item.iconKey} connected={item.connected} />
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-foreground">{item.name}</h3>
                            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <span>{item.category}</span>
                              {item.connected ? (
                                <>
                                  <span>·</span>
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1 font-medium",
                                      item.status === "degraded"
                                        ? "text-warning-ink dark:text-warning"
                                        : "text-success",
                                    )}
                                  >
                                    <span className="size-1.5 rounded-full bg-current" />
                                    {item.status === "degraded" ? "Degraded" : "Active"}
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <Switch
                          checked={item.connected}
                          onCheckedChange={(checked) => handleToggleConnect(item, checked)}
                          aria-label={`Connect ${item.name}`}
                        />
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>

                      <div className="flex flex-wrap gap-1">
                        {item.scopes.map((scope) => (
                          <Badge key={scope} variant="secondary" className="font-mono text-[10px] font-normal">
                            {scope}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-3">
                      <span className="text-[11px] text-muted-foreground">
                        {item.connected && item.lastSyncAt ? `Synced ${item.lastSyncAt}` : "Not configured"}
                      </span>
                      <Button
                        type="button"
                        variant={isSelected ? "secondary" : "outline"}
                        size="xs"
                        onClick={() => setSelectedId(isSelected ? null : item.id)}
                      >
                        <Settings className="size-3" />
                        {isSelected ? "Close" : "Configure"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No integrations match your current category or search query.
            </div>
          )}
        </div>

        {/* Slide-over / inline configuration panel */}
        <AnimatePresence initial={false}>
          {selectedItem ? (
            <motion.aside
              key={selectedItem.id}
              data-slot="integrations-config-panel"
              initial={{ opacity: 0, x: m.reduced ? 0 : 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: m.reduced ? 0 : 16 }}
              transition={m.transition.base}
              className="flex flex-col border-t border-line bg-surface-sunken/45 surface-sunken lg:border-t-0 lg:border-l"
            >
              <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <IntegrationMark iconKey={selectedItem.iconKey} connected={selectedItem.connected} />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground">{selectedItem.name}</h3>
                    <p className="text-[11px] text-muted-foreground">{selectedItem.category} configuration</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close configuration panel"
                >
                  <X className="size-4" />
                </Button>
              </div>

              <div className="flex-1 space-y-5 p-5">
                {/* Connection status toggle */}
                <div className="flex items-center justify-between rounded-(--field-radius) border border-line bg-surface-raised surface-raised px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-medium text-foreground">Connection enabled</p>
                    <p className="text-[11px] text-muted-foreground">
                      {selectedItem.connected ? "Receiving live traffic" : "Paused — credentials kept"}
                    </p>
                  </div>
                  <Switch
                    checked={selectedItem.connected}
                    onCheckedChange={(checked) => handleToggleConnect(selectedItem, checked)}
                    aria-label={`Enable ${selectedItem.name}`}
                  />
                </div>

                {/* API Endpoint */}
                <div className="space-y-1.5">
                  <label htmlFor="integration-endpoint" className="text-xs font-medium text-foreground">
                    API endpoint
                  </label>
                  <Input
                    id="integration-endpoint"
                    value={draftEndpoint}
                    onChange={(e) => setDraftEndpoint(e.target.value)}
                    placeholder="https://api.example.com/v1"
                    className="h-8 font-mono text-xs"
                  />
                </div>

                {/* Masked webhook secret via DitherVeil */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">Webhook signing secret</span>
                    <button
                      type="button"
                      onClick={handleRotateSecret}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw className="size-3" />
                      Rotate
                    </button>
                  </div>
                  <DitherVeil
                    value={selectedItem.webhookSecret}
                    autoLockMs={8000}
                    className="rounded-(--field-radius) border-input bg-field p-1 shadow-(--field-shadow)"
                  >
                    <DitherVeilContent className="px-2 py-0.5 font-mono text-xs text-foreground">
                      {selectedItem.webhookSecret}
                    </DitherVeilContent>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <DitherVeilTrigger className="size-6" />
                      <DitherVeilCopy className="size-6" />
                    </div>
                  </DitherVeil>
                </div>

                {/* Auto-sync toggle */}
                <div className="flex items-center justify-between rounded-(--field-radius) border border-line bg-surface-raised surface-raised px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-medium text-foreground">Automatic background sync</p>
                    <p className="text-[11px] text-muted-foreground">
                      {selectedItem.lastSyncAt ? `Last synced ${selectedItem.lastSyncAt}` : "Syncs every 5 minutes"}
                    </p>
                  </div>
                  <Switch
                    checked={draftAutoSync}
                    onCheckedChange={setDraftAutoSync}
                    aria-label="Toggle automatic background sync"
                  />
                </div>

                {/* Live test connection block */}
                <div className="space-y-2.5 rounded-(--field-radius) border border-line bg-surface-raised surface-raised p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-foreground">Connection check</span>
                    <StatusCapsule status={probe.status} label={probe.label} detail={probe.detail} size="sm" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleTestConnection()}
                    disabled={probe.status === "running"}
                    className="w-full"
                  >
                    <Zap className="size-3.5" />
                    Test connection
                  </Button>
                </div>

                {/* Granted scopes */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">Granted scopes</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedItem.scopes.map((scope) => (
                      <Badge key={scope} variant="outline" className="font-mono text-[10px]">
                        {scope}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">
                <Button type="button" variant="outline" size="sm" onClick={() => setSelectedId(null)}>
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={handleSaveConfig}>
                  {savedFeedback ? (
                    <>
                      <Check className="size-3.5" />
                      Saved
                    </>
                  ) : (
                    "Save changes"
                  )}
                </Button>
              </div>
            </motion.aside>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  );
}
