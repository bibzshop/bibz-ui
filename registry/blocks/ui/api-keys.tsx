"use client";

/**
 * ApiKeys — the credentials of a workspace: a list that says the name, the end of the key and when
 * it was last used, and opens on the rest. A new key is shown once, then only its end remains.
 *
 * Props: `keys` / `defaultKeys` / `onKeysChange`, `availableScopes`, `onCreateKey`, `onRevokeKey`,
 * `defaultMinted` (the key shown once), `loading`, `error`, `onRetry`, `title`, `description`.
 *
 * The secret is made in the browser for the demo: in a product, mint it on the server.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { ConfirmDialog } from "@/registry/base/ui/confirm-dialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/base/ui/dialog";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import {
  Panel,
  PanelEmpty,
  PanelFact,
  PanelFacts,
  PanelList,
  PanelRow,
  PanelState,
  PanelToolbar,
} from "@/registry/blocks/ui/panel";
import { KeyRound, Plus, SearchX } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import type { EffectProp } from "@/registry/core/lib/utils";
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
  /** Skeleton rows instead of the list. */
  loading?: boolean;
  /** Said instead of the list, with a way to try again. */
  error?: React.ReactNode;
  onRetry?: () => void;
}

export const DEFAULT_API_KEY_SCOPES: ApiKeyScopeOption[] = [
  { id: "deployments:read", label: "Read deployments", description: "List builds, logs and their status" },
  { id: "deployments:write", label: "Run deployments", description: "Trigger and cancel deployments" },
  { id: "webhooks:manage", label: "Manage webhooks", description: "Create and rotate signing secrets" },
  { id: "billing:read", label: "Read billing", description: "Invoices and metered usage" },
  { id: "env:write", label: "Write variables", description: "Change environment variables and secrets" },
];

export const DEFAULT_API_KEYS: ApiKeyRecord[] = [
  {
    id: "key-1",
    name: "Production CI runner",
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
    name: "Billing analytics sync",
    prefix: "sk_live_",
    last4: "9c1e",
    scopes: ["billing:read"],
    status: "active",
    environment: "live",
    createdAt: "Feb 2, 2026",
    lastUsedAt: "41m ago",
    expiresAt: "May 3, 2027",
  },
  {
    id: "key-3",
    name: "Staging webhook tester",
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
    name: "Legacy CLI token",
    prefix: "sk_live_",
    last4: "0e31",
    scopes: ["deployments:read", "deployments:write"],
    status: "expired",
    environment: "live",
    createdAt: "Nov 5, 2025",
    lastUsedAt: "48d ago",
    expiresAt: "Feb 3, 2026",
  },
  {
    id: "key-5",
    name: "Contractor audit key",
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
  "30d": "In 30 days",
  "90d": "In 90 days",
  "365d": "In a year",
  never: "Never",
};

/** Unique across page loads: a counter would start again and meet the ids already saved. */
function nextKeyId(): string {
  // `randomUUID` only exists on https and localhost.
  return `key-${crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-")}`;
}

function generateSecretToken(env: ApiKeyEnvironment): { prefix: string; secret: string; last4: string } {
  const prefix = env === "live" ? "sk_live_" : "sk_test_";
  const body = Array.from(crypto.getRandomValues(new Uint8Array(14)), (n) => n.toString(16).padStart(2, "0")).join("");
  const secret = `${prefix}${body}`;
  return { prefix, secret, last4: body.slice(-4) };
}

function formatExpiryLabel(preset: ApiKeyExpiryPreset): string | null {
  if (preset === "never") return null;
  const days = preset === "30d" ? 30 : preset === "90d" ? 90 : 365;
  const target = new Date(Date.now() + days * 86_400_000);
  return target.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "revoked", label: "Revoked" },
] as const;

export function ApiKeys({
  keys: keysProp,
  defaultKeys = DEFAULT_API_KEYS,
  onKeysChange,
  availableScopes = DEFAULT_API_KEY_SCOPES,
  onCreateKey,
  onRevokeKey,
  defaultMinted = null,
  title = "API keys",
  description = "For scripts and services that act on this workspace.",
  loading,
  error,
  onRetry,
  effect = "inherit",
  ...props
}: ApiKeysProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState<ApiKeyRecord[]>(defaultKeys);
  const keys = keysProp ?? uncontrolled;
  const setKeys = (next: ApiKeyRecord[]) => {
    if (keysProp === undefined) setUncontrolled(next);
    onKeysChange?.(next);
  };

  const [status, setStatus] = React.useState<ApiKeyStatus | "all">("all");
  const [query, setQuery] = React.useState("");
  const [minted, setMinted] = React.useState<MintedApiKey | null>(defaultMinted);
  const [freshId, setFreshId] = React.useState<string>();
  const [leaving, setLeaving] = React.useState<ApiKeyRecord>();
  const [creating, setCreating] = React.useState(false);

  const active = keys.filter((key) => key.status === "active").length;
  const needle = query.trim().toLowerCase();
  const shown = keys.filter(
    (key) =>
      (status === "all" || key.status === status) &&
      (!needle || [key.name, key.last4, ...key.scopes].some((text) => text.toLowerCase().includes(needle))),
  );
  const scopeLabel = new Map(availableScopes.map((scope) => [scope.id, scope.label]));

  const create = (record: ApiKeyRecord, secret: string) => {
    const next = { record, secret };
    // In the list at once: a page closed before "I saved it" must not lose the key.
    setKeys([record, ...keys]);
    setStatus("all");
    setQuery("");
    setMinted(next);
    setFreshId(record.id);
    setCreating(false);
    onCreateKey?.(next);
  };

  const remove = (record: ApiKeyRecord) => {
    if (record.status === "active") {
      setKeys(keys.map((key) => (key.id === record.id ? { ...key, status: "revoked" } : key)));
      onRevokeKey?.(record);
    } else setKeys(keys.filter((key) => key.id !== record.id));
  };

  return (
    <Panel
      data-slot="api-keys"
      title={title}
      meta={loading || error ? undefined : `${active} active`}
      description={description}
      effect={effect}
      action={
        <Button type="button" size="sm" onClick={() => setCreating(true)}>
          <Plus />
          Create key
        </Button>
      }
      {...props}
    >
      <AnimatePresence initial={false}>
        {minted ? (
          <motion.div
            key={minted.record.id}
            data-slot="api-keys-minted"
            role="status"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={m.transition.base}
            className="overflow-hidden"
          >
            <div className="mx-4 mb-4 space-y-3 rounded-(--field-radius) bg-primary/5 p-4 @lg/panel:mx-5">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Save “{minted.record.name}” now</p>
                <p className="text-sm text-muted-foreground">This is the only time the full key is shown.</p>
              </div>
              <div className="flex flex-col gap-2 @lg/panel:flex-row @lg/panel:items-center">
                <DitherVeil
                  value={minted.secret}
                  defaultRevealed
                  autoLockMs={0}
                  className="min-w-0 flex-1 rounded-(--field-radius) bg-surface-raised p-1"
                >
                  <DitherVeilContent className="px-2 py-1 font-mono text-xs">{minted.secret}</DitherVeilContent>
                  <DitherVeilTrigger className="size-7" />
                  <DitherVeilCopy className="size-7" />
                </DitherVeil>
                <Button type="button" onClick={() => setMinted(null)}>
                  I saved it
                </Button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <PanelState loading={loading} error={error} onRetry={onRetry}>
        {keys.length === 0 ? (
          <PanelEmpty
            icon={<KeyRound />}
            title="No API key yet"
            description="Create one to deploy, read billing or receive webhooks from your own code."
          />
        ) : (
          <>
            <PanelToolbar>
              <SegmentedControl label="Status" options={STATUS_FILTERS} value={status} onValueChange={setStatus} />
              <SearchInput
                size="sm"
                value={query}
                onValueChange={setQuery}
                placeholder="Search"
                aria-label="Search API keys"
                className="@lg/panel:w-52"
              />
            </PanelToolbar>
            {shown.length === 0 ? (
              <PanelEmpty
                icon={<SearchX />}
                title="No key matches"
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setStatus("all");
                    }}
                  >
                    Show all keys
                  </Button>
                }
              />
            ) : (
              <PanelList>
                {shown.map((key) => (
                  <PanelRow
                    key={key.id}
                    data-slot="api-keys-row"
                    title={key.name}
                    quiet={key.status !== "active"}
                    highlighted={freshId === key.id}
                    badge={
                      key.status !== "active" ? (
                        <Badge variant={key.status === "expired" ? "outline" : "secondary"}>
                          {key.status === "expired" ? "Expired" : "Revoked"}
                        </Badge>
                      ) : key.environment === "test" ? (
                        <Badge variant="secondary">Test</Badge>
                      ) : null
                    }
                    description={
                      <span className="font-mono">
                        {key.prefix}••••{key.last4}
                      </span>
                    }
                    aside={key.lastUsedAt ? `Used ${key.lastUsedAt}` : "Never used"}
                  >
                    <PanelFacts>
                      <PanelFact label="Can" className="col-span-2 @2xl/panel:flex-1">
                        <span className="flex flex-wrap gap-1.5">
                          {key.scopes.map((scope) => (
                            <Badge key={scope} variant="secondary" title={scope}>
                              {scopeLabel.get(scope) ?? scope}
                            </Badge>
                          ))}
                        </span>
                      </PanelFact>
                      <PanelFact label="Created">{key.createdAt}</PanelFact>
                      <PanelFact label={key.status === "expired" ? "Expired" : "Expires"}>
                        {key.expiresAt ?? "Never"}
                      </PanelFact>
                      <div className="col-span-2 self-end">
                        <Button type="button" variant="outline" size="sm" onClick={() => setLeaving(key)}>
                          {key.status === "active" ? "Revoke key" : "Remove from list"}
                        </Button>
                      </div>
                    </PanelFacts>
                  </PanelRow>
                ))}
              </PanelList>
            )}
          </>
        )}
      </PanelState>

      <CreateKeyDialog open={creating} onOpenChange={setCreating} scopes={availableScopes} onCreate={create} />
      <ConfirmDialog
        open={leaving !== undefined}
        onOpenChange={(open) => {
          if (!open) setLeaving(undefined);
        }}
        tone="danger"
        title={leaving?.status === "active" ? `Revoke “${leaving.name}”?` : `Remove “${leaving?.name ?? ""}”?`}
        description={
          leaving?.status === "active"
            ? "Everything that uses this key stops working right away. This cannot be undone."
            : "The key no longer works. This only clears it from the list."
        }
        confirmLabel={leaving?.status === "active" ? "Revoke key" : "Remove"}
        onConfirm={() => {
          if (leaving) remove(leaving);
        }}
      />
    </Panel>
  );
}

function CreateKeyDialog({
  open,
  onOpenChange,
  scopes,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scopes: readonly ApiKeyScopeOption[];
  onCreate: (record: ApiKeyRecord, secret: string) => void;
}) {
  const id = React.useId();
  const [name, setName] = React.useState("");
  const [environment, setEnvironment] = React.useState<ApiKeyEnvironment>("live");
  const [expiry, setExpiry] = React.useState<ApiKeyExpiryPreset>("90d");
  const [chosen, setChosen] = React.useState<readonly string[]>(() => scopes.slice(0, 1).map((scope) => scope.id));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || chosen.length === 0) return;
    const { prefix, secret, last4 } = generateSecretToken(environment);
    onCreate(
      {
        id: nextKeyId(),
        name: name.trim(),
        prefix,
        last4,
        scopes: [...chosen],
        status: "active",
        environment,
        createdAt: "Just now",
        lastUsedAt: null,
        expiresAt: formatExpiryLabel(expiry),
      },
      secret,
    );
    setName("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create an API key</DialogTitle>
          <DialogDescription>Give it only what it needs. You see the full key once.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <form id={`${id}-form`} onSubmit={submit} className="space-y-5 py-1">
            <Field>
              <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
              <Input
                id={`${id}-name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="GitHub Actions deploy"
                autoComplete="off"
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <span className="text-sm font-medium">Environment</span>
                <SegmentedControl
                  label="Environment"
                  stretch
                  options={[
                    { value: "live", label: "Live" },
                    { value: "test", label: "Test" },
                  ]}
                  value={environment}
                  onValueChange={setEnvironment}
                />
              </div>
              <Field className="gap-2">
                <FieldLabel htmlFor={`${id}-expiry`}>Expires</FieldLabel>
                <Select value={expiry} onValueChange={(value) => setExpiry(value as ApiKeyExpiryPreset)}>
                  <SelectTrigger id={`${id}-expiry`} size="sm" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(EXPIRY_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <FieldSet className="gap-1">
              <FieldLegend variant="label">It can</FieldLegend>
              {scopes.map((scope) => (
                <label
                  key={scope.id}
                  htmlFor={`${id}-${scope.id}`}
                  className="-mx-2 flex cursor-pointer items-start gap-3 rounded-(--field-radius) px-2 py-2 transition-colors duration-fast hover:bg-accent/50"
                >
                  <Checkbox
                    id={`${id}-${scope.id}`}
                    checked={chosen.includes(scope.id)}
                    onCheckedChange={(on) =>
                      setChosen((all) => (on === true ? [...all, scope.id] : all.filter((other) => other !== scope.id)))
                    }
                    className="mt-0.5"
                  />
                  <span className="grid gap-0.5 text-sm">
                    <span className="font-medium">{scope.label}</span>
                    {scope.description ? <span className="text-muted-foreground">{scope.description}</span> : null}
                  </span>
                </label>
              ))}
              {chosen.length === 0 ? (
                <p role="alert" className="text-sm text-destructive">
                  Choose at least one.
                </p>
              ) : null}
            </FieldSet>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={!name.trim() || chosen.length === 0}>
            Create key
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
