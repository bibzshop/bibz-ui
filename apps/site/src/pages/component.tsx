import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Kbd } from "@/registry/base/ui/kbd";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { SidebarTrigger } from "@/registry/base/ui/sidebar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/registry/base/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Keyboard,
  Maximize,
  Monitor,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Tablet,
} from "@/registry/core/lib/icons";
import { applyTheme, type Theme, useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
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
  PRIMITIVES,
  type PrimitivesId,
  primitivesOf,
  registryUrl,
  SOURCE_PRIMITIVES,
  shelfOf,
  twinsOf,
  usedBy,
} from "../catalog";
import { CodeBlock, CopyButton } from "../code-block";
import { DemoBoundary, Preview, useAsync } from "../demo";
import { Anatomy } from "../exploded/anatomy";
import { useMedia } from "../hooks";
import { PANEL, Page, Panel } from "../page";
import { browseMode, packageManager, palette, primitives } from "../stores";
import { usageOf } from "../usage";
import { ViewportFrame, type ViewportWidth } from "../viewport-frame";
import { NotFound } from "./not-found";

const TABS = ["preview", "anatomy", "parts", "variants", "props", "code", "dependencies"] as const;
type Tab = (typeof TABS)[number];

/** Minimal neutral surface sheen used only when `glass` is explicitly selected so translucency reads subtly. */
const _GLASS_STAGE_SURFACE = {
  backgroundImage:
    "radial-gradient(72% 54% at 50% 0%, color-mix(in oklab, var(--foreground) 6%, transparent), transparent 72%)",
} as const;

function Install({ name, follows = true }: { name: string; follows?: boolean }) {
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
      <PrimitivesNote />
      {follows ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Follows <code className="font-mono">@bibzshop/ui</code>: a new version arrives with{" "}
          <code className="font-mono">pnpm update @bibzshop/ui</code>. To own and change the code instead:{" "}
          <code className="font-mono">@bibz/{name}-src</code> <CopyButton text={installCommand(`${name}-src`, pm)} />
        </p>
      ) : null}
    </div>
  );
}

/** On Base UI or UI SDK, the one line that differs: the registry URL in `components.json`. */
function PrimitivesNote() {
  const lib = primitives.use();
  if (lib === DEFAULT_PRIMITIVES) return null;
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      On {primitivesOf(lib).title}: declare <code className="font-mono">"@bibz": "{registryUrl(lib)}"</code> in{" "}
      <code className="font-mono">components.json</code> <CopyButton text={`"@bibz": "${registryUrl(lib)}"`} />. Same
      command, same components.
    </p>
  );
}

/** Which headless library the preview runs on; remembered for the whole site. */
function PrimitivesSelect({ item }: { item: Entry }) {
  const lib = primitives.use();
  const own = twinsOf(item).includes(lib);
  return (
    <>
      <Select value={lib} onValueChange={(v) => primitives.set(v as PrimitivesId)}>
        <SelectTrigger size="sm" aria-label="Primitive library" className="w-36 sm:w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRIMITIVES.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.title}
              {p.beta ? " (beta)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {lib !== SOURCE_PRIMITIVES && (
        <span className="text-xs text-muted-foreground">
          {own ? `Own ${primitivesOf(lib).title} code` : "Built on primitives that switch"}
        </span>
      )}
    </>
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
  const lib = primitives.use();
  const usage = useMemo(() => (demoCode ? usageOf(item, demoCode, lib) : null), [item, demoCode, lib]);
  const [from, setFrom] = useState<"copy" | "package">("copy");
  return (
    <div className="grid min-w-0 grid-cols-1 content-start gap-6">
      <Install name={item.name} follows={followsPackage(item)} />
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
                { value: "copy", label: "@/components" },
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
  const [mode, setMode] = useState<"site" | "light" | "dark">("site");
  const [width, setWidth] = useState<ViewportWidth>("full");
  const [run, setRun] = useState(0);
  const siteDark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  const scopedTheme = useMemo<Theme>(() => (mode === "site" ? theme : { ...theme, mode }), [theme, mode]);

  useLayoutEffect(() => {
    if (!scope.current) return;
    applyTheme(scope.current, scopedTheme);
  }, [scopedTheme]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <PrimitivesSelect item={item} />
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
        <Button variant="ghost" size="sm" onClick={() => setRun((n) => n + 1)} className="ml-auto">
          <RotateCcw /> Replay
        </Button>
      </div>
      <ViewportFrame name={item.name} width={width} theme={scopedTheme} run={run}>
        <div ref={scope} data-demo-stage className="mx-auto bg-background text-foreground">
          {demo ? (
            <Preview key={run} Demo={demo.default} layout={demo.layout} stage />
          ) : item.hasDemo ? (
            <div className="h-[clamp(20rem,52svh,36rem)] animate-pulse rounded-(--card-radius) bg-muted" />
          ) : (
            <p className="rounded-(--card-radius) border border-line p-8 text-sm text-muted-foreground">
              No demo yet for this item.
            </p>
          )}
        </div>
      </ViewportFrame>
    </div>
  );
}

/** Elements that own a sideways drag of their own: the page swipe leaves them alone. */
const NO_SWIPE =
  "input, textarea, select, canvas, video, [role=slider], [role=scrollbar], [contenteditable=true], [draggable=true], [data-no-swipe], [data-slot*=swipe], [data-slot*=carousel], [data-slot*=drawer], [data-slot*=kanban], [data-slot*=sortable], [data-slot*=gantt], [data-slot*=image-compare], [data-slot*=duel], .react-flow, .excalidraw, .rbc-calendar";

/**
 * True when the touch starts on something that may move sideways itself: a
 * listed control, an element that changed `touch-action` (drag libraries do),
 * or a container that scrolls horizontally.
 */
function ownsSidewaysDrag(target: EventTarget | null, root: HTMLElement) {
  let el = target instanceof Element ? target : null;
  if (el?.closest(NO_SWIPE)) return true;
  while (el && el !== root) {
    const css = getComputedStyle(el);
    if (css.touchAction !== "auto" && css.touchAction !== "manipulation") return true;
    if (/(auto|scroll)/.test(css.overflowX) && el.scrollWidth > el.clientWidth + 2) return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Swipe left or right on `ref` to leave for a neighbour. The deck follows the
 * finger, then either goes (direction-aware page transition) or springs back.
 */
function useSwipe(ref: RefObject<HTMLElement | null>, go: (dir: -1 | 1) => boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let axis: "x" | "y" | null = null;
    let live = false;
    const set = (v: number, animate: boolean) => {
      el.style.transition = animate ? "translate 280ms var(--motion-ease-spring, ease-out), opacity 280ms" : "none";
      el.style.translate = v ? `${v}px 0` : "";
      el.style.opacity = v ? String(1 - Math.min(Math.abs(v) / 600, 0.4)) : "";
    };
    const start = (e: TouchEvent) => {
      live = e.touches.length === 1 && !ownsSidewaysDrag(e.target, el);
      if (!live) return;
      const t = e.touches[0];
      if (!t) return;
      x0 = t.clientX;
      y0 = t.clientY;
      dx = 0;
      axis = null;
    };
    const move = (e: TouchEvent) => {
      if (!live) return;
      const t = e.touches[0];
      if (!t) return;
      const mx = t.clientX - x0;
      const my = t.clientY - y0;
      if (!axis && Math.hypot(mx, my) > 10) axis = Math.abs(mx) > Math.abs(my) * 1.4 ? "x" : "y";
      if (axis !== "x") return;
      dx = mx;
      set(dx * 0.55, false);
    };
    const end = () => {
      if (!live || axis !== "x") return;
      live = false;
      if (Math.abs(dx) > 70 && go(dx < 0 ? 1 : -1)) return;
      set(0, true);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [ref, go]);
}

/** Which card of the deck covers the screen: 0 for the main one, then one per variant. */
function useDeckPosition(ref: RefObject<HTMLElement | null>) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = ref.current;
      const card = el?.querySelector<HTMLElement>("[data-deck-card]");
      if (!el || !card) return;
      setAt(Math.max(0, Math.floor((1 - el.getBoundingClientRect().top) / card.offsetHeight)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref]);
  return at;
}

/**
 * One full-screen card of the phone deck: the demo centred on the theme's ground. The next card
 * slides over it and covers it whole; a covered card or one still out of sight is not drawn
 * (`shown`), and one farther than that is not even mounted (`live`), so a long deck stays light.
 */
function DeckCard({
  label,
  full,
  depth,
  shown,
  live,
  children,
}: {
  label?: string;
  full: boolean;
  depth: number;
  shown: boolean;
  live: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      data-deck-card
      style={{ zIndex: depth }}
      className={cn("sticky top-0 flex h-svh flex-col bg-background", !shown && "invisible")}
    >
      {label ? (
        <p className="pt-[calc(env(safe-area-inset-top)+1.05rem)] pl-16 font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
      ) : null}
      <div
        data-enter={depth === 0 ? "" : undefined}
        className={cn(
          "relative min-h-0 flex-1",
          full ? "m-3 overflow-hidden rounded-(--card-radius) border border-line" : "flex overflow-auto p-4",
        )}
      >
        <div className={cn(full ? "h-full" : "m-auto flex min-w-full justify-center")}>
          {live ? <DemoBoundary>{children}</DemoBoundary> : null}
        </div>
      </div>
    </section>
  );
}

/**
 * The phone view, nothing but the component: it fills the screen; scrolling
 * stacks its variants over it one card at a time, then the documentation
 * follows. Swipe sideways for the neighbouring component.
 */
function MobileStage({
  demo,
  item,
  prev,
  next,
  index,
  total,
}: {
  demo: DemoModule | undefined;
  item: Entry;
  prev: Entry | undefined;
  next: Entry | undefined;
  index: number;
  total: number;
}) {
  const navigate = useNavigate();
  const deck = useRef<HTMLDivElement>(null);
  const go = useCallback(
    (dir: -1 | 1) => {
      const to = dir < 0 ? prev : next;
      if (!to) return false;
      const root = document.documentElement;
      root.dataset.swipe = dir < 0 ? "prev" : "next";
      window.setTimeout(() => delete root.dataset.swipe, 700);
      navigate(`/components/${to.name}`, { viewTransition: true });
      return true;
    },
    [prev, next, navigate],
  );
  useSwipe(deck, go);
  const at = useDeckPosition(deck);
  const full = demo?.layout === "fullscreen";
  const variants = Object.entries(demo?.variants ?? {});
  const Main = demo?.default;
  return (
    <div ref={deck} className="relative -mx-2 -mt-2 touch-pan-y sm:hidden">
      <div className="pointer-events-none sticky top-0 z-40 -mb-16 flex h-16 items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
        <SidebarTrigger
          aria-label="All components"
          className="pointer-events-auto size-9 rounded-full bg-background/70 shadow-sm backdrop-blur-md"
        />
        <span className="rounded-full bg-background/70 px-2.5 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur-md">
          {index + 1} / {total}
        </span>
      </div>
      {Main ? (
        <DeckCard full={full} depth={0} shown={at === 0} live={at <= 1}>
          <Main />
        </DeckCard>
      ) : (
        <section className="flex h-svh items-center justify-center p-6">
          {item.hasDemo ? (
            <div className="h-40 w-full animate-pulse rounded-(--card-radius) bg-muted" />
          ) : (
            <p className="text-sm text-muted-foreground">No demo yet for this item.</p>
          )}
        </section>
      )}
      {variants.map(([label, Variant], i) => (
        <DeckCard
          key={label}
          label={label}
          full={full}
          depth={i + 1}
          shown={i + 1 - at === 0 || i + 1 - at === 1}
          live={Math.abs(i + 1 - at) <= 1 || i + 1 - at === 2}
        >
          <Variant />
        </DeckCard>
      ))}
      <div className="pointer-events-none sticky bottom-0 z-40 -mt-24 flex h-24 items-end px-3 pr-40 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div className="min-w-0 rounded-(--card-radius) bg-background/75 px-3 py-1.5 backdrop-blur-md">
          <h1 className="truncate text-xl leading-tight font-semibold type-display">{item.title ?? item.name}</h1>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <ArrowLeft className="size-3" />
            <ArrowRight className="size-3" /> swipe ·{" "}
            {variants.length ? `${variants.length} variants below` : "details below"}
            <ChevronDown className="size-3.5 motion-safe:animate-bounce" />
          </p>
        </div>
      </div>
    </div>
  );
}

function Files({ item, demoCode }: { item: Entry; demoCode: string | undefined }) {
  const files = item.files ?? [];
  const tabs = [...files.map((f) => f.path), ...(demoCode !== undefined ? ["demo.tsx"] : [])];
  const [active, setActive] = useState(0);
  const file = files[active];
  const lib = primitives.use();
  const source = useAsync(() => (file ? loadSource(item, file, lib) : undefined), [item.name, active, lib]);
  const code = file ? source : demoCode;
  if (tabs.length === 0) return <p className="text-sm text-muted-foreground">This item has no file.</p>;
  return (
    <div>
      <p className="text-sm text-muted-foreground">
        The source: what <code className="font-mono">-src</code> copies into your project (the plain install puts a
        re-export of <code className="font-mono">@bibzshop/ui</code> in its place)
        {demoCode !== undefined && ", then the demo shown in Preview"}.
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
        "group flex items-center gap-3 p-4 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:gap-4 sm:p-6",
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

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function isInteractiveArrowTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest("[data-demo-stage]")) return true;
  if (
    target.closest(
      '[role="dialog"], [role="menu"], [role="listbox"], [role="tablist"], [role="slider"], [role="radiogroup"], [role="separator"]',
    )
  ) {
    return true;
  }
  return false;
}

function BrowseControls({
  at,
  total,
  prev,
  next,
  browsing,
  onToggleBrowse,
}: {
  at: number;
  total: number;
  prev: Entry | undefined;
  next: Entry | undefined;
  browsing: boolean;
  onToggleBrowse: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-pressed={browsing}
        onClick={onToggleBrowse}
        title={
          browsing
            ? "Keyboard browse mode active (← / → or ↑ / ↓ step components, Esc to exit)"
            : "Enable keyboard browse mode (← / → or ↑ / ↓ step components anywhere)"
        }
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 font-mono text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          browsing
            ? "border-primary/40 bg-primary/12 text-primary"
            : "border-line bg-surface-sunken text-muted-foreground hover:text-foreground",
        )}
      >
        <Keyboard className="size-3.5" />
        <span>Browse</span>
        {browsing && <span className="size-1.5 rounded-full bg-primary" />}
      </button>
      <div className="inline-flex h-7 items-center overflow-hidden rounded-md border border-line bg-surface-sunken font-mono text-xs">
        {prev ? (
          <Link
            to={`/components/${prev.name}`}
            aria-label={`Previous component: ${prev.title ?? prev.name}`}
            title={`Previous: ${prev.title ?? prev.name} (←)`}
            className="inline-flex h-full items-center px-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
          </Link>
        ) : (
          <span className="inline-flex h-full items-center px-1.5 text-muted-foreground/35">
            <ArrowLeft className="size-3.5" />
          </span>
        )}
        <span className="border-x border-line px-2 text-[11px] text-muted-foreground tabular-nums">
          {at + 1}/{total}
        </span>
        {next ? (
          <Link
            to={`/components/${next.name}`}
            aria-label={`Next component: ${next.title ?? next.name}`}
            title={`Next: ${next.title ?? next.name} (→)`}
            className="inline-flex h-full items-center px-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowRight className="size-3.5" />
          </Link>
        ) : (
          <span className="inline-flex h-full items-center px-1.5 text-muted-foreground/35">
            <ArrowRight className="size-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}

export function ComponentPage() {
  const { name = "" } = useParams();
  const navigate = useNavigate();
  const item = entry(name);
  const lib = primitives.use();
  const demo = useAsync(() => (item ? loadDemo(item, lib) : undefined), [name, lib]);
  const demoCode = useAsync(() => (item ? loadDemoSource(item) : undefined), [name]);
  const [params, setParams] = useSearchParams();
  const browsing = browseMode.use();
  const phone = useMedia("(max-width: 639px)");
  const asked = params.get("tab") as Tab | null;
  const tab: Tab =
    asked && TABS.includes(asked) && !(phone && asked === "preview") ? asked : phone ? "parts" : "preview";
  const at = item ? COMPONENTS.findIndex((e) => e.name === item.name) : -1;
  const prevItem = at > 0 ? COMPONENTS[at - 1] : undefined;
  const nextItem = at >= 0 && at < COMPONENTS.length - 1 ? COMPONENTS[at + 1] : undefined;

  const stepComponent = useCallback(
    (dir: -1 | 1) => {
      const target = dir < 0 ? prevItem : nextItem;
      if (!target) return;
      const keepTab = params.get("tab");
      const search = keepTab && keepTab !== "preview" ? `?tab=${encodeURIComponent(keepTab)}` : "";
      navigate(`/components/${target.name}${search}`);
    },
    [prevItem, nextItem, navigate, params],
  );

  // Keyboard component browsing:
  // - Browse mode ON: ← / ↑ = previous, → / ↓ = next anywhere (except text inputs / command palette), Esc exits.
  // - Browse mode OFF: ← / → navigate when not in an input/demo/widget; ↑ / ↓ also work when focus is in the sidebar list.
  useEffect(() => {
    if (at < 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (palette.get()) return;
      if (isEditableTarget(e.target)) return;

      if (browsing && e.key === "Escape") {
        e.preventDefault();
        browseMode.set(false);
        return;
      }

      const inSidebarNav = e.target instanceof HTMLElement && Boolean(e.target.closest("[data-component-nav]"));

      if (browsing) {
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          stepComponent(-1);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          stepComponent(1);
        }
        return;
      }

      if (inSidebarNav && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        stepComponent(e.key === "ArrowDown" ? 1 : -1);
        return;
      }

      if (isInteractiveArrowTarget(e.target)) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepComponent(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepComponent(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [at, browsing, stepComponent]);

  if (!item) return <NotFound />;

  const shelf = shelfOf(item);
  const deps = item.registryDependencies ?? [];
  const npm = item.dependencies ?? [];
  const dependents = usedBy(item.name);
  const variants = Object.entries(demo?.variants ?? {});
  const props = demo?.props ?? [];
  const files = (item.files?.length ?? 0) + (item.hasDemo ? 1 : 0);
  const stage =
    demo?.layout === "fullscreen"
      ? "h-[34rem] w-[60rem]"
      : demo?.layout === "padded"
        ? "w-[44rem] max-w-none"
        : "w-max max-w-[60rem]";

  const count = (n: number) => <span className="font-mono text-xs text-muted-foreground">{n}</span>;

  return (
    <Page>
      <MobileStage
        key={item.name}
        demo={demo}
        item={item}
        prev={prevItem}
        next={nextItem}
        index={at}
        total={COMPONENTS.length}
      />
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
          <div className="flex flex-wrap items-center gap-2">
            {at >= 0 && (
              <BrowseControls
                at={at}
                total={COMPONENTS.length}
                prev={prevItem}
                next={nextItem}
                browsing={browsing}
                onToggleBrowse={() => browseMode.set((on) => !on)}
              />
            )}
            <QuickInstall name={item.name} />
          </div>
        </header>
        {browsing && at >= 0 && (
          <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary/6 px-3 py-1.5 font-mono text-xs text-muted-foreground sm:mx-6">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-foreground">Keyboard browse</span>
              <span>·</span>
              <Kbd>←</Kbd>
              <Kbd>→</Kbd>
              <span>or</span>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              <span>to step components</span>
            </span>
            <button
              type="button"
              onClick={() => browseMode.set(false)}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              Exit <Kbd>Esc</Kbd>
            </button>
          </div>
        )}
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
              <TabsTrigger value="preview" className="max-sm:hidden">
                Preview
              </TabsTrigger>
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

          <TabsContent value="preview" className="p-2 max-sm:hidden sm:p-4">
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
                <div key={label} className="min-w-0">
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
