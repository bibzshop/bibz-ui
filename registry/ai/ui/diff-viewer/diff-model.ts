/**
 * The diff model behind DiffViewer, without React: the plain types, a unified-diff parser, a line
 * diff of two texts, and the rows of the unified and split views (unchanged runs folded).
 * The row builders, `splitPath` and the status letters are copied from Maestro
 * (`apps/web/src/features/git/model.ts`); the parser and the text diff are written for Bibz UI.
 */

export type DiffLineKind = "add" | "del" | "context" | "meta";

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
  /** Line number on the old side (context and del). */
  oldNo?: number;
  /** Line number on the new side (context and add). */
  newNo?: number;
}

export interface DiffHunk {
  /** "@@ -12,7 +12,9 @@ function name", or empty. */
  header: string;
  oldStart: number;
  newStart: number;
  lines: DiffLine[];
}

/** A = added, M = modified, D = deleted, R = renamed, C = copied, U = conflicted. */
export type DiffFileStatus = "A" | "M" | "D" | "R" | "C" | "U";

export interface DiffFile {
  path: string;
  /** The former path of a rename. */
  oldPath?: string;
  status?: DiffFileStatus;
  hunks: DiffHunk[];
  binary?: boolean;
  /** A highlighter language; defaults to the path's extension. */
  language?: string;
}

// ── Parsing ───────────────────────────────────────────────────────────────────

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/;

function stripPrefix(path: string): string {
  const clean = path.trim().replace(/^"(.*)"$/, "$1");
  return clean.replace(/^[ab]\//, "");
}

/** Parses `git diff` / unified-diff text into files and hunks. */
export function parseUnifiedDiff(text: string): DiffFile[] {
  const files: DiffFile[] = [];
  let file: DiffFile | undefined;
  let hunk: DiffHunk | undefined;
  let oldNo = 0;
  let newNo = 0;
  const startFile = (path: string): DiffFile => {
    const next: DiffFile = { path, status: "M", hunks: [] };
    files.push(next);
    hunk = undefined;
    return next;
  };
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (raw.startsWith("diff --git ")) {
      const match = /^diff --git (?:"?a\/)?(.+?)"? (?:"?b\/)?(.+?)"?$/.exec(raw);
      file = startFile(match?.[2] ?? raw.slice(11));
      if (match?.[1] && match[1] !== match[2]) file.oldPath = match[1];
      continue;
    }
    if (raw.startsWith("--- ") && !hunk) {
      const path = raw.slice(4);
      if (!file) file = startFile(stripPrefix(path));
      if (path.trim() === "/dev/null") file.status = "A";
      else if (!file.oldPath && stripPrefix(path) !== file.path) file.oldPath = stripPrefix(path);
      continue;
    }
    if (raw.startsWith("+++ ") && file && !hunk) {
      const path = raw.slice(4);
      if (path.trim() === "/dev/null") file.status = "D";
      else file.path = stripPrefix(path);
      continue;
    }
    if (!file) continue;
    if (raw.startsWith("new file mode")) file.status = "A";
    else if (raw.startsWith("deleted file mode")) file.status = "D";
    else if (raw.startsWith("rename from ")) {
      file.oldPath = raw.slice(12);
      file.status = "R";
    } else if (raw.startsWith("rename to ")) file.path = raw.slice(10);
    else if (raw.startsWith("Binary files ") || raw === "GIT binary patch") file.binary = true;
    const header = HUNK.exec(raw);
    if (header) {
      oldNo = Number(header[1]);
      newNo = Number(header[3]);
      hunk = { header: raw, oldStart: oldNo, newStart: newNo, lines: [] };
      file.hunks.push(hunk);
      continue;
    }
    if (!hunk) continue;
    if (raw.startsWith("+")) hunk.lines.push({ kind: "add", text: raw.slice(1), newNo: newNo++ });
    else if (raw.startsWith("-")) hunk.lines.push({ kind: "del", text: raw.slice(1), oldNo: oldNo++ });
    else if (raw.startsWith(" "))
      hunk.lines.push({ kind: "context", text: raw.slice(1), oldNo: oldNo++, newNo: newNo++ });
    else if (raw.startsWith("\\")) hunk.lines.push({ kind: "meta", text: raw });
  }
  if (files.length === 1 && files[0]?.oldPath && files[0].status === "M") files[0].status = "R";
  return files;
}

// ── Diffing two texts ─────────────────────────────────────────────────────────

const LCS_LIMIT = 4_000_000;

/** Every line of both texts, as context, del and add lines (no folding). */
export function diffLines(oldText: string, newText: string): DiffLine[] {
  const a = oldText === "" ? [] : oldText.replace(/\r\n?/g, "\n").split("\n");
  const b = newText === "" ? [] : newText.replace(/\r\n?/g, "\n").split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const ops: ("=" | "-" | "+")[] = [];
  if (midA.length * midB.length <= LCS_LIMIT) {
    // Longest common subsequence, then a walk that puts deletions before additions.
    const n = midA.length;
    const m = midB.length;
    const table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        table[i]![j] = midA[i] === midB[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && midA[i] === midB[j]) {
        ops.push("=");
        i++;
        j++;
      } else if (j >= m || (i < n && table[i + 1]![j]! >= table[i]![j + 1]!)) {
        ops.push("-");
        i++;
      } else {
        ops.push("+");
        j++;
      }
    }
  } else {
    ops.push(...midA.map(() => "-" as const), ...midB.map(() => "+" as const));
  }
  const lines: DiffLine[] = [];
  for (let k = 0; k < start; k++) lines.push({ kind: "context", text: a[k] ?? "", oldNo: k + 1, newNo: k + 1 });
  let oldNo = start + 1;
  let newNo = start + 1;
  let i = 0;
  let j = 0;
  for (const op of ops) {
    if (op === "=") {
      lines.push({ kind: "context", text: midA[i++] ?? "", oldNo: oldNo++, newNo: newNo++ });
      j++;
    } else if (op === "-") lines.push({ kind: "del", text: midA[i++] ?? "", oldNo: oldNo++ });
    else lines.push({ kind: "add", text: midB[j++] ?? "", newNo: newNo++ });
  }
  for (let k = endA; k < a.length; k++) {
    lines.push({ kind: "context", text: a[k] ?? "", oldNo: oldNo++, newNo: newNo++ });
  }
  return lines;
}

/** The diff of two texts as one hunk holding every line; the views fold the unchanged runs. */
export function diffTexts(oldText: string, newText: string): DiffHunk[] {
  const lines = diffLines(oldText, newText);
  if (lines.length === 0) return [];
  return [{ header: "", oldStart: 1, newStart: 1, lines }];
}

export function countLines(hunks: readonly DiffHunk[]): { added: number; deleted: number } {
  let added = 0;
  let deleted = 0;
  for (const hunk of hunks) {
    for (const line of hunk.lines) {
      if (line.kind === "add") added++;
      else if (line.kind === "del") deleted++;
    }
  }
  return { added, deleted };
}

// ── Rows ──────────────────────────────────────────────────────────────────────

/** A folded run of unchanged lines; `lines` holds them when they can be shown. */
export interface FoldRow {
  kind: "fold";
  id: string;
  count: number;
  lines: DiffLine[] | undefined;
}

export type UnifiedRow = { kind: "hunk"; header: string } | { kind: "line"; line: DiffLine } | FoldRow;

export interface SplitSide {
  no: number | undefined;
  text: string;
  kind: "context" | "add" | "del";
}

export type SplitRow =
  | { kind: "hunk"; header: string }
  | { kind: "meta"; text: string }
  | { kind: "line"; left: SplitSide | undefined; right: SplitSide | undefined }
  | FoldRow;

type Piece = { kind: "hunk"; header: string } | { kind: "lines"; lines: DiffLine[] } | FoldRow;

/**
 * The hunks with long unchanged runs folded: `context` lines stay around each change, the rest
 * becomes a fold (unless its id is in `expanded`). Between two parsed hunks, the lines git left out
 * become a fold that cannot open (its lines are unknown).
 */
function pieces(hunks: readonly DiffHunk[], context: number, expanded: ReadonlySet<string>): Piece[] {
  const out: Piece[] = [];
  let previousEnd: number | undefined;
  hunks.forEach((hunk, hunkIndex) => {
    if (previousEnd !== undefined && hunk.oldStart > previousEnd) {
      out.push({ kind: "fold", id: `gap-${hunkIndex}`, count: hunk.oldStart - previousEnd, lines: undefined });
    }
    if (hunk.header) out.push({ kind: "hunk", header: hunk.header });
    const lines = hunk.lines;
    const segments: { run: boolean; lines: DiffLine[] }[] = [];
    for (const line of lines) {
      const run = line.kind === "context";
      const last = segments.at(-1);
      if (last && last.run === run) last.lines.push(line);
      else segments.push({ run, lines: [line] });
    }
    let current: DiffLine[] = [];
    segments.forEach((segment, index) => {
      const head = index === 0 ? 0 : context;
      const tail = index === segments.length - 1 ? 0 : context;
      const id = `fold-${hunkIndex}-${index}`;
      if (!segment.run || segment.lines.length <= head + tail + 1 || expanded.has(id)) {
        current.push(...segment.lines);
        return;
      }
      const run = segment.lines;
      current.push(...run.slice(0, head));
      if (current.length) out.push({ kind: "lines", lines: current });
      out.push({ kind: "fold", id, count: run.length - head - tail, lines: run.slice(head, run.length - tail) });
      current = run.slice(run.length - tail);
    });
    if (current.length) out.push({ kind: "lines", lines: current });
    const last = [...lines].reverse().find((l) => l.oldNo !== undefined);
    previousEnd = last?.oldNo !== undefined ? last.oldNo + 1 : hunk.oldStart;
  });
  return out;
}

export function unifiedRows(
  hunks: readonly DiffHunk[],
  context = 3,
  expanded: ReadonlySet<string> = new Set(),
): UnifiedRow[] {
  const rows: UnifiedRow[] = [];
  for (const piece of pieces(hunks, context, expanded)) {
    if (piece.kind === "lines") for (const line of piece.lines) rows.push({ kind: "line", line });
    else rows.push(piece);
  }
  return rows;
}

/**
 * The side-by-side view from the same pieces: context goes on both sides; a run of deletions
 * followed by a run of additions is paired line by line; a meta line takes the whole width.
 */
export function splitRows(
  hunks: readonly DiffHunk[],
  context = 3,
  expanded: ReadonlySet<string> = new Set(),
): SplitRow[] {
  const rows: SplitRow[] = [];
  for (const piece of pieces(hunks, context, expanded)) {
    if (piece.kind !== "lines") {
      rows.push(piece);
      continue;
    }
    let dels: SplitSide[] = [];
    let adds: SplitSide[] = [];
    const flush = (): void => {
      const count = Math.max(dels.length, adds.length);
      for (let i = 0; i < count; i += 1) rows.push({ kind: "line", left: dels[i], right: adds[i] });
      dels = [];
      adds = [];
    };
    for (const line of piece.lines) {
      if (line.kind === "del") {
        if (adds.length > 0) flush();
        dels.push({ no: line.oldNo, text: line.text, kind: "del" });
      } else if (line.kind === "add") {
        adds.push({ no: line.newNo, text: line.text, kind: "add" });
      } else if (line.kind === "context") {
        flush();
        rows.push({
          kind: "line",
          left: { no: line.oldNo, text: line.text, kind: "context" },
          right: { no: line.newNo, text: line.text, kind: "context" },
        });
      } else {
        flush();
        rows.push({ kind: "meta", text: line.text });
      }
    }
    flush();
  }
  return rows;
}

/** Width, in digits, of the line-number column. */
export function gutterDigits(hunks: readonly DiffHunk[]): number {
  let max = 0;
  for (const hunk of hunks) {
    for (const line of hunk.lines) max = Math.max(max, line.oldNo ?? 0, line.newNo ?? 0);
  }
  return Math.max(2, String(max).length);
}

/** File name and folder, for "name in bold, folder muted". */
export function splitPath(path: string): { name: string; dir: string } {
  const cut = path.lastIndexOf("/");
  return cut < 0 ? { name: path, dir: "" } : { name: path.slice(cut + 1), dir: path.slice(0, cut) };
}

export const STATUS_LABELS: Record<DiffFileStatus, string> = {
  A: "Added",
  M: "Modified",
  D: "Deleted",
  R: "Renamed",
  C: "Copied",
  U: "Conflicted",
};
