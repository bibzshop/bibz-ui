import type { GrammarState, ThemedToken } from "shiki";
import { createBundledHighlighter, createSingletonShorthands } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

import { codeTheme } from "@/registry/ai/lib/code-theme";

/**
 * Code highlighting for the AI components: a fine-grained Shiki bundle, never `shiki` itself.
 *
 * `import "shiki"` (and `@streamdown/code`, which does exactly that) drags in the map of
 * ~235 language grammars as `import()`s, and a bundler compiles every one it can reach. This
 * list is what chat and tool output usually contain; anything else renders as plain text.
 * Add a language here, not by importing `shiki`. A grammar loads the first time its language
 * is seen.
 *
 * One theme, `codeTheme` (code-theme.ts): CSS variables, so light, dark and every style share
 * the same tokens.
 *
 * `highlightCached(code, lang, callback?)` returns the tokens synchronously once the grammar is
 * there, else `null` and calls back. Code that grows (an answer streaming in) is not read again
 * from the top: the settled lines keep their tokens (the very same arrays), and only the new
 * lines and the unfinished one are tokenised.
 */
const LANGS = {
  bash: () => import("shiki/langs/bash.mjs"),
  c: () => import("shiki/langs/c.mjs"),
  cpp: () => import("shiki/langs/cpp.mjs"),
  csharp: () => import("shiki/langs/csharp.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  dockerfile: () => import("shiki/langs/dockerfile.mjs"),
  go: () => import("shiki/langs/go.mjs"),
  graphql: () => import("shiki/langs/graphql.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  java: () => import("shiki/langs/java.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  kotlin: () => import("shiki/langs/kotlin.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  php: () => import("shiki/langs/php.mjs"),
  prisma: () => import("shiki/langs/prisma.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  ruby: () => import("shiki/langs/ruby.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  scss: () => import("shiki/langs/scss.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  swift: () => import("shiki/langs/swift.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  xml: () => import("shiki/langs/xml.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};

export type CodeLanguage = keyof typeof LANGS;

/** Light and dark: the same theme, its colours are variables. */
export const CODE_THEMES: readonly [string, string] = [codeTheme.name, codeTheme.name];

const ALIASES: Readonly<Record<string, CodeLanguage>> = {
  cs: "csharp",
  "c++": "cpp",
  docker: "dockerfile",
  gql: "graphql",
  js: "javascript",
  md: "markdown",
  py: "python",
  rb: "ruby",
  rs: "rust",
  sh: "bash",
  shell: "bash",
  shellscript: "bash",
  console: "bash",
  zsh: "bash",
  ts: "typescript",
  yml: "yaml",
};

export const CODE_LANGUAGES = Object.keys(LANGS) as CodeLanguage[];

/** The bundled language for a fence tag / prop, or undefined (render as plain text). */
export const resolveLanguage = (lang: string): CodeLanguage | undefined => {
  const key = lang.trim().toLowerCase();
  if (key in LANGS) return key as CodeLanguage;
  return ALIASES[key];
};

const createHighlighter = createBundledHighlighter<CodeLanguage, typeof codeTheme.name>({
  langs: LANGS,
  themes: { [codeTheme.name]: async () => ({ default: codeTheme }) },
  engine: () => createJavaScriptRegexEngine({ forgiving: true }),
});

/** Loads the language + theme on first use, then reuses one highlighter. */
export const { codeToTokens, getSingletonHighlighter } = createSingletonShorthands(createHighlighter);

type Highlighter = Awaited<ReturnType<typeof getSingletonHighlighter>>;

export interface HighlightedCode {
  tokens: ThemedToken[][];
  fg?: string | undefined;
  bg?: string | undefined;
}

/** Set once the first grammar has loaded: from then on, tokens come back in the same call. */
let ready: Highlighter | undefined;
const loaded = new Set<CodeLanguage>();
const loading = new Map<CodeLanguage, Promise<void>>();

function load(lang: CodeLanguage): Promise<void> {
  let job = loading.get(lang);
  if (!job) {
    job = getSingletonHighlighter({ langs: [lang], themes: [codeTheme.name] }).then((highlighter) => {
      ready = highlighter;
      loaded.add(lang);
    });
    job.catch(() => loading.delete(lang));
    loading.set(lang, job);
  }
  return job;
}

/** The settled lines of a code that may still grow. */
interface Growth {
  lang: CodeLanguage;
  /** The code up to its last line break. */
  settled: string;
  lines: ThemedToken[][];
  state: GrammarState | undefined;
}

/** The last few codes tokenised, to continue one that grows. */
let growths: Growth[] = [];
const MAX_GROWTHS = 8;

function tokenize(highlighter: Highlighter, code: string, lang: CodeLanguage): ThemedToken[][] {
  const options = { lang, theme: codeTheme.name };
  const known = growths.find((g) => g.lang === lang && code.startsWith(g.settled));
  let { lines, state }: Pick<Growth, "lines" | "state"> = known ?? { lines: [], state: undefined };
  const from = known?.settled.length ?? 0;
  const cut = code.lastIndexOf("\n") + 1;
  if (cut > from) {
    const added = highlighter.codeToTokensBase(code.slice(from, cut - 1), { ...options, grammarState: state });
    lines = lines.concat(added);
    state = highlighter.getLastGrammarState(added);
    growths = [{ lang, settled: code.slice(0, cut), lines, state }, ...growths.filter((g) => g !== known)].slice(
      0,
      MAX_GROWTHS,
    );
  }
  const tail = code.slice(cut);
  return lines.concat(tail ? highlighter.codeToTokensBase(tail, { ...options, grammarState: state }) : [[]]);
}

const cache = new Map<string, HighlightedCode>();
const MAX_CACHED = 200;

/**
 * The one token cache over the highlighter. Tokens come back synchronously when the grammar has
 * loaded; otherwise `null`, and `callback` (if any) is called once it lands. Both the streamdown
 * plugin and `<CodeBlock>` read through it. An unknown language comes back as plain lines.
 */
export function highlightCached(
  source: string,
  language: string,
  callback?: (result: HighlightedCode) => void,
): HighlightedCode | null {
  const lang = resolveLanguage(language);
  const key = `${lang ?? "text"}\n${source}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const run = (highlighter: Highlighter | undefined): HighlightedCode => {
    const tokens =
      lang && highlighter
        ? tokenize(highlighter, source, lang)
        : source.split("\n").map((content) => (content ? [{ content, offset: 0, color: codeTheme.fg }] : []));
    const highlighted = { tokens, fg: codeTheme.fg, bg: codeTheme.bg };
    cache.set(key, highlighted);
    // The oldest entry leaves when the cache is full.
    if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value as string);
    return highlighted;
  };

  if (!lang) return run(undefined);
  if (ready && loaded.has(lang)) return run(ready);
  load(lang)
    .then(() => callback?.(cache.get(key) ?? run(ready)))
    .catch((err: unknown) => console.error("[bibz] code highlighting failed:", err));
  return null;
}
