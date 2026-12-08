/**
 * Direction A, "The Vault": the library as a place. The hero is a 3D archive
 * whose aisles are the component families and whose slabs are the components;
 * scrolling walks the camera down the aisles, and choosing a style
 * re-materialises every slab (and the real components further down).
 */
import { createTimeline, stagger, text } from "animejs";
import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { ArrowDown, ArrowRight, Moon, Sun } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { type PaletteId, SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { Poster } from "./poster";
import { AislesSection, ExitSection, MaterialsSection } from "./sections";
import { useThemeSnapshot } from "./theme-snapshot";
import { aisleAt, buildVault, cameraZ, SHOWCASED } from "./vault-layout";

const VaultScene = lazy(() => import("./scene"));

function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const update = () => setOn(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, [query]);
  return on;
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const NAV = [
  { to: "/components", label: "Components" },
  { to: "/theme", label: "Theme" },
  { to: "/docs", label: "Docs" },
  { to: "/icons", label: "Icons" },
  { to: "/fonts", label: "Fonts" },
];

function TopBar() {
  const { theme, setTheme } = useTheme();
  const dark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-6 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold type-display">
          <span className="grid size-7 place-items-center rounded-(--button-radius) bg-primary text-xs text-primary-foreground">
            bz
          </span>
          <span className="hidden sm:inline">Bibz UI</span>
        </Link>
        <nav
          aria-label="Site"
          className="flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-(--button-radius) bg-surface-raised/80 p-1 text-sm backdrop-blur surface-raised [scrollbar-width:none]"
        >
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className="shrink-0 rounded-(--button-radius) px-2.5 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <Button
          variant="ghost"
          size="icon-sm"
          className="ml-auto shrink-0 bg-surface-raised/80 backdrop-blur"
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => setTheme((t) => ({ ...t, mode: dark ? "light" : "dark" }))}
        >
          {dark ? <Sun /> : <Moon />}
        </Button>
      </div>
    </header>
  );
}

export default function Direction() {
  const { theme, setTheme } = useTheme();
  const snap = useThemeSnapshot();
  const compact = useMedia("(max-width: 640px)");
  const osReduced = useMedia("(prefers-reduced-motion: reduce)");
  const reduced = osReduced || theme.motion === "reduced";
  const vault = useMemo(() => buildVault(compact), [compact]);
  const [webgl] = useState(hasWebGL);

  const hero = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const progress = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const [aisle, setAisle] = useState(0);
  const [active, setActive] = useState(true);

  const chooseSkin = useCallback(
    (id: string) => {
      const skin = SKINS.find((s) => s.id === id);
      if (!skin) return;
      setTheme((t) => ({
        ...t,
        skin: skin.id,
        palette: ("palette" in skin ? skin.palette : "default") as PaletteId,
      }));
    },
    [setTheme],
  );

  // Scroll → progress through the vault (no React render per frame).
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = hero.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = reduced ? 0 : Math.min(1, Math.max(0, -r.top / span));
      progress.current = p;
      stage.current?.style.setProperty("--p", p.toFixed(4));
      setAisle(aisleAt(vault, cameraZ(vault, p)));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [vault, reduced]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: -((e.clientY / window.innerHeight) * 2 - 1) };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Render only while the hero is on screen and the tab is visible.
  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    let seen = true;
    const update = () => setActive(seen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      seen = e?.isIntersecting ?? true;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // The one orchestrated entrance: the headline rises out of the floor, letter by letter.
  useEffect(() => {
    const h = headline.current;
    if (!h || reduced) return;
    const split = text.splitText(h, { words: { wrap: "clip" }, chars: true });
    const tl = createTimeline({ defaults: { ease: "outExpo" } });
    tl.add(split.chars, { y: ["110%", "0%"], duration: 1100, delay: stagger(22) }).add(
      "[data-enter]",
      { opacity: [0, 1], y: [16, 0], duration: 800, delay: stagger(90) },
      "-=800",
    );
    return () => {
      tl.revert();
      split.revert();
    };
  }, [reduced]);

  const current = SKINS.find((s) => s.id === theme.skin) ?? SKINS[0];
  const here = vault.aisles[aisle];

  return (
    <div className="min-h-svh bg-background text-foreground surface-page">
      <TopBar />
      <section
        ref={hero}
        aria-label="The vault"
        className="relative"
        style={{ height: reduced ? "100svh" : compact ? "380svh" : "460svh" }}
      >
        <div ref={stage} className="sticky top-0 h-svh overflow-hidden [--p:0]">
          <div className="absolute inset-0">
            {webgl && snap ? (
              <SceneBoundary fallback={<Poster aisle={vault.aisles[0]} />}>
                <Suspense fallback={<Poster aisle={vault.aisles[0]} />}>
                  <VaultScene
                    vault={vault}
                    snap={snap}
                    progress={progress}
                    pointer={pointer}
                    reduced={reduced}
                    active={active}
                    compact={compact}
                  />
                </Suspense>
              </SceneBoundary>
            ) : (
              <Poster aisle={vault.aisles[0]} />
            )}
          </div>

          {/* A ground-coloured veil under the copy, so text stays AA over any slab. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_oklab,var(--background)_82%,transparent)_34%,transparent_62%)] opacity-[calc(1-var(--p)*6)] max-sm:bg-[linear-gradient(180deg,var(--background)_0%,color-mix(in_oklab,var(--background)_70%,transparent)_38%,transparent_58%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[linear-gradient(0deg,var(--background),transparent)]"
          />

          <div className="absolute inset-x-0 top-0 mx-auto max-w-7xl px-4 pt-24 sm:px-8 sm:pt-[18vh]">
            <div className="max-w-4xl translate-y-[calc(var(--p)*-40vh)] opacity-[calc(1-var(--p)*7)]">
              <h1
                ref={headline}
                className="max-w-[12ch] text-[clamp(2.75rem,6.3vw,6.5rem)] leading-[0.9] font-semibold tracking-tight type-display"
              >
                {SHOWCASED.length} components, one vault.
              </h1>
              <p data-enter className="mt-6 max-w-md text-lg text-pretty text-muted-foreground sm:text-xl">
                Bibz UI is a shadcn registry for React. Walk its aisles, then pick a style: every piece in here changes
                material.
              </p>
              <div data-enter className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link to="/components">
                    Browse components <ArrowRight />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/theme">Build a theme</Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Style rail: re-materialises the vault. */}
          <div className="absolute inset-x-4 bottom-4 z-10 sm:inset-x-auto sm:right-8 sm:bottom-8">
            <div
              data-enter
              className="rounded-(--card-radius) border border-line bg-surface-overlay/90 p-2 shadow-(--card-shadow) backdrop-blur-md surface-overlay"
            >
              <div className="px-2 pt-1 pb-2 text-sm text-muted-foreground">
                Material: <span className="font-medium text-foreground">{current.name}</span>
              </div>
              <div role="radiogroup" aria-label="Style" className="flex flex-wrap gap-1">
                {SKINS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={s.id === theme.skin}
                    onClick={() => chooseSkin(s.id)}
                    className={cn(
                      "rounded-(--button-radius) px-2.5 py-1.5 text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      s.id === theme.skin ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                    )}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Where you are: the aisle the camera is walking through. */}
          {!reduced && here && (
            <div className="pointer-events-none absolute top-20 right-12 z-10 text-right opacity-[calc(var(--p)*8-0.2)] max-sm:hidden">
              <div className="rounded-(--card-radius) bg-surface-overlay/85 px-4 py-3 backdrop-blur-md surface-overlay">
                <div className="text-sm text-muted-foreground tabular-nums">
                  Aisle {aisle + 1} of {vault.aisles.length}
                </div>
                <div className="text-3xl font-semibold tracking-tight type-display">{here.name}</div>
                <div className="text-sm text-muted-foreground">{here.items.length} components</div>
              </div>
            </div>
          )}

          {/* Progress through the aisles. */}
          {!reduced && (
            <div aria-hidden className="absolute top-1/2 right-4 h-48 w-px -translate-y-1/2 bg-border sm:right-6">
              <div className="absolute inset-x-0 top-0 h-[calc(var(--p)*100%)] w-px bg-primary" />
              {vault.aisles.map((a, i) => {
                const at = (vault.camStart - (a.z0 + 4)) / (vault.camStart - vault.camEnd);
                return (
                  <span
                    key={a.id}
                    className={cn(
                      "absolute -left-[3px] size-[7px] rounded-full border border-background",
                      i <= aisle ? "bg-primary" : "bg-border",
                    )}
                    style={{ top: `${Math.min(1, Math.max(0, at)) * 100}%` }}
                  />
                );
              })}
            </div>
          )}

          {!reduced && (
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-2 text-sm text-muted-foreground opacity-[calc(1-var(--p)*20)] max-lg:hidden"
            >
              <ArrowDown className="size-4 animate-bounce" /> Scroll to walk the aisles
            </div>
          )}
        </div>
      </section>

      <AislesSection aisles={vault.aisles} reduced={reduced} />
      <MaterialsSection skin={theme.skin} onSkin={chooseSkin} reduced={reduced} />
      <ExitSection />

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8 text-sm text-muted-foreground sm:px-8">
          <span>Bibz UI, the @bibz registry.</span>
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="hover:text-foreground">
              {n.label}
            </Link>
          ))}
          <Link to="/directions" className="ml-auto hover:text-foreground">
            Other directions
          </Link>
        </div>
      </footer>
    </div>
  );
}
