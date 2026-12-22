/**
 * Icons: every icon of the module in the set the theme wears, searchable and virtualised. Click
 * one and the side panel shows it large, in the five sets, with its import to copy; from there it
 * goes to the builder (pixel, dot-matrix and animated icons), which loads when it is opened.
 */
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import {
  type ComponentType,
  lazy,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  drawIcon,
  ICON_SETS,
  type IconProps,
  type IconSet,
  type IconTable,
  loadIconSet,
  lucideIcon,
  Search,
  useIconAppearance,
  WandSparkles,
} from "@/registry/core/lib/icons";
import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
import * as Icons from "@/registry/core/lib/icons/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { CopyLine } from "../copy-line";
import { IconSetHint } from "../icon-set-hint";
import { Meta } from "../meta";
import { Page, PageHeader } from "../page";

const IconBuilder = lazy(async () => ({ default: (await import("../icon-builder/icon-builder")).IconBuilder }));

const LABELS: Record<IconSet, string> = {
  lucide: "Lucide",
  tabler: "Tabler",
  phosphor: "Phosphor",
  hugeicons: "Hugeicons",
  remix: "Remix",
};
const COUNTS: Record<IconSet, number> = {
  lucide: Icons.ICON_NAMES.length,
  tabler: allIconSets.tabler.size ?? 0,
  phosphor: allIconSets.phosphor.size ?? 0,
  hugeicons: allIconSets.hugeicons.size ?? 0,
  remix: allIconSets.remix.size ?? 0,
};
const CELL = 104;
const ROW = 92;
const component = (name: string) => (Icons as unknown as Record<string, ComponentType<IconProps>>)[name];
const importLine = (name: string) => `import { ${name} } from "@/lib/icons";`;

/** Which of these names the set has its own drawing for, once their chunks are in. */
function useCoverage(set: IconSet, names: readonly string[]) {
  const [state, setState] = useState<{ set: IconSet; table: IconTable; checked: ReadonlySet<string> }>({
    set,
    table: {},
    checked: new Set(),
  });
  const key = names.join(",");
  useEffect(() => {
    if (set === "lucide") return;
    let live = true;
    void loadIconSet(set, names).then((table) => {
      if (!live) return;
      setState((prev) => ({
        set,
        table,
        checked: new Set([...(prev.set === set ? prev.checked : []), ...names]),
      }));
    });
    return () => {
      live = false;
    };
  }, [set, key]);
  return (name: string): boolean | undefined =>
    set === "lucide" ? true : state.set === set && state.checked.has(name) ? name in state.table : undefined;
}

/** The icon you clicked: large, in the five sets, and what to do with it. */
function Picked({ name, onBuild }: { name: string; onBuild: () => void }) {
  const { theme, setTheme } = useTheme();
  const [tables, setTables] = useState<Partial<Record<IconSet, IconTable>>>({});
  useEffect(() => {
    let live = true;
    for (const set of ICON_SETS)
      void loadIconSet(set, [name]).then((table) => live && setTables((t) => ({ ...t, [set]: table })));
    return () => {
      live = false;
    };
  }, [name]);
  const Icon = component(name);
  const Lucide = lucideIcon(name);
  return (
    <section
      aria-label={name}
      className="z-10 flex flex-col gap-4 border-line bg-background max-lg:sticky max-lg:bottom-0 max-lg:order-last max-lg:-mx-4 max-lg:border-t max-lg:px-4 max-lg:py-3 max-sm:gap-2 sm:max-lg:-mx-6 sm:max-lg:px-6 lg:sticky lg:top-20 lg:h-fit lg:w-64 lg:shrink-0"
    >
      <div className="grid h-44 place-items-center border border-line max-lg:hidden">
        {Icon && <Icon className="size-20" />}
      </div>
      <div className="flex items-center gap-3">
        {Icon && <Icon className="size-5 shrink-0 lg:hidden" />}
        <h2 className="min-w-0 flex-1 truncate font-medium">{name}</h2>
        <Button size="sm" variant="outline" onClick={onBuild}>
          <WandSparkles />
          Build from it
        </Button>
      </div>
      <CopyLine text={importLine(name)} command={false} className="lg:[&>span:first-child]:whitespace-normal" />
      <ul aria-label="In each set" className="grid grid-cols-5 gap-1 lg:border-t lg:border-line lg:pt-4">
        {ICON_SETS.map((set) => {
          const Drawn = tables[set]?.[name];
          const missing = set !== "lucide" && tables[set] !== undefined && !Drawn;
          const look = { set, stroke: theme.icons.stroke, duotone: theme.icons.duotone };
          const on = theme.icons.set === set;
          return (
            <li key={set}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={missing ? `${LABELS[set]}: no drawing of its own, Lucide's is shown` : LABELS[set]}
                title={missing ? `${LABELS[set]} has no ${name}: Lucide's is shown` : LABELS[set]}
                onClick={() => setTheme((t) => ({ ...t, icons: { ...t.icons, set } }))}
                className={cn(
                  "relative grid h-11 w-full cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors duration-fast hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                  on && "bg-selected text-selected-foreground",
                )}
              >
                {set !== "lucide" && Drawn
                  ? drawIcon(look, Drawn, { className: "size-6" })
                  : Lucide && <Lucide className="size-6" />}
                {missing && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-line-strong" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Explorer({ onBuild }: { onBuild: (name: string) => void }) {
  const { theme, setTheme } = useTheme();
  const { set } = useIconAppearance();
  const [query, setQuery] = useState("");
  const asked = useDeferredValue(query);
  const [selected, setSelected] = useState("Search");
  const names = useMemo(() => {
    const q = asked.trim().toLowerCase().replace(/[\s-]/g, "");
    return q ? Icons.ICON_NAMES.filter((n) => n.toLowerCase().includes(q)) : Icons.ICON_NAMES;
  }, [asked]);

  const gridRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(8);
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      setColumns(Math.max(3, Math.floor(el.clientWidth / CELL)));
      setOffset(el.getBoundingClientRect().top + window.scrollY);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const rows = Math.ceil(names.length / columns);
  const virtualizer = useWindowVirtualizer({ count: rows, estimateSize: () => ROW, overscan: 4, scrollMargin: offset });
  const items = virtualizer.getVirtualItems();
  const visible = items.flatMap((row) => names.slice(row.index * columns, (row.index + 1) * columns));
  const hasOwn = useCoverage(set, visible);

  return (
    <div className="flex min-w-0 flex-col gap-x-10 lg:flex-row-reverse">
      <Picked name={selected} onBuild={() => onBuild(selected)} />
      <div className="min-w-0 flex-1">
        <div className="sticky top-12 z-20 -mx-2 mb-4 flex flex-wrap items-center gap-3 bg-background px-2 py-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search icons"
              aria-label="Search icons"
            />
          </div>
          <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
            <SegmentedControl
              label="Icon set"
              value={theme.icons.set}
              onValueChange={(next) => setTheme((t) => ({ ...t, icons: { ...t.icons, set: next } }))}
              options={ICON_SETS.map((s) => ({ value: s, label: LABELS[s], title: `${COUNTS[s]} drawings` }))}
            />
          </div>
          <IconSetHint />
          <p className="ml-auto font-mono text-xs text-muted-foreground tabular-nums max-sm:sr-only" aria-live="polite">
            {names.length} icons
          </p>
        </div>
        {names.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No icon by the name of “{asked.trim()}”. Lucide's own names are used: “trash”, “arrow”, “user”.
          </p>
        )}
        <div ref={gridRef} className="relative -mx-1" style={{ height: virtualizer.getTotalSize() }}>
          {items.map((row) => (
            <div
              key={row.key}
              className="absolute inset-x-0 grid"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                height: ROW,
                transform: `translateY(${row.start - virtualizer.options.scrollMargin}px)`,
              }}
            >
              {names.slice(row.index * columns, (row.index + 1) * columns).map((name) => {
                const Icon = component(name);
                const own = hasOwn(name);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected === name}
                    title={own === false ? `${name}: no ${LABELS[set]} drawing, Lucide's is shown` : name}
                    onClick={() => setSelected(name)}
                    className={cn(
                      "relative m-0.5 flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-md px-1 text-muted-foreground transition-colors duration-fast hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                      selected === name && "bg-selected text-selected-foreground",
                    )}
                  >
                    {Icon && <Icon className="size-6" />}
                    <span className="w-full truncate text-center text-2xs">{name}</span>
                    {own === false && (
                      <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-line-strong" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const MODES = [
  { value: "explorer", label: "Explore" },
  { value: "builder", label: "Build" },
] as const;

export function IconsPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") === "builder" ? "builder" : "explorer";
  const [incoming, setIncoming] = useState<string | null>(null);
  const setMode = useCallback(
    (next: "explorer" | "builder") => {
      setParams(
        (p) => {
          if (next === "builder") p.set("mode", "builder");
          else p.delete("mode");
          return p;
        },
        { replace: true },
      );
      window.scrollTo({ top: 0 });
    },
    [setParams],
  );
  const taken = useCallback(() => setIncoming(null), []);
  const building = mode === "builder";
  return (
    <Page>
      <Meta
        title={building ? "Icon builder" : "Icons"}
        description={
          building
            ? "Draw pixel, dot-matrix and animated icons, and export them as SVG, React or JSON."
            : `${Icons.ICON_NAMES.length} icons in five sets behind one import.`
        }
      />
      <PageHeader
        title="Icons"
        lead={
          building
            ? "Draw a pixel icon, or start from any icon of the library, and take it as SVG, React or JSON."
            : "One import, five sets. The theme picks the drawing."
        }
      >
        <SegmentedControl label="Icons" options={MODES} value={mode} onValueChange={setMode} />
      </PageHeader>
      {building ? (
        <Suspense fallback={<div className="h-[36rem]" />}>
          <IconBuilder incomingIconName={incoming} onConsumeIncomingIcon={taken} />
        </Suspense>
      ) : (
        <Explorer
          onBuild={(name) => {
            setIncoming(name);
            setMode("builder");
          }}
        />
      )}
    </Page>
  );
}
