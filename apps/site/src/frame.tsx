/**
 * The site frame: a slim top bar (the five sections, search, the theme), the page, the footer
 * and, on the home page only, the field canvas. The menus and the command palette are separate
 * chunks, fetched when the pointer reaches their button.
 */
import { type ComponentType, lazy, type RefObject, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigation } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { ChevronDown, Menu, Search } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { SiteLink, SiteNavLink } from "./link";
import { Meta } from "./meta";
import { MORE, NAV } from "./nav";
import { SignalField, useFieldPage } from "./signal/field";
import { palette } from "./stores";

const loadPalette = () => import("./command-palette");
const CommandPalette = lazy(async () => ({ default: (await loadPalette()).CommandPalette }));
const loadMenus = () => import("./bar-menus");

export interface BarMenuProps {
  /** The button it opens from, and gives the focus back to. */
  readonly button: RefObject<HTMLButtonElement | null>;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}
const menu = (name: "MoreMenu" | "PhoneMenu" | "ThemeMenu") =>
  lazy<ComponentType<BarMenuProps>>(async () => ({ default: (await loadMenus())[name] }));
const MoreMenu = menu("MoreMenu");
const PhoneMenu = menu("PhoneMenu");
const ThemeMenu = menu("ThemeMenu");

/** ⌘K or / anywhere; the palette's code arrives with the first call. */
function Palette() {
  const open = palette.use();
  const [wanted, setWanted] = useState(false);
  if (open && !wanted) setWanted(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const typing =
        e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]");
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        palette.set((o) => !o);
      } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        palette.set(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return wanted ? (
    <Suspense fallback={null}>
      <CommandPalette />
    </Suspense>
  ) : null;
}

/** A button of the bar and its menu, which loads on the first hover, focus or press. */
function useBarMenu(Panel: ComponentType<BarMenuProps>) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState(false);
  if (open && !wanted) setWanted(true);
  const { pathname } = useLocation();
  // Leaving for another page closes the menu.
  const [at, setAt] = useState(pathname);
  if (at !== pathname) {
    setAt(pathname);
    setOpen(false);
  }
  const early = useCallback(() => void loadMenus(), []);
  return {
    props: {
      ref: button,
      "aria-haspopup": "dialog" as const,
      "aria-expanded": open,
      onClick: () => setOpen((o) => !o),
      onPointerEnter: early,
      onFocus: early,
    },
    panel: wanted ? (
      <Suspense fallback={null}>
        <Panel button={button} open={open} onOpenChange={setOpen} />
      </Suspense>
    ) : null,
  };
}

const MARK = [1, 0, 1, 1, 1, 0, 1, 0, 1].map((on, i) => ({ on, id: `m${i}` }));
const BAR_LINK =
  "relative flex h-full items-center gap-1 px-2.5 text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
const BAR_LINK_ON = "text-foreground after:absolute after:inset-x-2.5 after:-bottom-px after:h-px after:bg-foreground";

/** The style on screen, as three bands of its own colours. */
function Swatch() {
  return (
    <span aria-hidden className="flex size-4 overflow-hidden rounded-full border border-line-strong">
      <span className="flex-1 bg-background" />
      <span className="flex-1 bg-primary" />
    </span>
  );
}

function TopBar() {
  const { theme } = useTheme();
  const { pathname } = useLocation();
  const more = useBarMenu(MoreMenu);
  const look = useBarMenu(ThemeMenu);
  const phone = useBarMenu(PhoneMenu);
  const elsewhere = MORE.some((m) => pathname.startsWith(m.to));
  const style = SKINS.find((s) => s.id === theme.skin)?.name ?? "Theme";
  return (
    <header data-site-bar className="fixed inset-x-0 top-0 z-30 border-b border-line bg-background">
      <div className="flex h-12 items-center gap-1 px-4 font-mono text-[13px] sm:px-6 lg:px-8">
        <SiteLink
          to="/"
          className="mr-3 flex h-full shrink-0 items-center gap-2 font-semibold text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          <span aria-hidden className="grid grid-cols-3 gap-[2px]">
            {MARK.map((d) => (
              <span key={d.id} className={cn("size-[3px] rounded-full", d.on ? "bg-primary" : "bg-line-strong")} />
            ))}
          </span>
          bibz/ui
        </SiteLink>
        <nav aria-label="Main" className="hidden items-center self-stretch md:flex">
          {NAV.map((n) => (
            <SiteNavLink key={n.to} to={n.to} className={({ isActive }) => cn(BAR_LINK, isActive && BAR_LINK_ON)}>
              {n.label}
            </SiteNavLink>
          ))}
          <button type="button" className={cn(BAR_LINK, "cursor-pointer", elsewhere && BAR_LINK_ON)} {...more.props}>
            More <ChevronDown className="size-3" />
          </button>
          {more.panel}
        </nav>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto shrink-0 px-2 font-mono text-[13px] font-normal text-muted-foreground"
          onClick={() => palette.set(true)}
          onPointerEnter={() => void loadPalette()}
          onFocus={() => void loadPalette()}
        >
          <Search />
          <span className="max-lg:sr-only">Search</span>
          <span aria-hidden className="hidden text-subtle-foreground lg:inline">
            ⌘K
          </span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 px-2 font-mono text-[13px] font-normal"
          {...look.props}
          aria-label={`Theme: ${style}`}
        >
          <Swatch />
          <span className="max-sm:hidden">{style}</span>
        </Button>
        {look.panel}
        <Button variant="ghost" size="icon-sm" className="-mr-2 shrink-0 md:hidden" {...phone.props} aria-label="Menu">
          <Menu />
        </Button>
        {phone.panel}
      </div>
      <Pending />
    </header>
  );
}

/** A thin line along the bar when the next page takes longer than a blink. */
function Pending() {
  const busy = useNavigation().state !== "idle";
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 -bottom-px h-px overflow-hidden">
      {busy && (
        <>
          <span className="sr-only">Loading</span>
          <span className="site-pending block h-full w-1/3 bg-primary" />
        </>
      )}
    </div>
  );
}

/** What the first paint shows while the page's code arrives: the bar's place and a line that moves. */
export function Starting() {
  return (
    <div className="min-h-svh bg-background">
      <div className="relative h-12 border-b border-line">
        <span className="absolute inset-x-0 -bottom-px h-px overflow-hidden">
          <span className="site-pending block h-full w-1/3 bg-primary" />
        </span>
      </div>
    </div>
  );
}

function SiteFooter() {
  return (
    <footer
      data-site-footer
      className="relative z-10 mt-auto border-t border-line bg-background px-4 py-8 font-mono text-[13px] sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-3 text-muted-foreground">
        <span className="mr-auto text-foreground max-sm:w-full">bibz/ui</span>
        {[...NAV, ...MORE].map((n) => (
          <SiteLink
            key={n.to}
            to={n.to}
            className="rounded-sm py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {n.label}
          </SiteLink>
        ))}
        <a
          href="/llms.txt"
          className="rounded-sm py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          llms.txt
        </a>
      </div>
    </footer>
  );
}

/** The animated field is the home page's alone: it mounts there and is torn down on leaving. */
function HomeField() {
  useFieldPage(0, false);
  return <SignalField />;
}

export function Frame() {
  const { pathname, search } = useLocation();
  // The Studio and the Lab fill the screen under the bar; the Lab's list of every component scrolls.
  const app = pathname.startsWith("/theme") || (pathname.startsWith("/lab") && !/[?&](shelf|view)=/.test(search));
  // These two pages have no title of their own to give.
  const page = NAV.find((n) => (n.to === "/theme" || n.to === "/lab") && pathname.startsWith(n.to));
  return (
    <div data-site-frame className="relative flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      {page && <Meta title={page.label} description={page.line} />}
      <button
        type="button"
        className="fixed top-1.5 left-2 z-50 -translate-y-16 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground focus:translate-y-0"
        onClick={() => document.querySelector<HTMLElement>("main")?.focus()}
      >
        Skip to the content
      </button>
      {pathname === "/" && <HomeField />}
      <TopBar />
      <div className="relative z-10 flex w-full flex-1 flex-col pt-12">
        <Outlet />
      </div>
      {!app && <SiteFooter />}
      <Palette />
      <ScrollRestoration />
    </div>
  );
}
