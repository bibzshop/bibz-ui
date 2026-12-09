#!/usr/bin/env node
/** Writes apps/site/public/llms.txt from the registry: one line per item. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const reg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
const lines = [];
for (const inc of reg.include) {
  const family = inc.split("/").at(-2);
  for (const item of JSON.parse(readFileSync(join(root, inc), "utf8")).items) {
    lines.push(`- ${item.name} [${family}]: ${item.description ?? ""} — \`npx shadcn add @bibz/${item.name}\``);
  }
}
const out = `# Bibz UI

> Leo's React component library: shadcn registry \`@bibz\` (React 19, Tailwind 4, Radix, TypeScript strict). Components import icons only from the icon module (\`@/lib/icons\`, Lucide names); the theme (\`@bibz/theme\`) swaps the icon set, the design style, the palette and the fonts.

Setup: add \`"registries": { "@bibz": "<site>/r/{name}.json" }\` to components.json, then \`npx shadcn add @bibz/theme\` and import \`styles/bibz/bibz.css\` after Tailwind.
Full item JSON: \`/r/<name>.json\`. Index: \`/r/registry.json\`.

## Items (${lines.length})

${lines.join("\n")}
`;
mkdirSync(join(root, "apps/site/public"), { recursive: true });
writeFileSync(join(root, "apps/site/public/llms.txt"), out);
console.log(`llms.txt: ${lines.length} items`);
