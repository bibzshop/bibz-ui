/**
 * Icons page:
 * - Explorer: every icon of the module in the active theme set, searchable,
 *   virtualised; click one to copy its import, compare across the five sets,
 *   or send it straight to the Icon Builder to pixelize & animate.
 * - Icon Builder: interactive pixel, dot-matrix, procedural pattern & animated
 *   icon engine with SVG, Animated SVG, React TSX, and JSON exports.
 */

import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { type ComponentType, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Switch } from "@/registry/base/ui/switch";
import {
  drawIcon,
  Grid3x3,
  ICON_SETS,
  type IconProps,
  type IconSet,
  type IconTable,
  loadIconSet,
  lucideIcon,
  Search,
  Sparkles,
  useIconAppearance,
  WandSparkles,
} from "@/registry/core/lib/icons";
import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
import * as Icons from "@/registry/core/lib/icons/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { IconBuilder } from "../icon-builder/icon-builder";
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

function Compare({ name, onEditInBuilder }: { name: string; onEditInBuilder: (name: string) => void }) {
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
    <div className="space-y-2 rounded-(--card-radius) border border-line bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground">{name} across all 5 sets</span>
        <Button type="button" size="xs" variant="soft" onClick={() => onEditInBuilder(name)}>
          <WandSparkles className="size-3" />
          Edit in Builder
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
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
    </div>
  );
}

function IconExplorerPanel({ onEditInBuilder }: { onEditInBuilder: (name: string) => void }) {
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

  const SelectedIcon = component(selected);

  return (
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
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              size="xs"
              variant="soft"
              onClick={() => onEditInBuilder(selected)}
              title={`Pixelize & animate ${selected} in the Icon Builder`}
            >
              {SelectedIcon && <SelectedIcon className="size-3.5" />}
              <span>Edit {selected} in Builder</span>
              <WandSparkles className="size-3" />
            </Button>
          </div>
        </div>
        {compare && <Compare name={selected} onEditInBuilder={onEditInBuilder} />}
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
  );
}

type IconsPageMode = "explorer" | "builder";

export function IconsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: IconsPageMode = searchParams.get("mode") === "builder" ? "builder" : "explorer";
  const [incomingIconName, setIncomingIconName] = useState<string | null>(null);

  const setMode = useCallback(
    (next: IconsPageMode) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next === "builder") p.set("mode", "builder");
          else p.delete("mode");
          return p;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleEditInBuilder = useCallback(
    (name: string) => {
      setIncomingIconName(name);
      setMode("builder");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [setMode],
  );

  const handleConsumeIncoming = useCallback(() => {
    setIncomingIconName(null);
  }, []);

  return (
    <Page>
      <PageHeader
        title={mode === "builder" ? "Icon Builder" : "Icons"}
        lead={
          mode === "builder"
            ? "Design pixel art, dot-matrix glyphs, procedural icon sets, and multi-frame animated icons — or pixelize any Bibz icon and export clean SVG, Animated SVG, React TSX, or JSON."
            : "Every Lucide icon, drawn in the set the theme picks. Click one to copy its import, compare across all five sets, or send it to the Icon Builder."
        }
      >
        <div
          role="tablist"
          aria-label="Icons workspace mode"
          className="inline-flex rounded-lg border border-line bg-surface-sunken p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "explorer"}
            onClick={() => setMode("explorer")}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              mode === "explorer"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Search className="size-4" />
            <span>Explorer</span>
            <span className="rounded bg-surface-sunken px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {Icons.ICON_NAMES.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "builder"}
            onClick={() => setMode("builder")}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              mode === "builder"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Grid3x3 className="size-4" />
            <span>Icon Builder</span>
            <span className="inline-flex items-center gap-0.5 rounded bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] text-primary">
              <Sparkles className="size-2.5" />
              Studio
            </span>
          </button>
        </div>
      </PageHeader>

      {mode === "explorer" ? (
        <IconExplorerPanel onEditInBuilder={handleEditInBuilder} />
      ) : (
        <Panel>
          <IconBuilder incomingIconName={incomingIconName} onConsumeIncomingIcon={handleConsumeIncoming} />
        </Panel>
      )}
    </Page>
  );
}
