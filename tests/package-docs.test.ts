/**
 * The package stays light and says what to add: the generated tables of its
 * documents are current, and the build helpers read sources as they should.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const load = (path: string) => import(/* @vite-ignore */ join(root, path));
const docs = await load("scripts/docs-gen.mjs");
const sources = await load("packages/ui/scripts/sources.mjs");
const { loadCatalog } = await load("packages/mcp/src/catalog.mjs");
const catalog = loadCatalog(root);

describe("the packages to add", () => {
  it("are up to date in every document (run `pnpm gen`)", () => {
    for (const doc of docs.DOCS as string[]) {
      const text = readFileSync(join(root, doc), "utf8");
      expect(docs.fill(text), doc).toBe(text);
    }
  });

  it("are none for the light families, and named for a component that has some", () => {
    const { families } = docs.packagesByFamily(catalog) as { families: Map<string, string[]> };
    for (const light of ["base", "patterns", "motion", "fx", "gantt", "agents"])
      expect(families.has(light)).toBe(false);
    expect(catalog.packagesOf(catalog.byName.get("chart"))).toEqual(["recharts@3"]);
    expect(catalog.packagesOf(catalog.byName.get("dashboard-analytics"))).toContain("recharts@3");
  });
});

describe("the package build", () => {
  const source = (code: string, resolve = (spec: string): string | undefined => spec) => ({ code, jsx: true, resolve });

  it("reads every export of a file, types apart, and where a passed on name comes from", () => {
    const code = `import { a } from "./a";
export { a };
export type { B } from "./b";
export const c = 1, d = 2;
export interface E {}
export function F() {}`;
    expect(sources.exportsOf(code)).toEqual([
      { name: "a", type: false, from: "./a", as: "a" },
      { name: "B", type: true, from: "./b", as: "B" },
      { name: "c", type: false },
      { name: "d", type: false },
      { name: "E", type: true },
      { name: "F", type: false },
    ]);
  });

  it('marks "use client" what uses a hook or a handler, and who calls into it, not who renders it', () => {
    const client = sources.clientFiles(
      new Map([
        [
          "hook",
          source(`import * as React from "react";\nexport const useX = () => React.useState(0);`, () => undefined),
        ],
        ["caller", source(`import { useX } from "hook";\nexport const y = useX;`)],
        ["Shown", source(`import { Panel } from "hook";\nexport const Page = () => <Panel />;`)],
        ["pure", source(`export const sum = (a: number, b: number) => a + b;`)],
      ]),
    );
    expect([...client].sort()).toEqual(["caller", "hook"]);
  });

  it("keeps the header an agent reads", () => {
    expect(sources.headerOf('"use client";\n\n/** Card — a card. */\nimport x from "x";')).toBe(
      "/** Card — a card. */",
    );
    expect(sources.headerOf('import x from "x";\n/** Not a header. */')).toBe("");
  });
});
