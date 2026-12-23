/**
 * The page of a component. First sight: the component, alive, and the line that installs it.
 * "Anatomy", in the preview's toolbar, takes it apart in place. Below, in the order one needs
 * them: usage, examples, props, source; the rest (files, dependencies) waits behind one "Details".
 */
import {
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Kbd } from "@/registry/base/ui/kbd";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { TableOfContents } from "@/registry/base/ui/table-of-contents";
import { Toggle } from "@/registry/base/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Code as CodeIcon,
  Expand,
  Keyboard,
  Layers,
  Monitor,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Tablet,
} from "@/registry/core/lib/icons";
import { applyTheme, type Theme, useTheme } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { useBrowseKeys } from "../browse-keys";
import {
  COMPONENTS,
  DEFAULT_PRIMITIVES,
  type DemoModule,
  type Entry,
  entry,
  followsPackage,
  installCommand,
  loadDemo,
  loadDemoSource,
  loadParts,
  loadSource,
  PACKAGE_MANAGERS,
  type PackageManager,
  PRIMITIVES,
  type PrimitivesId,
  type PropDoc,
  primitivesOf,
  registryUrl,
  shelfOf,
  usedBy,
} from "../catalog";
import { CodeBlock, CopyButton } from "../code-block";
import { DemoBoundary, Preview, useAsync } from "../demo";
import { Fullscreen } from "../fullscreen";
import { useInView } from "../hooks";
import { SiteLink } from "../link";
import { Meta } from "../meta";
import { Neighbours } from "../page";
import { lookOf } from "../signal/style-glyph";
import { anatomyMode, browseMode, packageManager, primitives, remember } from "../stores";
import { pickStyle } from "../studio/axis-ops";
import { ThemeFrame } from "../studio/live";
import { useSwipe } from "../swipe";
import { Miniature } from "../tile";
import { exampleOf, usageOf } from "../usage";
import { ViewportFrame, type ViewportWidth } from "../viewport-frame";
import { NotFound } from "./not-found";

const Anatomy = lazy(async () => ({ default: (await import("../exploded/anatomy")).Anatomy }));

const LINK =
  "rounded-sm transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const PULSE = "animate-pulse rounded-(--card-radius) bg-muted motion-reduced:animate-none";

function Section({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-12 min-w-0">
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={id} data-outline className="scroll-mt-20 text-xl type-display">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

interface StageState {
  readonly mode: "site" | "light" | "dark";
  readonly width: ViewportWidth;
  readonly run: number;
}

/** What the visitor may do to the demo; the choices stay with the page, never with the site. */
function StageTools({
  state,
  anatomy,
  onChange,
  onFull,
}: {
  state: StageState;
  /** Whether the parts are on show; `undefined` for an item with nothing to take apart. */
  anatomy: boolean | undefined;
  onChange: (next: Partial<StageState>) => void;
  onFull: () => void;
}) {
  const lib = primitives.use();
  const { theme } = useTheme();
  const siteDark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  const dark = state.mode === "site" ? siteDark : state.mode === "dark";
  return (
    <div role="toolbar" aria-label="Preview" className="flex flex-wrap items-center gap-1">
      <NativeSelect
        aria-label="Primitive library"
        size="sm"
        className="w-auto"
        value={lib}
        onChange={(e) => primitives.set(e.target.value as PrimitivesId)}
      >
        {PRIMITIVES.map((p) => (
          <NativeSelectOption key={p.id} value={p.id}>
            {p.title}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {anatomy !== undefined && (
        <Toggle
          size="sm"
          variant="outline"
          // On, it holds the whole preview: it says so as loudly as a main button.
          className="data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary data-[state=on]:hover:text-primary-foreground"
          pressed={anatomy}
          onPressedChange={anatomyMode.set}
          title={anatomy ? "Back to the component" : "Take the component apart: its parts, layer by layer"}
        >
          <Layers />
          Anatomy
        </Toggle>
      )}
      <SegmentedControl
        label="Preview width"
        size="sm"
        iconOnly
        // The parts are fitted to their frame: a width means nothing there.
        disabled={anatomy}
        className="mx-1 max-md:hidden"
        value={state.width}
        onValueChange={(width) => onChange({ width })}
        options={[
          { value: "full", label: "As wide as the page", icon: <Monitor /> },
          { value: "tablet", label: "Tablet, 768 px", icon: <Tablet /> },
          { value: "phone", label: "Phone, 375 px", icon: <Smartphone /> },
        ]}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        // The stylesheet scopes dark inside light, not the reverse.
        disabled={siteDark}
        aria-pressed={dark}
        aria-label="Dark preview"
        title={
          siteDark ? "The site is dark: switch it to light to see both" : dark ? "Preview in light" : "Preview in dark"
        }
        onClick={() => onChange({ mode: dark ? "light" : "dark" })}
      >
        {dark ? <Sun /> : <Moon />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Replay"
        title="Replay"
        onClick={() => onChange({ run: state.run + 1 })}
      >
        <RotateCcw />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Full screen" title="Full screen" onClick={onFull}>
        <Expand />
      </Button>
    </div>
  );
}

/** The room each kind of demo is given before it is taken apart. */
const APART: Record<string, string> = { fullscreen: "h-[34rem] w-[60rem]", padded: "w-[44rem] max-w-none" };

function Stage({
  demo,
  item,
  state,
  anatomy,
}: {
  demo: DemoModule | undefined;
  item: Entry;
  state: StageState;
  anatomy: boolean;
}) {
  const { theme } = useTheme();
  const scope = useRef<HTMLDivElement>(null);
  const scoped = useMemo<Theme>(
    () => (state.mode === "site" ? theme : { ...theme, mode: state.mode }),
    [theme, state.mode],
  );
  useLayoutEffect(() => {
    if (scope.current) applyTheme(scope.current, scoped);
  }, [scoped, anatomy]);
  if (anatomy && demo)
    return (
      <div ref={scope} data-demo-stage data-no-swipe className="rounded-(--card-radius) bg-background text-foreground">
        <Suspense fallback={<div className={cn(PULSE, "h-[35rem]")} />}>
          <Anatomy key={state.run} stageClassName={APART[demo.layout ?? ""] ?? "w-max max-w-[60rem]"}>
            <DemoBoundary>
              <demo.default />
            </DemoBoundary>
          </Anatomy>
        </Suspense>
      </div>
    );
  return (
    <ViewportFrame name={item.name} width={state.width} theme={scoped} run={state.run}>
      <div ref={scope} data-demo-stage className="rounded-(--card-radius) bg-background text-foreground">
        {demo ? (
          <Preview key={state.run} Demo={demo.default} layout={demo.layout} stage />
        ) : item.hasDemo ? (
          <div className={cn(PULSE, "h-[clamp(20rem,46svh,30rem)]")} />
        ) : (
          <p className="rounded-(--card-radius) border border-line p-8 text-sm text-muted-foreground">
            A shared file: nothing to show on its own. Its source is below.
          </p>
        )}
      </div>
    </ViewportFrame>
  );
}

function Install({ item }: { item: Entry }) {
  const pm = packageManager.use();
  const lib = primitives.use();
  const command = installCommand(item.name, pm);
  return (
    <div className="mt-4">
      <div className="flex items-center gap-1 rounded-lg border border-line bg-surface-sunken py-1.5 pr-1.5 pl-4 font-mono text-[13px]">
        <code
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a long command scrolls, the keyboard must reach it.
          tabIndex={0}
          className="min-w-0 flex-1 overflow-x-auto rounded-sm whitespace-nowrap outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring"
        >
          {command}
        </code>
        <NativeSelect
          aria-label="Package manager"
          size="sm"
          className="w-auto border-transparent bg-transparent font-mono text-xs shadow-none"
          value={pm}
          onChange={(e) => packageManager.set(e.target.value as PackageManager)}
        >
          {PACKAGE_MANAGERS.map((p) => (
            <NativeSelectOption key={p} value={p}>
              {p}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <CopyButton text={command} />
      </div>
      {lib !== DEFAULT_PRIMITIVES && (
        <p className="mt-2 text-xs [overflow-wrap:anywhere] text-muted-foreground">
          For {primitivesOf(lib).title}, set <code className="font-mono">"@bibz": "{registryUrl(lib)}"</code> in{" "}
          <code className="font-mono">components.json</code>.
        </p>
      )}
    </div>
  );
}

function Usage({ item, demoCode }: { item: Entry; demoCode: string | undefined }) {
  const lib = primitives.use();
  const usage = useMemo(() => (demoCode ? usageOf(item, demoCode, lib) : null), [item, demoCode, lib]);
  const [from, setFrom] = useState<"copy" | "package">("copy");
  return (
    <Section
      id="usage"
      title="Usage"
      aside={
        usage && (
          <SegmentedControl
            label="Import from"
            size="sm"
            value={from}
            onValueChange={setFrom}
            options={[
              { value: "copy", label: "Project" },
              { value: "package", label: "Package" },
            ]}
          />
        )
      }
    >
      {demoCode === undefined ? (
        <div className={cn(PULSE, "h-40")} />
      ) : (
        <CodeBlock
          dense
          code={usage ? `${from === "copy" ? usage.imports : usage.packageImports}\n\n${usage.snippet}` : demoCode}
          file="usage.tsx"
        />
      )}
    </Section>
  );
}

/** One example: it mounts when it comes near the screen, and shows its code when asked. */
function Example({
  label,
  Demo,
  layout,
  code,
}: {
  label: string;
  Demo: DemoModule["default"];
  layout: DemoModule["layout"];
  code: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, "400px", true);
  const [open, setOpen] = useState(false);
  return (
    <div ref={ref} data-demo-stage className="min-w-0">
      <div className="mb-2 flex min-h-7 items-center justify-between gap-3">
        <h3 className="text-sm font-medium">{label}</h3>
        {code && (
          <Button
            variant="ghost"
            size="xs"
            className="font-normal text-muted-foreground"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <CodeIcon /> {open ? "Hide code" : "Code"}
          </Button>
        )}
      </div>
      {near ? (
        <Preview Demo={Demo} layout={layout === "fullscreen" ? "padded" : layout} />
      ) : (
        <div className="h-56 rounded-(--card-radius) border border-line" />
      )}
      {open && code && <CodeBlock dense className="mt-2" code={code} file="example.tsx" />}
    </div>
  );
}

/** One style of the wall: the component as that style draws it, and the button that puts it on the site. */
function InStyle({ item, skin }: { item: Entry; skin: SkinId }) {
  const { theme, setTheme } = useTheme();
  const on = theme.skin === skin;
  const name = SKINS.find((s) => s.id === skin)?.name ?? skin;
  const large = item.type === "registry:block";
  return (
    <div className="site-tile group/style relative min-w-0" data-in-style={skin}>
      <div
        className={cn(
          "overflow-hidden rounded-(--card-radius) border border-line transition-colors duration-fast group-hover/style:border-line-strong",
          on && "border-primary!",
        )}
      >
        <ThemeFrame theme={lookOf(skin, theme.mode)}>
          <Miniature item={item} className={large ? "h-72" : "h-56"} />
        </ThemeFrame>
      </div>
      <button
        type="button"
        aria-pressed={on}
        title={`Put ${name} on the whole site`}
        onClick={() => setTheme((t) => pickStyle(t, skin))}
        className={cn(
          "mt-2 flex w-full cursor-pointer items-center justify-between gap-3 text-left text-sm text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-(--card-radius) hover:text-foreground focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring",
          on && "font-medium text-foreground",
        )}
      >
        {name}
        <span className="text-xs font-normal opacity-0 group-focus-within/style:opacity-100 group-hover/style:opacity-100 pointer-coarse:opacity-100">
          {on ? "On the site" : "Wear it"}
        </span>
      </button>
    </div>
  );
}

/** Six that are far apart; the other fourteen when asked. Each demo mounts as it comes near the screen. */
const FAR_APART: readonly SkinId[] = ["clay", "brutalist", "liquid", "nothing", "claude", "vercel"];
const ALL_STYLES: readonly SkinId[] = [...FAR_APART, ...SKINS.map((s) => s.id).filter((id) => !FAR_APART.includes(id))];

function InEveryStyle({ item }: { item: Entry }) {
  const [all, setAll] = useState(false);
  return (
    <Section
      id="styles"
      title="In every style"
      aside={
        <Button variant="ghost" size="sm" aria-expanded={all} onClick={() => setAll((a) => !a)}>
          {all ? "Show six" : `Show all ${ALL_STYLES.length}`}
        </Button>
      }
    >
      <div data-demo-stage className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        {(all ? ALL_STYLES : FAR_APART).map((skin) => (
          <InStyle key={skin} item={item} skin={skin} />
        ))}
      </div>
    </Section>
  );
}

function PropsTable({ props }: { props: readonly PropDoc[] }) {
  return (
    <div className="border-y border-line">
      <Table>
        <TableHeader className="max-sm:sr-only">
          <TableRow>
            <TableHead className="pl-0">Prop</TableHead>
            <TableHead className="max-md:hidden">Default</TableHead>
            <TableHead className="max-sm:hidden">What it does</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.map((p) => (
            <TableRow key={p.name} className="align-top hover:bg-transparent">
              <TableCell className="py-3 pl-0 whitespace-normal sm:max-w-72">
                <code className="font-mono text-[13px] font-medium">{p.name}</code>
                <code className="mt-0.5 block font-mono text-xs [overflow-wrap:anywhere] text-muted-foreground">
                  {p.type}
                </code>
                <p className="mt-1 text-sm text-pretty sm:hidden">{p.description}</p>
              </TableCell>
              <TableCell className="py-3 font-mono text-xs whitespace-normal text-muted-foreground max-md:hidden">
                {p.default ?? ""}
              </TableCell>
              <TableCell className="py-3 text-sm text-pretty whitespace-normal max-sm:hidden">
                {p.description}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Source({ item, demoCode }: { item: Entry; demoCode: string | undefined }) {
  const files = item.files ?? [];
  const names = [...files.map((f) => f.path.split("/").at(-1) ?? f.path), ...(item.hasDemo ? ["demo.tsx"] : [])];
  const [active, setActive] = useState(0);
  const file = files[active];
  const lib = primitives.use();
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, "600px", true);
  const source = useAsync(
    () => (near && file ? loadSource(item, file, lib) : undefined),
    [item.name, active, lib, near],
  );
  const code = file ? source : demoCode;
  return (
    <div ref={box}>
      {names.length > 1 && (
        <div className="mb-2 overflow-x-auto [scrollbar-width:none]">
          <ToggleGroup
            type="single"
            size="sm"
            spacing={1}
            value={String(active)}
            onValueChange={(v) => v && setActive(Number(v))}
            aria-label="File"
            className="w-max"
          >
            {names.map((name, i) => (
              <ToggleGroupItem key={name} value={String(i)} className="font-mono text-xs">
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}
      {code !== undefined ? (
        <CodeBlock key={active} code={code} file={names[active] ?? "demo.tsx"} />
      ) : (
        <div className={cn(PULSE, "h-80")} />
      )}
    </div>
  );
}

/** What the item is made of: each file, where it lands, and the names it exports. */
function Parts({ item }: { item: Entry }) {
  const loaded = useAsync(() => loadParts(item), [item.name]);
  const parts = loaded ?? item.parts.map((p) => ({ ...p, exports: [], summary: p.description }));
  return (
    <ul className="divide-y divide-line border-y border-line">
      {parts.map((part) => (
        <li key={part.path} className="grid gap-x-8 gap-y-1 py-3 md:grid-cols-[14rem_minmax(0,1fr)]">
          <div className="min-w-0">
            <p className="font-mono text-[13px] font-medium">{part.name}</p>
            <p className="truncate font-mono text-xs text-muted-foreground" title={part.importPath}>
              {part.importPath ?? part.kind}
            </p>
          </div>
          <div className="min-w-0 text-sm">
            {part.summary && <p className="text-pretty">{part.summary}</p>}
            <p className="mt-1 font-mono text-xs [overflow-wrap:anywhere] text-muted-foreground">
              {part.exports
                .filter((x) => x.kind !== "type")
                .map((x) => x.name)
                .join("  ")}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Names({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 py-3 text-sm md:grid-cols-[14rem_minmax(0,1fr)]">
      <dt className="font-medium">{title}</dt>
      <dd className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[13px] text-muted-foreground">{children}</dd>
    </div>
  );
}

const ItemLink = ({ name }: { name: string }) => (
  <SiteLink to={`/components/${name}`} className={cn(LINK, "underline decoration-line-strong underline-offset-4")}>
    {name}
  </SiteLink>
);

function Details({ item }: { item: Entry }) {
  const [open, setOpen] = useState(false);
  const pm = packageManager.use();
  const deps = (item.registryDependencies ?? []).map((d) => d.replace(/^@bibz\//, ""));
  const npm = item.dependencies ?? [];
  const dependents = usedBy(item.name);
  const files = item.parts.length;
  return (
    <Collapsible open={open} onOpenChange={setOpen} asChild>
      <section aria-labelledby="details" className="mt-12 border-t border-line pt-4">
        <CollapsibleTrigger className="group/details flex w-full items-center gap-2 rounded-sm py-1 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <ChevronRight className="size-4 text-muted-foreground transition-transform duration-base ease-standard group-data-[state=open]/details:rotate-90 motion-reduced:transition-none" />
          <span id="details" data-outline className="text-xl type-display">
            Details
          </span>
          <span className="ml-auto text-sm text-muted-foreground max-sm:hidden">
            {files} {files === 1 ? "file" : "files"}, dependencies
          </span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          {open && (
            <div className="space-y-10 pt-6">
              <div>
                <h3 className="mb-3 text-sm font-medium">What one install brings</h3>
                <Parts item={item} />
              </div>
              <div>
                <h3 className="mb-3 text-sm font-medium">Dependencies</h3>
                <dl className="divide-y divide-line border-y border-line">
                  {deps.length > 0 && (
                    <Names title="Built on">
                      {deps.map((d) => (
                        <ItemLink key={d} name={d} />
                      ))}
                    </Names>
                  )}
                  {npm.length > 0 && (
                    <Names title="npm">
                      {npm.map((d) => (
                        <span key={d}>{d}</span>
                      ))}
                    </Names>
                  )}
                  {dependents.length > 0 && (
                    <Names title="Used by">
                      {dependents.map((d) => (
                        <ItemLink key={d.name} name={d.name} />
                      ))}
                    </Names>
                  )}
                  {followsPackage(item) && (
                    <Names title="Own the code">
                      <span className="flex min-w-0 items-center gap-1">
                        <code className="[overflow-wrap:anywhere]">@bibz/{item.name}-src</code>
                        <CopyButton text={installCommand(`${item.name}-src`, pm)} />
                      </span>
                      <span className="basis-full font-sans">
                        The plain name follows <code className="font-mono">@bibzshop/ui</code>; this one copies the
                        source, yours to change.
                      </span>
                    </Names>
                  )}
                </dl>
              </div>
            </div>
          )}
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

/** Turns the arrow keys into "next component", wherever the focus is. */
function BrowseToggle() {
  const browsing = browseMode.use();
  return (
    <>
      {browsing && (
        <span className="mr-2 flex items-center gap-1 text-xs max-lg:hidden">
          <Kbd>←</Kbd>
          <Kbd>→</Kbd>
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          <span className="mx-1">to browse,</span>
          <Kbd>Esc</Kbd>
          <span className="ml-1">to stop</span>
        </span>
      )}
      <Toggle
        size="sm"
        pressed={browsing}
        onPressedChange={browseMode.set}
        title="Step through the components with the arrow keys"
        className="mr-1 max-sm:hidden"
      >
        <Keyboard />
        Browse
      </Toggle>
    </>
  );
}

function ComponentView({ item }: { item: Entry }) {
  const navigate = useNavigate();
  const lib = primitives.use();
  const demo = useAsync(() => loadDemo(item, lib), [item, lib]);
  const demoCode = useAsync(() => loadDemoSource(item), [item]);
  const [state, setState] = useState<StageState>({ mode: "site", width: "full", run: 0 });
  const [full, setFull] = useState(false);
  const anatomy = anatomyMode.use() && item.hasDemo;
  const main = useRef<HTMLElement>(null);
  const deck = useRef<HTMLDivElement>(null);

  const at = COMPONENTS.indexOf(item);
  const prev = at > 0 ? COMPONENTS[at - 1] : undefined;
  const next = at >= 0 ? COMPONENTS[at + 1] : undefined;
  const go = useCallback(
    (dir: -1 | 1) => {
      const to = dir < 0 ? prev : next;
      if (!to) return false;
      void navigate(`/components/${to.name}`, { viewTransition: true });
      return true;
    },
    [prev, next, navigate],
  );
  const swipe = useCallback(
    (dir: -1 | 1) => {
      const root = document.documentElement;
      root.dataset.swipe = dir < 0 ? "prev" : "next";
      window.setTimeout(() => delete root.dataset.swipe, 700);
      return go(dir);
    },
    [go],
  );
  useSwipe(deck, swipe);

  useEffect(() => remember(`/components/${item.name}`), [item]);

  // No page transition here: a key held down goes through the catalogue without waiting for one.
  const step = useCallback(
    (dir: -1 | 1) => {
      const to = dir < 0 ? prev : next;
      if (to) void navigate(`/components/${to.name}`);
    },
    [prev, next, navigate],
  );
  useBrowseKeys(step, { page: item.name, paused: full || at < 0 });

  const shelf = shelfOf(item);
  const title = item.title ?? item.name;
  const variants = Object.entries(demo?.variants ?? {});
  const props = demo?.props ?? [];
  const neighbour = (to: Entry | undefined, label: string, key: string, icon: ReactNode) =>
    to ? (
      <Button asChild variant="ghost" size="icon-sm" title={`${label}: ${to.title ?? to.name} (${key})`}>
        <SiteLink to={`/components/${to.name}`} aria-label={`${label}: ${to.title ?? to.name}`}>
          {icon}
        </SiteLink>
      </Button>
    ) : (
      <Button variant="ghost" size="icon-sm" disabled aria-label={label}>
        {icon}
      </Button>
    );

  return (
    <>
      <main ref={main} tabIndex={-1} className="min-w-0 flex-1 pt-4 pb-16 outline-none sm:pt-6">
        <Meta title={title} description={item.description ?? ""} />
        <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <nav aria-label="Breadcrumb" className="min-w-0 truncate">
            {shelf?.id === "blocks" ? (
              <SiteLink to="/blocks" className={LINK}>
                Blocks
              </SiteLink>
            ) : (
              <>
                <SiteLink to="/components" className={LINK}>
                  Components
                </SiteLink>
                {shelf && (
                  <>
                    <span aria-hidden className="px-1.5 text-line-strong">
                      /
                    </span>
                    <SiteLink to={`/components?shelf=${shelf.id}`} className={LINK}>
                      {shelf.name}
                    </SiteLink>
                  </>
                )}
              </>
            )}
          </nav>
          {at >= 0 && (
            <div className="-mr-2 flex shrink-0 items-center">
              <BrowseToggle />
              {neighbour(prev, "Previous", "←", <ArrowLeft />)}
              <span className="px-1 font-mono text-xs tabular-nums">
                {at + 1}/{COMPONENTS.length}
              </span>
              {neighbour(next, "Next", "→", <ArrowRight />)}
            </div>
          )}
        </div>
        <header className="mt-1 mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-80">
            <h1 className="text-3xl leading-tight text-balance type-display">{title}</h1>
            <p className="mt-1 line-clamp-3 max-w-[68ch] text-pretty text-muted-foreground">{item.description}</p>
          </div>
          <StageTools
            state={state}
            anatomy={item.hasDemo ? anatomy : undefined}
            onChange={(patch) => setState((s) => ({ ...s, ...patch }))}
            onFull={() => setFull(true)}
          />
        </header>
        <div ref={deck} className="touch-pan-y">
          <Stage demo={demo} item={item} state={state} anatomy={anatomy} />
        </div>
        <Install item={item} />

        {item.hasDemo && <Usage item={item} demoCode={demoCode} />}

        {variants.length > 0 && (
          <Section id="examples" title="Examples">
            <div className="flex flex-col gap-8">
              {variants.map(([label, Variant]) => (
                <Example
                  key={label}
                  label={label}
                  Demo={Variant}
                  layout={demo?.layout}
                  code={demoCode ? exampleOf(demoCode, label) : null}
                />
              ))}
            </div>
          </Section>
        )}

        {item.hasDemo && <InEveryStyle item={item} />}

        {props.length > 0 && (
          <Section id="props" title="Props">
            <PropsTable props={props} />
          </Section>
        )}

        {item.parts.length > 0 && (
          <Section id="source" title="Source">
            <Source item={item} demoCode={demoCode} />
          </Section>
        )}

        <Details item={item} />

        <Neighbours
          previous={prev && { to: `/components/${prev.name}`, label: prev.title ?? prev.name }}
          next={next && { to: `/components/${next.name}`, label: next.title ?? next.name }}
        />
      </main>
      <aside className="hidden w-40 shrink-0 xl:block">
        <TableOfContents
          target={main}
          headings="[data-outline]"
          offset={72}
          className="sticky top-12 max-h-[calc(100svh-3rem)] overflow-y-auto py-8"
        />
      </aside>
      {full && <Fullscreen name={item.name} title={title} onClose={() => setFull(false)} />}
    </>
  );
}

export function ComponentPage() {
  const { name = "" } = useParams();
  const item = entry(name);
  return item ? <ComponentView key={item.name} item={item} /> : <NotFound />;
}
