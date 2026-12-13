"use client";

/**
 * IpAllowlist — CIDR and firewall allowlist rule manager block.
 *
 * Features: real IPv4 & IPv6 CIDR parser and validator, live subnet host-count
 * computation (`/32` → `1 host`, `/24` → `256 hosts`, `/32` IPv6 → `2^96 hosts`),
 * wildcard exposure warning banner (`0.0.0.0/0` or `::/0`) with explicit risk
 * acknowledgement, bulk paste dialog, "Add current IP" shortcut, per-rule
 * label, enable/disable switch, and delete.
 *
 * Props: `rules`, `defaultRules`, `onRulesChange`, `currentIp`, `title`,
 * `description`.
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
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  Globe,
  Network,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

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
  /** Caller IP shown by the "Add current IP" shortcut. Default `"198.51.100.24"`. */
  currentIp?: string;
  title?: string;
  description?: string;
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
  if (hostCount === 1n) return "1 host";
  if (hostBits <= 20) return `${Number(hostCount).toLocaleString("en-US")} hosts`;
  if (hostBits <= 32) {
    const n = Number(hostCount);
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B hosts`;
    return `${(n / 1_000_000).toFixed(2)}M hosts`;
  }
  return `2^${hostBits} hosts`;
}

/** Validates an IPv4 or IPv6 address or CIDR block and computes subnet host capacity. */
export function parseCidr(rawInput: string): ParsedCidr {
  const trimmed = rawInput.trim();
  if (!trimmed) return { valid: false, error: "Enter an IPv4/IPv6 address or CIDR block" };

  const slashParts = trimmed.split("/");
  if (slashParts.length > 2) return { valid: false, error: "Only one '/' prefix separator is allowed" };

  const address = slashParts[0]!.trim();
  const rawPrefix = slashParts[1]?.trim();

  const isV4 = address.includes(".");
  const isV6 = address.includes(":");

  if (!isV4 && !isV6) {
    return { valid: false, error: "Not a valid IPv4 or IPv6 address" };
  }

  if (isV4) {
    if (!isValidIpv4(address)) return { valid: false, error: "Invalid IPv4 octets (expected 0–255)" };
    const prefix = rawPrefix === undefined ? 32 : Number(rawPrefix);
    if (rawPrefix !== undefined && (!/^\d+$/.test(rawPrefix) || prefix < 0 || prefix > 32)) {
      return { valid: false, error: "IPv4 prefix must be between /0 and /32" };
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

  if (!isValidIpv6(address)) return { valid: false, error: "Invalid IPv6 hextets or zero-compression" };
  const prefix = rawPrefix === undefined ? 128 : Number(rawPrefix);
  if (rawPrefix !== undefined && (!/^\d+$/.test(rawPrefix) || prefix < 0 || prefix > 128)) {
    return { valid: false, error: "IPv6 prefix must be between /0 and /128" };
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
    label: "Paris HQ egress",
    enabled: true,
    createdAt: "Mar 18, 2026",
    lastMatchedAt: "4m ago",
  },
  {
    id: "ip-2",
    cidr: "192.168.1.0/24",
    label: "WireGuard VPN subnet",
    enabled: true,
    createdAt: "Feb 22, 2026",
    lastMatchedAt: "18m ago",
  },
  {
    id: "ip-3",
    cidr: "2001:db8:85a3::/48",
    label: "EU-West build cluster (IPv6)",
    enabled: true,
    createdAt: "Jan 30, 2026",
    lastMatchedAt: "2h ago",
  },
  {
    id: "ip-4",
    cidr: "198.51.100.0/28",
    label: "Staging NAT gateway",
    enabled: false,
    createdAt: "Jan 11, 2026",
    lastMatchedAt: "14d ago",
  },
];

let ruleCounter = 100;
function nextRuleId(): string {
  ruleCounter += 1;
  return `ip-${ruleCounter}`;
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
        label: inlineLabel || "Imported rule",
        parsed: parseCidr(token),
      });
    }
  }
  return out;
}

export function IpAllowlist({
  rules: rulesProp,
  defaultRules = DEFAULT_IP_RULES,
  onRulesChange,
  currentIp = "198.51.100.24",
  title = "IP allowlist",
  description = "Restrict administrative and API ingress to verified IPv4 and IPv6 CIDR ranges.",
  effect = "inherit",
  className,
  ...props
}: IpAllowlistProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState<IpRule[]>(defaultRules);
  const isControlled = rulesProp !== undefined;
  const rules = isControlled ? rulesProp : uncontrolled;

  const updateRules = React.useCallback(
    (updater: (prev: IpRule[]) => IpRule[]) => {
      const next = updater(rules);
      if (!isControlled) setUncontrolled(next);
      onRulesChange?.(next);
    },
    [rules, isControlled, onRulesChange],
  );

  // Inline add state
  const [cidrInput, setCidrInput] = React.useState("");
  const [labelInput, setLabelInput] = React.useState("");
  const [wildcardAck, setWildcardAck] = React.useState(false);

  // Bulk paste dialog state
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [bulkText, setBulkText] = React.useState("");
  const [bulkWildcardAck, setBulkWildcardAck] = React.useState(false);

  const liveParsed = React.useMemo(() => (cidrInput.trim() ? parseCidr(cidrInput) : null), [cidrInput]);

  React.useEffect(() => {
    if (!liveParsed?.valid || !liveParsed.isWildcard) {
      setWildcardAck(false);
    }
  }, [liveParsed]);

  const parsedBulk = React.useMemo(() => parseBulkCidrs(bulkText), [bulkText]);
  const validBulk = React.useMemo(() => parsedBulk.filter((i) => i.parsed.valid), [parsedBulk]);
  const invalidBulkCount = parsedBulk.length - validBulk.length;
  const bulkHasWildcard = validBulk.some((i) => i.parsed.valid && i.parsed.isWildcard);

  const currentIpParsed = React.useMemo(() => parseCidr(currentIp), [currentIp]);
  const currentIpNormalized = currentIpParsed.valid ? currentIpParsed.normalized : `${currentIp}/32`;
  const hasCurrentIp = rules.some((r) => {
    const p = parseCidr(r.cidr);
    return p.valid && p.normalized === currentIpNormalized;
  });

  const activeWildcardRules = React.useMemo(
    () =>
      rules.filter((r) => {
        if (!r.enabled) return false;
        const p = parseCidr(r.cidr);
        return p.valid && p.isWildcard;
      }),
    [rules],
  );

  const enabledCount = rules.filter((r) => r.enabled).length;

  const isDuplicateDraft =
    liveParsed?.valid === true &&
    rules.some((r) => {
      const p = parseCidr(r.cidr);
      return p.valid && p.normalized === liveParsed.normalized;
    });

  const canAddDraft = liveParsed?.valid === true && !isDuplicateDraft && (!liveParsed.isWildcard || wildcardAck);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveParsed?.valid || !canAddDraft) return;
    const rule: IpRule = {
      id: nextRuleId(),
      cidr: liveParsed.normalized,
      label: labelInput.trim() || (liveParsed.isWildcard ? "Open wildcard ingress" : "Allowed range"),
      enabled: true,
      createdAt: "Just now",
    };
    updateRules((prev) => [rule, ...prev]);
    setCidrInput("");
    setLabelInput("");
    setWildcardAck(false);
  };

  const handleAddCurrentIp = () => {
    if (hasCurrentIp || !currentIpParsed.valid) return;
    updateRules((prev) => [
      {
        id: nextRuleId(),
        cidr: currentIpParsed.normalized,
        label: "Current workstation",
        enabled: true,
        createdAt: "Just now",
        lastMatchedAt: "Just now",
      },
      ...prev,
    ]);
  };

  const handleToggleRule = (id: string, enabled: boolean) => {
    updateRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled } : r)));
  };

  const handleDisableWildcards = () => {
    const wildcardIds = new Set(activeWildcardRules.map((r) => r.id));
    updateRules((prev) => prev.map((r) => (wildcardIds.has(r.id) ? { ...r, enabled: false } : r)));
  };

  const handleDeleteRule = (id: string) => {
    updateRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleBulkImport = () => {
    if (validBulk.length === 0 || (bulkHasWildcard && !bulkWildcardAck)) return;
    updateRules((prev) => {
      const existingSet = new Set(
        prev.map((r) => {
          const p = parseCidr(r.cidr);
          return p.valid ? p.normalized : r.cidr;
        }),
      );
      const additions: IpRule[] = [];
      for (const item of validBulk) {
        if (!item.parsed.valid) continue;
        if (existingSet.has(item.parsed.normalized)) continue;
        existingSet.add(item.parsed.normalized);
        additions.push({
          id: nextRuleId(),
          cidr: item.parsed.normalized,
          label: item.label,
          enabled: true,
          createdAt: "Just now",
        });
      }
      return [...additions, ...prev];
    });
    setBulkText("");
    setBulkWildcardAck(false);
    setBulkOpen(false);
  };

  return (
    <section
      data-slot="ip-allowlist"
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
            <Badge
              variant="outline"
              className={cn(
                "gap-1 tabular-nums",
                activeWildcardRules.length > 0
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-success/30 bg-success/10 text-success",
              )}
            >
              {activeWildcardRules.length > 0 ? <ShieldAlert className="size-3" /> : <ShieldCheck className="size-3" />}
              {enabledCount} / {rules.length} active
            </Badge>
          </div>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddCurrentIp}
            disabled={hasCurrentIp || !currentIpParsed.valid}
          >
            {hasCurrentIp ? <Check className="size-3.5 text-success" /> : <Globe className="size-3.5" />}
            {hasCurrentIp ? "Current IP added" : `Add current IP (${currentIp})`}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
            <ClipboardPaste className="size-3.5" />
            Bulk paste
          </Button>
        </div>
      </div>

      {/* Active wildcard exposure warning banner */}
      <AnimatePresence initial={false}>
        {activeWildcardRules.length > 0 ? (
          <motion.div
            key="wildcard-warning"
            data-slot="ip-allowlist-wildcard-banner"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={m.transition.fast}
            className="overflow-hidden border-b border-destructive/30 bg-destructive/10"
          >
            <div className="flex flex-col gap-2.5 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-destructive">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">Public wildcard exposure detected</p>
                  <p className="opacity-90">
                    {activeWildcardRules.map((r) => r.cidr).join(", ")} permits traffic from every IP address on the
                    internet, bypassing IP allowlist enforcement.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="xs"
                onClick={handleDisableWildcards}
                className="shrink-0"
              >
                Disable wildcard
              </Button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Add rule bar with live CIDR parser */}
      <form
        onSubmit={handleAddRule}
        className="space-y-2.5 border-b border-line bg-surface-sunken/40 surface-sunken px-5 py-3.5"
      >
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]">
          <div className="relative min-w-0">
            <Input
              value={cidrInput}
              onChange={(e) => setCidrInput(e.target.value)}
              placeholder="192.168.1.0/24 or 2001:db8::/32"
              aria-label="IP address or CIDR range"
              aria-invalid={liveParsed?.valid === false || isDuplicateDraft || undefined}
              className="h-9 font-mono text-xs"
            />
          </div>
          <Input
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="Label (e.g. Office NAT, CI runners)"
            aria-label="Rule label"
            className="h-9 text-xs"
          />
          <Button type="submit" size="sm" className="h-9" disabled={!canAddDraft}>
            <Plus className="size-3.5" />
            Add rule
          </Button>
        </div>

        {/* Live CIDR readout */}
        {liveParsed ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {liveParsed.valid ? (
              <>
                <Badge variant="outline" className="font-mono text-[10px]">
                  IPv{liveParsed.version}
                </Badge>
                <span className="font-mono text-foreground">{liveParsed.normalized}</span>
                <Badge
                  variant="secondary"
                  className={cn(
                    "tabular-nums",
                    liveParsed.isWildcard && "border-destructive/30 bg-destructive/10 text-destructive",
                  )}
                >
                  <Network className="size-3" />
                  {liveParsed.hostCountLabel}
                </Badge>
                {isDuplicateDraft ? (
                  <span className="text-warning-ink dark:text-warning">Already in allowlist</span>
                ) : null}
              </>
            ) : (
              <span className="inline-flex items-center gap-1 text-destructive">
                <AlertTriangle className="size-3.5" />
                {liveParsed.error}
              </span>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Accepts single IPs (auto-normalized to <code>/32</code> or <code>/128</code>) and IPv4/IPv6 CIDR blocks.
          </p>
        )}

        {/* Explicit wildcard acknowledgement gate */}
        <AnimatePresence initial={false}>
          {liveParsed?.valid && liveParsed.isWildcard && !isDuplicateDraft ? (
            <motion.div
              key="draft-wildcard-gate"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={m.transition.fast}
              className="overflow-hidden"
            >
              <label
                htmlFor="ip-draft-wildcard-ack"
                className="flex cursor-pointer items-start gap-2.5 rounded-(--field-radius) border border-destructive/35 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <Checkbox
                  id="ip-draft-wildcard-ack"
                  checked={wildcardAck}
                  onCheckedChange={(v) => setWildcardAck(v === true)}
                  className="mt-0.5"
                />
                <span>
                  <strong>Wildcard warning:</strong> <code>{liveParsed.normalized}</code> allows{" "}
                  <strong>{liveParsed.hostCountLabel}</strong> (all public traffic). Acknowledge to permit adding this
                  rule.
                </span>
              </label>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </form>

      {/* Rules list */}
      <div className="divide-y divide-line">
        <AnimatePresence initial={false}>
          {rules.map((rule) => {
            const parsed = parseCidr(rule.cidr);
            const isWildcard = parsed.valid && parsed.isWildcard;
            return (
              <motion.div
                key={rule.id}
                layout="position"
                initial={{ opacity: 0, y: m.reduced ? 0 : -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                transition={m.transition.fast}
                data-slot="ip-allowlist-row"
                className={cn(
                  "flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:justify-between",
                  !rule.enabled && "opacity-60",
                  isWildcard && rule.enabled && "bg-destructive/5",
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Switch
                    checked={rule.enabled}
                    onCheckedChange={(checked) => handleToggleRule(rule.id, checked)}
                    aria-label={`Toggle ${rule.cidr}`}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-xs font-semibold text-foreground">{rule.cidr}</code>
                      {parsed.valid ? (
                        <>
                          <Badge variant="outline" className="font-mono text-[10px]">
                            IPv{parsed.version}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "text-[10px] tabular-nums",
                              isWildcard && "bg-destructive/15 text-destructive",
                            )}
                          >
                            {parsed.hostCountLabel}
                          </Badge>
                        </>
                      ) : (
                        <Badge variant="destructive" className="text-[10px]">
                          Invalid CIDR
                        </Badge>
                      )}
                      {isWildcard ? (
                        <Badge variant="outline" className="gap-1 border-destructive/40 text-[10px] text-destructive">
                          <AlertTriangle className="size-2.5" />
                          Open to all
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="text-foreground/90">{rule.label}</span>
                      {rule.lastMatchedAt ? ` · Last matched ${rule.lastMatchedAt}` : null}
                      {!rule.lastMatchedAt && rule.createdAt ? ` · Added ${rule.createdAt}` : null}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-1">
                  <CopyButton value={rule.cidr} label={`Copy ${rule.cidr}`} variant="ghost" size="sm" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleDeleteRule(rule.id)}
                    aria-label={`Delete ${rule.cidr}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {rules.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-muted-foreground">
            No allowlist rules configured. Add your current IP or paste CIDR blocks above.
          </div>
        ) : null}
      </div>

      {/* Bulk paste dialog */}
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Bulk paste IPs &amp; CIDRs</DialogTitle>
            <DialogDescription>
              Paste one IPv4/IPv6 CIDR per line (or comma-separated). Append <code># label</code> to name a rule.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              rows={6}
              placeholder={
                "203.0.113.10/32 # CI Runner 1\n198.51.100.0/24 # Office NAT\n2001:db8:abcd::/48 # IPv6 Edge"
              }
              className="min-h-32 font-mono text-xs"
            />

            {parsedBulk.length > 0 ? (
              <div className="space-y-2 rounded-(--field-radius) border border-line bg-surface-sunken/50 surface-sunken p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground tabular-nums">
                    {validBulk.length} valid CIDR{validBulk.length === 1 ? "" : "s"}
                  </span>
                  {invalidBulkCount > 0 ? (
                    <span className="text-destructive tabular-nums">{invalidBulkCount} invalid (will be skipped)</span>
                  ) : null}
                </div>
                <div className="max-h-28 space-y-1 overflow-y-auto font-mono text-[11px]">
                  {parsedBulk.slice(0, 8).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2">
                      <span className={item.parsed.valid ? "text-foreground" : "text-destructive line-through"}>
                        {item.parsed.valid ? item.parsed.normalized : item.raw}
                      </span>
                      <span className="text-muted-foreground">
                        {item.parsed.valid ? item.parsed.hostCountLabel : item.parsed.error}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {bulkHasWildcard ? (
              <label
                htmlFor="ip-bulk-wildcard-ack"
                className="flex cursor-pointer items-start gap-2.5 rounded-(--field-radius) border border-destructive/35 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <Checkbox
                  id="ip-bulk-wildcard-ack"
                  checked={bulkWildcardAck}
                  onCheckedChange={(v) => setBulkWildcardAck(v === true)}
                  className="mt-0.5"
                />
                <span>
                  This import contains a public wildcard range (<code>0.0.0.0/0</code> or <code>::/0</code>).
                  Acknowledge to import it.
                </span>
              </label>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleBulkImport}
              disabled={validBulk.length === 0 || (bulkHasWildcard && !bulkWildcardAck)}
            >
              Import {validBulk.length > 0 ? `${validBulk.length} ` : ""}
              {validBulk.length === 1 ? "rule" : "rules"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
