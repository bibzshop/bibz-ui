import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  ArrowLeft,
  ArrowRight,
  Maximize,
  Monitor,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Tablet,
} from "@/registry/core/lib/icons";
import {
  applyTheme,
  EFFECT_STYLES,
  resolveThemeEffect,
  type Theme,
  type ThemeEffect,
  useTheme,
  withStyle,
} from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import {
  COMPONENTS,
  type DemoModule,
  type Entry,
  entry,
  installCommand,
  loadDemo,
  loadDemoSource,
  loadParts,
  loadSource,
  PACKAGE_MANAGERS,
  shelfOf,
  usedBy,
} from "../catalog";
import { CodeBlock, CopyButton } from "../code-block";
import { DemoBoundary, Preview, useAsync } from "../demo";
import { Anatomy } from "../exploded/anatomy";
import { PANEL, Page, Panel } from "../page";
import { packageManager } from "../stores";
import { usageOf } from "../usage";
import { NotFound } from "./not-found";

const TABS = ["preview", "anatomy", "parts", "variants", "props", "code", "dependencies"] as const;
type Tab = (typeof TABS)[number];

const WIDTHS = { full: undefined, tablet: 768, phone: 375 } as const;
type Width = keyof typeof WIDTHS;

const PREVIEW_EFFECT_OPTIONS = EFFECT_STYLES.filter((e) => e.id !== "auto");

/** Subtle token-only tonal wash behind the stage so glass refraction & grainient read immediately. */
const STAGE_TONAL_BACKDROP = {
  backgroundImage: [
    "radial-gradient(60% 55% at 18% 20%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 72%)",
    "radial-gradient(55% 55% at 84% 26%, color-mix(in oklab, var(--chart-2) 20%, transparent), transparent 70%)",
    "radial-gradient(50% 50% at 50% 88%, color-mix(in oklab, var(--chart-3) 18%, transparent), transparent 72%)",
  ].join(", "),
} as const;

function Install({ name }: { name: string }) {
  const pm = packageManager.use();
  const cmd = installCommand(name, pm);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className={LABEL}>Install</h2>
        <SegmentedControl
          label="Package manager"
          size="sm"
          value={pm}
          onValueChange={packageManager.set}
          options={PACKAGE_MANAGERS.map((p) => ({ value: p, label: p }))}
        />
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-surface-sunken py-2 pr-2 pl-4 font-mono text-sm">
        <span aria-hidden className="text-muted-foreground select-none">
          $
        </span>
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">{cmd}</code>
        <CopyButton text={cmd} />
      </div>
    </div>
  );
}

const LABEL = "font-mono text-[13px] text-muted-foreground";
const TAB_BODY = "p-4 sm:p-6";

/** The install line in one click, beside the title: the long form waits below the stage. */
function QuickInstall({ name }: { name: string }) {
  const pm = packageManager.use();
  return (
    <div className="flex max-w-full items-center gap-1 rounded-md border border-line bg-surface-sunken py-0.5 pr-0.5 pl-2.5 font-mono text-xs">
      <span className="truncate">@bibz/{name}</span>
      <CopyButton text={installCommand(name, pm)} />
    </div>
  );
}

/**
 * Install, import and usage, one column so the three blocks share a width;
 * every block is `min-w-0` and scrolls its own long lines.
 */
function Getting({ item, demoCode }: { item: Entry; demoCode: string | undefined }) {
  const usage = useMemo(() => (demoCode ? usageOf(item, demoCode) : null), [item, demoCode]);
  const [from, setFrom] = useState<"copy" | "package">("copy");
  return (
    <div className="grid min-w-0 grid-cols-1 content-start gap-6">
      <Install name={item.name} />
      {usage && (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className={LABEL}>Import</h2>
            <SegmentedControl
              label="Import from"
              size="sm"
              value={from}
              onValueChange={setFrom}
              options={[
                { value: "copy", label: "your copy" },
                { value: "package", label: "@bibzshop/ui" },
              ]}
            />
          </div>
          <CodeBlock
            dense
            className="mt-2"
            code={from === "copy" ? usage.imports : usage.packageImports}
            file="usage.tsx"
          />
        </div>
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className={LABEL}>Usage</h2>
          <span className="text-sm text-muted-foreground">
            {usage ? "The shortest working example, taken from the demo." : "The demo is the shortest example."}
          </span>
        </div>
        {usage ? (
          <CodeBlock dense className="mt-2" code={usage.snippet} file="usage.tsx" />
        ) : demoCode !== undefined ? (
          <CodeBlock dense className="mt-2" code={demoCode} file="demo.tsx" />
        ) : item.hasDemo ? (
          <div className="mt-2 h-40 animate-pulse rounded-lg bg-muted" />
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No demo yet: see the Code tab for the source.</p>
        )}
      </div>
    </div>
  );
}

/** What the item stands on and what stands on it, beside the install column. */
function Relations({ item }: { item: Entry }) {
  const deps = item.registryDependencies ?? [];
  const npm = item.dependencies ?? [];
  const dependents = usedBy(item.name);
  return (
    <aside className="grid min-w-0 content-start gap-6 text-sm">
      <div>
        <h2 className={LABEL}>Registry item</h2>
        <p className="mt-2 font-mono text-sm">@bibz/{item.name}</p>
      </div>
      {deps.length > 0 && (
        <div>
          <h2 className={LABEL}>Built on</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {deps.map((d) => (
              <li key={d}>
                <DepLink dep={d} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {npm.length > 0 && (
        <div>
          <h2 className={LABEL}>npm</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {npm.map((d) => (
              <li key={d} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs">
                {d}
              </li>
            ))}
          </ul>
        </div>
      )}
      {dependents.length > 0 && (
        <div>
          <h2 className={LABEL}>Used by</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {dependents.slice(0, 8).map((d) => (
              <li key={d.name}>
                <DepLink dep={`@bibz/${d.name}`} />
              </li>
            ))}
            {dependents.length > 8 && (
              <li>
                <Link to="?tab=dependencies" className="text-muted-foreground underline underline-offset-4">
                  and {dependents.length - 8} more
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </aside>
  );
}

/** The live demo with its own style, mode, effect and width, none of which touch the rest of the site. */
function PreviewStage({ demo, item }: { demo: DemoModule | undefined; item: Entry }) {
  const { theme } = useTheme();
  const scope = useRef<HTMLDivElement>(null);
  const [skin, setSkin] = useState<SkinId | "site">("site");
  const [mode, setMode] = useState<"site" | "light" | "dark">("site");
  const [effect, setEffect] = useState<ThemeEffect | "site">("site");
  const [width, setWidth] = useState<Width>("full");
  const [run, setRun] = useState(0);
  const siteDark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));

  const styled = useMemo(() => (skin === "site" ? theme : withStyle(theme, skin)), [theme, skin]);
  const scopedTheme = useMemo<Theme>(
    () => ({
      ...styled,
      ...(mode === "site" ? {} : { mode }),
      ...(effect === "site" ? {} : { effect }),
    }),
    [styled, mode, effect],
  );
  const resolvedEffect = resolveThemeEffect(scopedTheme);
  const hasTonalBackdrop = resolvedEffect === "glass" || resolvedEffect === "grainient";

  useLayoutEffect(() => {
    if (!scope.current) return;
    applyTheme(scope.current, scopedTheme);
  }, [scopedTheme]);

  const reset = () => {
    setSkin("site");
    setMode("site");
    setEffect("site");
    setWidth("full");
    setRun((n) => n + 1);
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Select value={skin} onValueChange={(v) => setSkin(v as SkinId | "site")}>
          <SelectTrigger size="sm" aria-label="Preview style" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="site">Site style</SelectItem>
            {SKINS.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <SegmentedControl
          label="Preview mode"
          size="md"
          iconOnly
          value={mode}
          onValueChange={setMode}
          options={[
            { value: "site", label: "Same mode as the site", icon: <Monitor /> },
            {
              value: "light",
              label: "Light",
              icon: <Sun />,
              // The stylesheet scopes dark inside light, not the reverse.
              unavailable: siteDark ? "Switch the site to light to preview light" : undefined,
            },
            { value: "dark", label: "Dark", icon: <Moon /> },
          ]}
        />
        <SegmentedControl
          label="Preview width"
          size="md"
          iconOnly
          value={width}
          onValueChange={setWidth}
          options={[
            { value: "full", label: "Full width", icon: <Maximize /> },
            { value: "tablet", label: "Tablet, 768 px", icon: <Tablet /> },
            { value: "phone", label: "Phone, 375 px", icon: <Smartphone /> },
          ]}
        />
        <Select value={effect} onValueChange={(v) => setEffect(v as ThemeEffect | "site")}>
          <SelectTrigger size="sm" aria-label="Preview effect" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="site">Site effect</SelectItem>
            {PREVIEW_EFFECT_OPTIONS.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>
                {opt.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" onClick={reset} className="ml-auto">
          <RotateCcw /> Reset
        </Button>
      </div>
      <div
        ref={scope}
        className="mx-auto bg-background text-foreground transition-[max-width] duration-slow ease-standard"
        style={{ maxWidth: WIDTHS[width] ?? "100%" }}
      >
        {demo ? (
          hasTonalBackdrop ? (
            <div
              className={cn(
                "relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-page",
                demo.layout === "fullscreen" && "p-3 sm:p-4",
              )}
            >
              <div aria-hidden className="pointer-events-none absolute inset-0" style={STAGE_TONAL_BACKDROP} />
              <Preview
                key={run}
                Demo={demo.default}
                layout={demo.layout}
                stage
                className={
                  demo.layout === "fullscreen" ? "relative z-10 border-line" : "relative z-10 border-0 bg-transparent"
                }
              />
            </div>
          ) : (
            <Preview key={run} Demo={demo.default} layout={demo.layout} stage />
          )
        ) : item.hasDemo ? (
          <div className="h-[clamp(20rem,52svh,36rem)] animate-pulse rounded-(--card-radius) bg-muted" />
        ) : (
          <p className="rounded-(--card-radius) border border-line p-8 text-sm text-muted-foreground">
            No demo yet for this item.
          </p>
        )}
      </div>
    </div>
  );
}

function Files({ item, demoCode }: { item: Entry; demoCode: string | undefined }) {
  const files = item.files ?? [];
  const tabs = [...files.map((f) => f.path), ...(demoCode !== undefined ? ["demo.tsx"] : [])];
  const [active, setActive] = useState(0);
  const file = files[active];
  const source = useAsync(() => (file ? loadSource(item, file) : undefined), [item.name, active]);
  const code = file ? source : demoCode;
  if (tabs.length === 0) return <p className="text-sm text-muted-foreground">This item has no file.</p>;
  return (
    <div>
      <p className="text-sm text-muted-foreground">
        What the install command copies into your project{demoCode !== undefined && ", then the demo shown in Preview"}.
      </p>
      <ToggleGroup
        type="single"
        size="sm"
        spacing={1}
        value={String(active)}
        onValueChange={(v) => v && setActive(Number(v))}
        aria-label="File"
        className="mt-3 mb-2 flex-wrap"
      >
        {tabs.map((path, i) => (
          <ToggleGroupItem key={path} value={String(i)} className="font-mono text-xs">
            {path.split("/").at(-1)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {code !== undefined ? (
        <CodeBlock code={code} file={file?.path ?? "demo.tsx"} />
      ) : (
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
      )}
    </div>
  );
}

/** What the item is made of: each file, where it lands, and the names it exports. */
function Parts({ item }: { item: Entry }) {
  const loaded = useAsync(() => loadParts(item), [item.name]);
  const parts = loaded ?? item.parts.map((p) => ({ ...p, exports: [], summary: p.description }));
  if (parts.length === 0) return <p className="text-sm text-muted-foreground">This item has no file.</p>;
  return (
    <div>
      <p className="text-sm text-muted-foreground">
        One install brings {parts.length === 1 ? "this file" : `these ${parts.length} files`}. Everything below is
        imported from the item itself.
      </p>
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {parts.map((part) => {
          const values = part.exports.filter((x) => x.kind !== "type");
          const types = part.exports.length - values.length;
          return (
            <li key={part.path} className="min-w-0 rounded-lg border border-line p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="font-mono text-sm font-medium">{part.name}</h3>
                <span className="font-mono text-xs text-muted-foreground">{part.kind}</span>
              </div>
              {part.summary && <p className="mt-1 text-sm text-pretty text-muted-foreground">{part.summary}</p>}
              {part.importPath && (
                <code className="mt-2 block truncate font-mono text-xs text-muted-foreground">{part.importPath}</code>
              )}
              {values.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {values.map((x) => (
                    <li
                      key={x.name}
                      className={cn(
                        "rounded-md border border-line px-2 py-0.5 font-mono text-xs",
                        x.kind === "component" ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {x.kind === "component" ? `<${x.name}>` : x.name}
                    </li>
                  ))}
                </ul>
              )}
              {types > 0 && (
                <p className="mt-2 font-mono text-xs text-muted-foreground">
                  + {types} type{types > 1 ? "s" : ""}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DepLink({ dep }: { dep: string }) {
  const local = dep.replace(/^@bibz\//, "");
  return (
    <Link
      to={`/components/${local}`}
      className="rounded-md border border-line px-2 py-0.5 font-mono text-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
    >
      {dep}
    </Link>
  );
}

function DepGroup({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">{children}</ul>
    </div>
  );
}

function Neighbour({ item, side }: { item: Entry | undefined; side: "previous" | "next" }) {
  if (!item) return <div className="hidden sm:block" />;
  return (
    <Link
      to={`/components/${item.name}`}
      className={cn(
        PANEL,
        "group flex items-center gap-4 p-6 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        side === "next" && "justify-end text-right",
      )}
    >
      {side === "previous" && <ArrowLeft className="size-5 text-muted-foreground group-hover:text-foreground" />}
      <span>
        <span className="block font-mono text-xs text-muted-foreground">
          {side === "previous" ? "Previous" : "Next"}
        </span>
        <span className="text-xl font-semibold type-display">{item.title ?? item.name}</span>
      </span>
      {side === "next" && <ArrowRight className="size-5 text-muted-foreground group-hover:text-foreground" />}
    </Link>
  );
}

export function ComponentPage() {
  const { name = "" } = useParams();
  const item = entry(name);
  const demo = useAsync(() => (item ? loadDemo(item) : undefined), [name]);
  const demoCode = useAsync(() => (item ? loadDemoSource(item) : undefined), [name]);
  const [params, setParams] = useSearchParams();
  const asked = params.get("tab") as Tab | null;
  const tab: Tab = asked && TABS.includes(asked) ? asked : "preview";
  if (!item) return <NotFound />;

  const shelf = shelfOf(item);
  const deps = item.registryDependencies ?? [];
  const npm = item.dependencies ?? [];
  const dependents = usedBy(item.name);
  const variants = Object.entries(demo?.variants ?? {});
  const props = demo?.props ?? [];
  const files = (item.files?.length ?? 0) + (item.hasDemo ? 1 : 0);
  const at = COMPONENTS.findIndex((e) => e.name === item.name);
  const stage =
    demo?.layout === "fullscreen"
      ? "h-[34rem] w-[60rem]"
      : demo?.layout === "padded"
        ? "w-[44rem] max-w-none"
        : "w-max max-w-[60rem]";

  const count = (n: number) => <span className="font-mono text-xs text-muted-foreground">{n}</span>;

  return (
    <Page>
      <section aria-labelledby="component-title" className={PANEL}>
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 font-mono text-xs">
              <Link to="/components" className="text-muted-foreground hover:text-foreground">
                Components
              </Link>
              <span className="text-line-strong">/</span>
              {shelf ? (
                <>
                  <span className="text-muted-foreground">{shelf.section}</span>
                  <span className="text-line-strong">/</span>
                  <Link to={`/components?shelf=${shelf.id}`} className="text-muted-foreground hover:text-foreground">
                    {shelf.name}
                  </Link>
                </>
              ) : (
                <span className="text-muted-foreground">{item.family}</span>
              )}
            </nav>
            <h1
              id="component-title"
              className="mt-1.5 text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-semibold type-display"
            >
              {item.title ?? item.name}
            </h1>
            <p className="mt-1 max-w-[72ch] text-sm text-pretty text-muted-foreground">{item.description}</p>
          </div>
          <QuickInstall name={item.name} />
        </header>
        <Tabs
          value={tab}
          onValueChange={(v) =>
            setParams(
              (p) => {
                if (v === "preview") p.delete("tab");
                else p.set("tab", v);
                return p;
              },
              { replace: true, preventScrollReset: true },
            )
          }
          className="mt-3 gap-0"
        >
          <div className="overflow-x-auto border-b border-line px-2 sm:px-4">
            <TabsList variant="line" className="w-max">
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="anatomy" disabled={!item.hasDemo}>
                Anatomy
              </TabsTrigger>
              <TabsTrigger value="parts">Parts {count(item.parts.length)}</TabsTrigger>
              <TabsTrigger value="variants" disabled={variants.length === 0}>
                Variants {count(variants.length)}
              </TabsTrigger>
              <TabsTrigger value="props" disabled={props.length === 0}>
                Props {count(props.length)}
              </TabsTrigger>
              <TabsTrigger value="code">Code {count(files)}</TabsTrigger>
              <TabsTrigger value="dependencies">
                Dependencies {count(deps.length + npm.length + dependents.length)}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="preview" className="p-2 sm:p-4">
            <PreviewStage key={item.name} demo={demo} item={item} />
          </TabsContent>

          <TabsContent value="anatomy" className={TAB_BODY}>
            {demo ? (
              <Anatomy key={item.name} stageClassName={stage}>
                <DemoBoundary>
                  <demo.default />
                </DemoBoundary>
              </Anatomy>
            ) : (
              <div className="h-[32rem] animate-pulse rounded-lg bg-muted" />
            )}
          </TabsContent>

          <TabsContent value="parts" className={TAB_BODY}>
            <Parts key={item.name} item={item} />
          </TabsContent>

          <TabsContent value="variants" className={TAB_BODY}>
            <div className="grid gap-4 xl:grid-cols-2">
              {variants.map(([label, Variant]) => (
                <div key={label}>
                  <div className="mb-2 text-sm font-medium">{label}</div>
                  <Preview Demo={Variant} layout={demo?.layout === "fullscreen" ? "padded" : demo?.layout} />
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="props" className={TAB_BODY}>
            <div className="overflow-x-auto rounded-lg border border-line">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Prop</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Default</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {props.map((p) => (
                    <TableRow key={p.name} className="align-top">
                      <TableCell className="font-mono text-xs">{p.name}</TableCell>
                      <TableCell className="font-mono text-xs whitespace-normal text-muted-foreground">
                        {p.type}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{p.default ?? "—"}</TableCell>
                      <TableCell className="min-w-64 whitespace-normal">{p.description}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="code" className={TAB_BODY}>
            <Files key={item.name} item={item} demoCode={demoCode} />
          </TabsContent>

          <TabsContent value="dependencies" className={cn(TAB_BODY, "grid gap-8 sm:grid-cols-2 xl:grid-cols-3")}>
            {deps.length + npm.length + dependents.length === 0 && (
              <p className="text-sm text-muted-foreground">Nothing: this item stands on its own.</p>
            )}
            {deps.length > 0 && (
              <DepGroup title="Registry dependencies" hint="Installed with it by the shadcn CLI.">
                {deps.map((d) => (
                  <li key={d}>
                    <DepLink dep={d} />
                  </li>
                ))}
              </DepGroup>
            )}
            {npm.length > 0 && (
              <DepGroup title="npm dependencies" hint="Added to your package.json.">
                {npm.map((d) => (
                  <li key={d} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs">
                    {d}
                  </li>
                ))}
              </DepGroup>
            )}
            {dependents.length > 0 && (
              <DepGroup title="Used by" hint="The items that are built on this one.">
                {dependents.map((d) => (
                  <li key={d.name}>
                    <DepLink dep={`@bibz/${d.name}`} />
                  </li>
                ))}
              </DepGroup>
            )}
          </TabsContent>
        </Tabs>
      </section>

      <Panel className="grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <Getting key={item.name} item={item} demoCode={demoCode} />
        <Relations item={item} />
      </Panel>

      {at >= 0 && (
        <nav aria-label="More components" className="grid gap-2 sm:grid-cols-2">
          <Neighbour item={COMPONENTS[at - 1]} side="previous" />
          <Neighbour item={COMPONENTS[at + 1]} side="next" />
        </nav>
      )}
    </Page>
  );
}
