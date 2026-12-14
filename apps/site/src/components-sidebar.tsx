/**
 * The components menu, built on the library's own Sidebar: the four section
 * headings (Primitives, Motion & effects, Apps & kits, Templates), their shelves
 * as collapsible groups (the height animates, the items come in one after the
 * other), and a filter at the top. On a phone it is the Sidebar's sheet, opened
 * from the top bar.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useParams } from "react-router";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/base/ui/collapsible";
import { Kbd } from "@/registry/base/ui/kbd";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/registry/base/ui/sidebar";
import { ChevronRight, Keyboard, LayoutGrid, Search } from "@/registry/core/lib/icons";
import { useAnime } from "@/registry/motion/lib/anime";
import { type Entry, entry, SECTIONS, SHELVES, type Shelf, shelfItems, shelfOf } from "./catalog";
import { SiteFooter } from "./page";
import { browseMode, openShelves, palette } from "./stores";

/** Case- and accent-insensitive match on name, title and description. */
export function matches(query: string, text: string): boolean {
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return norm(text).includes(norm(query.trim()));
}

export const matchesEntry = (query: string, e: Entry) =>
  !query.trim() ||
  matches(
    query,
    `${e.name} ${e.title ?? ""} ${e.description ?? ""} ${(e.categories ?? []).join(" ")} ${(e.meta?.tags ?? []).join(" ")} ${(e.meta?.useCases ?? []).join(" ")}`,
  );

function ShelfGroup({
  shelf,
  items,
  total,
  open,
  onOpenChange,
  current,
  onNavigate,
}: {
  shelf: Shelf;
  items: readonly Entry[];
  total: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string | undefined;
  onNavigate: () => void;
}) {
  // Only a click plays the entrance: a shelf that is open on arrival is simply there.
  const clicked = useRef(false);
  const list = useAnime<HTMLUListElement>(
    ({ root, animate, stagger, roles }) => {
      if (!open || !clicked.current) return;
      clicked.current = false;
      const rows = root.querySelectorAll("[data-row]");
      animate(rows, {
        opacity: [0, 1],
        x: [-roles.distance, 0],
        duration: roles.duration.base,
        ease: roles.ease.enter,
        // The rows arrive while the shelf is still opening: by the time it is tall enough to show the
        // last one, that one is on its way in.
        delay: stagger(Math.min(roles.stagger, 220 / Math.max(rows.length, 1))),
      });
    },
    [open],
  );
  return (
    <Collapsible
      asChild
      open={open}
      onOpenChange={(next) => {
        clicked.current = true;
        onOpenChange(next);
      }}
      className="group/shelf"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton className="font-medium">
            <ChevronRight className="text-muted-foreground transition-transform duration-base ease-standard group-data-[state=open]/shelf:rotate-90" />
            <span>{shelf.name}</span>
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <SidebarMenuBadge className="font-mono text-muted-foreground">
          {items.length === total ? total : `${items.length}/${total}`}
        </SidebarMenuBadge>
        <CollapsibleContent className="overflow-hidden animation-duration-300 data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
          <SidebarMenuSub ref={list} className="mr-0 gap-0.5 pr-0">
            {items.map((e) => (
              <SidebarMenuSubItem key={e.name} data-row>
                <SidebarMenuSubButton asChild isActive={e.name === current}>
                  <NavLink
                    viewTransition
                    to={`/components/${e.name}`}
                    data-component-item={e.name}
                    onClick={onNavigate}
                  >
                    <span>{e.title ?? e.name}</span>
                  </NavLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export function ComponentsSidebar() {
  const { name } = useParams();
  const { setOpenMobile } = useSidebar();
  const [query, setQuery] = useState("");
  const opened = openShelves.use();
  const browsing = browseMode.use();
  const contentRef = useRef<HTMLDivElement>(null);
  const currentShelf = useMemo(() => {
    const e = name ? entry(name) : undefined;
    return e ? shelfOf(e)?.id : undefined;
  }, [name]);

  // Arriving on a component opens its shelf, and it stays open afterwards.
  useEffect(() => {
    if (currentShelf) openShelves.set((ids) => (ids.includes(currentShelf) ? ids : [...ids, currentShelf]));
  }, [currentShelf]);

  // Keep the active component link scrolled into view when stepping through with arrow keys.
  useEffect(() => {
    if (!name) return;
    const raf = requestAnimationFrame(() => {
      const link = contentRef.current?.querySelector<HTMLElement>(`[data-component-item="${CSS.escape(name)}"]`);
      link?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(raf);
  }, [name]);

  const groups = useMemo(
    () =>
      SHELVES.map((shelf) => {
        const all = shelfItems(shelf);
        return { shelf, total: all.length, items: all.filter((e) => matchesEntry(query, e)) };
      }).filter((g) => g.items.length > 0),
    [query],
  );
  const searching = query.trim() !== "";
  const close = () => setOpenMobile(false);

  return (
    <Sidebar className="top-12 h-auto">
      <SidebarHeader className="gap-2 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <SidebarInput
            type="search"
            aria-label="Filter components"
            placeholder="Filter components"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={!name}>
              <NavLink viewTransition to="/components" end onClick={close}>
                <LayoutGrid />
                <span>All components</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent ref={contentRef} data-component-nav className="gap-0 pb-4">
        {groups.length === 0 && (
          <p className="px-5 py-4 text-sm text-muted-foreground">No component matches “{query.trim()}”.</p>
        )}
        {SECTIONS.map((section) => {
          const shelves = groups.filter((g) => g.shelf.section === section);
          if (shelves.length === 0) return null;
          return (
            <SidebarGroup key={section} className="py-1">
              <SidebarGroupLabel className="font-mono">{section}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {shelves.map(({ shelf, items, total }) => (
                    <ShelfGroup
                      key={shelf.id}
                      shelf={shelf}
                      items={items}
                      total={total}
                      open={searching || opened.includes(shelf.id)}
                      onOpenChange={(next) =>
                        openShelves.set((ids) =>
                          next ? [...new Set([...ids, shelf.id])] : ids.filter((id) => id !== shelf.id),
                        )
                      }
                      current={name}
                      onNavigate={close}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>
      <SidebarFooter className="gap-2 border-t border-sidebar-border p-3">
        <button
          type="button"
          aria-pressed={browsing}
          onClick={() => browseMode.set((on) => !on)}
          className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          <span className="inline-flex items-center gap-1.5">
            <Keyboard className="size-3.5" />
            Browse mode
          </span>
          <span
            className={
              browsing
                ? "rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground"
                : "rounded-full border border-line px-1.5 py-0.5 text-[10px]"
            }
          >
            {browsing ? "ON" : "OFF"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            close();
            palette.set(true);
          }}
          className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          Jump to a component <Kbd>⌘K</Kbd>
        </button>
      </SidebarFooter>
    </Sidebar>
  );
}

/** The layout of `/components` and `/components/:name`: the menu stays put while the page changes. */
export function ComponentsLayout() {
  return (
    <div className="flex flex-1">
      <ComponentsSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
        <SiteFooter />
      </div>
    </div>
  );
}
