import { useState } from "react";
import { Link } from "react-router";
import { ENTRIES, isComponent, SHELVES } from "../catalog";
import { matches, SearchField, Sidebar } from "../sidebar";

export function ComponentsPage() {
  const [query, setQuery] = useState("");
  const shown = ENTRIES.filter(
    (e) => isComponent(e) && (!query || matches(query, `${e.name} ${e.title ?? ""} ${e.description ?? ""}`)),
  );
  return (
    <div className="mx-auto flex max-w-7xl gap-8 px-4">
      <Sidebar />
      <main className="min-w-0 flex-1 py-10">
        <h1 className="text-3xl font-semibold type-display">Components</h1>
        <p className="mt-2 text-muted-foreground">
          {shown.length} components. Each installs with{" "}
          <code className="font-mono">npx shadcn add @bibz/&lt;name&gt;</code>.
        </p>
        <div className="mt-6 max-w-md">
          <SearchField value={query} onChange={setQuery} />
        </div>
        {SHELVES.map((f, i) => {
          const items = shown.filter(f.has);
          if (items.length === 0) return null;
          return (
            <section key={f.id} id={f.id} className="mt-10 scroll-mt-20">
              {SHELVES[i - 1]?.section !== f.section && (
                <div className="mb-6 border-b border-line pb-2 text-sm font-medium tracking-wide text-muted-foreground uppercase">
                  {f.section}
                </div>
              )}
              <h2 className="text-lg font-semibold type-display">
                {f.name} <span className="text-sm font-normal text-muted-foreground">{items.length}</span>
              </h2>
              <p className="text-sm text-muted-foreground">{f.blurb}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((e) => (
                  <Link
                    key={e.name}
                    to={`/components/${e.name}`}
                    className="rounded-(--card-radius) border border-line bg-card p-4 surface-card shadow-(--card-shadow) lift"
                  >
                    <div className="font-medium">{e.title ?? e.name}</div>
                    <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.description}</div>
                    <div className="mt-3 font-mono text-xs text-muted-foreground">@bibz/{e.name}</div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
