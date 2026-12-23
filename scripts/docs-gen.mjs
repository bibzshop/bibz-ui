#!/usr/bin/env node
/**
 * Writes the packages each family of `@bibzshop/ui` needs next to it, read from the
 * registry's items and the package's optional peers, between the markers of the
 * documents that show them (`pnpm gen`; tests/package-docs.test.ts keeps them true).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "../packages/mcp/src/catalog.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const START = "<!-- packages:start (scripts/docs-gen.mjs) -->";
const END = "<!-- packages:end -->";
export const DOCS = ["packages/ui/README.md", "docs/upgrade-v3.md"];

const TITLES = {
  ai: "`/ai`: messages, code, diffs",
  data: "`/data`: charts, big calendar, markdown editor",
  flow: "`/flow`: node graphs",
  graph: "`/graph`: network graphs",
  three: "`/three`: the 3D viewer",
  editor: "`/editor`: rich text",
  whiteboard: "`/whiteboard`",
};

/** `{ family: string[] }` for the families that need something, plus `perItem` for the mixed ones. */
export function packagesByFamily(catalog = loadCatalog(root)) {
  const families = new Map();
  const perItem = new Map();
  for (const item of catalog.items) {
    if (item.family === "core" || item.family === "themes" || item.internal) continue;
    const packages = catalog.packagesOf(item);
    if (!packages.length) continue;
    const all = families.get(item.family) ?? new Set();
    for (const p of packages) all.add(p);
    families.set(item.family, all);
    if (item.family !== "ai" && item.family !== "data") continue;
    const key = packages.join(" ");
    perItem.set(key, [...(perItem.get(key) ?? []), item.name]);
  }
  return { families: new Map([...families].map(([f, set]) => [f, [...set].sort()])), perItem };
}

const line = (packages) => `pnpm add ${packages.join(" ")}`;

export function renderPackages(catalog = loadCatalog(root)) {
  const { families, perItem } = packagesByFamily(catalog);
  const { addSpec } = catalog;
  const light = ["core", "base", "patterns", "motion", "fx", "gantt", "agents"];
  const heavy = light.filter((f) => families.has(f));
  if (heavy.length) throw new Error(`docs-gen: ${heavy.join(", ")} should need no optional package`);
  return `${START}
${light.map((f) => `\`/${f}\``).join(" ")} need nothing more than \`@bibzshop/ui\`. The others, once per family used:

\`\`\`sh
${Object.entries(TITLES)
  .map(([f, title]) => `# ${title.replaceAll("`", "")}\n${line(families.get(f))}`)
  .join("\n")}
# /icon-sets: the four other icon sets
${line(["@tabler/icons-react", "@phosphor-icons/react", "@hugeicons/react", "@hugeicons/core-free-icons"].map(addSpec))}
# /base-ui/…: every component on Base UI
${line(["@base-ui/react"].map(addSpec))}
# /ui-sdk/…: every component on UI SDK (beta)
${line(["@ui-sdk/react", "@ui-sdk/core"].map(addSpec))}
\`\`\`

\`/ai\` and \`/data\` by component, when you import one path (\`@bibzshop/ui/chart\`); one that is not listed needs nothing:

| Component | Packages |
| --- | --- |
${[...perItem].map(([packages, items]) => `| ${items.map((i) => `\`${i}\``).join(" ")} | \`${packages}\` |`).join("\n")}

A block (\`/blocks\`) needs what its components need: \`dashboard-analytics\` takes the chart's packages, \`document-page\` the editor's. Import blocks one by one.
${END}`;
}

export function fill(text, table = renderPackages()) {
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  if (from < 0 || to < 0) throw new Error("docs-gen: markers not found");
  return text.slice(0, from) + table + text.slice(to + END.length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const table = renderPackages();
  for (const doc of DOCS) writeFileSync(join(root, doc), fill(readFileSync(join(root, doc), "utf8"), table));
  console.log(`docs-gen: ${DOCS.join(", ")}`);
}
