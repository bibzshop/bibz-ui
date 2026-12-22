"use client";

/**
 * EnvEditor — the environment variables of a project: each row says the name, what it holds (secrets
 * stay hidden) and where it applies, and opens on the rest. One at a time, or a whole `.env` pasted.
 *
 * Props: `value` / `defaultValue` / `onChange` (`EnvEntry[]`), `readOnly`, `loading`, `error`,
 * `onRetry`, `title`, `description`. Also exported: `parseEnvText`, `formatEnvText`, `validateEnvKey`.
 */
import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/base/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Field, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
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
import { ClipboardPaste, Copy, Download, MoreHorizontal, Plus, SearchX, Variable } from "@/registry/core/lib/icons";
import type { EffectProp } from "@/registry/core/lib/utils";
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
  /** Skeleton rows instead of the list. */
  loading?: boolean;
  /** Said instead of the list, with a way to try again. */
  error?: React.ReactNode;
  onRetry?: () => void;
}

const SECRET_KEY_RE = /(SECRET|TOKEN|API_KEY|PRIVATE|PASSWORD|PASSWD|AUTH|DSN|SIGNING|CREDENTIAL|WEBHOOK)/i;
const VALID_KEY_RE = /^[A-Z_][A-Z0-9_]*$/;

export function isLikelySecretKey(key: string): boolean {
  return SECRET_KEY_RE.test(key);
}

export function validateEnvKey(key: string): string | null {
  const trimmed = key.trim();
  if (!trimmed) return "Give it a name";
  if (/^[0-9]/.test(trimmed)) return "It cannot start with a digit";
  if (!VALID_KEY_RE.test(trimmed)) return "Capital letters, digits and _ only";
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
    updatedAt: "yesterday",
  },
  {
    id: "env-3",
    key: "NEXT_PUBLIC_APP_URL",
    value: "https://console.halden.io",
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

/** Unique across page loads: a counter would start again and meet the ids already saved. */
function nextEnvId(): string {
  // `randomUUID` only exists on https and localhost.
  return `env-${crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-")}`;
}

const SCOPE_IDS = ENV_SCOPES.map((scope) => scope.id);

function scopeText(scopes: readonly EnvScope[]): string {
  if (scopes.length === ENV_SCOPES.length) return "Everywhere";
  return ENV_SCOPES.filter((scope) => scopes.includes(scope.id))
    .map((scope) => scope.label)
    .join(", ");
}

/** What is wrong with a variable, in two or three words: a bad name, or a name used twice in one place. */
function issueOf(entry: EnvEntry, all: readonly EnvEntry[]): string | null {
  if (validateEnvKey(entry.key)) return "Not a valid name";
  const twin = all.some(
    (other) =>
      other.id !== entry.id &&
      other.key.trim() === entry.key.trim() &&
      other.scopes.some((s) => entry.scopes.includes(s)),
  );
  return twin ? "Defined twice" : null;
}

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function EnvEditor({
  value,
  defaultValue = DEFAULT_ENV_ENTRIES,
  onChange,
  title = "Environment variables",
  description = "Read at build and run time. A change applies from the next deployment.",
  readOnly = false,
  loading,
  error,
  onRetry,
  effect = "inherit",
  ...props
}: EnvEditorProps) {
  const [uncontrolled, setUncontrolled] = React.useState<EnvEntry[]>(defaultValue);
  const entries = value ?? uncontrolled;
  const setEntries = (next: EnvEntry[]) => {
    if (value === undefined) setUncontrolled(next);
    onChange?.(next);
  };
  const [scope, setScope] = React.useState<EnvScope | "all">("all");
  const [query, setQuery] = React.useState("");
  /** The variable in the dialog: `"new"`, or the one being changed. */
  const [editing, setEditing] = React.useState<EnvEntry | "new">();
  const [pasting, setPasting] = React.useState(false);

  const needle = query.trim().toLowerCase();
  const shown = entries.filter(
    (entry) =>
      (scope === "all" || entry.scopes.includes(scope)) &&
      // A secret is never found by its value: that would tell what it holds.
      (!needle ||
        entry.key.toLowerCase().includes(needle) ||
        (!entry.secret && entry.value.toLowerCase().includes(needle))),
  );
  const file = scope === "all" ? ".env" : `.env.${scope}`;
  const inScope = () => formatEnvText(entries.filter((entry) => scope === "all" || entry.scopes.includes(scope)));

  const save = (entry: EnvEntry) => {
    const known = entries.some((other) => other.id === entry.id);
    setEntries(known ? entries.map((other) => (other.id === entry.id ? entry : other)) : [entry, ...entries]);
    setEditing(undefined);
  };

  const importAll = (lines: readonly ParsedEnvLine[], scopes: EnvScope[]) => {
    let next = [...entries];
    for (const line of lines) {
      const touched = next.filter(
        (entry) => entry.key.trim() === line.key && entry.scopes.some((s) => scopes.includes(s)),
      );
      // An entry that also applies elsewhere keeps its value there: only one all in the pasted places is replaced.
      const replaced = touched.find((entry) => entry.scopes.every((s) => scopes.includes(s)));
      const before = replaced ?? touched[0];
      const entry: EnvEntry = {
        id: replaced?.id ?? nextEnvId(),
        key: line.key,
        value: line.value,
        scopes: SCOPE_IDS.filter((id) => scopes.includes(id)),
        secret: before?.secret || line.secret,
        updatedAt: "just now",
      };
      const comment = line.comment ?? before?.comment;
      if (comment) entry.comment = comment;
      next = next.flatMap((other) => {
        if (other === replaced) return [entry];
        if (!touched.includes(other)) return [other];
        const left = other.scopes.filter((s) => !scopes.includes(s));
        return left.length ? [{ ...other, scopes: left }] : [];
      });
      if (!replaced) next.unshift(entry);
    }
    setEntries(next);
    setPasting(false);
  };

  return (
    <Panel
      data-slot="env-editor"
      title={title}
      meta={loading || error || entries.length === 0 ? undefined : entries.length}
      description={description}
      effect={effect}
      action={
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Import and export"
                className="order-last"
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {readOnly ? null : (
                <>
                  <DropdownMenuItem onSelect={() => setPasting(true)}>
                    <ClipboardPaste />
                    Paste a .env file
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(inScope())}>
                <Copy />
                Copy as {file}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download(inScope(), file)}>
                <Download />
                Download {file}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {readOnly ? null : (
            <Button type="button" size="sm" onClick={() => setEditing("new")}>
              <Plus />
              Add variable
            </Button>
          )}
        </>
      }
      {...props}
    >
      <PanelState loading={loading} error={error} onRetry={onRetry}>
        {entries.length === 0 ? (
          <PanelEmpty
            icon={<Variable />}
            title="No variable yet"
            description="Add them one by one, or paste the .env file you already have."
            action={
              readOnly ? null : (
                <Button type="button" size="sm" variant="outline" onClick={() => setPasting(true)}>
                  Paste a .env file
                </Button>
              )
            }
          />
        ) : (
          <>
            <PanelToolbar>
              <SegmentedControl
                label="Environment"
                options={[{ value: "all", label: "All" }, ...ENV_SCOPES.map(({ id, label }) => ({ value: id, label }))]}
                value={scope}
                onValueChange={setScope}
              />
              <SearchInput
                size="sm"
                value={query}
                onValueChange={setQuery}
                placeholder="Search"
                aria-label="Search variables"
                className="@lg/panel:w-48"
              />
            </PanelToolbar>
            {shown.length === 0 ? (
              <PanelEmpty
                icon={<SearchX />}
                title="No variable matches"
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setScope("all");
                    }}
                  >
                    Show all variables
                  </Button>
                }
              />
            ) : (
              <PanelList>
                {shown.map((entry) => {
                  const issue = issueOf(entry, entries);
                  return (
                    <PanelRow
                      key={entry.id}
                      data-slot="env-editor-row"
                      title={<span className="font-mono text-[13px]">{entry.key}</span>}
                      badge={
                        issue ? (
                          <Badge variant="outline" className="border-warning/40 text-warning">
                            {issue}
                          </Badge>
                        ) : null
                      }
                      description={
                        entry.secret ? "Secret" : <span className="font-mono">{entry.value || "Empty"}</span>
                      }
                      aside={scopeText(entry.scopes)}
                    >
                      <div className="space-y-4">
                        <DitherVeil
                          value={entry.value}
                          defaultRevealed={!entry.secret}
                          autoLockMs={entry.secret ? 12_000 : 0}
                          className="w-full rounded-(--field-radius) bg-surface-sunken p-1"
                        >
                          <DitherVeilContent className="min-h-6 px-2 py-1 font-mono text-xs break-all">
                            {entry.value || " "}
                          </DitherVeilContent>
                          {entry.secret ? <DitherVeilTrigger className="size-7" /> : null}
                          <DitherVeilCopy className="size-7" />
                        </DitherVeil>
                        <PanelFacts>
                          {entry.comment ? <PanelFact label="Note">{entry.comment}</PanelFact> : null}
                          {entry.updatedAt ? <PanelFact label="Changed">{entry.updatedAt}</PanelFact> : null}
                          {readOnly ? null : (
                            <div className="col-span-2 flex items-center gap-2 self-end @2xl/panel:ms-auto">
                              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(entry)}>
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setEntries(entries.filter((other) => other.id !== entry.id))}
                              >
                                Delete
                              </Button>
                            </div>
                          )}
                        </PanelFacts>
                      </div>
                    </PanelRow>
                  );
                })}
              </PanelList>
            )}
          </>
        )}
      </PanelState>

      <Dialog open={editing !== undefined} onOpenChange={(open) => (open ? undefined : setEditing(undefined))}>
        {editing ? (
          <VariableForm
            key={editing === "new" ? "new" : editing.id}
            entry={editing === "new" ? undefined : editing}
            entries={entries}
            onCancel={() => setEditing(undefined)}
            onSave={save}
          />
        ) : null}
      </Dialog>
      <PasteDialog open={pasting} onOpenChange={setPasting} entries={entries} onImport={importAll} />
    </Panel>
  );
}

/** One chip per environment; the last one on cannot be turned off, or the variable would apply nowhere. */
function ScopeChips({
  value,
  onValueChange,
}: {
  value: readonly EnvScope[];
  onValueChange: (next: EnvScope[]) => void;
}) {
  const labelId = React.useId();
  return (
    <div className="grid gap-2">
      <span id={labelId} className="text-sm font-medium">
        Where
      </span>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
        {ENV_SCOPES.map(({ id, label }) => {
          const on = value.includes(id);
          return (
            <ToggleChip
              key={id}
              size="lg"
              pressed={on}
              disabled={on && value.length === 1}
              className="disabled:opacity-100"
              onClick={() => onValueChange(SCOPE_IDS.filter((other) => (other === id ? !on : value.includes(other))))}
            >
              {label}
            </ToggleChip>
          );
        })}
      </div>
    </div>
  );
}

function VariableForm({
  entry,
  entries,
  onCancel,
  onSave,
}: {
  entry: EnvEntry | undefined;
  entries: readonly EnvEntry[];
  onCancel: () => void;
  onSave: (entry: EnvEntry) => void;
}) {
  const id = React.useId();
  const [key, setKey] = React.useState(entry?.key ?? "");
  const [value, setValue] = React.useState(entry?.value ?? "");
  const [scopes, setScopes] = React.useState<EnvScope[]>(entry?.scopes ?? SCOPE_IDS);
  // Guessed from the name until the person decides.
  const [secret, setSecret] = React.useState<boolean | undefined>(entry?.secret);
  const isSecret = secret ?? isLikelySecretKey(key);
  const [tried, setTried] = React.useState(false);
  const draft: EnvEntry = { ...entry, id: entry?.id ?? "", key: key.trim(), value, scopes, secret: isSecret };
  const issue = validateEnvKey(key) ?? (issueOf(draft, entries) ? "This name already exists there" : null);
  const complain = issue !== null && (tried || (key.length > 0 && issue !== validateEnvKey("")));

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{entry ? "Edit variable" : "Add a variable"}</DialogTitle>
      </DialogHeader>
      <DialogBody>
        <form
          id={`${id}-form`}
          className="space-y-5 py-1"
          onSubmit={(event) => {
            event.preventDefault();
            setTried(true);
            if (issue) return;
            onSave({ ...draft, id: draft.id || nextEnvId(), updatedAt: "just now" });
          }}
        >
          <Field data-invalid={complain || undefined}>
            <FieldLabel htmlFor={`${id}-key`}>Name</FieldLabel>
            <Input
              id={`${id}-key`}
              value={key}
              onChange={(event) => setKey(event.target.value.toUpperCase().replace(/[\s-]/g, "_"))}
              aria-invalid={complain || undefined}
              aria-describedby={complain ? `${id}-issue` : undefined}
              placeholder="DATABASE_URL"
              spellCheck={false}
              autoComplete="off"
              className="font-mono md:text-[13px]"
            />
            {complain ? <FieldError id={`${id}-issue`}>{issue}</FieldError> : null}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-value`}>Value</FieldLabel>
            <Textarea
              id={`${id}-value`}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              rows={2}
              spellCheck={false}
              autoComplete="off"
              className="min-h-16 font-mono break-all md:text-[13px]"
            />
          </Field>
          <ScopeChips value={scopes} onValueChange={setScopes} />
          <label htmlFor={`${id}-secret`} className="flex cursor-pointer items-center justify-between gap-4 text-sm">
            <span className="grid gap-0.5">
              <span className="font-medium">Secret</span>
              <span className="text-muted-foreground">Hidden in the list and in the logs.</span>
            </span>
            <Switch id={`${id}-secret`} checked={isSecret} onCheckedChange={setSecret} />
          </label>
        </form>
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" form={`${id}-form`}>
          {entry ? "Save" : "Add variable"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function PasteDialog({
  open,
  onOpenChange,
  entries,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: readonly EnvEntry[];
  onImport: (lines: readonly ParsedEnvLine[], scopes: EnvScope[]) => void;
}) {
  const [text, setText] = React.useState("");
  const [scopes, setScopes] = React.useState<EnvScope[]>(["development"]);
  const lines = React.useMemo(() => parseEnvText(text), [text]);
  const replaced = lines.filter((line) =>
    entries.some((entry) => entry.key.trim() === line.key && entry.scopes.some((s) => scopes.includes(s))),
  ).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Paste a .env file</DialogTitle>
          <DialogDescription>Comments become notes. Names that look like secrets are hidden.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-5 py-1">
            <Textarea
              aria-label="Content of the file"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={7}
              spellCheck={false}
              placeholder={"DATABASE_URL=postgres://…\nLOG_LEVEL=info"}
              className="min-h-36 font-mono break-all md:text-xs"
            />
            <ScopeChips value={scopes} onValueChange={setScopes} />
            <p role="status" className="text-sm text-muted-foreground tabular-nums">
              {lines.length === 0
                ? text.trim()
                  ? "No variable found: write NAME=value, one per line."
                  : null
                : `${lines.length - replaced} new, ${replaced} replaced.`}
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={lines.length === 0}
            onClick={() => {
              onImport(lines, scopes);
              setText("");
            }}
          >
            {lines.length > 1 ? `Import ${lines.length} variables` : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
