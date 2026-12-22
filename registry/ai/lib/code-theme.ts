import type { ThemeRegistration } from "shiki";

/**
 * The library's one code theme: no colour of its own, only CSS variables derived from the roles,
 * so code follows the active style, its palette and its mode.
 *
 * Each colour reads `--code-<part>` first (a style, a palette or one box may set it), else the
 * default below: a status role held to the lightness of an ink (`--ink-floor` / `--ink-ceiling`,
 * roles.css), which clears 4.5:1 on a code ground in light and in dark. The default travels with
 * the token, so code reads the same wherever it is rendered, without a stylesheet to import.
 *
 *   --code-keyword --code-string --code-number --code-function --code-type --code-property
 *   --code-tag --code-comment --code-punctuation --code-text --code-inserted --code-deleted
 */

/** A role as a code ink: its hue (turned by `turn` degrees), at a readable lightness. */
const ink = (role: string, turn = 0) =>
  `oklch(from var(--${role}) clamp(var(--ink-floor, 0), l, var(--ink-ceiling, 0.47)) c ${turn ? `calc(h + ${turn})` : "h"})`;

const DEFAULTS = {
  text: "var(--foreground)",
  comment: "var(--subtle-foreground, var(--text-subtle))",
  punctuation: "var(--muted-foreground)",
  keyword: ink("info", 52),
  string: ink("success"),
  number: "var(--warning-ink)",
  function: ink("info"),
  type: ink("info", -44),
  property: "var(--foreground)",
  tag: ink("info", 52),
  inserted: "var(--success-ink)",
  deleted: "var(--destructive-ink)",
} as const;

export type CodePart = keyof typeof DEFAULTS;

/** `var(--code-keyword, <default>)`: the colour of one part of the code, for your own renderer. */
export const codeColor = (part: CodePart) => `var(--code-${part}, ${DEFAULTS[part]})`;

const rule = (part: CodePart, scope: string[], fontStyle?: string) => ({
  scope,
  settings: { foreground: codeColor(part), ...(fontStyle ? { fontStyle } : {}) },
});

/** A Shiki theme; give it to any highlighter of yours to match the library's code. */
export const codeTheme = {
  name: "bibz",
  type: "light",
  fg: codeColor("text"),
  bg: "transparent",
  settings: [
    { settings: { foreground: codeColor("text"), background: "transparent" } },
    rule("comment", ["comment", "punctuation.definition.comment", "string.comment"]),
    rule("punctuation", ["punctuation", "meta.brace", "keyword.operator", "storage.type.function.arrow"]),
    rule("keyword", [
      "keyword",
      "keyword.control",
      "keyword.operator.new",
      "keyword.operator.expression",
      "keyword.operator.logical.python",
      "storage",
      "storage.type",
      "storage.modifier",
      "variable.language",
      "constant.language",
    ]),
    rule("string", [
      "string",
      "string.regexp",
      "constant.other.symbol",
      "punctuation.definition.string",
      "markup.inline.raw",
    ]),
    rule("number", [
      "constant.numeric",
      "constant.character",
      "constant.other.color",
      "keyword.other.unit",
      "constant.other",
    ]),
    rule("function", [
      "entity.name.function",
      "support.function",
      "meta.function-call.generic",
      "entity.name.command",
      "variable.function",
      "markup.underline.link",
    ]),
    rule("type", [
      "entity.name.type",
      "entity.name.class",
      "entity.name.namespace",
      "entity.other.inherited-class",
      "support.type",
      "support.class",
      "entity.other.attribute-name",
    ]),
    rule("property", [
      "variable",
      "support.variable",
      "variable.other.property",
      "meta.object-literal.key",
      "support.type.primitive.css",
    ]),
    rule("function", ["support.type.property-name", "support.type.property-name.json", "entity.name.tag.yaml"]),
    rule("tag", ["entity.name.tag", "support.class.component"]),
    rule("text", ["meta.embedded", "source.groovy.embedded", "variable.parameter", "meta.template.expression"]),
    rule("inserted", ["markup.inserted", "punctuation.definition.inserted", "meta.diff.header.to-file"]),
    rule("deleted", ["markup.deleted", "punctuation.definition.deleted", "meta.diff.header.from-file", "invalid"]),
    rule("comment", ["meta.diff.range", "meta.separator"]),
    rule("text", ["markup.heading", "entity.name.section"], "bold"),
    { scope: ["markup.bold"], settings: { fontStyle: "bold" } },
    { scope: ["markup.italic"], settings: { fontStyle: "italic" } },
  ],
} satisfies ThemeRegistration;
