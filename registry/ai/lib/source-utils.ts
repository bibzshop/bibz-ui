/**
 * The pages an agent turn read — what the sources strip, the sources sheet and
 * the citation pills all show. Pure: the caller collects them (from its tool
 * outputs) and they are matched against the answer's links here, so the
 * numbering is testable without rendering anything.
 */

export interface Source {
  readonly url: string;
  readonly title?: string | undefined;
  /** The passage the search engine highlighted, or the page's meta description. */
  readonly snippet?: string | undefined;
}

/** `https://www.skyscanner.fr/x` → `skyscanner.fr`; unparseable → the input. */
export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** How many accents a source can wear (`sourceTint`). */
export const SOURCE_TINT_COUNT = 5;

/**
 * A stable accent index in [0, SOURCE_TINT_COUNT) for a page's domain, so a site
 * keeps its colour across the strip, the cards, the sheet and the citation pills.
 */
export function sourceTint(url: string): number {
  let h = 0;
  for (const ch of domainOf(url)) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return h % SOURCE_TINT_COUNT;
}

/**
 * The identity two spellings of one page share: no protocol, no `www.`, no hash,
 * no trailing slash. The model re-types URLs it cites, and it routinely drops the
 * `www.` or adds a `/` — exact string equality would leave half the citations
 * unnumbered.
 */
export function sourceKey(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/+$/, "");
    return `${u.hostname.replace(/^www\./, "")}${path}${u.search}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

/** First occurrence wins — a later duplicate only fills in what the first lacked. */
export function dedupeSources(sources: Iterable<Source>): Source[] {
  const byKey = new Map<string, Source>();
  for (const s of sources) {
    const key = sourceKey(s.url);
    const seen = byKey.get(key);
    if (!seen) byKey.set(key, s);
    else if (!seen.title || !seen.snippet)
      byKey.set(key, {
        url: seen.url,
        title: seen.title ?? s.title,
        snippet: seen.snippet ?? s.snippet,
      });
  }
  return [...byKey.values()];
}

/** Every URL a markdown answer contains, in reading order (links and bare URLs). */
const URL_RE = /https?:\/\/[^\s<>()[\]"'`]+/g;

export interface Citation {
  readonly n: number;
  readonly source: Source;
}

/**
 * The citation number of each source the answer links to, numbered by first
 * appearance in the text (`[1]` is the first page the reader meets, not the first
 * page the agent read). Keyed by `sourceKey`. A source the answer never links
 * gets no number — it is still listed in the sheet.
 */
export function citationIndex(answer: string, sources: readonly Source[]): ReadonlyMap<string, Citation> {
  const known = new Map(sources.map((s) => [sourceKey(s.url), s] as const));
  const out = new Map<string, Citation>();
  for (const match of answer.matchAll(URL_RE)) {
    // A URL closing a sentence keeps its full stop in the regex's eyes.
    const key = sourceKey(match[0].replace(/[.,;:!?]+$/, ""));
    const source = known.get(key);
    if (source && !out.has(key)) out.set(key, { n: out.size + 1, source });
  }
  return out;
}

/**
 * `… for €59 ([1](https://…)).` → `… for €59 [1](https://…).` — a model often
 * wraps a numbered reference in parentheses; around a citation pill they only add
 * noise. Prose links in parentheses are left alone.
 */
export function tidyCitations(markdown: string): string {
  return markdown.replace(/\s?\(\s*((?:\[\d+\]\([^()\s]+\)\s*)+)\)/g, (_, refs: string) => ` ${refs.trim()}`);
}

/**
 * A numbered reference holds to the word it backs: the space before it goes (the pill has its own margin), so a line
 * never starts with a lone number. One that opens a line or a list item stays as it is.
 */
export function glueCitations(markdown: string): string {
  return markdown.replace(/(?<=\S)(?<!^\s*(?:[-*+>]|\d+[.)]))[ \t]+(?=\[\d+\]\([^()\s]+\))/gm, "");
}
