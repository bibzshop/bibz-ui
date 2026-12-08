/**
 * Direction C, "Atelier": the showcase as a specimen sheet. The hero is a
 * board of real components in perspective that changes style in a wave;
 * then the families with their counts, a card taken apart, and the way in.
 */
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Check, Copy, Moon, Sun } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { ENTRIES, entriesOf, FAMILIES, installCommand, isComponent } from "../../catalog";
import { Anatomy } from "./anatomy";
import { Hero } from "./board";
import { toRgb, useInView, useReducedMotion, webglAvailable } from "./hooks";

const Mark3D = lazy(() => import("./mark-3d"));

const TOTAL = ENTRIES.filter(isComponent).length;

const NAV = [
  { to: "/components", label: "Components" },
  { to: "/theme", label: "Theme" },
  { to: "/docs", label: "Docs" },
  { to: "/icons", label: "Icons" },
  { to: "/fonts", label: "Fonts" },
];

function Monogram({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-7 place-items-center rounded-(--control-radius,0.375rem) bg-foreground text-[13px] font-semibold tracking-tight text-background type-display",
        className,
      )}
    >
      bz
    </span>
  );
}

function useHtmlDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const html = document.documentElement;
    const mo = new MutationObserver(() => setDark(html.classList.contains("dark")));
    mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

function ModeToggle() {
  const { setTheme } = useTheme();
  const dark = useHtmlDark();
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

function TopBar() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-background/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-4 md:px-10">
        <Link to="/" className="mr-4 flex items-center gap-2.5 font-semibold">
          <Monogram />
          <span className="type-display">Bibz UI</span>
        </Link>
        <nav aria-label="Main" className="flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm max-sm:hidden">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className="rounded-(--control-radius,0.375rem) px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Button size="sm" variant="ghost" className="sm:hidden" asChild>
            <Link to="/components">Components</Link>
          </Button>
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}

function Families() {
  const families = FAMILIES.map((f) => ({ ...f, items: entriesOf(f.id).filter(isComponent) })).filter(
    (f) => f.items.length > 0,
  );
  const max = Math.max(...families.map((f) => f.items.length));
  return (
    <section aria-labelledby="families-title" className="border-b border-line">
      <div className="mx-auto max-w-[88rem] px-4 py-20 md:px-10 md:py-28">
        <div className="grid gap-6 md:grid-cols-[minmax(0,26rem)_1fr] md:gap-10">
          <h2
            id="families-title"
            className="text-4xl leading-[1.02] font-semibold tracking-tight type-display text-balance md:text-5xl"
          >
            {families.length} families, {TOTAL} components.
          </h2>
          <p className="max-w-[34rem] self-end leading-relaxed text-muted-foreground text-pretty">
            Each mark below is one component you can install. Primitives are the bricks; the other families are built
            from them, so they change style with them.
          </p>
        </div>
        <ol className="mt-14 border-t border-line">
          {families.map((f) => (
            <li key={f.id}>
              <Link
                to={`/components#${f.id}`}
                className="group grid grid-cols-[4.5rem_1fr] items-baseline gap-x-6 gap-y-3 border-b border-line py-6 outline-none focus-visible:bg-accent md:grid-cols-[6rem_14rem_1fr_minmax(0,22rem)] md:items-center"
              >
                <span className="text-4xl font-semibold tabular-nums tracking-tight type-display md:text-5xl">
                  {f.items.length}
                </span>
                <span className="text-lg font-medium">
                  {f.name}
                  <ArrowRight className="ml-2 inline size-4 -translate-x-1 opacity-0 transition-[opacity,transform] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
                </span>
                <span
                  aria-hidden
                  className="col-span-2 flex h-6 items-end gap-[3px] md:col-span-1"
                  style={{ maxWidth: `${(f.items.length / max) * 100}%` }}
                >
                  {f.items.map((e, i) => (
                    <span
                      key={e.name}
                      className="min-w-px flex-1 bg-line-strong transition-colors duration-300 group-hover:bg-primary"
                      style={{ height: i % 5 === 4 ? "100%" : "62%", transitionDelay: `${i * 6}ms` }}
                    />
                  ))}
                </span>
                <span className="col-span-2 text-sm leading-relaxed text-muted-foreground md:col-span-1">
                  {f.blurb}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Mark() {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, "100px");
  const reduced = useReducedMotion();
  const { theme } = useTheme();
  const [gl] = useState(webglAvailable);
  const [color, setColor] = useState<string | null>(null);
  // Read the accent once the theme has been written onto <html>.
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setColor(toRgb(getComputedStyle(document.documentElement).getPropertyValue("--primary").trim())),
    );
    return () => cancelAnimationFrame(id);
  }, [theme]);
  const fallback = (
    <div className="grid size-full place-items-center">
      <Monogram className="size-40 rounded-[2rem] text-6xl" />
    </div>
  );
  return (
    <div ref={ref} className="relative mx-auto aspect-square w-full max-w-[22rem]">
      {gl && color && !reduced ? (
        <Suspense fallback={fallback}>
          <Mark3D color={color} active={near} />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  );
}

function Install() {
  const cmd = installCommand("card");
  const [copied, setCopied] = useState(false);
  return (
    <div className="inline-flex max-w-full items-center gap-2 rounded-(--control-radius,0.5rem) border border-line bg-muted/40 py-1.5 pr-1.5 pl-4 font-mono text-sm">
      <span className="text-muted-foreground select-none">$</span>
      <code className="truncate">{cmd}</code>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={copied ? "Copied" : "Copy the command"}
        onClick={() => {
          void navigator.clipboard?.writeText(cmd).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          });
        }}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
}

function Entry() {
  return (
    <section aria-labelledby="entry-title">
      <div className="mx-auto grid max-w-[88rem] items-center gap-10 px-4 py-20 md:grid-cols-[1fr_auto] md:px-10 md:py-28">
        <div className="min-w-0">
          <h2
            id="entry-title"
            className="max-w-[40rem] text-4xl leading-[1.02] font-semibold tracking-tight type-display text-balance md:text-6xl"
          >
            Open the browser, take what you need.
          </h2>
          <p className="mt-5 max-w-[34rem] leading-relaxed text-muted-foreground text-pretty">
            Every component has a live preview, its variants, its props and the one command that copies it into your
            project. Then make the style yours in the theme builder: colours, style, icons and fonts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/components">
                Browse {TOTAL} components <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/theme">Build a theme</Link>
            </Button>
          </div>
          <div className="mt-8">
            <Install />
          </div>
        </div>
        <Mark />
      </div>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground md:px-10">
          <span className="flex items-center gap-2">
            <Monogram className="size-5 text-[10px]" /> Bibz UI
          </span>
          <span>React 19, Tailwind 4, Radix. Installed by copy from the @bibz registry.</span>
          <a href="/llms.txt" className="underline-offset-4 hover:text-foreground hover:underline md:ml-auto">
            llms.txt
          </a>
        </div>
      </footer>
    </section>
  );
}

export default function Direction() {
  return (
    <div className="min-h-svh bg-background text-foreground surface-page" style={{ fontFamily: "var(--type-body)" }}>
      <TopBar />
      <main>
        <Hero />
        <Families />
        <Anatomy />
        <Entry />
      </main>
    </div>
  );
}
