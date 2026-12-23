import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";
import { Search } from "@/registry/core/lib/icons";
import { LOOSE } from "../browse-layout";
import { type Entry, SECTIONS, SHELVES, type Shelf, shelfItems } from "../catalog";
import { SiteLink } from "../link";
import { Meta } from "../meta";
import { closest, search } from "../search";
import { TILES, Tile } from "../tile";

const loose = (e: Entry) => e.family !== "blocks";
const IDEAS = ["a list", "pick a date", "chat", "chart", "upload", "tooltip"];

function Grid({ items }: { items: readonly Entry[] }) {
  return (
    <div className={TILES}>
      {items.map((e) => (
        <Tile key={e.name} item={e} />
      ))}
    </div>
  );
}

function ShelfSection({ shelf, alone }: { shelf: Shelf; alone: boolean }) {
  return (
    <section aria-labelledby={`shelf-${shelf.id}`}>
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3">
        <h2 id={`shelf-${shelf.id}`} className="text-lg font-semibold tracking-tight type-display">
          {alone ? (
            shelf.name
          ) : (
            <SiteLink to={`/components?shelf=${shelf.id}`} className="underline-offset-4 hover:underline">
              {shelf.name}
            </SiteLink>
          )}
        </h2>
        <p className="text-sm text-muted-foreground">{shelf.blurb}</p>
      </div>
      <Grid items={shelfItems(shelf)} />
    </section>
  );
}

/** A search that found nothing still leads somewhere. */
function Nothing({ query, shelf, onQuery }: { query: string; shelf: Shelf | undefined; onQuery: (q: string) => void }) {
  const elsewhere = shelf ? search(query, loose).length : 0;
  const blocks = search(query, (e) => !loose(e)).slice(0, 3);
  const like = closest(query).filter(loose);
  return (
    <div className="py-6">
      <p className="text-lg font-medium">
        Nothing for “{query.trim()}”{shelf && ` in ${shelf.name}`}.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {elsewhere > 0 ? (
          <Button asChild size="sm" variant="outline">
            <SiteLink to={`/components?q=${encodeURIComponent(query.trim())}`}>
              See the {elsewhere} on the other shelves
            </SiteLink>
          </Button>
        ) : (
          <>
            {like.length > 0 ? "Close to it, below. Or try:" : "Say what it does:"}
            {IDEAS.map((idea) => (
              <Button key={idea} size="sm" variant="outline" onClick={() => onQuery(idea)}>
                {idea}
              </Button>
            ))}
          </>
        )}
      </div>
      {(like.length > 0 || blocks.length > 0) && elsewhere === 0 && (
        <div className="mt-8">
          <Grid items={[...like, ...blocks]} />
        </div>
      )}
    </div>
  );
}

export function ComponentsPage() {
  const [params, setParams] = useSearchParams();
  const shelf = SHELVES.find((s) => s.id === params.get("shelf") && s.id !== "blocks");
  const asked = params.get("q") ?? "";
  const [query, setQuery] = useState(asked);
  // A link or the back button changed the address: the field follows it.
  const [last, setLast] = useState(asked);
  if (asked !== last) {
    setLast(asked);
    if (asked !== query.trim()) setQuery(asked);
  }
  useEffect(() => {
    const q = query.trim();
    if (q === asked) return;
    const t = window.setTimeout(
      () =>
        setParams(
          (p) => {
            if (q) p.set("q", q);
            else p.delete("q");
            return p;
          },
          { replace: true, preventScrollReset: true },
        ),
      300,
    );
    return () => window.clearTimeout(t);
  }, [query, asked, setParams]);

  const shown = useDeferredValue(query);
  const searching = shown.trim() !== "";
  const found = useMemo(
    () => (searching ? search(shown, (e) => loose(e) && (!shelf || shelf.has(e))) : []),
    [searching, shown, shelf],
  );
  const count = searching ? found.length : shelf ? shelfItems(shelf).length : LOOSE.length;

  return (
    <main tabIndex={-1} className="min-w-0 flex-1 pt-6 pb-16 outline-none sm:pt-8">
      <Meta
        title={shelf ? shelf.name : "Components"}
        description={
          shelf ? shelf.blurb : `${LOOSE.length} React components, live, sorted by what you are looking for.`
        }
      />
      <h1 className="text-3xl font-semibold tracking-tight type-display">Components</h1>
      <div className="sticky top-12 z-20 -mx-4 mt-2 mb-6 flex flex-wrap items-center gap-2 bg-background px-4 py-3 sm:-mx-2 sm:px-2">
        <div className="relative min-w-0 flex-1 basis-56 sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search components"
            placeholder="A name, or what it does"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-56 lg:hidden">
          <NativeSelect
            aria-label="Shelf"
            className="w-full"
            value={shelf?.id ?? ""}
            onChange={(e) => {
              const id = e.target.value;
              setParams((p) => {
                if (id) p.set("shelf", id);
                else p.delete("shelf");
                return p;
              });
            }}
          >
            <NativeSelectOption value="">All shelves</NativeSelectOption>
            {SECTIONS.map((s) => (
              <NativeSelectOptGroup key={s.id} label={s.label}>
                {SHELVES.filter((x) => x.section === s.id).map((x) => (
                  <NativeSelectOption key={x.id} value={x.id}>
                    {x.name}
                  </NativeSelectOption>
                ))}
              </NativeSelectOptGroup>
            ))}
          </NativeSelect>
        </div>
        <p className="font-mono text-xs text-muted-foreground tabular-nums max-sm:sr-only" aria-live="polite">
          {count} {searching ? "found" : "live"}
        </p>
      </div>
      {searching ? (
        found.length > 0 ? (
          <Grid items={found} />
        ) : (
          <Nothing query={shown} shelf={shelf} onQuery={setQuery} />
        )
      ) : (
        <div className="flex flex-col gap-14">
          {(shelf ? [shelf] : SHELVES.filter((s) => s.id !== "blocks")).map((s) => (
            <ShelfSection key={s.id} shelf={s} alone={shelf !== undefined} />
          ))}
        </div>
      )}
    </main>
  );
}
