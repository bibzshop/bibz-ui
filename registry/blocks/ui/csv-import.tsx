"use client";

/**
 * CsvImport — 4-step structured CSV importer block.
 *
 * Steps:
 *  1. Upload or paste CSV (with one-click "Load sample CSV")
 *  2. Automatic column matching threading CSV headers to destination fields
 *     with match confidence badges and manual override dropdowns
 *  3. Preview & validation table flagging invalid emails, missing required
 *     fields, and type errors, with a "Skip invalid rows" switch
 *  4. Animated import progress and completion summary stamped with `Stamp`
 *
 * Includes a zero-dependency RFC-4180 compliant CSV parser (`parseCsv`).
 * Props: `fields`, `sampleCsv`, `defaultCsv`, `defaultStep`, `onComplete`,
 * `title`, `description`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Progress } from "@/registry/base/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileSpreadsheet,
  RotateCcw,
  Sparkles,
  Upload,
} from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { Stamp, StampFrame } from "@/registry/motion/ui/stamp";

export type CsvFieldType = "text" | "email" | "number" | "enum";
export type CsvMatchConfidence = "exact" | "high" | "suggested" | "unmapped";
export type CsvImportStep = 1 | 2 | 3 | 4;

export interface CsvFieldSpec {
  key: string;
  label: string;
  required?: boolean;
  type?: CsvFieldType;
  aliases?: string[];
  enumValues?: string[];
}

export interface ParsedCsvData {
  headers: string[];
  rows: string[][];
}

export interface ColumnMatch {
  columnIndex: number;
  header: string;
  fieldKey: string | null;
  confidence: CsvMatchConfidence;
}

export interface CsvImportSummary {
  imported: Record<string, string>[];
  skipped: number;
  total: number;
}

export interface CsvImportProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
  /** Destination schema columns. Defaults to workspace member fields. */
  fields?: CsvFieldSpec[];
  /** CSV loaded when clicking "Load sample CSV". */
  sampleCsv?: string;
  /** Initial CSV text (useful for previews starting on step 2/3/4). */
  defaultCsv?: string;
  /** Initial wizard step (`1`..`4`). Default `1`. */
  defaultStep?: CsvImportStep;
  /** Called once import completes with accepted records and skip count. */
  onComplete?: (summary: CsvImportSummary) => void;
  title?: string;
  description?: string;
}

export const DEFAULT_CSV_FIELDS: CsvFieldSpec[] = [
  { key: "full_name", label: "Full name", required: true, type: "text", aliases: ["name", "member", "contact"] },
  { key: "email", label: "Work email", required: true, type: "email", aliases: ["e-mail", "mail", "email_address"] },
  {
    key: "role",
    label: "Role",
    required: true,
    type: "enum",
    aliases: ["access", "permission", "seat_role"],
    enumValues: ["admin", "editor", "viewer", "billing"],
  },
  { key: "department", label: "Department", required: false, type: "text", aliases: ["team", "org", "division"] },
  { key: "seats", label: "Seat quota", required: false, type: "number", aliases: ["quota", "limit", "licenses"] },
];

export const SAMPLE_CSV_DATA = `Name,Email Address,Role,Team,Quota
"Camille Laurent",camille@halden.io,admin,"Platform, Core",12
"Mateo Silva",mateo.silva@halden.io,editor,"Growth & Web",8
"Nora Takahashi",nora-invalid-email,viewer,Design,4
"Devon Brooks",devon@halden.io,billing,"Finance, Ops",6
"",missing.name@halden.io,editor,Security,5
"Soren Lindqvist",soren@halden.io,admin,"Infrastructure",15`;

const IGNORE_SENTINEL = "__ignore__";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** RFC-4180 compliant CSV parser (quoted fields, embedded commas, escaped quotes, CRLF/LF). */
export function parseCsv(input: string): ParsedCsvData {
  const text = input.replace(/^\uFEFF/, "");
  if (!text.trim()) return { headers: [], rows: [] };

  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    records.push(row);
  }

  if (records.length === 0) return { headers: [], rows: [] };
  const [headers, ...rows] = records;
  const colCount = headers!.length;
  const normalizedRows = rows.map((r) => {
    const padded = r.slice(0, colCount);
    while (padded.length < colCount) padded.push("");
    return padded;
  });
  return { headers: headers!, rows: normalizedRows };
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Automatically matches CSV headers to destination fields with confidence scores. */
export function autoMatchColumns(headers: string[], fields: CsvFieldSpec[]): ColumnMatch[] {
  const usedKeys = new Set<string>();

  return headers.map((header, columnIndex) => {
    const normHeader = normalizeToken(header);
    let bestKey: string | null = null;
    let bestConfidence: CsvMatchConfidence = "unmapped";

    // Pass 1: exact match on key or label
    for (const f of fields) {
      if (usedKeys.has(f.key)) continue;
      if (normHeader === normalizeToken(f.key) || normHeader === normalizeToken(f.label)) {
        bestKey = f.key;
        bestConfidence = "exact";
        break;
      }
    }

    // Pass 2: alias exact match
    if (!bestKey) {
      for (const f of fields) {
        if (usedKeys.has(f.key)) continue;
        const aliases = (f.aliases ?? []).map(normalizeToken);
        if (aliases.includes(normHeader)) {
          bestKey = f.key;
          bestConfidence = "high";
          break;
        }
      }
    }

    // Pass 3: token/substring overlap
    if (!bestKey && normHeader.length >= 2) {
      for (const f of fields) {
        if (usedKeys.has(f.key)) continue;
        const candidates = [f.key, f.label, ...(f.aliases ?? [])].map(normalizeToken);
        if (candidates.some((c) => c.includes(normHeader) || normHeader.includes(c))) {
          bestKey = f.key;
          bestConfidence = "suggested";
          break;
        }
      }
    }

    if (bestKey) usedKeys.add(bestKey);
    return { columnIndex, header, fieldKey: bestKey, confidence: bestConfidence };
  });
}

function validateCell(field: CsvFieldSpec, rawValue: string): string | null {
  const val = rawValue.trim();
  if (field.required && !val) return `Missing ${field.label.toLowerCase()}`;
  if (!val) return null;

  if (field.type === "email" && !EMAIL_RE.test(val)) {
    return "Invalid email format";
  }
  if (field.type === "number" && !Number.isFinite(Number(val))) {
    return "Must be a valid number";
  }
  if (field.type === "enum" && field.enumValues && field.enumValues.length > 0) {
    const match = field.enumValues.some((v) => v.toLowerCase() === val.toLowerCase());
    if (!match) return `Expected ${field.enumValues.join(" / ")}`;
  }
  return null;
}

const STEPS: readonly { step: CsvImportStep; label: string }[] = [
  { step: 1, label: "Upload" },
  { step: 2, label: "Match columns" },
  { step: 3, label: "Validate" },
  { step: 4, label: "Import" },
];

function confidenceBadgeClass(confidence: CsvMatchConfidence): string {
  if (confidence === "exact") return "border-success/30 bg-success/10 text-success";
  if (confidence === "high") return "border-info/30 bg-info/10 text-info";
  if (confidence === "suggested") return "border-warning/35 bg-warning/15 text-warning-ink dark:text-warning";
  return "border-line bg-surface-sunken surface-sunken text-muted-foreground";
}

export function CsvImport({
  fields = DEFAULT_CSV_FIELDS,
  sampleCsv = SAMPLE_CSV_DATA,
  defaultCsv = "",
  defaultStep = 1,
  onComplete,
  title = "CSV import",
  description = "Upload or paste records, match columns to destination fields, and validate before committing.",
  effect = "inherit",
  className,
  ...props
}: CsvImportProps) {
  const m = useMotionPreset();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [step, setStep] = React.useState<CsvImportStep>(defaultStep);
  const [csvText, setCsvText] = React.useState(defaultCsv);
  const [fileName, setFileName] = React.useState<string | null>(defaultCsv ? "sample-members.csv" : null);
  const [dragActive, setDragActive] = React.useState(false);

  const parsed = React.useMemo(() => parseCsv(csvText), [csvText]);
  const [matches, setMatches] = React.useState<ColumnMatch[]>(() => autoMatchColumns(parsed.headers, fields));

  const [skipInvalid, setSkipInvalid] = React.useState(true);
  const [showIssuesOnly, setShowIssuesOnly] = React.useState(false);

  // Step 4 progress & summary
  const [progress, setProgress] = React.useState(defaultStep === 4 ? 100 : 0);
  const [importing, setImporting] = React.useState(false);
  const [summary, setSummary] = React.useState<CsvImportSummary | null>(() => {
    if (defaultStep !== 4) return null;
    const initialMatches = autoMatchColumns(parseCsv(defaultCsv).headers, fields);
    const parsedInitial = parseCsv(defaultCsv);
    const imported: Record<string, string>[] = [];
    let skipped = 0;
    for (const row of parsedInitial.rows) {
      const record: Record<string, string> = {};
      let rowValid = true;
      for (const f of fields) {
        const match = initialMatches.find((cm) => cm.fieldKey === f.key);
        const val = match ? (row[match.columnIndex] ?? "") : "";
        record[f.key] = val;
        if (validateCell(f, val)) rowValid = false;
      }
      if (rowValid) imported.push(record);
      else skipped += 1;
    }
    return { imported, skipped, total: parsedInitial.rows.length };
  });

  // Keep auto-match synced when CSV headers change
  React.useEffect(() => {
    setMatches(autoMatchColumns(parsed.headers, fields));
  }, [fields, parsed.headers]);

  // Validation computation for Step 3 & Step 4
  const validatedRows = React.useMemo(() => {
    return parsed.rows.map((row, rowIndex) => {
      const values: Record<string, string> = {};
      const errors: Record<string, string> = {};
      for (const field of fields) {
        const match = matches.find((cm) => cm.fieldKey === field.key);
        const cellVal = match ? (row[match.columnIndex] ?? "") : "";
        values[field.key] = cellVal;
        const err = validateCell(field, cellVal);
        if (err) errors[field.key] = err;
      }
      return {
        rowIndex,
        values,
        errors,
        isValid: Object.keys(errors).length === 0,
      };
    });
  }, [parsed.rows, fields, matches]);

  const validRowCount = validatedRows.filter((r) => r.isValid).length;
  const invalidRowCount = validatedRows.length - validRowCount;

  const missingRequiredFields = React.useMemo(() => {
    const mappedKeys = new Set(matches.map((cm) => cm.fieldKey).filter(Boolean));
    return fields.filter((f) => f.required && !mappedKeys.has(f.key));
  }, [fields, matches]);

  const importTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  React.useEffect(() => {
    return () => {
      if (importTimerRef.current) clearInterval(importTimerRef.current);
    };
  }, []);

  const handleLoadSample = () => {
    setCsvText(sampleCsv);
    setFileName("workspace-members-sample.csv");
  };

  const handleFileRead = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileRead(file);
  };

  const handleMatchOverride = (columnIndex: number, nextFieldKey: string) => {
    const resolvedKey = nextFieldKey === IGNORE_SENTINEL ? null : nextFieldKey;
    setMatches((prev) =>
      prev.map((item) => {
        if (item.columnIndex === columnIndex) {
          return {
            ...item,
            fieldKey: resolvedKey,
            confidence: resolvedKey ? "exact" : "unmapped",
          };
        }
        // Prevent two CSV headers from mapping to the same destination field
        if (resolvedKey && item.fieldKey === resolvedKey) {
          return { ...item, fieldKey: null, confidence: "unmapped" };
        }
        return item;
      }),
    );
  };

  const handleStartImport = () => {
    const accepted = validatedRows.filter((r) => r.isValid).map((r) => r.values);
    const nextSummary: CsvImportSummary = {
      imported: accepted,
      skipped: invalidRowCount,
      total: validatedRows.length,
    };

    setStep(4);
    setImporting(true);
    setProgress(12);
    setSummary(null);

    if (importTimerRef.current) clearInterval(importTimerRef.current);
    let current = 12;
    importTimerRef.current = setInterval(() => {
      current = Math.min(100, current + 22);
      setProgress(current);
      if (current >= 100) {
        if (importTimerRef.current) clearInterval(importTimerRef.current);
        importTimerRef.current = null;
        setImporting(false);
        setSummary(nextSummary);
        onComplete?.(nextSummary);
      }
    }, 140);
  };

  const handleReset = () => {
    if (importTimerRef.current) clearInterval(importTimerRef.current);
    setStep(1);
    setCsvText("");
    setFileName(null);
    setProgress(0);
    setImporting(false);
    setSummary(null);
    setShowIssuesOnly(false);
  };

  const previewRows = showIssuesOnly ? validatedRows.filter((r) => !r.isValid) : validatedRows;
  const canCommitImport = validRowCount > 0 && (invalidRowCount === 0 || skipInvalid);

  return (
    <section
      data-slot="csv-import"
      {...effectProps(effect)}
      className={cn(
        "overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised shadow-(--card-shadow)",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {/* Header & 4-step rail */}
      <div className="space-y-4 border-b border-line px-5 py-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {fileName ? (
            <Badge variant="outline" className="w-fit gap-1.5 font-mono text-[11px] text-muted-foreground">
              <FileSpreadsheet className="size-3.5 text-primary" />
              {fileName}
            </Badge>
          ) : null}
        </div>

        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Import steps">
          {STEPS.map((item) => {
            const done = step > item.step || (step === 4 && !importing && summary !== null);
            const active = step === item.step;
            return (
              <li
                key={item.step}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-(--field-radius) border px-2.5 py-2 text-xs transition-colors",
                  active
                    ? "border-primary/40 bg-primary/10 font-medium text-foreground"
                    : done
                      ? "border-success/30 bg-success/5 text-foreground"
                      : "border-line bg-surface-sunken/40 surface-sunken text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                    done
                      ? "bg-success text-success-foreground"
                      : active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3" /> : item.step}
                </span>
                <span className="truncate">{item.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step Body */}
      <div className="p-5">
        <AnimatePresence mode="wait" initial={false}>
          {/* STEP 1: Upload or paste CSV */}
          {step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: m.reduced ? 0 : -6 }}
              transition={m.transition.fast}
              className="space-y-4"
            >
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 rounded-(--card-radius) border-2 border-dashed px-6 py-8 text-center transition-colors",
                  dragActive ? "border-primary bg-primary/5" : "border-line bg-surface-sunken/40 surface-sunken",
                )}
              >
                <span className="inline-flex size-10 items-center justify-center rounded-(--button-radius) border border-line bg-surface-raised surface-raised text-muted-foreground">
                  <Upload className="size-5" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">Drop a .csv file here, or browse from disk</p>
                  <p className="text-xs text-muted-foreground">
                    RFC-4180 compliant parsing with quoted values and embedded commas.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    Choose CSV file
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={handleLoadSample}>
                    <Sparkles className="size-3.5" />
                    Load sample CSV
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileRead(file);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="csv-paste-area" className="font-medium text-foreground">
                    Or paste CSV directly
                  </label>
                  {parsed.headers.length > 0 ? (
                    <span className="text-muted-foreground tabular-nums">
                      {parsed.headers.length} columns · {parsed.rows.length} rows detected
                    </span>
                  ) : null}
                </div>
                <Textarea
                  id="csv-paste-area"
                  value={csvText}
                  onChange={(e) => {
                    setCsvText(e.target.value);
                    if (!fileName) setFileName("pasted-data.csv");
                  }}
                  rows={5}
                  placeholder={
                    'Name,Email Address,Role,Team,Quota\n"Camille Laurent",camille@halden.io,admin,"Platform, Core",12'
                  }
                  className="min-h-28 font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-between border-t border-line pt-4">
                <span className="text-xs text-muted-foreground">
                  Required destination fields:{" "}
                  <span className="font-medium text-foreground">
                    {fields
                      .filter((f) => f.required)
                      .map((f) => f.label)
                      .join(", ")}
                  </span>
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={parsed.headers.length === 0 || parsed.rows.length === 0}
                  onClick={() => setStep(2)}
                >
                  Match columns
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </motion.div>
          ) : null}

          {/* STEP 2: Automatic column matching */}
          {step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: m.reduced ? 0 : -6 }}
              transition={m.transition.fast}
              className="space-y-4"
            >
              {missingRequiredFields.length > 0 ? (
                <div className="flex items-center gap-2 rounded-(--field-radius) border border-warning/35 bg-warning/15 px-3.5 py-2.5 text-xs text-warning-ink dark:text-warning">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    Map all required fields to continue:{" "}
                    <strong>{missingRequiredFields.map((f) => f.label).join(", ")}</strong>
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-(--field-radius) border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-success">
                  <Check className="size-4 shrink-0" />
                  <span>All required destination fields are matched. Review or override any column below.</span>
                </div>
              )}

              <div className="divide-y divide-line overflow-hidden rounded-(--card-radius) border border-line">
                {matches.map((match) => {
                  const samples = parsed.rows
                    .slice(0, 2)
                    .map((r) => r[match.columnIndex])
                    .filter((s): s is string => Boolean(s));

                  return (
                    <div
                      key={match.columnIndex}
                      className="grid gap-3 bg-surface-raised surface-raised px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <code className="truncate font-mono text-xs font-semibold text-foreground">
                            {match.header}
                          </code>
                          <Badge
                            variant="outline"
                            className={cn("capitalize text-[10px]", confidenceBadgeClass(match.confidence))}
                          >
                            {match.confidence}
                          </Badge>
                        </div>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {samples.length > 0 ? samples.join(" · ") : "(empty column)"}
                        </p>
                      </div>

                      <ArrowRight className="hidden size-4 text-muted-foreground sm:block" />

                      <Select
                        value={match.fieldKey ?? IGNORE_SENTINEL}
                        onValueChange={(val) => handleMatchOverride(match.columnIndex, val)}
                      >
                        <SelectTrigger size="sm" className="w-full text-xs" aria-label={`Map ${match.header}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={IGNORE_SENTINEL}>Ignore column</SelectItem>
                          {fields.map((field) => (
                            <SelectItem key={field.key} value={field.key}>
                              {field.label}
                              {field.required ? " *" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-line pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setStep(1)}>
                  <ArrowLeft className="size-3.5" />
                  Back
                </Button>
                <Button type="button" size="sm" disabled={missingRequiredFields.length > 0} onClick={() => setStep(3)}>
                  Preview &amp; validate
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </motion.div>
          ) : null}

          {/* STEP 3: Preview & validation table */}
          {step === 3 ? (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: m.reduced ? 0 : -6 }}
              transition={m.transition.fast}
              className="space-y-4"
            >
              <div className="flex flex-col gap-3 rounded-(--field-radius) border border-line bg-surface-sunken/50 surface-sunken px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="outline" className="border-success/30 bg-success/10 text-success tabular-nums">
                    {validRowCount} valid
                  </Badge>
                  {invalidRowCount > 0 ? (
                    <Badge
                      variant="outline"
                      className="border-destructive/30 bg-destructive/10 text-destructive tabular-nums"
                    >
                      {invalidRowCount} invalid
                    </Badge>
                  ) : null}
                  {invalidRowCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowIssuesOnly((v) => !v)}
                      className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {showIssuesOnly ? "Show all rows" : "Show issues only"}
                    </button>
                  ) : null}
                </div>

                {invalidRowCount > 0 ? (
                  <label
                    htmlFor="csv-skip-invalid"
                    className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
                  >
                    <Switch id="csv-skip-invalid" checked={skipInvalid} onCheckedChange={setSkipInvalid} />
                    <span>Skip invalid rows</span>
                  </label>
                ) : null}
              </div>

              <div className="overflow-x-auto rounded-(--card-radius) border border-line">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line bg-surface-sunken/60 surface-sunken text-muted-foreground">
                      <th className="px-3 py-2 font-medium">#</th>
                      {fields.map((field) => (
                        <th key={field.key} className="px-3 py-2 font-medium whitespace-nowrap">
                          {field.label}
                          {field.required ? <span className="ml-0.5 text-destructive">*</span> : null}
                        </th>
                      ))}
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {previewRows.map((row) => (
                      <tr key={row.rowIndex} className={cn(!row.isValid && "bg-destructive/5")}>
                        <td className="px-3 py-2 font-mono text-muted-foreground tabular-nums">{row.rowIndex + 1}</td>
                        {fields.map((field) => {
                          const cellErr = row.errors[field.key];
                          const val = row.values[field.key];
                          return (
                            <td key={field.key} className="px-3 py-2 align-top">
                              <div className={cn("font-mono", cellErr ? "text-destructive" : "text-foreground")}>
                                {val || <span className="italic opacity-60">empty</span>}
                              </div>
                              {cellErr ? <p className="mt-0.5 text-[10px] text-destructive">{cellErr}</p> : null}
                            </td>
                          );
                        })}
                        <td className="px-3 py-2 align-top whitespace-nowrap">
                          {row.isValid ? (
                            <Badge
                              variant="outline"
                              className="border-success/30 bg-success/10 text-[10px] text-success"
                            >
                              Ready
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="border-destructive/30 bg-destructive/10 text-[10px] text-destructive"
                            >
                              {skipInvalid ? "Will skip" : "Blocked"}
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-line pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setStep(2)}>
                  <ArrowLeft className="size-3.5" />
                  Back
                </Button>
                <Button type="button" size="sm" disabled={!canCommitImport} onClick={handleStartImport}>
                  Import {validRowCount} {validRowCount === 1 ? "row" : "rows"}
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </motion.div>
          ) : null}

          {/* STEP 4: Progress animation + Stamped completion summary */}
          {step === 4 ? (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: m.reduced ? 0 : -6 }}
              transition={m.transition.fast}
            >
              {importing || !summary ? (
                <div className="mx-auto max-w-md space-y-4 py-10 text-center">
                  <p className="text-sm font-medium text-foreground">Importing verified records…</p>
                  <Progress value={progress} />
                  <p className="font-mono text-xs text-muted-foreground tabular-nums">{progress}% complete</p>
                </div>
              ) : (
                <StampFrame
                  placement="top-right"
                  stamp={
                    <Stamp
                      tone="approved"
                      label="IMPORTED"
                      date="VERIFIED"
                      code={`${summary.imported.length} ROWS`}
                      size="md"
                      tilt={-9}
                    />
                  }
                  className="rounded-(--card-radius) border border-line bg-surface-sunken/35 surface-sunken p-6"
                >
                  <div className="max-w-lg space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs font-medium tracking-wider text-success uppercase">Import complete</p>
                      <h3 className="text-lg font-semibold text-foreground">
                        {summary.imported.length} {summary.imported.length === 1 ? "record" : "records"} committed
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Parsed {summary.total} source {summary.total === 1 ? "row" : "rows"} from{" "}
                        <code className="font-mono text-foreground">{fileName ?? "dataset.csv"}</code>.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-(--field-radius) border border-line bg-surface-raised surface-raised p-3">
                        <p className="text-[11px] text-muted-foreground">Imported</p>
                        <p className="mt-1 font-mono text-lg font-semibold text-success tabular-nums">
                          {summary.imported.length}
                        </p>
                      </div>
                      <div className="rounded-(--field-radius) border border-line bg-surface-raised surface-raised p-3">
                        <p className="text-[11px] text-muted-foreground">Skipped</p>
                        <p className="mt-1 font-mono text-lg font-semibold text-warning-ink dark:text-warning tabular-nums">
                          {summary.skipped}
                        </p>
                      </div>
                      <div className="rounded-(--field-radius) border border-line bg-surface-raised surface-raised p-3">
                        <p className="text-[11px] text-muted-foreground">Columns</p>
                        <p className="mt-1 font-mono text-lg font-semibold text-foreground tabular-nums">
                          {matches.filter((cm) => cm.fieldKey !== null).length}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2">
                      <Button type="button" variant="outline" size="sm" onClick={handleReset}>
                        <RotateCcw className="size-3.5" />
                        Import another file
                      </Button>
                    </div>
                  </div>
                </StampFrame>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  );
}
