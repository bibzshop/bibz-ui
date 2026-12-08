import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Moon, Palette, Sun } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { useTheme } from "@/registry/core/lib/theme";

function ModeToggle() {
  const { theme, setTheme } = useTheme();
  const dark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme((t) => ({ ...t, mode: dark ? "light" : "dark" }))}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}

const nav = [
  { to: "/components", label: "Components" },
  { to: "/theme", label: "Theme builder" },
  { to: "/icons", label: "Icons" },
  { to: "/fonts", label: "Fonts" },
  { to: "/docs", label: "Docs" },
];

export function Layout() {
  return (
    <div className="min-h-svh bg-background text-foreground surface-page">
      <header className="sticky top-0 z-40 border-b border-line bg-surface-base/85 surface-base backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold type-display">
            <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground text-xs">
              bz
            </span>
            Bibz UI
          </NavLink>
          <nav className="flex items-center gap-1 text-sm">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground",
                    isActive && "bg-accent text-accent-foreground",
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild>
              <NavLink to="/theme">
                <Palette /> Theme
              </NavLink>
            </Button>
            <ModeToggle />
          </div>
        </div>
      </header>
      <Outlet />
      <ScrollRestoration />
    </div>
  );
}
