import { createBundledHighlighter, createSingletonShorthands } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/**
 * Code highlighting for the AI components: a fine-grained Shiki bundle, never `shiki` itself.
 *
 * `import "shiki"` (and `@streamdown/code`, which does exactly that) drags in the map of
 * ~235 language grammars as `import()`s, and a bundler compiles every one it can reach. This
 * list is what chat and tool output usually contain; anything else renders as plain text.
 * Add a language here, not by importing `shiki`.
 *
 * `highlightCached(code, lang, callback?)` returns cached light + dark tokens synchronously,
 * else `null` and calls back once highlighted.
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

const THEMES = {
  "github-light": () => import("shiki/themes/github-light.mjs"),
  "github-dark": () => import("shiki/themes/github-dark.mjs"),
};

export type CodeLanguage = keyof typeof LANGS;
export type CodeTheme = keyof typeof THEMES;

export const CODE_THEMES: readonly [CodeTheme, CodeTheme] = ["github-light", "github-dark"];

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

const createHighlighter = createBundledHighlighter<CodeLanguage, CodeTheme>({
  langs: LANGS,
  themes: THEMES,
  engine: () => createJavaScriptRegexEngine({ forgiving: true }),
});

/** Loads the language + themes on first use, then reuses one highlighter. */
export const { codeToTokens } = createSingletonShorthands(createHighlighter);

export type HighlightedCode = Awaited<ReturnType<typeof codeToTokens>>;

const cache = new Map<string, HighlightedCode>();
const waiting = new Map<string, Set<(result: HighlightedCode) => void>>();

const cacheKey = (code: string, lang: string) =>
  `${lang}:${code.length}:${code.slice(0, 100)}:${code.length > 100 ? code.slice(-100) : ""}`;

/**
 * The one token cache over the highlighter, light + dark themes. Cached tokens come back
 * synchronously; otherwise `null`, one highlight per source runs, and `callback` (if any)
 * is called once it lands. Both the streamdown plugin and `<CodeBlock>` read through it.
 */
export function highlightCached(
  source: string,
  language: string,
  callback?: (result: HighlightedCode) => void,
): HighlightedCode | null {
  const lang = resolveLanguage(language) ?? "text";
  const key = cacheKey(source, lang);
  const hit = cache.get(key);
  if (hit) return hit;

  if (callback) {
    const subs = waiting.get(key) ?? new Set();
    subs.add(callback);
    if (waiting.has(key)) return null;
    waiting.set(key, subs);
  } else if (waiting.has(key)) {
    return null;
  } else {
    waiting.set(key, new Set());
  }

  codeToTokens(source, {
    lang,
    themes: { light: CODE_THEMES[0], dark: CODE_THEMES[1] },
  })
    .then((result) => {
      cache.set(key, result);
      for (const cb of waiting.get(key) ?? []) cb(result);
    })
    .catch((err: unknown) => {
      console.error("[bibz] code highlighting failed:", err);
    })
    .finally(() => waiting.delete(key));
  return null;
}
