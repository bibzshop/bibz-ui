/**
 * What an agent is given stays true to the library: the skill's generated
 * files match the registry, the llms files list every item, every recipe
 * installs what it imports, and the MCP server answers over stdio.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
// Plain .mjs scripts: loaded by path so the typechecker does not need declarations for them.
const load = (path: string) => import(/* @vite-ignore */ join(root, path));
const { loadCatalog } = await load("packages/mcp/src/catalog.mjs");
const skill = await load("scripts/skill-gen.mjs");
const llms = await load("scripts/llms.mjs");

interface Item {
  name: string;
  shelf: string;
  registryDependencies: string[];
  files: { source: string }[];
}
const catalog: { items: Item[]; byName: Map<string, Item> } = loadCatalog(root);
const read = (path: string) => readFileSync(join(root, path), "utf8");
const lists = (text: string, name: string) => new RegExp(`(^|[\\s,])${name}([:,]|$)`, "m").test(text);

describe("the skill", () => {
  it("has generated files that match the registry (run `pnpm gen`)", () => {
    expect(read("skills/bibz-ui/components.md")).toBe(skill.renderComponents());
    expect(read("skills/bibz-ui/recipes.md")).toBe(skill.renderRecipes());
  });

  it("lists every registry item in components.md", () => {
    const text = read("skills/bibz-ui/components.md");
    expect(catalog.items.filter((i) => !lists(text, i.name)).map((i) => i.name)).toEqual([]);
  });

  it("names only items that exist in SKILL.md's install commands and tables", () => {
    const names = [...read("skills/bibz-ui/SKILL.md").matchAll(/@bibz\/([a-z0-9-]+)(?![a-z0-9-]*<)/g)].map(
      (m) => m[1]!,
    );
    expect(names.filter((n) => !catalog.byName.has(n) && !["style-", "font-", "preset-"].includes(n))).toEqual([]);
    const table = read("skills/bibz-ui/SKILL.md").split("## Find a component")[1]!.split("\n\n")[1]!;
    const cited = [...table.matchAll(/`([a-z][a-z0-9-]*)`/g)].map((m) => m[1]!);
    expect(cited.length).toBeGreaterThan(60);
    expect(cited.filter((n) => !catalog.byName.has(n))).toEqual([]);
  });

  it("gives recipes an Add list that covers what they import", () => {
    const owner = new Map(catalog.items.flatMap((i) => i.files.map((f) => [f.source.replace(/\.tsx?$/, ""), i.name])));
    for (const file of skill.recipeFiles() as string[]) {
      const recipe: { add: string[]; code: string } = skill.readRecipe(file);
      const installed = new Set<string>();
      // The theme (and with it the icon module) is part of every project's setup.
      const queue = ["theme", ...recipe.add];
      for (let name = queue.shift(); name; name = queue.shift()) {
        expect(catalog.byName.has(name), `${file}: unknown item ${name}`).toBe(true);
        if (installed.has(name)) continue;
        installed.add(name);
        queue.push(...catalog.byName.get(name)!.registryDependencies.map((d) => d.replace("@bibz/", "")));
      }
      for (const [, spec] of recipe.code.matchAll(/from "@\/(registry\/[^"]+)"/g)) {
        const item = owner.get(spec!) ?? owner.get(`${spec}/index`);
        expect(item && installed.has(item), `${file}: imports ${spec} (${item}), missing from Add`).toBe(true);
      }
    }
  });
});

describe("llms files", () => {
  it("list every item in llms.txt", () => {
    const text: string = llms.renderLlms();
    expect(catalog.items.filter((i) => !lists(text, i.name)).map((i) => i.name)).toEqual([]);
  });

  it("give every component a section in llms-full.txt, and no library-internal import path", () => {
    const text: string = llms.renderLlmsFull();
    const shelves = ["Primitives", "Patterns", "Templates", "Data", "AI", "Agents", "Motion", "Effects"];
    const missing = catalog.items.filter((i) => shelves.includes(i.shelf) && !text.includes(`\n## ${i.name}\n`));
    expect(missing.map((i) => i.name)).toEqual([]);
    expect(
      catalog.items.filter((i) => !lists(text, i.name) && !text.includes(`## ${i.name}\n`)).map((i) => i.name),
    ).toEqual([]);
    expect(text).not.toMatch(/from "@\/registry\//);
  });
});

interface Reply {
  result: { tools: { name: string }[]; content: { text: string }[]; isError?: boolean };
}

describe("the MCP server", () => {
  it("lists its tools and answers over stdio", async () => {
    const child = spawn(process.execPath, [join(root, "packages/mcp/src/server.mjs")], {
      stdio: ["pipe", "pipe", "inherit"],
    });
    const waiting = new Map<number, (message: Reply) => void>();
    let buffer = "";
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      for (let end = buffer.indexOf("\n"); end >= 0; end = buffer.indexOf("\n")) {
        const line = buffer.slice(0, end).trim();
        buffer = buffer.slice(end + 1);
        if (!line) continue;
        const message = JSON.parse(line);
        waiting.get(message.id)?.(message);
      }
    });
    let id = 0;
    const rpc = (method: string, params: object) =>
      new Promise<Reply>((resolve) => {
        waiting.set(++id, resolve);
        child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
      });
    const call = async (name: string, args: object = {}) => (await rpc("tools/call", { name, arguments: args })).result;
    try {
      await rpc("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "test", version: "0" },
      });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);
      const tools = (await rpc("tools/list", {})).result.tools.map((t) => t.name);
      expect(tools.sort()).toEqual([
        "browse_category",
        "get_component",
        "get_theme_engine",
        "get_theme_setup",
        "list_categories",
        "list_styles",
        "search_components",
      ]);

      const allCats = (await call("list_categories")).content[0]!.text;
      expect(allCats).toContain("## Primitives");
      expect(allCats).toContain("## Data");
      expect(allCats).toContain("- `tables`");
      expect(allCats).toContain("- `grids`");
      expect(allCats).toContain("## Templates");
      expect(allCats).toContain("- `ops`");
      const dataCats = (await call("list_categories", { shelf: "Data" })).content[0]!.text;
      expect(dataCats).toContain("## Data");
      expect(dataCats).not.toContain("## Primitives");

      const dataGrids = (await call("browse_category", { shelf: "Data", category: "grids" })).content[0]!.text;
      expect(dataGrids).toContain("- media-grid [Data/grids]");
      expect(dataGrids).toContain("- constellation-grid [Data/grids]");
      expect(dataGrids).not.toContain("- data-table ");
      const opsBlocks = (await call("browse_category", { shelf: "Templates", category: "ops" })).content[0]!.text;
      expect(opsBlocks).toContain("- env-editor [Templates/ops]");
      expect(opsBlocks).toContain("- api-keys [Templates/ops]");
      expect(opsBlocks).not.toContain("- auth-login ");
      const fxAwarePrimitives = (await call("browse_category", { shelf: "Primitives", effectAware: true })).content[0]!
        .text;
      expect(fxAwarePrimitives).toContain("[fx]");
      const badCat = (await call("browse_category", { shelf: "Data", category: "nonexistent" })).content[0]!.text;
      expect(badCat).toContain("Available categories in Data:");

      const found = (await call("search_components", { query: "animated text", limit: 5 })).content[0]!.text;
      expect(found).toContain("- text-reveal [Motion/text]");
      expect((await call("search_components", { query: "kanban" })).content[0]!.text).toMatch(
        /^- kanban \[Data\/boards\]/,
      );
      // What an agent asks for in its own words comes first or second, in an answer it can afford.
      const asked = {
        "a table with filters": "data-table",
        "date range picker": "date-picker",
        "settings page": "settings-page",
        "file upload": "file-upload",
        "toast notification": "sonner",
        "confirm delete": "confirm-dialog",
        "landing page": "landing-hero",
        "long list of thousands of rows": "virtual-list",
        "bulk actions bar": "action-bar",
        "agent is running a command": "run",
        "email inbox": "inbox",
        "billing invoices": "billing",
        dropdown: "dropdown-menu",
      };
      for (const [query, wanted] of Object.entries(asked)) {
        const answer = (await call("search_components", { query })).content[0]!.text;
        const names = [...answer.matchAll(/^- (\S+) \[/gm)].map((m) => m[1]);
        expect(names.slice(0, 2), query).toContain(wanted);
        expect(answer.length, query).toBeLessThan(2200);
      }
      const filteredSearch = (await call("search_components", { query: "secret", category: "ops" })).content[0]!.text;
      expect(filteredSearch).toContain("- env-editor [Templates/ops]");
      const frenchSearch = (await call("search_components", { query: "tableau" })).content[0]!.text;
      expect(frenchSearch).toContain("data-table [Data/tables]");
      const privacySearch = (await call("search_components", { query: "masquer" })).content[0]!.text;
      expect(privacySearch).toContain("dither-veil [Effects/privacy]");

      const kanban = (await call("get_component", { name: "@bibz/kanban" })).content[0]!.text;
      expect(kanban).toContain("npx shadcn@latest add @bibz/kanban");
      expect(kanban).toContain("Category: Data / boards");
      expect(kanban).toContain("Tags:");
      expect(kanban).toContain('from "@/components/ui/kanban"');
      expect(kanban).toContain("| Kanban.onCardMove |");
      expect(kanban.length).toBeLessThan(8000);
      const chart = (await call("get_component", { name: "chart" })).content[0]!.text;
      expect(chart).toContain("`@bibzshop/ui/chart`, with `pnpm add recharts@3`");
      expect((await call("get_component", { name: "button" })).content[0]!.text).not.toContain("pnpm add");
      expect((await call("get_component", { name: "nope" })).isError).toBe(true);
      // A former item name resolves to the item that absorbed it; internal libs stay out of search.
      expect((await call("get_component", { name: "gantt-view" })).content[0]!.text).toMatch(/^"gantt-view" is part/);
      expect((await call("search_components", { query: "anime" })).content[0]!.text).not.toMatch(/^- anime /m);

      const stylesOut = (await call("list_styles")).content[0]!.text;
      expect(stylesOut).toContain("### Brand styles");
      expect(stylesOut).toContain("### Design styles");
      expect(stylesOut).toContain("- notion (@bibz/style-notion)");
      expect((await call("get_theme_setup")).content[0]!.text).toContain("ThemeProvider");
      const engine = (await call("get_theme_engine")).content[0]!.text;
      expect(engine).toContain("## The component contract");
      expect(engine).toMatch(/- liquid: .*`variant` organic\|crystal\|mercury/);
      expect(engine).toContain("- aurora:");
      expect(engine).toContain("- cinema:");
    } finally {
      child.kill();
    }
  }, 30_000);
});
