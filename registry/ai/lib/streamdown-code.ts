import type { CodeHighlighterPlugin } from "streamdown";
import { CODE_LANGUAGES, CODE_THEMES, highlightCached, resolveLanguage } from "@/registry/ai/lib/highlighter";

/**
 * Drop-in for `@streamdown/code`'s `code` plugin, backed by the fine-grained highlighter
 * (see `highlighter.ts` for why `@streamdown/code` itself is not used). Same contract:
 * return cached tokens synchronously, else `null` and call back once highlighted.
 */
export const streamdownCode: CodeHighlighterPlugin = {
  name: "shiki",
  type: "code-highlighter",
  supportsLanguage: (language) => resolveLanguage(language) !== undefined,
  getSupportedLanguages: () => CODE_LANGUAGES,
  getThemes: () => [...CODE_THEMES],
  highlight: ({ code: source, language }, callback) => highlightCached(source, language, callback),
};
