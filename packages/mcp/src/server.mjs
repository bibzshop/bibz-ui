#!/usr/bin/env node
/**
 * Bibz UI MCP server — read-only, over stdio. It reads the library from the
 * checkout it lives in (or `BIBZ_UI_ROOT`), so it is never out of date and
 * needs no build and no network.
 *
 *   search_components  ranked, one line per hit
 *   get_component      description, install command, files, props, usage
 *   list_styles        styles, palettes, presets
 *   get_theme_setup    the setup steps, the rules, the four axes
 *
 * `.mcp.json`: { "mcpServers": { "bibz": { "command": "node", "args": ["<bibz-ui>/packages/mcp/src/server.mjs"] } } }
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { describeItem, loadCatalog, loadTheme, RULES, SETUP } from "./catalog.mjs";

const root = process.env.BIBZ_UI_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), "../../..");
const catalog = loadCatalog(root);
const text = (value) => ({ content: [{ type: "text", text: value }] });

const STOP = new Set(["a", "an", "and", "the", "of", "for", "with", "to", "in", "on", "or", "ui", "component"]);
/** Words people say for things the library names otherwise. */
const ALIASES = {
  animated: "motion",
  animation: "motion",
  animate: "motion",
  background: "effects",
  texture: "effects",
  modal: "dialog",
  toast: "sonner",
  notification: "sonner",
  datepicker: "calendar",
  date: "calendar",
  combobox: "command",
  dnd: "drag",
  grid: "table",
};
const stem = (word) => word.replace(/(ing|ed|es|s)$/, "");
const wordsOf = (value) =>
  value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w));
const same = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a)));

/** Ranked by how many query words hit, then where: the name, the shelf or group, the description. */
function search(query, shelf) {
  const terms = wordsOf(query).map((t) => [stem(t), ALIASES[t] && stem(ALIASES[t])].filter(Boolean));
  const hits = [];
  for (const item of catalog.items) {
    if (shelf ? item.shelf !== shelf : item.internal) continue;
    const name = wordsOf(item.name).map(stem);
    const place = wordsOf(`${item.shelf} ${item.group ?? ""}`).map(stem);
    const body = wordsOf(`${item.title} ${item.description}`).map(stem);
    let matched = 0;
    let score = item.name === query.trim().toLowerCase() ? 100 : 0;
    for (const forms of terms) {
      const hit = (words) => words.some((w) => forms.some((f) => same(w, f)));
      const points = hit(name) ? 10 : hit(place) ? 4 : hit(body) ? 2 : 0;
      if (points) matched += 1;
      score += points;
    }
    if (matched) hits.push({ item, score: matched * 100 + score - name.length });
  }
  return hits.sort((a, b) => b.score - a.score);
}

const server = new McpServer({ name: "bibz-ui", version: "0.1.0" });

server.registerTool(
  "search_components",
  {
    description:
      'Find Bibz UI components by need: a few words ("kanban", "animated text", "date picker"). Returns one line per hit: name, shelf, description. Then call get_component.',
    inputSchema: {
      query: z.string().describe("One to three words."),
      shelf: z.enum(catalog.shelves).optional().describe("Restrict to one shelf."),
      limit: z.number().int().min(1).max(40).optional().describe("Default 10."),
    },
  },
  async ({ query, shelf, limit = 10 }) => {
    const hits = search(query, shelf);
    if (!hits.length) return text(`Nothing matches "${query}". Shelves: ${catalog.shelves.join(", ")}. Try one word.`);
    const lines = hits
      .slice(0, limit)
      .map(({ item }) => `- ${item.name} [${item.shelf}${item.group ? `/${item.group}` : ""}]: ${item.description}`);
    const more = hits.length > limit ? `\n(${hits.length - limit} more: raise limit or narrow the query)` : "";
    return text(`${lines.join("\n")}${more}\n\nInstall: npx shadcn@latest add @bibz/<name> -y -o`);
  },
);

server.registerTool(
  "get_component",
  {
    description:
      "One Bibz UI item: description, install command, where its files land, what it brings, its header documentation, props table and a usage snippet (imports as in a project).",
    inputSchema: { name: z.string().describe('The item name, e.g. "kanban" (with or without "@bibz/").') },
  },
  async ({ name }) => {
    const wanted = name.replace(/^@bibz\//, "").trim();
    const item = catalog.resolve(wanted);
    if (item)
      return text(
        `${item.name === wanted ? "" : `"${wanted}" is part of ${item.name} now.\n\n`}${describeItem(catalog, item)}`,
      );
    const near = search(name)
      .slice(0, 5)
      .map((h) => h.item.name);
    return { ...text(`No item named "${name}".${near.length ? ` Close: ${near.join(", ")}.` : ""}`), isError: true };
  },
);

server.registerTool(
  "list_styles",
  {
    description:
      "The design styles (with what each proposes for palette, icons and fonts), the palettes and the ready-made presets.",
  },
  async () => {
    const { styles, palettes, presets } = await loadTheme(root);
    const style = (s) => {
      const d = s.defaults;
      const wears = [
        d.palette && `palette ${d.palette}`,
        d.icons && `${d.icons.set} icons`,
        d.fonts && `fonts ${d.fonts.body}/${d.fonts.display}/${d.fonts.code}`,
      ];
      return `- ${s.id} (@bibz/style-${s.id}): ${s.description}${wears.some(Boolean) ? ` Proposes: ${wears.filter(Boolean).join(", ")}.` : ""}`;
    };
    return text(
      [
        "## Styles — `withStyle(theme, id)`",
        ...styles.map(style),
        "",
        "## Palettes — `theme.palette`",
        ...palettes.map((p) => `- ${p.id}: ${p.description}`),
        "",
        "## Presets — `@bibz/preset-<id>`",
        ...presets.map((p) => `- ${p.id}: ${p.skin} style, ${p.palette} palette, ${p.icons.set} icons, ${p.mode} mode`),
      ].join("\n"),
    );
  },
);

server.registerTool(
  "get_theme_setup",
  {
    description:
      "How to set a project up with Bibz UI (registry, theme, stylesheet, provider), the three rules, and the four theme axes.",
  },
  async () =>
    text(
      [
        "## Setup",
        SETUP,
        "",
        "## Rules",
        RULES,
        "",
        "## Theme axes (`Theme` in @/lib/theme; `useTheme()` → { theme, setTheme })",
        "- style: `skin` — see list_styles; each needs `@bibz/style-<id>` and its CSS import (`./styles/bibz/skins/<id>.css`).",
        '- colours: `palette` (+ `hue`, `chroma` when "custom"), `mode` light | dark | system.',
        "- icons: `icons.set` lucide | tabler | phosphor | hugeicons | remix, `icons.stroke` light | regular | bold. Non-Lucide sets: `@bibz/icons-all`, then `<ThemeProvider iconSets={allIconSets}>`.",
        '- fonts: `fonts.body|display|code` — "style" or a font id (`@bibz/font-<id>`, import its package once).',
      ].join("\n"),
    ),
);

await server.connect(new StdioServerTransport());
