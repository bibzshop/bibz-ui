/**
 * `/components` and `/components/:name`: the shelves on the left, the one filter of the
 * catalogue. On a component's page its shelf is open, so its neighbours are one click away.
 */
import { useLayoutEffect, useRef } from "react";
import { Outlet, useParams, useSearchParams } from "react-router";
import { cn } from "@/registry/core/lib/utils";
import { walksTheList } from "./browse-keys";
import { COMPONENTS, entry, SECTIONS, SHELVES, shelfItems, shelfOf } from "./catalog";
import { SiteLink, SiteNavLink } from "./link";
import { RAIL } from "./page";

const ITEM =
  "flex items-baseline justify-between gap-2 rounded-(--nav-radius) px-2.5 py-1.5 text-sm text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
const ON = "bg-accent font-medium text-accent-foreground hover:text-accent-foreground";

/** How many components stand on their own page and are not whole screens. */
export const LOOSE = COMPONENTS.filter((e) => e.family !== "blocks");

function Shelves() {
  const { name } = useParams();
  const [params] = useSearchParams();
  const rail = useRef<HTMLElement>(null);
  const item = name ? entry(name) : undefined;
  const open = item && shelfOf(item);
  const only = name ? undefined : params.get("shelf");

  // The rail follows the page when it is longer than the screen; the page itself never moves.
  // Before paint, so that a key held down never finds the focus gone.
  useLayoutEffect(() => {
    const box = rail.current;
    const on = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !on) return;
    const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 40 || top > box.clientHeight - 80) box.scrollTop += top - box.clientHeight / 3;
    if (walksTheList()) on.focus({ preventScroll: true });
  }, [name, only]);

  return (
    <nav ref={rail} aria-label="Shelves" data-component-nav className={cn(RAIL, "py-8")}>
      <SiteLink
        to="/components"
        aria-current={!name && !only ? "page" : undefined}
        className={cn(ITEM, !name && !only && ON)}
      >
        All components
        <span className="font-mono text-xs tabular-nums">{LOOSE.length}</span>
      </SiteLink>
      {SECTIONS.map((section) => (
        <div key={section.id} className="mt-5">
          <p className="mb-1 px-2.5 font-mono text-xs text-muted-foreground">{section.label}</p>
          <ul>
            {SHELVES.filter((s) => s.section === section.id).map((s) => {
              const here = only === s.id;
              const mine = open?.id === s.id;
              return (
                <li key={s.id}>
                  <SiteLink
                    to={`/components?shelf=${s.id}`}
                    aria-current={here ? "page" : undefined}
                    className={cn(ITEM, here && ON, mine && "text-foreground")}
                  >
                    {s.name}
                  </SiteLink>
                  {mine && (
                    <ul className="mt-0.5 mb-2 ml-2.5 border-l border-line pl-1.5">
                      {shelfItems(s).map((e) => (
                        <li key={e.name}>
                          <SiteNavLink
                            to={`/components/${e.name}`}
                            className={({ isActive }) => cn(ITEM, "py-1", isActive && ON)}
                          >
                            <span className="truncate">{e.title ?? e.name}</span>
                          </SiteNavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function BrowseLayout() {
  return (
    <div className="mx-auto flex w-full max-w-[100rem] flex-1 gap-8 px-4 sm:px-6 lg:px-8">
      <Shelves />
      <Outlet />
    </div>
  );
}
