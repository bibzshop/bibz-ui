/**
 * One search for the site: the components page, the blocks page and ⌘K rank the same way.
 * Every word must match somewhere; a match on the name counts more than one on a tag, then on
 * a use case, then on the description.
 */
import { COMPONENTS, type Entry, shelfOf } from "./catalog";

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[-_/]+/g, " ")
    .trim();

/** Words people type that no item uses for itself. */
const ALSO: Readonly<Record<string, string>> = {
  notification: "toast",
  dropdown: "menu",
  popup: "dialog",
  modal: "dialog",
  mail: "email",
  price: "pricing",
  plans: "pricing",
  spinner: "loader",
  loading: "loader",
  dnd: "sortable",
  drag: "sortable",
  datepicker: "date picker",
  wysiwyg: "editor",
  autosuggest: "autocomplete",
  typeahead: "combobox",
  snackbar: "toast",
  timeline: "gantt",
  schedule: "calendar",
  login: "auth",
  signin: "auth",
  terminal: "log",
  graphic: "chart",
  stats: "stat",
  kpi: "stat",
  hamburger: "menu",
  checkbox: "check",
};

/** Words of a sentence that say nothing about what is looked for. */
const SMALL = new Set("a an the to of for with my some in on and or i want need show let component".split(" "));

interface Row {
  readonly entry: Entry;
  readonly name: string;
  readonly words: readonly string[];
  readonly tags: readonly string[];
  readonly shelf: string;
  readonly uses: string;
  readonly text: string;
}
const ROWS: readonly Row[] = COMPONENTS.map((entry) => {
  const name = norm(entry.title ?? entry.name);
  return {
    entry,
    name,
    words: [...new Set([...name.split(" "), ...norm(entry.name).split(" ")])],
    tags: (entry.meta?.tags ?? []).map(norm),
    shelf: norm(shelfOf(entry)?.name ?? ""),
    uses: norm((entry.meta?.useCases ?? []).join(" · ")),
    text: norm(`${entry.description ?? ""} ${(entry.categories ?? []).join(" ")} ${entry.replaces.join(" ")}`),
  };
});

const starts = (text: string, q: string) => text.startsWith(q) || text.includes(` ${q}`);

function scoreWord(row: Row, q: string): number {
  if (row.words.includes(q)) return 60;
  if (row.words.some((w) => w.startsWith(q))) return 45;
  if (row.tags.includes(q)) return 34;
  if (row.tags.some((t) => starts(t, q))) return 24;
  if (starts(row.uses, q)) return 14;
  if (starts(row.text, q)) return 8;
  return q.length > 3 && row.name.includes(q) ? 6 : 0;
}

function score(row: Row, query: string, words: readonly string[]): number {
  let total = 0;
  for (const word of words) {
    const direct = scoreWord(row, word);
    const other = ALSO[word];
    const single = word.length > 3 && word.endsWith("s") ? scoreWord(row, word.slice(0, -1)) * 0.9 : 0;
    const best = Math.max(direct, single, other ? scoreWord(row, other) * 0.7 : 0);
    if (best === 0) return 0;
    total += best;
  }
  total /= words.length;
  if (row.name === query || norm(row.entry.name) === query) total += 60;
  else if (row.name.startsWith(query)) total += 20;
  else if (row.tags.includes(query)) total += 12;
  // On the shelf that is named after it: "a list" is first of all something from Lists & tables.
  if (words.some((w) => (w.length > 2 && starts(row.shelf, w)) || starts(row.shelf, w.replace(/s$/, "")))) total += 14;
  // A block answers a need with a whole screen: after the component of the same name.
  if (row.entry.family === "blocks") total -= 6;
  return total;
}

/** The components that match, best first. An empty query matches nothing. */
export function search(query: string, within?: (e: Entry) => boolean): readonly Entry[] {
  const q = norm(query);
  if (!q) return [];
  const all = q.split(/\s+/);
  const said = all.filter((w) => !SMALL.has(w));
  const words = said.length > 0 ? said : all;
  return ROWS.filter((r) => !within || within(r.entry))
    .map((row) => ({ row, s: score(row, q, words) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.row.name.length - b.row.name.length || a.row.name.localeCompare(b.row.name))
    .map((r) => r.row.entry);
}

const pairs = (s: string) => {
  const t = ` ${s} `;
  return new Set(Array.from({ length: t.length - 1 }, (_, i) => t.slice(i, i + 2)));
};

/** For a search that found nothing: the names and tags that look like it. */
export function closest(query: string, count = 4): readonly Entry[] {
  const q = pairs(norm(query));
  if (q.size < 2) return [];
  const like = (s: string) => {
    const p = pairs(s);
    let shared = 0;
    for (const x of q) if (p.has(x)) shared++;
    return (2 * shared) / (q.size + p.size);
  };
  return ROWS.map((row) => ({ row, s: Math.max(like(row.name), ...row.words.map(like), ...row.tags.map(like)) }))
    .filter((r) => r.s > 0.34)
    .sort((a, b) => b.s - a.s)
    .slice(0, count)
    .map((r) => r.row.entry);
}
