import { useMemo, useState } from "react";
import { NavLink } from "react-router";
import { Search } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { ENTRIES, isComponent, SHELVES } from "./catalog";

/** Case- and accent-insensitive match on name, title and description. */
export function matches(query: string, text: string): boolean {
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return norm(text).includes(norm(query.trim()));
}

export function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex h-9 items-center gap-2 rounded-md border border-input bg-field px-3 text-sm focus-within:ring-[3px] focus-within:ring-ring/50">
      <Search className="size-4 text-muted-foreground" />
      <input
        className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
        placeholder="Search components…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Sidebar() {
  const [query, setQuery] = useState("");
  const groups = useMemo(
    () =>
      SHELVES.map((shelf, i) => ({
        ...shelf,
        first: SHELVES[i - 1]?.section !== shelf.section,
        items: ENTRIES.filter(
          (e) =>
            isComponent(e) &&
            shelf.has(e) &&
            (!query || matches(query, `${e.name} ${e.title ?? ""} ${e.description ?? ""}`)),
        ),
      })).filter((g) => g.items.length > 0),
    [query],
  );
  return (
    <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-60 shrink-0 flex-col gap-3 overflow-y-auto border-r border-line py-6 pr-4 lg:flex">
      <SearchField value={query} onChange={setQuery} />
      {groups.map((g) => (
        <div key={g.id}>
          {g.first && <div className="px-2 pt-2 pb-2 text-sm font-semibold type-display">{g.section}</div>}
          <div className="px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {g.name} <span className="opacity-60">{g.items.length}</span>
          </div>
          <ul className="flex flex-col">
            {g.items.map((e) => (
              <li key={e.name}>
                <NavLink
                  to={`/components/${e.name}`}
                  className={({ isActive }) =>
                    cn(
                      "block rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-selected text-selected-foreground",
                    )
                  }
                >
                  {e.title ?? e.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}
