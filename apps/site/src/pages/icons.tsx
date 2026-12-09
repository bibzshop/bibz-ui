/**
 * The icon explorer: every icon of the module in the set on screen, searchable,
 * virtualised; click one to copy its import, compare it across the five sets,
 * and see where a set falls back to Lucide's drawing.
 */

import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { type ComponentType, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/registry/base/ui/input";
import { Switch } from "@/registry/base/ui/switch";
import {
  drawIcon,
  ICON_SETS,
  type IconProps,
  type IconSet,
  type IconTable,
  loadIconSet,
  lucideIcon,
  useIconAppearance,
} from "@/registry/core/lib/icons";
import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
import * as Icons from "@/registry/core/lib/icons/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { IconSetHint } from "../icon-set-hint";
import { Page, PageHeader, Panel } from "../page";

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
const CELL = 112;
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

function Compare({ name }: { name: string }) {
  const { theme } = useTheme();
  const [tables, setTables] = useState<Partial<Record<IconSet, IconTable>>>({});
  useEffect(() => {
    let live = true;
    for (const set of ICON_SETS) {
      void loadIconSet(set, [name]).then((table) => live && setTables((t) => ({ ...t, [set]: table })));
    }
    return () => {
      live = false;
    };
  }, [name]);
  const Lucide = lucideIcon(name);
  return (
    <div className="grid grid-cols-3 gap-2 rounded-(--card-radius) border border-line bg-card p-3 sm:grid-cols-5">
      {ICON_SETS.map((set) => {
        const Drawn = tables[set]?.[name];
        const look = { set, stroke: theme.icons.stroke, duotone: theme.icons.duotone };
        return (
          <figure key={set} className="flex flex-col items-center gap-2 py-2">
            <div className="grid size-12 place-items-center">
              {set !== "lucide" && Drawn
                ? drawIcon(look, Drawn, { className: "size-8" })
                : Lucide && <Lucide className={cn("size-8", set !== "lucide" && "opacity-40")} />}
            </div>
            <figcaption className="text-center text-xs text-muted-foreground">
              {LABELS[set]}
              {set !== "lucide" && tables[set] && !Drawn && <div>Lucide drawing</div>}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export function IconsPage() {
  const { theme, setTheme } = useTheme();
  const { set } = useIconAppearance();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("Search");
  const [compare, setCompare] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const names = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/[\s-]/g, "");
    return q ? Icons.ICON_NAMES.filter((n) => n.toLowerCase().includes(q)) : Icons.ICON_NAMES;
  }, [query]);

  const gridRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(8);
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      setColumns(Math.max(2, Math.floor(el.clientWidth / CELL)));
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

  const pick = (name: string) => {
    setSelected(name);
    void navigator.clipboard?.writeText(importLine(name));
    setCopied(name);
  };

  return (
    <Page>
      <PageHeader
        title="Icons"
        lead="Every Lucide icon, drawn in the set the theme picks. Click one to copy its import. A dot marks an icon the current set has no drawing for: it keeps Lucide's."
      />
      <Panel className="pt-0 sm:pt-0">
        <div className="z-20 -mx-4 space-y-3 border-b border-line bg-background px-4 py-3 sm:-mx-8 sm:px-8 md:sticky md:top-12">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="h-8 w-full sm:w-64"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${Icons.ICON_NAMES.length} icons…`}
              aria-label="Search icons"
            />
            <div className="flex flex-wrap gap-1.5">
              {ICON_SETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={theme.icons.set === s}
                  onClick={() => setTheme((t) => ({ ...t, icons: { ...t.icons, set: s } }))}
                  className={cn(
                    "rounded-pill border border-line px-3 py-1 text-sm hover:bg-accent",
                    theme.icons.set === s && "border-primary bg-primary text-primary-foreground hover:bg-primary",
                  )}
                >
                  {LABELS[s]} <span className="opacity-70">{COUNTS[s]}</span>
                </button>
              ))}
            </div>
            <IconSetHint />
            <div className="ml-auto flex items-center gap-2 text-sm">
              <Switch id="compare-sets" checked={compare} onCheckedChange={setCompare} />
              <label htmlFor="compare-sets">Compare sets</label>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <span>{names.length} icons</span>
            {copied && (
              <span>
                · copied <code className="font-mono text-foreground">{importLine(copied)}</code>
              </span>
            )}
          </div>
          {compare && <Compare name={selected} />}
        </div>

        <div ref={gridRef} className="relative mt-4" style={{ height: virtualizer.getTotalSize() }}>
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
                    title={own === false ? `${name}: no ${LABELS[set]} drawing, Lucide's is shown` : name}
                    onClick={() => pick(name)}
                    className={cn(
                      "relative m-1 flex flex-col items-center justify-center gap-2 rounded-md px-1 text-muted-foreground hover:bg-accent hover:text-foreground",
                      selected === name && "bg-selected text-selected-foreground",
                    )}
                  >
                    {Icon && <Icon className="size-6" />}
                    <span className="w-full truncate text-center text-[11px]">{name}</span>
                    {own === false && (
                      <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-muted-foreground/60" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </Panel>
    </Page>
  );
}
