#!/usr/bin/env node
/**
 * Uses the library as an application does (`pnpm consume:check`, after `pnpm build`):
 * packs @bibzshop/ui, then, in throwaway projects outside the workspace,
 *
 *   vite           a plain install, imports by family and by component, strict TypeScript
 *   next           App Router: components from a server page, `themeScript`, both bundlers
 *   registry       `shadcn add` from apps/site/public/r on Radix: following items (their
 *                  extra packages must come with them) and a `-src` copy
 *   registry-base  the same on Base UI
 *
 * Each one installs, type-checks, builds and renders in Chrome without a console error;
 * the Next one also checks that a stored theme is painted before React and that nothing
 * mismatches. Needs the network (npm) and Chrome.
 *
 *   node scripts/consume-check.mjs [vite next registry registry-base] [--keep]
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const keep = args.includes("--keep");
const wanted = args.filter((a) => !a.startsWith("--"));
const { dependencies: deps, devDependencies: dev } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const site = JSON.parse(readFileSync(join(root, "apps/site/package.json"), "utf8")).devDependencies;
const NEXT = "16.5.3";

if (!existsSync(join(root, "packages/ui/dist/core/index.js"))) {
  console.error("consume-check: no build. Run `pnpm build` first.");
  process.exit(1);
}
const work = mkdtempSync(join(tmpdir(), "bibz-consume-"));
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CI: "1" };
/** Runs a command quietly; its output is shown when it fails. */
function run(cwd, command, ...rest) {
  try {
    return execFileSync(command, rest, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    throw new Error(`${command} ${rest.join(" ")}\n${`${error.stdout}${error.stderr}`.trim().slice(-4000)}`);
  }
}
run(join(root, "packages/ui"), "npm", "pack", "--silent", "--pack-destination", work);
const tarball = join(
  work,
  readdirSync(work).find((f) => f.endsWith(".tgz")),
);

const COMPILER = {
  target: "ES2023",
  lib: ["ES2023", "DOM", "DOM.Iterable"],
  module: "ESNext",
  moduleResolution: "bundler",
  jsx: "react-jsx",
  strict: true,
  exactOptionalPropertyTypes: true,
  verbatimModuleSyntax: true,
  isolatedModules: true,
  skipLibCheck: true,
  noEmit: true,
};

/** Writes a project; `@bibzshop/ui` is the packed one, whoever asks for it. */
function project(name, { dependencies = {}, devDependencies = {}, files }) {
  const dir = join(work, name);
  const all = {
    "package.json": JSON.stringify({
      name,
      private: true,
      type: "module",
      dependencies: { react: deps.react, "react-dom": deps["react-dom"], ...dependencies },
      devDependencies: {
        "@types/react": dev["@types/react"],
        "@types/react-dom": dev["@types/react-dom"],
        tailwindcss: dev.tailwindcss,
        typescript: dev.typescript,
        ...devDependencies,
      },
    }),
    "pnpm-workspace.yaml": `packages: []\noverrides:\n  "@bibzshop/ui": "file:${tarball}"\n`,
    ...files,
  };
  for (const [path, content] of Object.entries(all)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

const UI = { "@bibzshop/ui": `file:${tarball}` };
const viteProject = (name, { dependencies, page, css, files }) =>
  project(name, {
    dependencies,
    devDependencies: {
      "@tailwindcss/vite": site["@tailwindcss/vite"],
      "@vitejs/plugin-react": site["@vitejs/plugin-react"],
      vite: dev.vite,
    },
    files: {
      "index.html":
        '<!doctype html><html lang="en"><head><title>app</title><link rel="icon" href="data:," /></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
      "vite.config.ts": `import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});
`,
      "tsconfig.json": JSON.stringify({
        compilerOptions: { ...COMPILER, types: ["vite/client"], paths: { "@/*": ["./src/*"] } },
        include: ["src"],
      }),
      "src/main.css": css,
      "src/main.tsx": `import "./main.css";
import { createRoot } from "react-dom/client";
import { Page } from "./page";
createRoot(document.getElementById("root")!).render(<Page />);
`,
      "src/page.tsx": page,
      ...files,
    },
  });

let browser;
/** Serves a built app, opens it, runs `test`; any console error or warning fails. */
async function visit(dir, bin, serve, test) {
  const port = 4300 + Math.floor(Math.random() * 600);
  const server = spawn(process.execPath, [join(dir, "node_modules", bin), ...serve(port)], {
    cwd: dir,
    env,
    stdio: "ignore",
  });
  browser ??= await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  const url = `http://localhost:${port}/`;
  try {
    for (let i = 0; ; i++) {
      if (
        await fetch(url).then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      if (i > 60) throw new Error("the built app does not answer");
      await new Promise((r) => setTimeout(r, 250));
    }
    await page.goto(url, { waitUntil: "networkidle" });
    await test(page, url);
    if (problems.length) throw new Error(`console: ${problems.join("\n").slice(0, 3000)}`);
  } finally {
    await context.close();
    server.kill();
  }
}
const vite = (dir, test) =>
  visit(dir, "vite/bin/vite.js", (port) => ["preview", "--port", String(port), "--strictPort"], test);
const expect = (ok, what) => {
  if (!ok) throw new Error(what);
};
const openDialog = async (page) => {
  await page.getByRole("button", { name: "Open" }).click();
  expect((await page.getByRole("dialog").innerText()).includes("From the package"), "the dialog did not open");
};
const buildVite = (dir) => {
  run(dir, "pnpm", "exec", "tsc", "--noEmit");
  run(dir, "pnpm", "exec", "vite", "build");
};

const DIALOG = `<Dialog>
        <DialogTrigger asChild><Button>Open</Button></DialogTrigger>
        <DialogContent><DialogTitle>Hello</DialogTitle><DialogDescription>From the package</DialogDescription></DialogContent>
      </Dialog>`;

/** The registry build, served as ui.bibz-lab.fr serves it, and a project that adds from it. */
async function fromRegistry(name, folder, items, page) {
  const built = join(root, "apps/site/public/r", folder);
  expect(existsSync(join(built, "button.json")), "no registry build: run `pnpm registry:build` first");
  const dir = viteProject(name, {
    css: '@import "tailwindcss";\n@import "./styles/bibz/bibz.css";\n',
    page,
    files: {
      "components.json": "",
      "src/lib/.keep": "",
    },
  });
  const server = createServer((req, res) => {
    const file = join(built, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(built) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": "application/json" }).end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  writeFileSync(
    join(dir, "components.json"),
    JSON.stringify({
      $schema: "https://ui.shadcn.com/schema.json",
      style: "new-york",
      rsc: false,
      tsx: true,
      tailwind: { config: "", css: "src/main.css", baseColor: "neutral", cssVariables: true, prefix: "" },
      aliases: {
        components: "@/components",
        utils: "@/lib/utils",
        ui: "@/components/ui",
        lib: "@/lib",
        hooks: "@/hooks",
      },
      registries: { "@bibz": `http://127.0.0.1:${server.address().port}/{name}.json` },
    }),
  );
  try {
    run(dir, "pnpm", "install", "--no-frozen-lockfile");
    // Not `run`: the server above answers from this very process.
    await new Promise((resolve, reject) => {
      const cli = spawn(
        process.execPath,
        [join(root, "node_modules/shadcn/dist/index.js"), "add", ...items.map((i) => `@bibz/${i}`), "-y", "-o"],
        { cwd: dir, env },
      );
      let output = "";
      cli.stdout.on("data", (d) => (output += d));
      cli.stderr.on("data", (d) => (output += d));
      cli.on("close", (code) => (code ? reject(new Error(`shadcn add\n${output.slice(-3000)}`)) : resolve()));
    });
  } finally {
    server.close();
  }
  return dir;
}

const CHECKS = {
  async vite() {
    const dir = viteProject("vite", {
      dependencies: UI,
      css: '@import "tailwindcss";\n@import "@bibzshop/ui/styles.css";\n',
      page: `import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@bibzshop/ui/base";
import { ThemeProvider } from "@bibzshop/ui/core";
import { DataTable, defineGrid } from "@bibzshop/ui/data-table";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@bibzshop/ui/dialog";
import { Search } from "@bibzshop/ui/icons";
import { Reveal } from "@bibzshop/ui/motion";
import { PromptInput } from "@bibzshop/ui/prompt-input";
const profile = defineGrid<{ id: string; name: string }>({ id: "rows", columns: { name: { type: "text", label: "Name", sort: true } }, pageSize: 5 });
export const Page = () => (
  <ThemeProvider>
    <Card><CardHeader><CardTitle>Card</CardTitle></CardHeader><CardContent>
      <Search /><Badge>new</Badge><Input aria-label="Name" /><Switch aria-label="On" />
      ${DIALOG}
      <Tabs defaultValue="a"><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList><TabsContent value="a">First</TabsContent></Tabs>
      <Reveal>Revealed</Reveal>
      <DataTable locale="en-US" profile={profile} data={[{ id: "1", name: "billing-api" }]} />
      <span hidden>{typeof PromptInput}</span>
    </CardContent></Card>
  </ThemeProvider>
);
`,
    });
    run(dir, "pnpm", "install", "--no-frozen-lockfile");
    const { peerDependenciesMeta } = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8"));
    const installed = readdirSync(join(dir, "node_modules/.pnpm")).map((d) =>
      d.replace("+", "/").replace(/(?<=.)@.*/, ""),
    );
    const heavy = installed.filter((n) => peerDependenciesMeta[n]);
    expect(!heavy.length, `a plain install brings ${heavy.join(", ")}`);
    buildVite(dir);
    await vite(dir, async (page) => {
      expect(
        (await page.getByRole("button", { name: "Open" }).evaluate((e) => getComputedStyle(e).height)) === "36px",
        "no styles",
      );
      expect(await page.getByText("billing-api").isVisible(), "the table has no row");
      await openDialog(page);
    });
  },

  async next() {
    const dir = project("next", {
      dependencies: { ...UI, next: NEXT },
      devDependencies: { "@tailwindcss/postcss": dev.tailwindcss, "@types/node": dev["@types/node"] },
      files: {
        "postcss.config.mjs": 'export default { plugins: { "@tailwindcss/postcss": {} } };\n',
        "tsconfig.json": JSON.stringify({
          compilerOptions: {
            ...COMPILER,
            allowJs: true,
            incremental: true,
            resolveJsonModule: true,
            esModuleInterop: true,
            plugins: [{ name: "next" }],
          },
          include: ["next-env.d.ts", "app", ".next/types/**/*.ts"],
          exclude: ["node_modules"],
        }),
        "app/icon.svg":
          '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8"><rect width="8" height="8" /></svg>',
        "app/globals.css":
          '@import "tailwindcss";\n@import "@bibzshop/ui/theme.css";\n@import "@bibzshop/ui/skins/notion.css";\n@import "@bibzshop/ui/base.css";\n',
        "app/layout.tsx": `import "./globals.css";
import { ThemeProvider, themeScript } from "@bibzshop/ui/theme";
import type { ReactNode } from "react";
const defaultTheme = { skin: "notion", mode: "dark" } as const;
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript({ defaultTheme }) }} /></head>
      <body><ThemeProvider defaultTheme={defaultTheme}>{children}</ThemeProvider></body>
    </html>
  );
}
`,
        "app/mode.tsx": `"use client";
import { useTheme } from "@bibzshop/ui/theme";
export function Mode() {
  const { theme, setTheme } = useTheme();
  return <button type="button" onClick={() => setTheme({ ...theme, mode: "light", palette: "ocean" })}>Mode: {theme.mode}</button>;
}
`,
        // A server page: families, component paths and a plain function (`cn`).
        "app/page.tsx": `import { Badge, Card, CardContent, Pagination, PaginationContent, PaginationItem, PaginationLink } from "@bibzshop/ui/base";
import { Button } from "@bibzshop/ui/button";
import { cn } from "@bibzshop/ui/core";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@bibzshop/ui/dialog";
import { Search } from "@bibzshop/ui/icons";
import { Reveal } from "@bibzshop/ui/reveal";
import { Mode } from "./mode";
export default function Page() {
  return (
    <main className={cn("p-4", "p-8")}>
      <Card><CardContent><Search /><Badge>new</Badge><Mode /><Reveal>Revealed</Reveal>
      ${DIALOG}
      <Pagination><PaginationContent><PaginationItem><PaginationLink href="#">1</PaginationLink></PaginationItem></PaginationContent></Pagination>
      </CardContent></Card>
    </main>
  );
}
`,
      },
    });
    run(dir, "pnpm", "install", "--no-frozen-lockfile");
    for (const bundler of ["--webpack", "--turbopack"]) {
      rmSync(join(dir, ".next"), { recursive: true, force: true });
      run(dir, "pnpm", "exec", "next", "build", bundler);
      await visit(
        dir,
        "next/dist/bin/next",
        (port) => ["start", "-p", String(port)],
        async (page, url) => {
          const html = () =>
            page.evaluate(() => ({
              dark: document.documentElement.classList.contains("dark"),
              palette: document.documentElement.dataset.palette,
            }));
          expect((await html()).dark, "the default theme is not applied");
          await openDialog(page);
          await page.keyboard.press("Escape");
          await page.getByRole("button", { name: "Mode: dark" }).click();
          await page.getByRole("button", { name: "Mode: light" }).waitFor();
          // Without the app's scripts, only the inline one runs: the first paint.
          const block = (route) => route.abort();
          const quiet = await page.context().newPage();
          await quiet.route("**/_next/static/**/*.js", block);
          await quiet.goto(url);
          const first = await quiet.evaluate(() => ({
            dark: document.documentElement.classList.contains("dark"),
            palette: document.documentElement.dataset.palette,
          }));
          await quiet.close();
          expect(
            !first.dark && first.palette === "ocean",
            `the stored theme is not painted before React: ${JSON.stringify(first)}`,
          );
          await page.reload({ waitUntil: "networkidle" });
          await page.getByRole("button", { name: "Mode: light" }).waitFor();
        },
      );
    }
  },

  async registry() {
    const page = `import { Button } from "@/components/ui/button";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { DataTable } from "@/components/ui/data-table/data-table";
import { defineGrid } from "@/components/ui/data-table/types";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ThemeProvider } from "@/lib/theme";
import { Bar, BarChart } from "recharts";
const config = { v: { label: "Visits", color: "var(--chart-1)" } } satisfies ChartConfig;
const profile = defineGrid<{ id: string; name: string }>({ id: "rows", columns: { name: { type: "text", label: "Name" } }, pageSize: 5 });
export const Page = () => (
  <ThemeProvider>
    <AspectRatio ratio={8}>copied</AspectRatio>
    ${DIALOG}
    <ChartContainer config={config} className="h-40 w-80"><BarChart data={[{ v: 3 }, { v: 5 }]}><Bar dataKey="v" /></BarChart></ChartContainer>
    <DataTable locale="en-US" profile={profile} data={[{ id: "1", name: "billing-api" }]} />
  </ThemeProvider>
);
`;
    const dir = await fromRegistry(
      "registry",
      "",
      ["theme", "button", "dialog", "data-table", "chart", "aspect-ratio-src"],
      page,
    );
    expect(
      readFileSync(join(dir, "src/components/ui/button.tsx"), "utf8").includes('from "@bibzshop/ui/'),
      "@bibz/button is not a re-export",
    );
    expect(
      !readFileSync(join(dir, "src/components/ui/aspect-ratio.tsx"), "utf8").includes("@bibzshop/ui/base"),
      "@bibz/aspect-ratio-src is not a copy",
    );
    buildVite(dir);
    await vite(dir, async (page) => {
      expect(await page.getByText("billing-api").isVisible(), "the table has no row");
      await page.locator(".recharts-bar-rectangle").first().waitFor();
      await openDialog(page);
    });
  },

  async "registry-base"() {
    const page = `import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Reveal } from "@/components/ui/reveal";
import { ThemeProvider } from "@/lib/theme";
export const Page = () => (
  <ThemeProvider>
    ${DIALOG}
    <Tabs defaultValue="a"><TabsList><TabsTrigger value="a">A</TabsTrigger></TabsList><TabsContent value="a">First</TabsContent></Tabs>
    <Reveal>Revealed</Reveal>
  </ThemeProvider>
);
`;
    const dir = await fromRegistry(
      "registry-base",
      "base-ui",
      ["theme", "button", "dialog", "reveal", "tabs-src"],
      page,
    );
    expect(
      readFileSync(join(dir, "src/components/ui/dialog.tsx"), "utf8").includes('"@bibzshop/ui/base-ui/base/ui/dialog"'),
      "@bibz/dialog does not follow the Base UI tree",
    );
    buildVite(dir);
    await vite(dir, openDialog);
  },
};

const failed = [];
for (const [name, check] of Object.entries(CHECKS)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const start = Date.now();
  try {
    await check();
    console.log(`✓ ${name} (${((Date.now() - start) / 1000).toFixed(0)} s)`);
  } catch (error) {
    failed.push(name);
    console.error(`✗ ${name}: ${error.message}`);
  }
}
await browser?.close();
if (keep) console.log(`kept in ${work}`);
else rmSync(work, { recursive: true, force: true });
if (failed.length) process.exit(1);
