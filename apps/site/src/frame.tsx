/**
 * The site frame, in the Signal language: the top bar (logo, the field's readout on
 * the home page, sections, search, style, mode), the command palette and, on the home page
 * only, the field canvas. Every other page sits on a plain, still ground.
 */
import { lazy, Suspense, useEffect, useState } from "react";
import { NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Kbd } from "@/registry/base/ui/kbd";
import { SidebarProvider, SidebarTrigger } from "@/registry/base/ui/sidebar";
import { Menu, Search } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { DesignSwitcher } from "./design-switcher";
import { NAV } from "./nav";
import { SiteFooter } from "./page";
import { SignalField, useFieldPage } from "./signal/field";
import { Readout } from "./signal/readout";
import { ModeToggle } from "./signal/style-switch";
import { palette } from "./stores";

const CommandPalette = lazy(async () => ({ default: (await import("./command-palette")).CommandPalette }));

/** ⌘K anywhere; the palette's code arrives with the first call. */
function Palette() {
  const open = palette.use();
  const [wanted, setWanted] = useState(false);
  if (open && !wanted) setWanted(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        palette.set((o) => !o);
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

const MARK = [1, 0, 1, 1, 1, 0, 1, 0, 1].map((on, i) => ({ on, id: `m${i}` }));

function TopBar({ inComponents, home, immersive }: { inComponents: boolean; home: boolean; immersive: boolean }) {
  return (
    <header
      data-site-bar
      className={cn("fixed inset-x-0 top-0 z-30 border-b border-line bg-background", immersive && "max-sm:hidden")}
    >
      <div className="flex h-12 items-center gap-1.5 px-2.5 font-mono text-[13px] sm:gap-3 sm:px-6 lg:px-8">
        {inComponents && <SidebarTrigger aria-label="Toggle the components menu" className="-ml-1 shrink-0" />}
        <NavLink to="/" className="mr-1 flex shrink-0 items-center gap-2 font-semibold text-foreground sm:mr-2">
          <span aria-hidden className="grid grid-cols-3 gap-[2px]">
            {MARK.map((d) => (
              <span key={d.id} className={cn("size-[3px] rounded-full", d.on ? "bg-primary" : "bg-line-strong")} />
            ))}
          </span>
          bibz/ui
        </NavLink>
        {home && <Readout className="hidden xl:block" />}
        <nav aria-label="Main" className="ml-auto hidden items-center self-stretch md:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              viewTransition
              className={({ isActive }) =>
                cn(
                  "relative flex h-full items-center px-2.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  isActive &&
                    "text-foreground after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:bg-primary",
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto shrink-0 px-2 font-mono text-[13px] text-muted-foreground sm:px-2.5 md:ml-1"
          onClick={() => palette.set(true)}
          aria-label="Search components"
        >
          <Search />
          <span className="hidden lg:inline">Search</span>
          <Kbd className="hidden lg:inline-flex">⌘K</Kbd>
        </Button>
        <ModeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="shrink-0 md:hidden" aria-label="Sections">
              <Menu />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 font-mono">
            {NAV.map((n) => (
              <DropdownMenuItem key={n.to} asChild>
                <NavLink to={n.to}>{n.label}</NavLink>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

/** The animated field is the home page's alone: it mounts there and is torn down on leaving. */
function HomeField() {
  useFieldPage(0, false);
  return <SignalField />;
}

export function Frame() {
  const { pathname } = useLocation();
  const home = pathname === "/";
  const inComponents = pathname.startsWith("/components");
  // A component page on a phone is the component alone: no bar.
  const immersive = /^\/components\/[^/]+/.test(pathname);
  return (
    <SidebarProvider
      data-site-frame
      className={cn(
        "relative flex-col overflow-x-clip text-foreground",
        // Off the home page the panels sit on the sunken ground, framed by their own lines.
        home ? "bg-background" : "bg-surface-sunken",
      )}
    >
      {home && <HomeField />}
      <TopBar inComponents={inComponents} home={home} immersive={immersive} />
      <div className={cn("relative z-10 flex min-h-svh w-full flex-col pt-12", immersive && "max-sm:pt-0")}>
        <Outlet />
        {!inComponents && <SiteFooter />}
      </div>
      <Palette />
      <DesignSwitcher />
      <ScrollRestoration />
    </SidebarProvider>
  );
}
