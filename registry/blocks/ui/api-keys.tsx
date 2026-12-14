"use client";

/**
 * ApiKeys — API credentials management block.
 *
 * Features: create-key modal (name, environment prefix, scope multi-select,
 * expiry preset), reveal-once minted secret banner with `DitherVeil` &
 * `CopyButton` that folds smoothly down into the masked table upon dismissal,
 * status filters (`Active`, `Revoked`, `Expired`), last-used readouts, scope
 * badges, and inline two-step revoke confirmation.
 *
 * Props: `keys`, `defaultKeys`, `onKeysChange`, `availableScopes`,
 * `onCreateKey`, `onRevokeKey`, `defaultMinted`, `title`, `description`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { CopyButton } from "@/registry/base/ui/copy-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/base/ui/dialog";
import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import {
  AlertTriangle,
  Check,
  Clock,
  KeyRound,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DitherVeil, DitherVeilContent, DitherVeilCopy, DitherVeilTrigger } from "@/registry/fx/ui/dither-veil";

export type ApiKeyStatus = "active" | "revoked" | "expired";
export type ApiKeyEnvironment = "live" | "test";
export type ApiKeyExpiryPreset = "30d" | "90d" | "365d" | "never";

export interface ApiKeyScopeOption {
  id: string;
  label: string;
  description?: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  scopes: string[];
  status: ApiKeyStatus;
  environment: ApiKeyEnvironment;
  createdAt: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
}

export interface MintedApiKey {
  record: ApiKeyRecord;
  secret: string;
}

export interface ApiKeysProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Controlled API keys list. */
  keys?: ApiKeyRecord[];
  /** Uncontrolled initial keys. */
  defaultKeys?: ApiKeyRecord[];
  /** Called when the keys list changes. */
  onKeysChange?: (keys: ApiKeyRecord[]) => void;
  /** Selectable permission scopes in the create dialog. */
  availableScopes?: ApiKeyScopeOption[];
  /** Optional hook when a key is minted. */
  onCreateKey?: (minted: MintedApiKey) => void;
  /** Optional hook when a key is revoked. */
  onRevokeKey?: (record: ApiKeyRecord) => void;
  /** Optional initially visible reveal-once minted key banner (useful for previews). */
  defaultMinted?: MintedApiKey | null;
  title?: string;
  description?: string;
}

export const DEFAULT_API_KEY_SCOPES: ApiKeyScopeOption[] = [
  { id: "deployments:read", label: "Deployments: read", description: "List builds, logs, and status" },
  { id: "deployments:write", label: "Deployments: write", description: "Trigger and cancel deployments" },
  { id: "webhooks:manage", label: "Webhooks: manage", description: "Create and rotate signing secrets" },
  { id: "billing:read", label: "Billing: read", description: "Read invoices and metered usage" },
  { id: "env:write", label: "Env: write", description: "Mutate scoped environment secrets" },
];

export const DEFAULT_API_KEYS: ApiKeyRecord[] = [
  {
    id: "key-1",
    name: "Production CI Runner",
    prefix: "sk_live_",
    last4: "4f2a",
    scopes: ["deployments:read", "deployments:write", "env:write"],
    status: "active",
    environment: "live",
    createdAt: "Mar 14, 2026",
    lastUsedAt: "2m ago",
    expiresAt: "Mar 14, 2027",
  },
  {
    id: "key-2",
    name: "Billing Analytics Sync",
    prefix: "sk_live_",
    last4: "9c1e",
    scopes: ["billing:read"],
    status: "active",
    environment: "live",
    createdAt: "Feb 02, 2026",
    lastUsedAt: "41m ago",
    expiresAt: "May 03, 2026",
  },
  {
    id: "key-3",
    name: "Staging Webhook Tester",
    prefix: "sk_test_",
    last4: "b78d",
    scopes: ["webhooks:manage", "deployments:read"],
    status: "active",
    environment: "test",
    createdAt: "Jan 19, 2026",
    lastUsedAt: null,
    expiresAt: null,
  },
  {
    id: "key-4",
    name: "Legacy CLI Token",
    prefix: "sk_live_",
    last4: "0e31",
    scopes: ["deployments:read", "deployments:write"],
    status: "expired",
    environment: "live",
    createdAt: "Nov 05, 2025",
    lastUsedAt: "48d ago",
    expiresAt: "Feb 03, 2026",
  },
  {
    id: "key-5",
    name: "Contractor Audit Key",
    prefix: "sk_live_",
    last4: "d54c",
    scopes: ["deployments:read", "billing:read"],
    status: "revoked",
    environment: "live",
    createdAt: "Oct 12, 2025",
    lastUsedAt: "63d ago",
    expiresAt: "Jan 10, 2026",
  },
];

const EXPIRY_LABELS: Record<ApiKeyExpiryPreset, string> = {
  "30d": "30 days",
  "90d": "90 days",
  "365d": "1 year",
  never: "No expiration",
};

const ALPHABET = "0123456789abcdef";
let mintCounter = 200;

function generateSecretToken(env: ApiKeyEnvironment): { prefix: string; secret: string; last4: string } {
  mintCounter += 1;
  const prefix = env === "live" ? "sk_live_" : "sk_test_";
  let body = "";
  let seed = (mintCounter * 2654435761) >>> 0;
  for (let i = 0; i < 28; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    body += ALPHABET[(seed >>> 24) % ALPHABET.length];
  }
  const secret = `${prefix}${body}`;
  return { prefix, secret, last4: body.slice(-4) };
}

function formatExpiryLabel(preset: ApiKeyExpiryPreset): string | null {
  if (preset === "never") return null;
  const days = preset === "30d" ? 30 : preset === "90d" ? 90 : 365;
  const target = new Date(Date.now() + days * 86_400_000);
  return target.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

function statusBadgeClass(status: ApiKeyStatus): string {
  if (status === "active") return "border-success/30 bg-success/10 text-success";
  if (status === "expired") return "border-warning/35 bg-warning/15 text-warning-ink dark:text-warning";
  return "border-destructive/30 bg-destructive/10 text-destructive";
}

export function ApiKeys({
  keys: keysProp,
  defaultKeys = DEFAULT_API_KEYS,
  onKeysChange,
  availableScopes = DEFAULT_API_KEY_SCOPES,
  onCreateKey,
  onRevokeKey,
  defaultMinted = null,
  title = "API keys",
  description = "Programmatic credentials scoped by capability. Secrets are shown only once when minted.",
  effect = "inherit",
  className,
  ...props
}: ApiKeysProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState<ApiKeyRecord[]>(defaultKeys);
  const isControlled = keysProp !== undefined;
  const keys = isControlled ? keysProp : uncontrolled;

  const updateKeys = React.useCallback(
    (updater: (prev: ApiKeyRecord[]) => ApiKeyRecord[]) => {
      const next = updater(keys);
      if (!isControlled) setUncontrolled(next);
      onKeysChange?.(next);
    },
    [keys, isControlled, onKeysChange],
  );

  const [statusFilter, setStatusFilter] = React.useState<ApiKeyStatus | "all">("all");
  const [query, setQuery] = React.useState("");
  const [confirmRevokeId, setConfirmRevokeId] = React.useState<string | null>(null);
  const [minted, setMinted] = React.useState<MintedApiKey | null>(defaultMinted);
  const [justFoldedId, setJustFoldedId] = React.useState<string | null>(null);

  // Create key dialog state
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newEnv, setNewEnv] = React.useState<ApiKeyEnvironment>("live");
  const [newExpiry, setNewExpiry] = React.useState<ApiKeyExpiryPreset>("90d");
  const [newScopes, setNewScopes] = React.useState<string[]>(() =>
    availableScopes.length > 0 ? [availableScopes[0]!.id] : [],
  );

  const counts = React.useMemo(() => {
    const out: Record<ApiKeyStatus | "all", number> = {
      all: keys.length,
      active: 0,
      revoked: 0,
      expired: 0,
    };
    for (const k of keys) out[k.status] += 1;
    return out;
  }, [keys]);

  const filteredKeys = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return keys.filter((k) => {
      if (statusFilter !== "all" && k.status !== statusFilter) return false;
      if (
        q &&
        !k.name.toLowerCase().includes(q) &&
        !k.last4.toLowerCase().includes(q) &&
        !k.scopes.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [keys, statusFilter, query]);

  const toggleScope = (scopeId: string) => {
    setNewScopes((prev) => (prev.includes(scopeId) ? prev.filter((s) => s !== scopeId) : [...prev, scopeId]));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || newScopes.length === 0) return;

    const { prefix, secret, last4 } = generateSecretToken(newEnv);
    const record: ApiKeyRecord = {
      id: `key-${mintCounter}`,
      name: trimmed,
      prefix,
      last4,
      scopes: [...newScopes],
      status: "active",
      environment: newEnv,
      createdAt: "Just now",
      lastUsedAt: null,
      expiresAt: formatExpiryLabel(newExpiry),
    };

    const mintedPayload: MintedApiKey = { record, secret };
    setMinted(mintedPayload);
    onCreateKey?.(mintedPayload);
    setCreateOpen(false);
    setNewName("");
  };

  const handleDismissMinted = () => {
    if (!minted) return;
    const record = minted.record;
    const alreadyExists = keys.some((k) => k.id === record.id);
    if (!alreadyExists) {
      updateKeys((prev) => [record, ...prev]);
    }
    setMinted(null);
    setJustFoldedId(record.id);
    if (statusFilter !== "all" && statusFilter !== "active") {
      setStatusFilter("active");
    }
  };

  const handleConfirmRevoke = (record: ApiKeyRecord) => {
    updateKeys((prev) => prev.map((k) => (k.id === record.id ? { ...k, status: "revoked" } : k)));
    setConfirmRevokeId(null);
    onRevokeKey?.(record);
  };

  const handleRemoveKey = (id: string) => {
    updateKeys((prev) => prev.filter((k) => k.id !== id));
    if (confirmRevokeId === id) setConfirmRevokeId(null);
  };

  return (
    <section
      data-slot="api-keys"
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
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
            <Badge variant="outline" className="gap-1 border-success/30 bg-success/10 text-success tabular-nums">
              <ShieldCheck className="size-3" />
              {counts.active} active
            </Badge>
          </div>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="size-3.5" />
          Create API key
        </Button>
      </div>

      {/* Reveal-once newly minted key banner */}
      <AnimatePresence initial={false}>
        {minted ? (
          <motion.div
            key={minted.record.id}
            data-slot="api-keys-minted-banner"
            initial={{ opacity: 0, height: 0, y: m.reduced ? 0 : 8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: m.reduced ? 0 : 12 }}
            transition={m.transition.enter}
            className="overflow-hidden border-b border-primary/30 bg-primary/5"
          >
            <div className="space-y-3 px-5 py-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-(--button-radius) border border-primary/30 bg-primary/10 text-primary">
                    <KeyRound className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{minted.record.name}</p>
                      <Badge
                        variant="outline"
                        className="border-warning/40 bg-warning/15 text-warning-ink dark:text-warning"
                      >
                        Shown once
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Copy and store this credential in your secrets manager. Once dismissed, only{" "}
                      <code className="font-mono text-foreground">
                        {minted.record.prefix}••••{minted.record.last4}
                      </code>{" "}
                      will remain visible.
                    </p>
                  </div>
                </div>
                <Button type="button" size="sm" variant="default" onClick={handleDismissMinted} className="shrink-0">
                  <Check className="size-3.5" />I saved it
                </Button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <DitherVeil
                  value={minted.secret}
                  defaultRevealed
                  autoLockMs={0}
                  className="min-w-0 flex-1 rounded-(--field-radius) border-primary/30 bg-background p-1.5"
                >
                  <DitherVeilContent className="px-2 py-0.5 font-mono text-xs text-foreground">
                    {minted.secret}
                  </DitherVeilContent>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <DitherVeilTrigger className="size-7" />
                    <DitherVeilCopy className="size-7" />
                  </div>
                </DitherVeil>
                <CopyButton
                  value={minted.secret}
                  label="Copy secret key"
                  copiedLabel="Secret copied"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>Scopes:</span>
                {minted.record.scopes.map((scope) => (
                  <Badge key={scope} variant="secondary" className="font-mono text-[10px]">
                    {scope}
                  </Badge>
                ))}
                {minted.record.expiresAt ? <span className="ml-auto">Expires {minted.record.expiresAt}</span> : null}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Filter bar */}
      <div className="flex flex-col gap-2.5 border-b border-line bg-surface-sunken/50 surface-sunken px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter API keys by status">
          {(
            [
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "revoked", label: "Revoked" },
              { id: "expired", label: "Expired" },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/30 bg-primary text-primary-foreground"
                    : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                <span className="opacity-75 tabular-nums">{counts[tab.id]}</span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-0 sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or suffix…"
            aria-label="Search API keys"
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Keys table */}
      <div className="divide-y divide-line">
        <AnimatePresence initial={false}>
          {filteredKeys.map((record) => {
            const maskedToken = `${record.prefix}••••${record.last4}`;
            const confirming = confirmRevokeId === record.id;
            const highlighted = justFoldedId === record.id;

            return (
              <motion.div
                key={record.id}
                layout="position"
                initial={{ opacity: 0, y: m.reduced ? 0 : -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                transition={m.transition.base}
                data-slot="api-keys-row"
                className={cn(
                  "flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-muted/25 lg:flex-row lg:items-center lg:justify-between",
                  highlighted && "bg-primary/5",
                  record.status !== "active" && "opacity-75",
                )}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{record.name}</span>
                    <Badge variant="outline" className={cn("capitalize", statusBadgeClass(record.status))}>
                      {record.status}
                    </Badge>
                    <code className="inline-flex items-center gap-1 rounded-(--badge-radius) border border-line bg-surface-sunken surface-sunken px-2 py-0.5 font-mono text-[11px] text-foreground">
                      {maskedToken}
                    </code>
                    <CopyButton
                      value={maskedToken}
                      label={`Copy masked prefix for ${record.name}`}
                      variant="ghost"
                      size="xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {record.scopes.slice(0, 3).map((scope) => (
                      <Badge key={scope} variant="secondary" className="font-mono text-[10px] font-normal">
                        {scope}
                      </Badge>
                    ))}
                    {record.scopes.length > 3 ? (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground tabular-nums">
                        +{record.scopes.length - 3} more
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {/* Usage metadata & two-step revoke */}
                <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                  <div className="flex flex-col gap-0.5 text-xs text-muted-foreground lg:items-end">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="size-3" />
                      {record.lastUsedAt ? `Used ${record.lastUsedAt}` : "Never used"}
                    </span>
                    <span className="text-[11px] opacity-80">
                      Created {record.createdAt}
                      {record.expiresAt ? ` · Exp ${record.expiresAt}` : " · No expiry"}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {record.status === "active" ? (
                      <AnimatePresence mode="wait" initial={false}>
                        {confirming ? (
                          <motion.div
                            key="confirm"
                            initial={{ opacity: 0, scale: m.reduced ? 1 : 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: m.reduced ? 1 : 0.96 }}
                            transition={m.transition.fast}
                            className="flex items-center gap-1.5"
                          >
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              onClick={() => handleConfirmRevoke(record)}
                            >
                              <ShieldAlert className="size-3" />
                              Confirm revoke
                            </Button>
                            <Button type="button" variant="ghost" size="xs" onClick={() => setConfirmRevokeId(null)}>
                              Cancel
                            </Button>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="revoke"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={m.transition.fast}
                          >
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => setConfirmRevokeId(record.id)}
                              className="text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                            >
                              Revoke
                            </Button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    ) : (
                      <div className="flex min-w-[3.25rem] justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleRemoveKey(record.id)}
                          aria-label={`Remove ${record.name}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredKeys.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-muted-foreground">
            {keys.length === 0
              ? "No API keys yet. Create your first credential above."
              : "No API keys match this status filter or search query."}
          </div>
        ) : null}
      </div>

      {/* Create key dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>
              Assign the minimum required scopes. You will only see the raw secret once after creation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="api-key-name" className="text-xs font-medium text-foreground">
                Key name
              </label>
              <Input
                id="api-key-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. GitHub Actions deploy"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">Environment</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["live", "test"] as const).map((env) => (
                    <button
                      key={env}
                      type="button"
                      onClick={() => setNewEnv(env)}
                      aria-pressed={newEnv === env}
                      className={cn(
                        "inline-flex h-9 items-center justify-center rounded-(--field-radius) border font-mono text-xs transition-colors",
                        newEnv === env
                          ? "border-primary bg-primary/10 font-medium text-foreground"
                          : "border-input bg-field text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {env === "live" ? "sk_live_" : "sk_test_"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">Expiration</span>
                <Select value={newExpiry} onValueChange={(v) => setNewExpiry(v as ApiKeyExpiryPreset)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(EXPIRY_LABELS) as ApiKeyExpiryPreset[]).map((preset) => (
                      <SelectItem key={preset} value={preset}>
                        {EXPIRY_LABELS[preset]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">Permission scopes</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{newScopes.length} selected</span>
              </div>
              <div className="grid gap-1.5">
                {availableScopes.map((scope) => {
                  const checked = newScopes.includes(scope.id);
                  const checkboxId = `api-key-scope-${scope.id}`;
                  return (
                    <label
                      key={scope.id}
                      htmlFor={checkboxId}
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-(--field-radius) border p-2.5 transition-colors",
                        checked ? "border-primary/40 bg-primary/5" : "border-line hover:bg-muted/30",
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        onCheckedChange={() => toggleScope(scope.id)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-medium text-foreground">{scope.id}</p>
                        {scope.description ? (
                          <p className="text-[11px] text-muted-foreground">{scope.description}</p>
                        ) : null}
                      </div>
                    </label>
                  );
                })}
              </div>
              {newScopes.length === 0 ? (
                <p className="inline-flex items-center gap-1 text-xs text-destructive">
                  <AlertTriangle className="size-3" />
                  Select at least one scope.
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!newName.trim() || newScopes.length === 0}>
                Mint API key
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
