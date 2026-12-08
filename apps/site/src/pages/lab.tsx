/**
 * The style lab: every primitive on one page, in the current theme. It is what
 * a style is judged on — by eye, and by `pnpm style:audit`, which opens it in
 * a browser for a given style and mode:
 *
 *   /lab?skin=notion&mode=dark            wear a style (with its own defaults)
 *   /lab?skin=notion&palette=ocean        …and override an axis
 *   /lab?shelf=forms                      one shelf only
 */
import { type ComponentType, lazy, Suspense, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { type Theme, useTheme, withStyle } from "@/registry/core/lib/theme";
import { PALETTES, SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { ENTRIES, type Entry, isComponent, loadDemo, SHELVES } from "../catalog";
import { Preview } from "./component";

const demos = new Map<string, ComponentType>();
function demoOf(e: Entry): ComponentType {
  let Demo = demos.get(e.name);
  if (!Demo) {
    Demo = lazy(async () => (await loadDemo(e)) ?? { default: () => null });
    demos.set(e.name, Demo);
  }
  return Demo;
}

/** The theme the URL asks for, if it asks for one. */
function useThemeFromUrl() {
  const [params] = useSearchParams();
  const { setTheme } = useTheme();
  const skin = params.get("skin");
  const palette = params.get("palette");
  const mode = params.get("mode");
  useEffect(() => {
    if (!skin && !palette && !mode) return;
    setTheme((t) => {
      let next: Theme = SKINS.some((s) => s.id === skin) ? withStyle(t, skin as SkinId) : t;
      if (PALETTES.some((p) => p.id === palette)) next = { ...next, palette: palette as Theme["palette"] };
      if (mode === "light" || mode === "dark") next = { ...next, mode };
      return next;
    });
  }, [skin, palette, mode, setTheme]);
}

export function LabPage() {
  useThemeFromUrl();
  const { theme, setTheme } = useTheme();
  const [params] = useSearchParams();
  const only = params.get("shelf");
  const shelves = SHELVES.filter((s) => (only ? s.id === only : s.section === "Primitives"));
  return (
    <main className="mx-auto max-w-[110rem] px-4 py-8" data-lab>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold type-display">Style lab</h1>
          <p className="mt-1 text-muted-foreground">
            Every primitive in <span className="font-medium text-foreground">{theme.skin}</span> ·{" "}
            {theme.palette} · {theme.mode}. A style is right when this whole page is.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SKINS.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.description}
              onClick={() => setTheme((t) => withStyle(t, s.id))}
              className={cn(
                "rounded-pill border border-line px-3 py-1 text-sm hover:bg-accent",
                theme.skin === s.id && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>
      {shelves.map((shelf) => {
        const items = ENTRIES.filter((e) => isComponent(e) && e.hasDemo && shelf.has(e));
        if (items.length === 0) return null;
        return (
          <section key={shelf.id} className="mt-10" data-lab-shelf={shelf.id}>
            <h2 className="text-xl font-semibold type-display">
              {shelf.name} <span className="text-sm font-normal text-muted-foreground">{items.length}</span>
            </h2>
            <div className="mt-4 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {items.map((e) => {
                const Demo = demoOf(e);
                return (
                  <div key={e.name} data-lab-item={e.name}>
                    <Link
                      to={`/components/${e.name}`}
                      className="mb-1.5 block font-mono text-xs text-muted-foreground hover:text-foreground"
                    >
                      {e.name}
                    </Link>
                    <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-muted" />}>
                      <Preview Demo={Demo} layout="center" />
                    </Suspense>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
