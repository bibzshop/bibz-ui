import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { Input } from "@/registry/base/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import { Search } from "@/registry/core/lib/icons";
import { COMPONENTS, type Entry, SHELVES, shelfItems } from "../catalog";
import { matchesEntry } from "../components-sidebar";
import { Miniature } from "../demo";
import { Page, PageHeader, Panel } from "../page";

function Tile({ item, shelf }: { item: Entry; shelf: string }) {
  return (
    // The link is the title, stretched over the tile: a demo may hold links of its own.
    <article className="group relative flex flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card text-card-foreground transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:border-line-strong">
      <Miniature item={item} className="h-44 border-b border-line" />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-medium group-hover:text-primary">
            <Link to={`/components/${item.name}`} className="outline-none after:absolute after:inset-0">
              {item.title ?? item.name}
            </Link>
          </h3>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">{shelf}</span>
        </div>
        <p className="line-clamp-1 text-sm text-muted-foreground">{item.description}</p>
      </div>
    </article>
  );
}

export function ComponentsPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const only = SHELVES.find((s) => s.id === params.get("shelf"))?.id ?? "all";
  const update = (key: string, value: string) =>
    setParams(
      (p) => {
        if (value && value !== "all") p.set(key, value);
        else p.delete(key);
        return p;
      },
      { replace: true, preventScrollReset: true },
    );

  const groups = useMemo(
    () =>
      SHELVES.filter((s) => only === "all" || s.id === only)
        .map((shelf) => ({ shelf, items: shelfItems(shelf).filter((e) => matchesEntry(query, e)) }))
        .filter((g) => g.items.length > 0),
    [only, query],
  );
  const shown = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <Page>
      <PageHeader
        title="Components"
        lead={
          <>
            {COMPONENTS.length} components on {SHELVES.length} shelves. Every tile is the component itself, live, in the
            style you are wearing. Open one for its install line, usage, anatomy and code.
          </>
        }
      />
      <Panel className="sticky top-12 z-20 flex flex-col gap-3 border-b border-line py-3 sm:py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search components"
              placeholder="Search by name or by what it does"
              value={query}
              onChange={(e) => update("q", e.target.value)}
              className="pl-9"
            />
          </div>
          <p className="font-mono text-[13px] text-muted-foreground" aria-live="polite">
            <span className="text-foreground">{shown}</span> of {COMPONENTS.length}
          </p>
        </div>
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <ToggleGroup
            type="single"
            size="sm"
            spacing={1}
            value={only}
            onValueChange={(v) => update("shelf", v || "all")}
            aria-label="Shelf"
            className="w-max"
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            {SHELVES.map((s) => (
              <ToggleGroupItem key={s.id} value={s.id}>
                {s.name}
                <span className="font-mono text-xs text-muted-foreground">{shelfItems(s).length}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </Panel>
      {groups.length === 0 && (
        <Panel>
          <p className="text-muted-foreground">
            No component matches “{query.trim()}”{only !== "all" && " on this shelf"}. Try another word, or clear the
            filters.
          </p>
        </Panel>
      )}
      {groups.map(({ shelf, items }) => (
        <Panel key={shelf.id} id={shelf.id} aria-labelledby={`shelf-${shelf.id}`} className="scroll-mt-40">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id={`shelf-${shelf.id}`} className="text-2xl font-semibold tracking-tight type-display">
              {shelf.name}
            </h2>
            <span className="font-mono text-[13px] text-muted-foreground">
              {shelf.section} / {items.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{shelf.blurb}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {items.map((e) => (
              <Tile key={e.name} item={e} shelf={shelf.name} />
            ))}
          </div>
        </Panel>
      ))}
    </Page>
  );
}
