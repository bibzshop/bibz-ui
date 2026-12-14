"use client";

/**
 * EnvEditor — structured `.env` and secrets manager block.
 *
 * Features: inline add/edit/delete rows, environment scope chips (`Production`,
 * `Preview`, `Development`) with scope filtering, automatic `DitherVeil`
 * masking for secret entries, duplicate & invalid key validation warnings,
 * multi-line `.env` bulk paste dialog, copy/export `.env`, and smooth row
 * transitions driven by `useMotionPreset()`.
 *
 * Props: `value`, `defaultValue`, `onChange`, `title`, `description`, `readOnly`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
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
import { Textarea } from "@/registry/base/ui/textarea";
import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  Download,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { DitherVeil, DitherVeilContent, DitherVeilCopy, DitherVeilTrigger } from "@/registry/fx/ui/dither-veil";

export type EnvScope = "production" | "preview" | "development";

export const ENV_SCOPES: readonly { id: EnvScope; label: string; shortLabel: string }[] = [
  { id: "production", label: "Production", shortLabel: "Prod" },
  { id: "preview", label: "Preview", shortLabel: "Prev" },
  { id: "development", label: "Development", shortLabel: "Dev" },
];

export interface EnvEntry {
  id: string;
  key: string;
  value: string;
  scopes: EnvScope[];
  secret?: boolean;
  comment?: string;
  updatedAt?: string;
}

export interface ParsedEnvLine {
  key: string;
  value: string;
  secret: boolean;
  comment?: string;
}

export interface EnvEditorProps extends Omit<React.ComponentProps<"section">, "defaultValue" | "onChange"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Controlled list of environment variables. */
  value?: EnvEntry[];
  /** Uncontrolled initial variables. Defaults to realistic fixture data. */
  defaultValue?: EnvEntry[];
  /** Called whenever variables are added, edited, imported, or deleted. */
  onChange?: (entries: EnvEntry[]) => void;
  /** Header title. Default `"Environment variables"`. */
  title?: string;
  /** Header subtitle. */
  description?: string;
  /** Disable mutations while preserving inspection & copy. */
  readOnly?: boolean;
}

const SECRET_KEY_RE = /(SECRET|TOKEN|API_KEY|PRIVATE|PASSWORD|PASSWD|AUTH|DSN|SIGNING|CREDENTIAL|WEBHOOK)/i;
const VALID_KEY_RE = /^[A-Z_][A-Z0-9_]*$/;

export function isLikelySecretKey(key: string): boolean {
  return SECRET_KEY_RE.test(key);
}

export function validateEnvKey(key: string): string | null {
  const trimmed = key.trim();
  if (!trimmed) return "Key name is required";
  if (/^[0-9]/.test(trimmed)) return "Cannot start with a digit";
  if (!VALID_KEY_RE.test(trimmed)) return "Use uppercase letters, digits, and underscores";
  return null;
}

function unquoteEnvValue(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if (first === '"' && last === '"') {
      return trimmed
        .slice(1, -1)
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "\r")
        .replace(/\\t/g, "\t")
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, "\\");
    }
    if (first === "'" && last === "'") {
      return trimmed.slice(1, -1);
    }
  }
  // Strip unquoted trailing inline comment (` # ...`)
  const inlineComment = trimmed.search(/\s+#/);
  return inlineComment >= 0 ? trimmed.slice(0, inlineComment).trim() : trimmed;
}

/** Parses `.env` text (`KEY=VALUE`), ignoring comments and stripping quotes. */
export function parseEnvText(text: string): ParsedEnvLine[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const out: ParsedEnvLine[] = [];
  let pendingComment: string | undefined;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      pendingComment = undefined;
      continue;
    }
    if (trimmed.startsWith("#")) {
      pendingComment = trimmed.replace(/^#+\s*/, "").trim() || undefined;
      continue;
    }

    const stripped = trimmed.startsWith("export ") ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = stripped.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = stripped.slice(0, eqIndex).trim();
    const rawVal = stripped.slice(eqIndex + 1);
    const value = unquoteEnvValue(rawVal);

    out.push({
      key,
      value,
      secret: isLikelySecretKey(key),
      comment: pendingComment,
    });
    pendingComment = undefined;
  }

  return out;
}

/** Formats entries into a valid `.env` document. */
export function formatEnvText(entries: EnvEntry[]): string {
  return entries
    .filter((entry) => entry.key.trim().length > 0)
    .map((entry) => {
      const needsQuotes = /[\s#"'\n\r]/.test(entry.value) || entry.value === "";
      const serialized = needsQuotes
        ? `"${entry.value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`
        : entry.value;
      const prefix = entry.comment ? `# ${entry.comment}\n` : "";
      return `${prefix}${entry.key}=${serialized}`;
    })
    .join("\n");
}

export const DEFAULT_ENV_ENTRIES: EnvEntry[] = [
  {
    id: "env-1",
    key: "DATABASE_URL",
    value: "postgres://app_prod:8fK2vP9xQ4mZ@db.internal:5432/core?sslmode=require",
    scopes: ["production", "preview"],
    secret: true,
    updatedAt: "2h ago",
  },
  {
    id: "env-2",
    key: "STRIPE_SECRET_KEY",
    value: "sk_live_51Nx92kLmPq84vRz77cA01eJ2wY9bH",
    scopes: ["production"],
    secret: true,
    updatedAt: "Yesterday",
  },
  {
    id: "env-3",
    key: "NEXT_PUBLIC_APP_URL",
    value: "https://console.bibzshop.dev",
    scopes: ["production", "preview", "development"],
    secret: false,
    updatedAt: "3d ago",
  },
  {
    id: "env-4",
    key: "WEBHOOK_SIGNING_SECRET",
    value: "whsec_4a9f0c2e7b1d83f5920e61c4a8d3e7f1",
    scopes: ["production", "preview"],
    secret: true,
    updatedAt: "5d ago",
  },
  {
    id: "env-5",
    key: "LOG_LEVEL",
    value: "info",
    scopes: ["production", "development"],
    secret: false,
    updatedAt: "1w ago",
  },
];

let envCounter = 100;
function nextEnvId(): string {
  envCounter += 1;
  return `env-${envCounter}`;
}

export function EnvEditor({
  value,
  defaultValue = DEFAULT_ENV_ENTRIES,
  onChange,
  title = "Environment variables",
  description = "Scoped configuration and encrypted secrets synchronized per deployment target.",
  readOnly = false,
  effect = "inherit",
  className,
  ...props
}: EnvEditorProps) {
  const m = useMotionPreset();
  const [uncontrolled, setUncontrolled] = React.useState<EnvEntry[]>(defaultValue);
  const isControlled = value !== undefined;
  const entries = isControlled ? value : uncontrolled;

  const updateEntries = React.useCallback(
    (updater: (prev: EnvEntry[]) => EnvEntry[]) => {
      const next = updater(entries);
      if (!isControlled) setUncontrolled(next);
      onChange?.(next);
    },
    [entries, isControlled, onChange],
  );

  const [scopeFilter, setScopeFilter] = React.useState<EnvScope | "all">("all");
  const [secretsOnly, setSecretsOnly] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [editingSecretId, setEditingSecretId] = React.useState<string | null>(null);

  // Inline quick-add composer state
  const [draftKey, setDraftKey] = React.useState("");
  const [draftValue, setDraftValue] = React.useState("");
  const [draftSecret, setDraftSecret] = React.useState(false);
  const [draftSecretTouched, setDraftSecretTouched] = React.useState(false);
  const [draftScopes, setDraftScopes] = React.useState<EnvScope[]>(["production", "preview", "development"]);

  // Bulk paste dialog state
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [bulkText, setBulkText] = React.useState("");
  const [bulkScopes, setBulkScopes] = React.useState<EnvScope[]>(["production", "preview"]);
  const [bulkReplaceExisting, setBulkReplaceExisting] = React.useState(true);

  const parsedBulk = React.useMemo(() => parseEnvText(bulkText), [bulkText]);

  // Compute duplicate key map (entries that share the same normalized key AND at least one overlapping scope)
  const validationMap = React.useMemo(() => {
    const map = new Map<string, { invalidKey: string | null; duplicate: boolean }>();
    for (const entry of entries) {
      const invalidKey = validateEnvKey(entry.key);
      const normKey = entry.key.trim();
      const duplicate =
        normKey.length > 0 &&
        entries.some(
          (other) =>
            other.id !== entry.id && other.key.trim() === normKey && entry.scopes.some((s) => other.scopes.includes(s)),
        );
      map.set(entry.id, { invalidKey, duplicate });
    }
    return map;
  }, [entries]);

  const issueCounts = React.useMemo(() => {
    let invalid = 0;
    let duplicates = 0;
    for (const info of validationMap.values()) {
      if (info.invalidKey) invalid += 1;
      if (info.duplicate) duplicates += 1;
    }
    return { invalid, duplicates, total: invalid + duplicates };
  }, [validationMap]);

  const scopeCounts = React.useMemo(() => {
    const counts: Record<EnvScope | "all", number> = {
      all: entries.length,
      production: 0,
      preview: 0,
      development: 0,
    };
    for (const entry of entries) {
      for (const s of entry.scopes) counts[s] += 1;
    }
    return counts;
  }, [entries]);

  const filteredEntries = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (scopeFilter !== "all" && !entry.scopes.includes(scopeFilter)) return false;
      if (secretsOnly && !entry.secret) return false;
      if (q && !entry.key.toLowerCase().includes(q) && (entry.secret || !entry.value.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [entries, scopeFilter, secretsOnly, query]);

  const serializedEnv = React.useMemo(() => formatEnvText(filteredEntries), [filteredEntries]);

  const handleDraftKeyChange = (nextKey: string) => {
    setDraftKey(nextKey);
    if (!draftSecretTouched) {
      setDraftSecret(isLikelySecretKey(nextKey));
    }
  };

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    const cleanKey = draftKey.trim();
    if (!cleanKey) return;
    const scopesToUse: EnvScope[] = draftScopes.length > 0 ? draftScopes : ["development"];
    const nextEntry: EnvEntry = {
      id: nextEnvId(),
      key: cleanKey,
      value: draftValue,
      scopes: scopesToUse,
      secret: draftSecret,
      updatedAt: "Just now",
    };
    updateEntries((prev) => [nextEntry, ...prev]);
    setDraftKey("");
    setDraftValue("");
    setDraftSecret(false);
    setDraftSecretTouched(false);
  };

  const toggleDraftScope = (scope: EnvScope) => {
    setDraftScopes((prev) => {
      if (prev.includes(scope)) {
        return prev.length > 1 ? prev.filter((s) => s !== scope) : prev;
      }
      return [...prev, scope];
    });
  };

  const handleUpdateEntry = (id: string, patch: Partial<EnvEntry>) => {
    if (readOnly) return;
    updateEntries((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, ...patch, updatedAt: "Just now" } : entry)),
    );
  };

  const handleToggleEntryScope = (id: string, scope: EnvScope) => {
    if (readOnly) return;
    updateEntries((prev) =>
      prev.map((entry) => {
        if (entry.id !== id) return entry;
        const has = entry.scopes.includes(scope);
        if (has && entry.scopes.length <= 1) return entry;
        const scopes = has ? entry.scopes.filter((s) => s !== scope) : [...entry.scopes, scope];
        return { ...entry, scopes, updatedAt: "Just now" };
      }),
    );
  };

  const handleDeleteEntry = (id: string) => {
    if (readOnly) return;
    if (editingSecretId === id) setEditingSecretId(null);
    updateEntries((prev) => prev.filter((entry) => entry.id !== id));
  };

  const handleBulkImport = () => {
    if (readOnly || parsedBulk.length === 0) return;
    const targetScopes: EnvScope[] = bulkScopes.length > 0 ? bulkScopes : ["development"];
    updateEntries((prev) => {
      const next = [...prev];
      for (const item of parsedBulk) {
        const existingIndex = bulkReplaceExisting
          ? next.findIndex((e) => e.key.trim() === item.key && e.scopes.some((s) => targetScopes.includes(s)))
          : -1;
        if (existingIndex >= 0) {
          const existing = next[existingIndex]!;
          const mergedScopes = Array.from(new Set([...existing.scopes, ...targetScopes]));
          next[existingIndex] = {
            ...existing,
            value: item.value,
            secret: existing.secret || item.secret,
            scopes: mergedScopes,
            comment: item.comment ?? existing.comment,
            updatedAt: "Just now",
          };
        } else {
          next.unshift({
            id: nextEnvId(),
            key: item.key,
            value: item.value,
            scopes: targetScopes,
            secret: item.secret,
            comment: item.comment,
            updatedAt: "Just now",
          });
        }
      }
      return next;
    });
    setBulkText("");
    setBulkOpen(false);
  };

  const handleExportEnv = () => {
    if (typeof window === "undefined" || typeof Blob === "undefined" || typeof URL.createObjectURL !== "function") {
      return;
    }
    const blob = new Blob([`${serializedEnv}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = scopeFilter === "all" ? ".env" : `.env.${scopeFilter}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const secretCount = entries.filter((e) => e.secret).length;

  return (
    <section
      data-slot="env-editor"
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
            <Badge variant="secondary" className="tabular-nums">
              {entries.length} {entries.length === 1 ? "var" : "vars"}
            </Badge>
            <Badge variant="outline" className="gap-1 tabular-nums text-muted-foreground">
              <Lock className="size-3" />
              {secretCount} secrets
            </Badge>
            {issueCounts.total > 0 ? (
              <Badge
                variant="outline"
                className="gap-1 border-warning/40 bg-warning/15 text-warning-ink dark:text-warning tabular-nums"
              >
                <AlertTriangle className="size-3" />
                {issueCounts.total} {issueCounts.total === 1 ? "warning" : "warnings"}
              </Badge>
            ) : null}
          </div>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {!readOnly ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
              <ClipboardPaste className="size-3.5" />
              Bulk paste .env
            </Button>
          ) : null}
          <CopyButton
            value={serializedEnv}
            label="Copy .env"
            copiedLabel="Copied .env"
            variant="outline"
            size="sm"
            disabled={filteredEntries.length === 0}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportEnv}
            disabled={filteredEntries.length === 0}
          >
            <Download className="size-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Scope filters & search */}
      <div className="flex flex-col gap-2.5 border-b border-line bg-surface-sunken/50 surface-sunken px-5 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by environment scope">
          <button
            type="button"
            role="tab"
            aria-selected={scopeFilter === "all"}
            onClick={() => setScopeFilter("all")}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
              scopeFilter === "all"
                ? "border-primary/30 bg-primary text-primary-foreground"
                : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
            )}
          >
            All
            <span className="opacity-75 tabular-nums">{scopeCounts.all}</span>
          </button>
          {ENV_SCOPES.map((scope) => {
            const active = scopeFilter === scope.id;
            return (
              <button
                key={scope.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScopeFilter(scope.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/30 bg-primary text-primary-foreground"
                    : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
                )}
              >
                {scope.label}
                <span className="opacity-75 tabular-nums">{scopeCounts[scope.id]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1 md:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter keys…"
              aria-label="Filter environment variables"
              className="h-8 pl-8 font-mono text-xs"
            />
          </div>
          <button
            type="button"
            aria-pressed={secretsOnly}
            onClick={() => setSecretsOnly((v) => !v)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-(--button-radius) border px-2.5 text-xs font-medium transition-colors",
              secretsOnly
                ? "border-primary/40 bg-primary/10 text-foreground"
                : "border-line bg-surface-raised text-muted-foreground hover:text-foreground",
            )}
          >
            <Lock className="size-3" />
            Secrets
          </button>
        </div>
      </div>

      {/* Validation banner */}
      <AnimatePresence initial={false}>
        {issueCounts.total > 0 ? (
          <motion.div
            key="env-warnings"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={m.transition.fast}
            className="overflow-hidden border-b border-warning/30 bg-warning/15"
          >
            <div className="flex items-center gap-2.5 px-5 py-2.5 text-xs text-warning-ink dark:text-warning">
              <AlertTriangle className="size-4 shrink-0" />
              <span>
                {issueCounts.duplicates > 0
                  ? `${issueCounts.duplicates} duplicate key conflict${issueCounts.duplicates > 1 ? "s" : ""} across overlapping scopes.`
                  : null}{" "}
                {issueCounts.invalid > 0
                  ? `${issueCounts.invalid} key name${issueCounts.invalid > 1 ? "s" : ""} violate POSIX UPPER_SNAKE_CASE format.`
                  : null}
              </span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Quick-add composer */}
      {!readOnly ? (
        <form
          onSubmit={handleAddRow}
          className="grid gap-2.5 border-b border-line bg-background/40 px-5 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto]"
        >
          <Input
            value={draftKey}
            onChange={(e) => handleDraftKeyChange(e.target.value)}
            placeholder="NEW_VARIABLE_KEY"
            aria-label="New variable key"
            className="h-8 font-mono text-xs uppercase"
          />
          <Input
            type={draftSecret ? "password" : "text"}
            value={draftValue}
            onChange={(e) => setDraftValue(e.target.value)}
            placeholder={draftSecret ? "Secret value…" : "Value…"}
            aria-label="New variable value"
            className="h-8 font-mono text-xs"
          />
          <div className="flex flex-wrap items-center gap-1">
            {ENV_SCOPES.map((scope) => {
              const selected = draftScopes.includes(scope.id);
              return (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => toggleDraftScope(scope.id)}
                  aria-pressed={selected}
                  className={cn(
                    "inline-flex h-8 items-center rounded-(--button-radius) border px-2 text-[11px] font-medium transition-colors",
                    selected
                      ? "border-primary/35 bg-primary/10 text-foreground"
                      : "border-line bg-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {scope.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setDraftSecret((v) => !v);
                setDraftSecretTouched(true);
              }}
              aria-pressed={draftSecret}
              title={draftSecret ? "Stored as secret (DitherVeil)" : "Stored as plain text"}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-(--button-radius) border px-2 text-[11px] font-medium transition-colors",
                draftSecret
                  ? "border-warning/40 bg-warning/15 text-warning-ink dark:text-warning"
                  : "border-line bg-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {draftSecret ? <Lock className="size-3" /> : <LockOpen className="size-3" />}
              Secret
            </button>
          </div>
          <Button type="submit" size="sm" className="h-8" disabled={!draftKey.trim()}>
            <Plus className="size-3.5" />
            Add
          </Button>
        </form>
      ) : null}

      {/* Variable rows */}
      <div className="divide-y divide-line">
        <AnimatePresence initial={false}>
          {filteredEntries.map((entry) => {
            const validation = validationMap.get(entry.id);
            const hasWarning = Boolean(validation?.invalidKey || validation?.duplicate);
            const isEditingSecret = editingSecretId === entry.id;

            return (
              <motion.div
                key={entry.id}
                layout="position"
                initial={{ opacity: 0, y: m.reduced ? 0 : -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                transition={m.transition.fast}
                data-slot="env-editor-row"
                className={cn(
                  "grid gap-3 px-5 py-3 transition-colors hover:bg-muted/25 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.55fr)_auto]",
                  hasWarning && "bg-warning/5",
                )}
              >
                {/* Key column */}
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={entry.key}
                      readOnly={readOnly}
                      onChange={(e) => handleUpdateEntry(entry.id, { key: e.target.value })}
                      aria-label={`Key for ${entry.key || "variable"}`}
                      aria-invalid={hasWarning || undefined}
                      className="h-8 font-mono text-xs font-medium"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {validation?.invalidKey ? (
                      <span className="inline-flex items-center gap-1 text-destructive">
                        <AlertTriangle className="size-3" />
                        {validation.invalidKey}
                      </span>
                    ) : null}
                    {validation?.duplicate ? (
                      <span className="inline-flex items-center gap-1 text-warning-ink dark:text-warning">
                        <AlertTriangle className="size-3" />
                        Duplicate in overlapping scope
                      </span>
                    ) : null}
                    {!hasWarning && entry.updatedAt ? (
                      <span className="text-muted-foreground">Updated {entry.updatedAt}</span>
                    ) : null}
                  </div>
                </div>

                {/* Value column (DitherVeil for secrets, inline input for plain or active edit) */}
                <div className="min-w-0">
                  {entry.secret && !isEditingSecret ? (
                    <div className="flex items-center gap-1.5">
                      <DitherVeil
                        value={entry.value}
                        autoLockMs={8000}
                        className="min-w-0 flex-1 rounded-(--field-radius) border-input bg-field p-1 shadow-(--field-shadow)"
                      >
                        <DitherVeilContent className="px-2 py-0.5 font-mono text-xs text-foreground">
                          {entry.value || "(empty)"}
                        </DitherVeilContent>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <DitherVeilTrigger className="size-6" />
                          <DitherVeilCopy className="size-6" />
                        </div>
                      </DitherVeil>
                      {!readOnly ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setEditingSecretId(entry.id)}
                          aria-label={`Edit secret ${entry.key}`}
                          title="Edit secret value"
                          className="shrink-0 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <Input
                        value={entry.value}
                        readOnly={readOnly}
                        onChange={(e) => handleUpdateEntry(entry.id, { value: e.target.value })}
                        aria-label={`Value for ${entry.key || "variable"}`}
                        className="h-8 font-mono text-xs"
                      />
                      {isEditingSecret ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          onClick={() => setEditingSecretId(null)}
                          aria-label="Finish editing secret"
                          title="Done editing"
                        >
                          <Check className="size-3.5" />
                        </Button>
                      ) : (
                        <CopyButton value={entry.value} label={`Copy ${entry.key}`} variant="ghost" size="sm" />
                      )}
                    </div>
                  )}
                </div>

                {/* Scopes & row actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
                  <div className="flex items-center gap-1">
                    {ENV_SCOPES.map((scope) => {
                      const active = entry.scopes.includes(scope.id);
                      return (
                        <button
                          key={scope.id}
                          type="button"
                          disabled={readOnly}
                          aria-pressed={active}
                          onClick={() => handleToggleEntryScope(entry.id, scope.id)}
                          className={cn(
                            "inline-flex h-6 items-center rounded-(--badge-radius) border px-2 text-[11px] font-medium transition-colors disabled:opacity-60",
                            active
                              ? scope.id === "production"
                                ? "border-info/35 bg-info/10 text-info"
                                : scope.id === "preview"
                                  ? "border-primary/30 bg-primary/10 text-foreground"
                                  : "border-line bg-secondary text-secondary-foreground"
                              : "border-transparent bg-transparent text-muted-foreground/60 hover:border-line hover:text-muted-foreground",
                          )}
                        >
                          {scope.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {!readOnly ? (
                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          if (entry.secret && isEditingSecret) setEditingSecretId(null);
                          handleUpdateEntry(entry.id, { secret: !entry.secret });
                        }}
                        aria-label={entry.secret ? `Unmark ${entry.key} as secret` : `Mark ${entry.key} as secret`}
                        title={entry.secret ? "Secret (veiled)" : "Mark as secret"}
                        className={cn(entry.secret ? "text-warning-ink dark:text-warning" : "text-muted-foreground")}
                      >
                        {entry.secret ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleDeleteEntry(entry.id)}
                        aria-label={`Delete ${entry.key}`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredEntries.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-muted-foreground">
            {entries.length === 0
              ? "No environment variables configured yet. Add one above or bulk paste a .env file."
              : "No variables match your current scope or search filter."}
          </div>
        ) : null}
      </div>

      {/* Bulk paste .env dialog */}
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Bulk paste .env</DialogTitle>
            <DialogDescription>
              Paste KEY=VALUE lines below. Quotes, <code>export</code> prefixes, and comments are handled automatically.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              rows={7}
              placeholder={
                '# Paste .env contents\nDATABASE_URL="postgres://user:pass@host/db"\nAPI_SECRET_KEY=sk_live_example\nLOG_LEVEL=debug'
              }
              className="min-h-36 font-mono text-xs"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">Target scopes:</span>
                {ENV_SCOPES.map((scope) => {
                  const selected = bulkScopes.includes(scope.id);
                  return (
                    <button
                      key={scope.id}
                      type="button"
                      onClick={() =>
                        setBulkScopes((prev) =>
                          prev.includes(scope.id)
                            ? prev.length > 1
                              ? prev.filter((s) => s !== scope.id)
                              : prev
                            : [...prev, scope.id],
                        )
                      }
                      className={cn(
                        "inline-flex h-6 items-center rounded-(--badge-radius) border px-2 text-[11px] font-medium transition-colors",
                        selected
                          ? "border-primary/35 bg-primary/10 text-foreground"
                          : "border-line text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {scope.label}
                    </button>
                  );
                })}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground">
                <input
                  type="checkbox"
                  checked={bulkReplaceExisting}
                  onChange={(e) => setBulkReplaceExisting(e.target.checked)}
                  className="accent-primary"
                />
                Overwrite matching keys
              </label>
            </div>

            {parsedBulk.length > 0 ? (
              <div className="flex items-center justify-between rounded-(--field-radius) border border-line bg-surface-sunken/60 surface-sunken px-3 py-2 text-xs">
                <span className="text-foreground">
                  Detected <strong className="tabular-nums">{parsedBulk.length}</strong>{" "}
                  {parsedBulk.length === 1 ? "variable" : "variables"} (
                  <span className="tabular-nums">{parsedBulk.filter((p) => p.secret).length}</span> auto-marked secret)
                </span>
                <button
                  type="button"
                  onClick={() => setBulkText("")}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                  Clear
                </button>
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleBulkImport} disabled={parsedBulk.length === 0}>
              Import {parsedBulk.length > 0 ? `${parsedBulk.length} ` : ""}
              {parsedBulk.length === 1 ? "variable" : "variables"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
