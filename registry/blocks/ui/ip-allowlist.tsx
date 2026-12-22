"use client";

/**
 * IpAllowlist — the addresses that may reach a workspace. Each range is a row with a switch; adding
 * takes one address or a pasted list, checked as you type, and opening the door to everyone asks for
 * an explicit yes.
 *
 * Props: `rules` / `defaultRules` / `onRulesChange`, `currentIp`, `loading`, `error`, `onRetry`,
 * `title`, `description`. Also exported: `parseCidr(text)`, for IPv4 and IPv6.
 */
import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { ConfirmDialog } from "@/registry/base/ui/confirm-dialog";
import { CopyButton } from "@/registry/base/ui/copy-button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/base/ui/dialog";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import { Panel, PanelEmpty, PanelFact, PanelFacts, PanelList, PanelRow, PanelState } from "@/registry/blocks/ui/panel";
import { Check, Globe, Plus, ShieldAlert, X } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export interface IpRule {
  id: string;
  cidr: string;
  label: string;
  enabled: boolean;
  createdAt?: string;
  lastMatchedAt?: string;
}

export type ParsedCidr =
  | {
      valid: true;
      version: 4 | 6;
      address: string;
      prefix: number;
      normalized: string;
      hostCount: bigint;
      hostCountLabel: string;
      isWildcard: boolean;
    }
  | {
      valid: false;
      error: string;
    };

export interface IpAllowlistProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Controlled allowlist rules. */
  rules?: IpRule[];
  /** Uncontrolled initial rules. */
  defaultRules?: IpRule[];
  /** Called whenever rules change. */
  onRulesChange?: (rules: IpRule[]) => void;
  /** The visitor's own address: offered in the dialog, marked in the list. Default `"198.51.100.24"`. */
  currentIp?: string;
  title?: string;
  description?: string;
  /** Skeleton rows instead of the list. */
  loading?: boolean;
  /** Said instead of the list, with a way to try again. */
  error?: React.ReactNode;
  onRetry?: () => void;
}

function isValidIpv4(addr: string): boolean {
  const parts = addr.split(".");
  if (parts.length !== 4) return false;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith("0")) return false;
    const n = Number(part);
    if (n < 0 || n > 255) return false;
  }
  return true;
}

function isValidIpv6(addr: string): boolean {
  if (!addr || addr.includes(":::")) return false;
  const doubleColonParts = addr.split("::");
  if (doubleColonParts.length > 2) return false;

  const hextetRe = /^[0-9a-fA-F]{1,4}$/;
  const left = doubleColonParts[0] ? doubleColonParts[0].split(":") : [];
  const right = doubleColonParts.length === 2 && doubleColonParts[1] ? doubleColonParts[1].split(":") : [];

  if (doubleColonParts.length === 1) {
    if (left.length !== 8) return false;
    return left.every((h) => hextetRe.test(h));
  }

  if (left.length + right.length >= 8) return false;
  return left.every((h) => hextetRe.test(h)) && right.every((h) => hextetRe.test(h));
}

function formatHostCount(hostCount: bigint, hostBits: number): string {
  if (hostCount === 1n) return "1 address";
  if (hostBits <= 20) return `${Number(hostCount).toLocaleString("en-US")} addresses`;
  if (hostBits <= 32) {
    const n = Number(hostCount);
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B addresses`;
    return `${(n / 1_000_000).toFixed(2)}M addresses`;
  }
  return `2^${hostBits} addresses`;
}

/** Validates an IPv4 or IPv6 address or CIDR block and computes how many addresses it covers. */
export function parseCidr(rawInput: string): ParsedCidr {
  const trimmed = rawInput.trim();
  if (!trimmed) return { valid: false, error: "Enter an address or a range" };

  const slashParts = trimmed.split("/");
  if (slashParts.length > 2) return { valid: false, error: "Only one “/” is allowed" };

  const address = slashParts[0]!.trim();
  const rawPrefix = slashParts[1]?.trim();

  const isV4 = address.includes(".");
  const isV6 = address.includes(":");

  if (!isV4 && !isV6) {
    return { valid: false, error: "Not an IPv4 or IPv6 address" };
  }

  if (isV4) {
    if (!isValidIpv4(address)) return { valid: false, error: "Each part must be between 0 and 255" };
    const prefix = rawPrefix === undefined ? 32 : Number(rawPrefix);
    if (rawPrefix !== undefined && (!/^\d+$/.test(rawPrefix) || prefix < 0 || prefix > 32)) {
      return { valid: false, error: "The range must be between /0 and /32" };
    }
    const hostBits = 32 - prefix;
    const hostCount = 1n << BigInt(hostBits);
    return {
      valid: true,
      version: 4,
      address,
      prefix,
      normalized: `${address}/${prefix}`,
      hostCount,
      hostCountLabel: formatHostCount(hostCount, hostBits),
      isWildcard: prefix === 0,
    };
  }

  if (!isValidIpv6(address)) return { valid: false, error: "Not a valid IPv6 address" };
  const prefix = rawPrefix === undefined ? 128 : Number(rawPrefix);
  if (rawPrefix !== undefined && (!/^\d+$/.test(rawPrefix) || prefix < 0 || prefix > 128)) {
    return { valid: false, error: "The range must be between /0 and /128" };
  }
  const hostBits = 128 - prefix;
  const hostCount = 1n << BigInt(hostBits);
  return {
    valid: true,
    version: 6,
    address: address.toLowerCase(),
    prefix,
    normalized: `${address.toLowerCase()}/${prefix}`,
    hostCount,
    hostCountLabel: formatHostCount(hostCount, hostBits),
    isWildcard: prefix === 0,
  };
}

export const DEFAULT_IP_RULES: IpRule[] = [
  {
    id: "ip-1",
    cidr: "203.0.113.42/32",
    label: "Paris office",
    enabled: true,
    createdAt: "Mar 18, 2026",
    lastMatchedAt: "4m ago",
  },
  {
    id: "ip-2",
    cidr: "192.168.1.0/24",
    label: "VPN",
    enabled: true,
    createdAt: "Feb 22, 2026",
    lastMatchedAt: "18m ago",
  },
  {
    id: "ip-3",
    cidr: "2001:db8:85a3::/48",
    label: "EU build cluster",
    enabled: true,
    createdAt: "Jan 30, 2026",
    lastMatchedAt: "2h ago",
  },
  {
    id: "ip-4",
    cidr: "198.51.100.0/28",
    label: "Staging gateway",
    enabled: false,
    createdAt: "Jan 11, 2026",
    lastMatchedAt: "14d ago",
  },
];

/** Unique across page loads: a counter would start again and meet the ids already saved. */
function nextRuleId(): string {
  // `randomUUID` only exists on https and localhost.
  return `ip-${crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-")}`;
}

interface BulkPreviewItem {
  raw: string;
  label: string;
  parsed: ParsedCidr;
}

function parseBulkCidrs(text: string): BulkPreviewItem[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const out: BulkPreviewItem[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const hashIdx = trimmed.indexOf("#");
    const cidrChunk = hashIdx >= 0 ? trimmed.slice(0, hashIdx).trim() : trimmed;
    const inlineLabel = hashIdx >= 0 ? trimmed.slice(hashIdx + 1).trim() : "";
    for (const token of cidrChunk.split(/[,\s]+/).filter(Boolean)) {
      out.push({
        raw: token,
        label: inlineLabel,
        parsed: parseCidr(token),
      });
    }
  }
  return out;
}

/** What a rule covers, whichever way it was written. */
function normalize(cidr: string): string {
  const parsed = parseCidr(cidr);
  return parsed.valid ? parsed.normalized : cidr;
}

function isOpenToAll(rule: IpRule): boolean {
  const parsed = parseCidr(rule.cidr);
  return parsed.valid && parsed.isWildcard;
}

export function IpAllowlist({
  rules: rulesProp,
  defaultRules = DEFAULT_IP_RULES,
  onRulesChange,
  currentIp = "198.51.100.24",
  title = "IP allowlist",
  description = "Only these addresses can sign in or call the API.",
  loading,
  error,
  onRetry,
  effect = "inherit",
  ...props
}: IpAllowlistProps) {
  const [uncontrolled, setUncontrolled] = React.useState<IpRule[]>(defaultRules);
  const rules = rulesProp ?? uncontrolled;
  const setRules = (next: IpRule[]) => {
    if (rulesProp === undefined) setUncontrolled(next);
    onRulesChange?.(next);
  };
  const [adding, setAdding] = React.useState(false);
  const [leaving, setLeaving] = React.useState<IpRule>();
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(new Set());

  const open = rules.filter((rule) => rule.enabled && isOpenToAll(rule));
  const enabled = rules.filter((rule) => rule.enabled).length;
  const own = normalize(currentIp);

  const add = (items: readonly BulkPreviewItem[]) => {
    const known = new Set(rules.map((rule) => normalize(rule.cidr)));
    const added: IpRule[] = [];
    for (const { parsed, label } of items) {
      if (!parsed.valid || known.has(parsed.normalized)) continue;
      known.add(parsed.normalized);
      added.push({
        id: nextRuleId(),
        cidr: parsed.normalized,
        label: label || (parsed.normalized === own ? "This computer" : "No label"),
        enabled: true,
        createdAt: "Just now",
      });
    }
    setRules([...added, ...rules]);
    setFresh(new Set(added.map((rule) => rule.id)));
    setAdding(false);
  };

  return (
    <Panel
      data-slot="ip-allowlist"
      title={title}
      meta={loading || error || rules.length === 0 ? undefined : `${enabled} of ${rules.length} on`}
      description={description}
      effect={effect}
      action={
        <Button type="button" size="sm" onClick={() => setAdding(true)}>
          <Plus />
          Add addresses
        </Button>
      }
      {...props}
    >
      {open.length > 0 && !loading && !error ? (
        <div className="px-4 pb-4 @lg/panel:px-5">
          <Alert variant="destructive" data-slot="ip-allowlist-open">
            <ShieldAlert />
            <AlertTitle>Anyone can get in</AlertTitle>
            <AlertDescription>
              {open.map((rule) => rule.cidr).join(" and ")} lets the whole internet through, so the other rules change
              nothing.
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 text-foreground"
                onClick={() =>
                  setRules(
                    rules.map((rule) => (isOpenToAll(rule) && rule.enabled ? { ...rule, enabled: false } : rule)),
                  )
                }
              >
                Turn it off
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <PanelState loading={loading} error={error} onRetry={onRetry}>
        {rules.length === 0 ? (
          <PanelEmpty
            icon={<Globe />}
            title="Open to every address"
            description="Add the first one and everyone else is kept out. Start with your own."
          />
        ) : (
          <PanelList>
            {rules.map((rule) => {
              const parsed = parseCidr(rule.cidr);
              return (
                <PanelRow
                  key={rule.id}
                  data-slot="ip-allowlist-row"
                  highlighted={fresh.has(rule.id)}
                  quiet={!rule.enabled}
                  leading={
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={(on) =>
                        setRules(rules.map((other) => (other.id === rule.id ? { ...other, enabled: on } : other)))
                      }
                      aria-label={`Allow ${rule.label}, ${rule.cidr}`}
                    />
                  }
                  title={rule.label}
                  badge={
                    !parsed.valid ? (
                      <Badge variant="destructive">Not valid</Badge>
                    ) : parsed.isWildcard ? (
                      <Badge variant="destructive">Everyone</Badge>
                    ) : parsed.normalized === own ? (
                      <Badge variant="secondary">You</Badge>
                    ) : null
                  }
                  description={<span className="font-mono">{rule.cidr}</span>}
                  aside={rule.lastMatchedAt ? `Used ${rule.lastMatchedAt}` : "Not used yet"}
                >
                  <PanelFacts>
                    <PanelFact label="Covers">{parsed.valid ? parsed.hostCountLabel : parsed.error}</PanelFact>
                    {parsed.valid ? <PanelFact label="Version">IPv{parsed.version}</PanelFact> : null}
                    {rule.createdAt ? <PanelFact label="Added">{rule.createdAt}</PanelFact> : null}
                    <div className="col-span-2 flex items-center gap-2 self-end @2xl/panel:ms-auto">
                      <CopyButton value={rule.cidr} label="Copy address" variant="outline" size="sm" />
                      <Button type="button" variant="outline" size="sm" onClick={() => setLeaving(rule)}>
                        Remove
                      </Button>
                    </div>
                  </PanelFacts>
                </PanelRow>
              );
            })}
          </PanelList>
        )}
      </PanelState>

      <AddAddressesDialog open={adding} onOpenChange={setAdding} rules={rules} currentIp={currentIp} onAdd={add} />
      <ConfirmDialog
        open={leaving !== undefined}
        onOpenChange={(next) => {
          if (!next) setLeaving(undefined);
        }}
        tone="danger"
        title={`Remove “${leaving?.label ?? ""}”?`}
        description={
          leaving && normalize(leaving.cidr) === own
            ? "This is the address you are using now: you may lose access at once."
            : "Anyone connected from there loses access."
        }
        confirmLabel="Remove"
        onConfirm={() => {
          if (leaving) setRules(rules.filter((rule) => rule.id !== leaving.id));
        }}
      />
    </Panel>
  );
}

function AddAddressesDialog({
  open,
  onOpenChange,
  rules,
  currentIp,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rules: readonly IpRule[];
  currentIp: string;
  onAdd: (items: readonly BulkPreviewItem[]) => void;
}) {
  const id = React.useId();
  const [text, setText] = React.useState("");
  const [accepted, setAccepted] = React.useState(false);
  const items = React.useMemo(() => parseBulkCidrs(text), [text]);
  const known = React.useMemo(() => new Set(rules.map((rule) => normalize(rule.cidr))), [rules]);
  const ready = items.filter((item) => item.parsed.valid && !known.has(item.parsed.normalized));
  const everyone = ready.some((item) => item.parsed.valid && item.parsed.isWildcard);
  const mine = known.has(normalize(currentIp)) || items.some((item) => normalize(item.raw) === normalize(currentIp));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add addresses</DialogTitle>
          <DialogDescription>One per line, alone or as a range. Text after # becomes the label.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-3 py-1">
            <Textarea
              aria-label="Addresses"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setAccepted(false);
              }}
              rows={4}
              spellCheck={false}
              placeholder={"203.0.113.10  # CI runner\n198.51.100.0/24  # Office"}
              className="min-h-28 font-mono md:text-xs"
            />
            {mine ? null : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="-ms-2"
                onClick={() =>
                  setText((all) => `${all}${all && !all.endsWith("\n") ? "\n" : ""}${currentIp}  # This computer\n`)
                }
              >
                <Plus />
                Add mine, {currentIp}
              </Button>
            )}
            {items.length > 0 ? (
              <ul data-slot="ip-allowlist-preview" aria-live="polite" className="grid gap-2 text-sm">
                {items.slice(0, 12).map((item, index) => {
                  const repeated = item.parsed.valid && known.has(item.parsed.normalized);
                  const good = item.parsed.valid && !repeated;
                  return (
                    <li key={index} className="flex items-center gap-2">
                      {good ? (
                        <Check aria-hidden className="size-4 shrink-0 text-success" />
                      ) : (
                        <X
                          aria-hidden
                          className={cn("size-4 shrink-0", repeated ? "text-subtle-foreground" : "text-destructive")}
                        />
                      )}
                      <span className="min-w-0 truncate font-mono text-xs">
                        {item.parsed.valid ? item.parsed.normalized : item.raw}
                      </span>
                      <span
                        className={cn(
                          "ms-auto shrink-0 text-xs",
                          item.parsed.valid ? "text-muted-foreground" : "text-destructive",
                        )}
                      >
                        {item.parsed.valid
                          ? repeated
                            ? "Already there"
                            : item.parsed.hostCountLabel
                          : item.parsed.error}
                      </span>
                    </li>
                  );
                })}
                {items.length > 12 ? (
                  <li className="text-xs text-muted-foreground">and {items.length - 12} more</li>
                ) : null}
              </ul>
            ) : null}
            {everyone ? (
              <label
                htmlFor={`${id}-all`}
                className="flex cursor-pointer items-start gap-3 rounded-(--field-radius) bg-destructive/10 p-3 text-sm"
              >
                <Checkbox
                  id={`${id}-all`}
                  checked={accepted}
                  onCheckedChange={(on) => setAccepted(on === true)}
                  className="mt-0.5"
                />
                <span>
                  <span className="font-medium text-destructive">This lets everyone in.</span> I want the whole internet
                  to have access.
                </span>
              </label>
            ) : null}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={ready.length === 0 || (everyone && !accepted)}
            onClick={() => {
              onAdd(ready);
              setText("");
            }}
          >
            {ready.length > 1 ? `Add ${ready.length} addresses` : "Add address"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
