#!/usr/bin/env node
/**
 * Writes the two files an agent can fetch from the site (`apps/site/public/`):
 *  - `llms.txt`: the setup, the three rules, then every item by shelf, one line each;
 *  - `llms-full.txt`: the same, plus for each component its header documentation,
 *    its props table and a usage snippet taken from its demo.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  describeItem,
  engineGuide,
  loadCatalog,
  loadEngine,
  PRIMITIVES_GUIDE,
  RULES,
  renderEngine,
  renderIndex,
  SETUP,
  tokens,
} from "../packages/mcp/src/catalog.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENT_SHELVES = [
  "Primitives",
  "Patterns",
  "Templates",
  "Data",
  "Flow",
  "Graph",
  "3D",
  "Editor",
  "Whiteboard",
  "AI",
  "Agents",
  "Motion",
  "Effects",
];

const intro = (catalog) => `# Bibz UI

> Leo's React component library, a shadcn registry named \`@bibz\` (React 19, Tailwind 4, Radix, Base UI or UI SDK, TypeScript strict): ${catalog.items.length} items. \`shadcn add @bibz/<name>\` writes a re-export of the npm package \`@bibzshop/ui\` (it follows the library: \`pnpm update @bibzshop/ui\`), \`@bibz/<name>-src\` copies the source; a theme with four axes (style, colours, icons, fonts) gives the components their look.

## Setup

${SETUP}

## Primitive libraries

${PRIMITIVES_GUIDE}

## Rules

${RULES}

Item JSON: \`/r/<name>.json\` (Base UI: \`/r/base-ui/<name>.json\`, UI SDK: \`/r/ui-sdk/<name>.json\`). Index: \`/r/registry.json\`. Usage of each component, and the theme engine (layers, Theme JSON, every material, animation, backdrop and shader id): \`/llms-full.txt\`.`;

const engine = await loadEngine(root);
const themeEngine = () =>
  `# Theme engine\n\n${engineGuide(root)
    .replace(/^# .*\n+/, "")
    .replace(/^(#+) /gm, "#$1 ")}\n\n## Ids\n\n${renderEngine(engine).replace(/^(#+) /gm, "#$1 ")}`;

export function renderLlms(catalog = loadCatalog(root)) {
  return `${intro(catalog)}\n\n${renderIndex(catalog)}\n`;
}

export function renderLlmsFull(catalog = loadCatalog(root)) {
  const components = catalog.items.filter((i) => COMPONENT_SHELVES.includes(i.shelf));
  const rest = { ...catalog, shelves: catalog.shelves.filter((s) => !COMPONENT_SHELVES.includes(s)) };
  return `${intro(catalog)}

# Components (${components.length})

${components.map((item) => describeItem(catalog, item, { maxLines: 30, headerLines: 12, compact: true })).join("\n\n")}

${themeEngine()}

# Theme and tooling

${renderIndex(rest)}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(root, "apps/site/public");
  mkdirSync(out, { recursive: true });
  const files = { "llms.txt": renderLlms(), "llms-full.txt": renderLlmsFull() };
  for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
  console.log(
    Object.entries(files)
      .map(([name, text]) => `${name}: ${(text.length / 1024).toFixed(0)} kB, ~${tokens(text)} tokens`)
      .join("; "),
  );
}
