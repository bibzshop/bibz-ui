"use client";

/**
 * CsvImport — bring a CSV file in, in three steps: choose the file (or paste it), check which column
 * goes where, fix what is wrong, import.
 *
 * Columns are matched on their names, and only the unsure ones ask to be checked. A cell with a
 * problem can be corrected in place; rows still wrong at the end are skipped, and the button says how
 * many go in. The parser (`parseCsv`) follows RFC 4180 and has no dependency.
 *
 * Props: `fields` (what you accept), `onImport(records)` (a promise: the block shows the wait and the
 * failure), `onComplete(summary)`, `sampleCsv`, `defaultCsv`, `defaultStep`, `title`, `description`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Progress } from "@/registry/base/ui/progress";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Spinner } from "@/registry/base/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { Textarea } from "@/registry/base/ui/textarea";
import { Panel } from "@/registry/blocks/ui/panel";
import { ArrowRight, CircleAlert } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { Stamp } from "@/registry/motion/ui/stamp";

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
  /** CSV loaded by "Try a sample file". Pass `""` to hide it. */
  sampleCsv?: string;
  /** Initial CSV text (useful for previews starting on a later step). */
  defaultCsv?: string;
  /** First step shown (`1`..`4`). Default `1`. */
  defaultStep?: CsvImportStep;
  /**
   * Sends the accepted records to your server. The block shows the wait, and the reason with a way
   * to try again when the promise rejects. Without it the import ends at once.
   */
  onImport?: (records: Record<string, string>[]) => Promise<void> | void;
  /** Called once the import is over with the accepted records and the skip count. */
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
    return "Not an email address";
  }
  if (field.type === "number" && !Number.isFinite(Number(val))) {
    return "Not a number";
  }
  if (field.type === "enum" && field.enumValues && field.enumValues.length > 0) {
    const match = field.enumValues.some((v) => v.toLowerCase() === val.toLowerCase());
    if (!match) return `Use ${field.enumValues.join(", ")}`;
  }
  return null;
}

/** "name, email and role". */
function listWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

const STEPS = ["Choose a file", "Match columns", "Check rows"] as const;

interface CheckedRow {
  index: number;
  values: Record<string, string>;
  errors: Record<string, string>;
  /** It had a problem in the file: it stays in the list of problems once corrected. */
  flagged: boolean;
  valid: boolean;
}

/** The column each field reads. */
type ColumnOf = ReadonlyMap<string | null, number>;

/** A correction belongs to the column it was made on: a field sent to another column starts from the file again. */
const editKey = (row: number, field: CsvFieldSpec, columnOf: ColumnOf) =>
  `${row}:${field.key}:${columnOf.get(field.key) ?? ""}`;

function checkRows(
  rows: string[][],
  fields: CsvFieldSpec[],
  columnOf: ColumnOf,
  edits: Record<string, string>,
): CheckedRow[] {
  return rows.map((row, index) => {
    const values: Record<string, string> = {};
    const errors: Record<string, string> = {};
    let flagged = false;
    for (const field of fields) {
      const column = columnOf.get(field.key);
      const original = column === undefined ? "" : (row[column] ?? "");
      if (validateCell(field, original)) flagged = true;
      const value = edits[editKey(index, field, columnOf)] ?? original;
      values[field.key] = value;
      const error = validateCell(field, value);
      if (error) errors[field.key] = error;
    }
    return { index, values, errors, flagged, valid: Object.keys(errors).length === 0 };
  });
}

const summarize = (rows: CheckedRow[]): CsvImportSummary => {
  const imported = rows.filter((row) => row.valid).map((row) => row.values);
  return { imported, skipped: rows.length - imported.length, total: rows.length };
};

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** The rows drawn at once, and added by "Show more": a long file stays quick. */
const SHOWN_ROWS = 50;

/** The file it hopes for: the columns it needs, over rows that fade out. */
function SheetSketch({ fields, lifted }: { fields: readonly CsvFieldSpec[]; lifted: boolean }) {
  const shown = fields.slice(0, 4);
  return (
    <div
      aria-hidden
      className={cn(
        "grid w-full max-w-sm auto-cols-fr grid-flow-col gap-px overflow-hidden rounded-t-[min(var(--field-radius),0.75rem)] border border-b-0 border-line bg-line text-start transition-[translate] duration-(--nerve-release) ease-(--nerve-ease-release) [mask-image:linear-gradient(#000_35%,transparent)] motion-reduced:transition-none",
        lifted && "-translate-y-1.5",
      )}
    >
      {shown.map((field, column) => (
        <div key={field.key} className="grid min-w-0 gap-px">
          <span className="truncate bg-[color-mix(in_oklab,var(--text)_6%,var(--surface-page))] px-2.5 py-1.5 text-2xs font-medium">
            {field.label}
          </span>
          {[62, 78, 50].map((width, row) => (
            <span key={width} className="flex h-6 items-center bg-surface-page px-2.5">
              <span
                className="h-[3px] rounded-pill bg-foreground/20"
                style={{ width: `${width + ((column * 3 + row) % 4) * 6 - 8}%` }}
              />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Footer({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="csv-import-footer"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 @lg/panel:px-5",
        className,
      )}
      {...props}
    />
  );
}

export function CsvImport({
  fields = DEFAULT_CSV_FIELDS,
  sampleCsv = SAMPLE_CSV_DATA,
  defaultCsv = "",
  defaultStep = 1,
  onImport,
  onComplete,
  title = "Import people",
  description,
  effect = "inherit",
  className,
  ...props
}: CsvImportProps) {
  const m = useMotionPreset();
  const uid = React.useId();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [step, setStep] = React.useState<CsvImportStep>(defaultStep);
  const [csvText, setCsvText] = React.useState(defaultCsv);
  const [fileName, setFileName] = React.useState<string | null>(defaultCsv ? "people.csv" : null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [pasting, setPasting] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [overrides, setOverrides] = React.useState<Record<number, string | null>>({});
  const [edits, setEdits] = React.useState<Record<string, string>>({});
  const [view, setView] = React.useState<"problems" | "all">("problems");
  const [shown, setShown] = React.useState(SHOWN_ROWS);
  const [importing, setImporting] = React.useState(false);
  const [importError, setImportError] = React.useState<string | null>(null);

  const parsed = React.useMemo(() => parseCsv(csvText), [csvText]);
  const matches = React.useMemo(
    () =>
      autoMatchColumns(parsed.headers, fields).map((match): ColumnMatch => {
        const chosen = overrides[match.columnIndex];
        if (chosen !== undefined)
          return { ...match, fieldKey: chosen, confidence: chosen === null ? "unmapped" : "exact" };
        // A field chosen by hand for another column leaves this one.
        return match.fieldKey && Object.values(overrides).includes(match.fieldKey)
          ? { ...match, fieldKey: null, confidence: "unmapped" }
          : match;
      }),
    [parsed.headers, fields, overrides],
  );
  const columnOf = React.useMemo<ColumnOf>(
    () => new Map(matches.map((match) => [match.fieldKey, match.columnIndex])),
    [matches],
  );
  const rows = React.useMemo(
    () => checkRows(parsed.rows, fields, columnOf, edits),
    [parsed.rows, fields, columnOf, edits],
  );
  const [summary, setSummary] = React.useState<CsvImportSummary | null>(() =>
    defaultStep === 4 ? summarize(rows) : null,
  );

  const flagged = rows.filter((row) => row.flagged);
  const validCount = rows.filter((row) => row.valid).length;
  const skippedCount = rows.length - validCount;
  const missing = fields.filter((field) => field.required && !matches.some((match) => match.fieldKey === field.key));
  const usedFields = fields.filter((field) => field.required || matches.some((match) => match.fieldKey === field.key));
  const inProblems = view === "problems" && flagged.length > 0;
  const listed = inProblems ? flagged : rows;

  const load = (text: string, name: string) => {
    const next = parseCsv(text);
    setOverrides({});
    setEdits({});
    setImportError(null);
    if (next.rows.length === 0) {
      setFileError(`${name} has no rows under its header line.`);
      return;
    }
    setFileError(null);
    setCsvText(text);
    setFileName(name);
    setView("problems");
    setShown(SHOWN_ROWS);
    setStep(2);
  };

  const readFile = (file: File) => {
    file.text().then(
      (text) => load(text, file.name),
      () => setFileError(`${file.name} could not be read.`),
    );
  };

  const matchColumn = (columnIndex: number, next: string) => {
    const key = next === IGNORE_SENTINEL ? null : next;
    setOverrides((current) => {
      const rest = Object.fromEntries(Object.entries(current).filter(([, value]) => key === null || value !== key));
      return { ...rest, [columnIndex]: key };
    });
  };

  const startImport = async () => {
    const next = summarize(rows);
    setImporting(true);
    setImportError(null);
    try {
      await onImport?.(next.imported);
      setSummary(next);
      setStep(4);
      onComplete?.(next);
    } catch (error) {
      setImportError(error instanceof Error && error.message ? error.message : "The server did not answer.");
    } finally {
      setImporting(false);
    }
  };

  const reset = () => {
    setStep(1);
    setCsvText("");
    setFileName(null);
    setSummary(null);
    setOverrides({});
    setEdits({});
    setPasting(false);
  };

  return (
    <Panel
      data-slot="csv-import"
      effect={effect}
      title={title}
      meta={step > 1 && step < 4 ? fileName : undefined}
      description={description}
      className={className}
      {...props}
    >
      {step < 4 ? (
        <ol
          aria-label="Import steps"
          className="flex gap-1.5 px-4 pb-4 text-xs text-muted-foreground @lg/panel:gap-3 @lg/panel:px-5"
        >
          {STEPS.map((label, index) => {
            const current = step === index + 1;
            const reached = step >= index + 1;
            return (
              <li key={label} aria-current={current ? "step" : undefined} className="flex-1 space-y-2">
                <Progress aria-hidden value={reached ? 100 : 0} />
                <span className={cn("block", current && "font-medium text-foreground")}>{label}</span>
              </li>
            );
          })}
        </ol>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: m.transition.exit }}
          transition={m.transition.fast}
        >
          {step === 1 ? (
            <div className="space-y-4 px-4 pb-5 @lg/panel:px-5">
              {fileError ? (
                <Alert variant="destructive">
                  <CircleAlert />
                  <AlertTitle>Nothing to import</AlertTitle>
                  <AlertDescription>{fileError}</AlertDescription>
                </Alert>
              ) : null}
              {pasting ? (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    load(csvText, "Pasted rows");
                  }}
                >
                  <label htmlFor={`${uid}-paste`} className="block text-sm font-medium">
                    Paste your rows, with the header line first
                  </label>
                  <Textarea
                    id={`${uid}-paste`}
                    autoFocus
                    rows={8}
                    value={csvText}
                    onChange={(event) => setCsvText(event.target.value)}
                    placeholder={"Name,Email,Role\nCamille Laurent,camille@halden.io,admin"}
                    className="min-h-40 font-mono md:text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => setPasting(false)}>
                      Use a file
                    </Button>
                    <Button type="submit" size="sm" disabled={parsed.rows.length === 0}>
                      Continue
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragging(false);
                      const file = event.dataTransfer.files?.[0];
                      if (file) readFile(file);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-4 rounded-[max(0px,calc(var(--card-radius)-4px))] border border-dashed px-4 pt-8 pb-9 text-center transition-[background-color,border-color] duration-fast",
                      dragging ? "border-solid border-primary bg-primary/5" : "border-line-strong bg-field",
                    )}
                  >
                    <SheetSketch fields={fields.filter((field) => field.required)} lifted={dragging} />
                    <div className="space-y-1">
                      <p className="font-medium">{dragging ? "Let go to read it" : "Drop a CSV file here"}</p>
                      <p className="text-sm text-pretty text-muted-foreground">
                        It needs{" "}
                        {listWords(fields.filter((field) => field.required).map((field) => field.label.toLowerCase()))}.
                      </p>
                    </div>
                    <Button type="button" size="sm" onClick={() => fileInputRef.current?.click()}>
                      Choose a file
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      aria-label="CSV file"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) readFile(file);
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => setPasting(true)}>
                      Paste rows
                    </Button>
                    {sampleCsv ? (
                      <Button type="button" size="sm" variant="ghost" onClick={() => load(sampleCsv, "sample.csv")}>
                        Try a sample file
                      </Button>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          ) : null}

          {step === 2 ? (
            <>
              <ul className="divide-y divide-line border-t border-line">
                {matches.map((match) => {
                  const samples = parsed.rows
                    .map((row) => row[match.columnIndex])
                    .filter((value): value is string => Boolean(value))
                    .slice(0, 2);
                  return (
                    <li
                      key={match.columnIndex}
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 px-4 py-3 @lg/panel:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @lg/panel:gap-5 @lg/panel:px-5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                          <span className="truncate">{match.header || `Column ${match.columnIndex + 1}`}</span>
                          {match.confidence === "suggested" ? (
                            <Badge variant="warning" size="sm">
                              Check
                            </Badge>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {samples.length > 0 ? samples.join(", ") : "Empty column"}
                        </p>
                      </div>
                      <ArrowRight aria-hidden className="size-4 text-subtle-foreground @max-lg/panel:hidden" />
                      <Select
                        value={match.fieldKey ?? IGNORE_SENTINEL}
                        onValueChange={(value) => matchColumn(match.columnIndex, value)}
                      >
                        <SelectTrigger
                          size="sm"
                          className={cn("w-full", match.fieldKey === null && "text-muted-foreground")}
                          aria-label={`Where ${match.header} goes`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {fields.map((field) => (
                            <SelectItem key={field.key} value={field.key}>
                              {field.label}
                            </SelectItem>
                          ))}
                          <SelectItem value={IGNORE_SENTINEL}>Leave out</SelectItem>
                        </SelectContent>
                      </Select>
                    </li>
                  );
                })}
              </ul>
              <Footer>
                <p
                  role="status"
                  className="order-first w-full text-sm text-muted-foreground @lg/panel:order-none @lg/panel:w-auto @lg/panel:flex-1 @lg/panel:text-end"
                >
                  {missing.length > 0 ? (
                    <span className="text-warning">
                      Still needs {listWords(missing.map((field) => field.label.toLowerCase()))}
                    </span>
                  ) : (
                    `${count(parsed.rows.length, "row")} found`
                  )}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-ms-2 @lg/panel:-order-1"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button type="button" size="sm" disabled={missing.length > 0} onClick={() => setStep(3)}>
                  Continue
                </Button>
              </Footer>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4 @lg/panel:px-5">
                <p role="status" className="text-sm">
                  {skippedCount === 0
                    ? `All ${count(rows.length, "row")} can go in.`
                    : `${count(skippedCount, "row")} ${skippedCount === 1 ? "needs" : "need"} a correction.`}
                </p>
                {flagged.length > 0 ? (
                  <SegmentedControl
                    size="sm"
                    label="Rows shown"
                    value={view}
                    onValueChange={(next) => {
                      setView(next);
                      setShown(SHOWN_ROWS);
                    }}
                    options={[
                      { value: "problems", label: "To check" },
                      { value: "all", label: "All rows" },
                    ]}
                  />
                ) : null}
              </div>
              {importError ? (
                <div className="px-4 pb-4 @lg/panel:px-5">
                  <Alert variant="destructive">
                    <CircleAlert />
                    <AlertTitle>Nothing was imported</AlertTitle>
                    <AlertDescription>{importError}</AlertDescription>
                  </Alert>
                </div>
              ) : null}
              <div className="border-t border-line">
                <Table aria-label="Rows of the file">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 @lg/panel:first:pl-5">Row</TableHead>
                      {usedFields.map((field) => (
                        <TableHead key={field.key} className="whitespace-nowrap">
                          {field.label}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {listed.slice(0, shown).map((row) => (
                      <TableRow key={row.index}>
                        <TableCell className="align-top text-muted-foreground tabular-nums @lg/panel:first:pl-5">
                          <span className="flex h-8 items-center">{row.index + 1}</span>
                        </TableCell>
                        {usedFields.map((field) => {
                          const id = editKey(row.index, field, columnOf);
                          const error = row.errors[field.key];
                          const value = row.values[field.key] ?? "";
                          // A cell being corrected stays a field once it is right.
                          if (!error && edits[id] === undefined)
                            return (
                              <TableCell key={field.key} className="align-top whitespace-nowrap">
                                <span className="flex h-8 items-center">{value}</span>
                              </TableCell>
                            );
                          return (
                            <TableCell key={field.key} className="min-w-44 align-top">
                              <Input
                                size="sm"
                                value={value}
                                disabled={importing}
                                aria-label={`${field.label}, row ${row.index + 1}`}
                                aria-invalid={error ? true : undefined}
                                aria-describedby={error ? `${uid}-${id}` : undefined}
                                onChange={(event) => setEdits((current) => ({ ...current, [id]: event.target.value }))}
                              />
                              {error ? (
                                <p id={`${uid}-${id}`} className="mt-1 text-xs text-destructive">
                                  {error}
                                </p>
                              ) : null}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {listed.length > shown ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2 text-sm text-muted-foreground @lg/panel:px-5">
                    <p role="status" className="tabular-nums">
                      {shown.toLocaleString("en-US")} of {count(listed.length, "row")}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="-me-2"
                      onClick={() => setShown((n) => n + SHOWN_ROWS)}
                    >
                      Show more
                    </Button>
                  </div>
                ) : null}
              </div>
              <Footer>
                {skippedCount > 0 ? (
                  <p className="order-first w-full text-sm text-muted-foreground @lg/panel:order-none @lg/panel:w-auto @lg/panel:flex-1 @lg/panel:text-end">
                    {count(skippedCount, "row")} will be left out
                  </p>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-ms-2 @lg/panel:-order-1"
                  disabled={importing}
                  onClick={() => setStep(2)}
                >
                  Back
                </Button>
                <Button type="button" size="sm" disabled={validCount === 0 || importing} onClick={startImport}>
                  {importing ? <Spinner /> : null}
                  {importing ? "Importing" : importError ? "Try again" : `Import ${count(validCount, "row")}`}
                </Button>
              </Footer>
            </>
          ) : null}

          {step === 4 && summary ? (
            <div className="flex flex-col gap-8 border-t border-line px-4 py-10 @lg/panel:flex-row @lg/panel:items-center @lg/panel:justify-between @lg/panel:px-8">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <h3 className="type-display text-2xl leading-tight font-heading text-balance tabular-nums">
                    {count(summary.imported.length, "row")} imported
                  </h3>
                  <p className="text-sm text-pretty text-muted-foreground">
                    {summary.skipped > 0
                      ? `${count(summary.skipped, "row")} of ${fileName ?? "the file"} left out.`
                      : `Everything in ${fileName ?? "the file"} went in.`}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={reset}>
                  Import another file
                </Button>
              </div>
              <Stamp
                tone="approved"
                label="Imported"
                code={count(summary.imported.length, "row")}
                size="md"
                tilt={-9}
                className="self-center"
              />
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </Panel>
  );
}
