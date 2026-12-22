import { expect, it } from "vitest";

import { codeToTokens, highlightCached } from "@/registry/ai/lib/highlighter";

const CODE = `const query = \`
  select *
  from users -- \${table}
\`;
/* a comment
   on two lines */
export function run(id: number) {
  return "done " + id;
}`;

const plain = (lines: { content: string; color?: string }[][]) =>
  lines.map((line) => line.map(({ content, color }) => [content, color]));

it("reads code that grows as it reads it whole, and keeps the settled lines", async () => {
  await new Promise((resolve) => highlightCached("let a", "ts", resolve));
  let grown = highlightCached("", "ts");
  let first: unknown;
  for (let end = 1; end <= CODE.length; end += 3) {
    grown = highlightCached(CODE.slice(0, end), "ts");
    if (grown && grown.tokens.length > 1) first ??= grown.tokens[0];
  }
  grown = highlightCached(CODE, "ts");
  const whole = await codeToTokens(CODE, { lang: "typescript", theme: "bibz" });
  expect(plain(grown?.tokens ?? [])).toEqual(plain(whole.tokens));
  expect(grown?.tokens[0]).toBe(first);
});

it("colours with variables only", async () => {
  const { tokens } = await codeToTokens(CODE, { lang: "typescript", theme: "bibz" });
  for (const token of tokens.flat()) expect(token.color).toMatch(/^var\(--code-/);
});

it("renders an unknown language as plain lines", () => {
  expect(highlightCached("a\n\nb", "klingon")?.tokens.map((line) => line.length)).toEqual([1, 0, 1]);
});
