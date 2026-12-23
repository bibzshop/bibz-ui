/**
 * A "Usage" block derived from a demo's source: the import lines that bring in
 * the item's own files (rewritten to where the shadcn CLI puts them), and the
 * JSX the default export returns. Returns `null` when the demo is not written
 * in a way this can read; the page then shows the whole demo.
 */
import { DEFAULT_PRIMITIVES, type Entry, importPath, type PrimitivesId, primitivesOf } from "./catalog";

/** Text between the parenthesis at `open` and its match, strings and templates skipped. */
function balanced(src: string, open: number): string | null {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "`") quote = c;
    else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return src.slice(open + 1, i);
  }
  return null;
}

function dedent(block: string): string {
  const lines = block.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)?.[0].length ?? 0));
  return lines.map((l) => l.slice(indent)).join("\n");
}

export interface Usage {
  /** The imports once the shadcn CLI has copied the files. */
  readonly imports: string;
  /** The same imports from the `@bibzshop/ui` package. */
  readonly packageImports: string;
  readonly snippet: string;
}

export function usageOf(item: Entry, demo: string, lib: PrimitivesId = DEFAULT_PRIMITIVES): Usage | null {
  const own = new Map<string, string>();
  for (const f of item.files ?? []) {
    const to = importPath(f.target);
    if (to) own.set(`@/registry/${item.family}/${f.path.replace(/\.(tsx?|css|json)$/, "")}`, to);
  }
  const lines = [...demo.matchAll(/^import\s[\s\S]*?from\s+"([^"]+)";?$/gm)].filter((m) => own.has(m[1] ?? ""));
  const rewrite = (to: (from: string) => string) =>
    lines.map((m) => m[0].replace(m[1] ?? "", to(m[1] ?? ""))).join("\n");
  const imports = rewrite((from) => own.get(from) ?? from);
  const packageImports = rewrite(
    () => `@bibzshop/ui/${item.family === "core" ? "" : primitivesOf(lib).path}${item.family}`,
  );
  if (!imports) return null;

  const start = demo.search(/export default function\s+\w+\s*\(/);
  if (start < 0) return null;
  const ret = demo.indexOf("return (", start);
  // Stop at the next top-level declaration: a `return (` further down belongs to another function.
  const next = demo.slice(start + 1).search(/\n(export |function |const \w+ = )/);
  if (ret < 0 || (next >= 0 && ret > start + 1 + next)) return null;
  const jsx = balanced(demo, ret + "return ".length);
  if (!jsx) return null;
  const snippet = dedent(jsx);
  return snippet.split("\n").length > 60 ? null : { imports, packageImports, snippet };
}

/**
 * The source of one example of a demo (`export const variants = { Label: … }`): the JSX of an
 * inline arrow, or the whole function it names. `null` when it is written another way.
 */
export function exampleOf(demo: string, label: string): string | null {
  const from = demo.search(/export const variants\b/);
  if (from < 0) return null;
  const key = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const at = new RegExp(`\\n  (?:"${key}"|${key}):\\s*`).exec(demo.slice(from));
  // `{ Sizes }`: the example is a function of the same name.
  const value = at ? demo.slice(from + at.index + at[0].length) : label;
  const name = /^(\w+)\s*(?:[,}\n]|$)/.exec(value)?.[1];
  if (name) {
    const start = demo.search(new RegExp(`\\n(?:const|function) ${name}\\b`));
    if (start < 0) return null;
    const rest = demo.slice(start + 1);
    const end = /\n(?:\}|\);|\};)\n/.exec(rest);
    return end ? rest.slice(0, end.index + end[0].length).trim() : null;
  }
  if (/^\(\) => \(/.test(value)) {
    const jsx = balanced(value, value.indexOf("=> (") + 3);
    return jsx && dedent(jsx);
  }
  if (/^\(\) => </.test(value)) return value.slice(6, value.search(/,?\n(?: {2}\S|\})/)).trim();
  return null;
}
