/**
 * One line saying what the model is thinking about right now, from a reasoning
 * trace that is still growing — the live line of the activity thread.
 *
 * Reasoning models title their steps (`**Comparing low-cost carriers**`, or a
 * `###` heading): the LAST such title is the step in progress. A trace without
 * titles falls back to its last complete sentence. Markdown is stripped, the
 * result capped near `max` characters on a word boundary.
 */
export function reasoningHeadline(trace: string, max = 70): string {
  const lines = trace
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let title: string | undefined;
  for (let i = lines.length - 1; i >= 0 && !title; i--) {
    const line = lines[i] ?? "";
    const heading = /^#{1,6}\s+(.+)$/.exec(line);
    // A line that is only a bold run — a title, not emphasis inside prose.
    const bold = /^\*\*(.+?)\*\*:?$/.exec(line) ?? /^__(.+?)__:?$/.exec(line);
    title = heading?.[1] ?? bold?.[1];
  }

  return clip(plain(title ?? lastSentence(lines.join(" "))), max);
}

/** The last sentence that ended; the growing tail if none has yet. */
function lastSentence(text: string): string {
  const sentences = text.match(/[^.!?…]+[.!?…]+/g);
  if (!sentences || sentences.length === 0) return text;
  return sentences[sentences.length - 1] ?? text;
}

/** Inline markdown off: emphasis, code, links (their text kept). */
function plain(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]+/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.:…]+$/, "")
    .trim();
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
