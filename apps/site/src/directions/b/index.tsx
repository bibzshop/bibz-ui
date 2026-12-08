/**
 * Direction B, "Signal": the page is cut out of one living dither field. The
 * headline assembles out of its cells, the pointer is a magnet in it, the
 * scroll moves it through four regimes (noise, scanlines, a ray-marched solid,
 * a ray-marched terrain), and switching the Bibz style changes the marks it is
 * drawn with while the real components beside it reprint.
 */
import { animate, splitText, stagger } from "animejs";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/base/ui/card";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { Progress } from "@/registry/base/ui/progress";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Moon, Sun } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { motionAllowed } from "@/registry/fx/lib/dither-kit/theme-watch";
import { ENTRIES, entriesOf, FAMILIES, isComponent } from "../../catalog";
import type { FieldHandle } from "./field/engine";
import { lookOf, REGIMES } from "./looks";
import { Print } from "./print";

const COMPONENTS = ENTRIES.filter(isComponent);
const SHOWN = FAMILIES.filter((f) => entriesOf(f.id).some(isComponent));
const NAV = [
  { to: "/components", label: "Components" },
  { to: "/theme", label: "Theme" },
  { to: "/docs", label: "Docs" },
  { to: "/icons", label: "Icons" },
  { to: "/fonts", label: "Fonts" },
];

/** The dotted type the headline wears until the field takes over (and for good without WebGL). */
const DOTTED: CSSProperties = {
  backgroundImage: "radial-gradient(circle at center, var(--primary) 0 36%, transparent 41%)",
  backgroundSize: "0.055em 0.055em",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

function useStyleSwitch() {
  const { theme, setTheme } = useTheme();
  const pick = (id: SkinId) => {
    const skin = SKINS.find((s) => s.id === id);
    setTheme((t) => ({
      ...t,
      skin: id,
      palette: (skin && "palette" in skin ? skin.palette : "default") as typeof t.palette,
      fonts: { body: "style", display: "style", code: "style" },
    }));
  };
  return { skin: theme.skin, pick };
}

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

const MARK = [1, 0, 1, 1, 1, 0, 1, 0, 1].map((on, i) => ({ on, id: `m${i}` }));

/** The instrument in the top bar: what the field is doing right now. */
function Readout({ regime, marks }: { regime: number; marks: string }) {
  return (
    <p className="hidden min-w-0 truncate text-muted-foreground lg:block">
      field <span className="text-foreground">{REGIMES[regime] ?? REGIMES[0]}</span>
      <span className="px-2 text-line">/</span>
      marks <span className="text-foreground">{marks}</span>
    </p>
  );
}

function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-line bg-background">
      <div className="flex h-12 items-center gap-4 px-4 font-mono text-[13px] sm:px-8">
        <Link to="/" className="mr-4 flex shrink-0 items-center gap-2 font-semibold text-foreground">
          <span aria-hidden className="grid grid-cols-3 gap-[2px]">
            {MARK.map((d) => (
              <span key={d.id} className={cn("size-[3px] rounded-full", d.on ? "bg-primary" : "bg-line")} />
            ))}
          </span>
          bibz/ui
        </Link>
        {children}
        <nav aria-label="Main" className="flex min-w-0 flex-1 items-center overflow-x-auto sm:justify-end">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="shrink-0 px-2 py-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <ModeToggle />
      </div>
    </header>
  );
}

function StylePicker({ compact = false }: { compact?: boolean }) {
  const { skin, pick } = useStyleSwitch();
  if (compact) {
    return (
      <div role="group" aria-label="Design style" className="flex flex-wrap items-center gap-1">
        {SKINS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={skin === s.id}
            onClick={() => pick(s.id)}
            className={cn(
              "px-2.5 py-1 font-mono text-[13px] text-muted-foreground transition-colors hover:text-foreground",
              skin === s.id && "bg-primary text-primary-foreground hover:text-primary-foreground",
            )}
          >
            {s.name.toLowerCase()}
          </button>
        ))}
      </div>
    );
  }
  return (
    <ul aria-label="Design style" className="grid gap-px border border-line bg-line sm:grid-cols-2">
      {SKINS.map((s) => {
        const look = lookOf(s.id);
        const on = skin === s.id;
        return (
          <li key={s.id} className="bg-background">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => pick(s.id)}
              className={cn(
                "grid h-full w-full content-start gap-1 p-4 text-left transition-colors hover:bg-accent",
                on && "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-xl font-semibold type-display">{s.name}</span>
                <span className={cn("font-mono text-xs text-muted-foreground", on && "text-primary-foreground")}>
                  {look.marks}
                </span>
              </span>
              <span className={cn("text-sm text-muted-foreground", on && "text-primary-foreground")}>
                {s.description}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ReleaseCard() {
  const [rollout, setRollout] = useState([40]);
  return (
    <Card className="gap-5 py-5">
      <CardHeader>
        <CardTitle>Release 2.4</CardTitle>
        <CardDescription>Ships to three regions on merge.</CardDescription>
        <CardAction>
          <Badge>Ready</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="b-notify">Notify the team</Label>
          <Switch id="b-notify" defaultChecked />
        </div>
        <div className="grid gap-2.5">
          <div className="flex justify-between text-sm">
            <span>Rollout</span>
            <span className="font-mono text-muted-foreground tabular-nums">{rollout[0]}%</span>
          </div>
          <Slider value={rollout} onValueChange={setRollout} max={100} step={5} aria-label="Rollout" />
        </div>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline" size="sm">
          Hold
        </Button>
        <Button size="sm">Ship it</Button>
      </CardFooter>
    </Card>
  );
}

const TASKS = [
  { id: "b-t1", label: "Audit the empty states", done: true },
  { id: "b-t2", label: "Check contrast in dark mode", done: true },
  { id: "b-t3", label: "Ship the new tokens", done: false },
];

function TeamPanel() {
  return (
    <Card className="gap-5 py-5">
      <CardHeader>
        <CardTitle>Design review</CardTitle>
        <CardDescription>Four people, due Friday.</CardDescription>
        <CardAction>
          <AvatarGroup>
            {["LZ", "MA", "TK", "RB"].map((n) => (
              <Avatar key={n} className="size-7">
                <AvatarFallback className="text-[11px]">{n}</AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Tabs defaultValue="tasks">
          <TabsList>
            <TabsTrigger value="tasks">Tasks</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
          <TabsContent value="tasks" className="grid gap-3 pt-2">
            {TASKS.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <Checkbox id={t.id} defaultChecked={t.done} />
                <Label htmlFor={t.id} className="font-normal">
                  {t.label}
                </Label>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="notes" className="pt-2">
            <Input aria-label="Note" placeholder="Add a note for the team" />
          </TabsContent>
        </Tabs>
        <div className="grid gap-2">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span className="font-mono text-muted-foreground">2 of 3</span>
          </div>
          <Progress value={66} aria-label="Progress" />
        </div>
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        <Badge variant="secondary">design</Badge>
        <Badge variant="outline">v2</Badge>
        <Button size="sm" className="ml-auto">
          Approve
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function DirectionB() {
  const { skin } = useStyleSwitch();
  const look = lookOf(skin);
  const canvas = useRef<HTMLCanvasElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const lead = useRef<HTMLParagraphElement>(null);
  const leadPanel = useRef<HTMLDivElement>(null);
  const heroCard = useRef<HTMLDivElement>(null);
  const solid = useRef<HTMLDivElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const [ready, setReady] = useState(false);
  const [regime, setRegime] = useState(0);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 640);

  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // The field: loaded after the first paint, in its own chunk.
  useEffect(() => {
    let handle: FieldHandle | null = null;
    let cancelled = false;
    void import("./field/engine").then(({ startField }) => {
      const el = canvas.current;
      if (cancelled || !el) return;
      handle = startField(
        el,
        {
          headline: () =>
            headline.current
              ? { el: headline.current, lines: window.innerWidth < 640 ? ["BIBZ", "UI"] : ["BIBZ UI"] }
              : null,
          calm: () => [leadPanel.current, heroCard.current].filter((x): x is HTMLDivElement => x !== null),
          solid: () => solid.current,
          sections: () => sections.current.filter((x): x is HTMLElement => x !== null),
          onRegime: setRegime,
        },
        () => setReady(true),
      );
    });
    return () => {
      cancelled = true;
      handle?.destroy();
    };
  }, []);

  // The lead types itself in while the headline assembles.
  useEffect(() => {
    const el = lead.current;
    if (!el || !motionAllowed(el)) return;
    const split = splitText(el, { chars: true });
    const anim = animate(split.chars, { opacity: [0, 1], duration: 1, delay: stagger(16, { start: 450 }) });
    return () => {
      anim.revert();
      split.revert();
    };
  }, []);

  const section = (i: number) => (el: HTMLElement | null) => {
    sections.current[i] = el;
  };

  return (
    <div className="relative min-h-svh overflow-x-clip bg-background text-foreground">
      {/* Static field: what shows while the GPU code loads, and all there is without WebGL. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none fixed inset-0 z-0 transition-opacity duration-700",
          ready ? "opacity-0" : "opacity-100",
        )}
        style={{
          backgroundImage:
            "radial-gradient(circle at center, color-mix(in oklab, var(--foreground) 26%, transparent) 0 1.4px, transparent 1.8px)",
          backgroundSize: "11px 11px",
          maskImage: "radial-gradient(ellipse 80% 70% at 70% 45%, black, transparent)",
        }}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className={cn(
          "pointer-events-none fixed inset-0 z-0 size-full transition-opacity duration-500",
          ready ? "opacity-100" : "opacity-0",
        )}
      />

      <TopBar>
        <Readout regime={regime} marks={look.marks} />
      </TopBar>

      <main className="relative z-10">
        {/* Regime 0, noise: the headline assembles out of the field. */}
        <section ref={section(0)} aria-labelledby="b-title" className="flex min-h-svh flex-col pt-12">
          <h1
            id="b-title"
            ref={headline}
            aria-label="Bibz UI"
            className="mx-4 mt-[4svh] flex h-[28svh] flex-col justify-center font-extrabold leading-[0.82] tracking-tight type-display sm:mx-8 sm:h-[36svh]"
            style={{
              fontSize: narrow ? "min(36vw, 14svh)" : "min(19.5vw, 30svh)",
              ...(ready ? { color: "transparent" } : DOTTED),
            }}
          >
            {narrow ? (
              <>
                <span>BIBZ</span>
                <span>UI</span>
              </>
            ) : (
              <span className="whitespace-nowrap">BIBZ UI</span>
            )}
          </h1>

          <div className="mt-auto grid items-end gap-2 px-4 pt-6 sm:px-8 lg:grid-cols-12">
            <div ref={leadPanel} className="bg-background p-6 sm:px-8 sm:py-7 lg:col-span-7 xl:col-span-6">
              <p
                ref={lead}
                className="max-w-[24ch] text-[clamp(1.6rem,2.8vw,2.5rem)] leading-[1.06] tracking-tight type-display"
              >
                React components that change their whole look with one switch.
              </p>
              <p className="mt-4 max-w-[58ch] font-mono text-[13px] leading-relaxed text-muted-foreground">
                {COMPONENTS.length} components in the <span className="text-foreground">@bibz</span> shadcn registry, on
                Radix and Tailwind 4. Move the pointer through the field, then pick a style: the field redraws itself
                and every component on this page follows.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button size="lg" asChild>
                  <Link to="/components">Browse components</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/theme">Build a theme</Link>
                </Button>
              </div>
            </div>
            <div ref={heroCard} className="lg:col-span-4 lg:col-start-9">
              <Print printKey={skin} delay={ready ? 0 : 1500}>
                <ReleaseCard />
              </Print>
            </div>
          </div>

          <div className="mx-4 mt-2 mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 bg-background px-4 py-2.5 sm:mx-8">
            <span className="font-mono text-[13px] text-muted-foreground">Style</span>
            <StylePicker compact />
          </div>
        </section>

        {/* Regime 1, scanlines: the families, with the field running through the gaps. */}
        <section ref={section(1)} aria-labelledby="b-families" className="py-24 sm:py-36">
          <div className="px-4 sm:px-8 lg:grid lg:grid-cols-12">
            <div className="flex flex-col gap-2 lg:col-span-10 lg:col-start-3">
              <header className="bg-background p-6 sm:p-10">
                <h2
                  id="b-families"
                  className="max-w-[16ch] text-[clamp(2.2rem,5.4vw,5rem)] leading-[0.95] tracking-tight type-display"
                >
                  {COMPONENTS.length} components in {SHOWN.length} families.
                </h2>
                <p className="mt-4 max-w-[60ch] text-muted-foreground">
                  Every name below opens its page: a live preview, the props, and the line that installs it.
                </p>
              </header>
              {SHOWN.map((f) => {
                const items = entriesOf(f.id);
                return (
                  <article
                    key={f.id}
                    className="grid gap-x-10 gap-y-4 bg-background p-6 sm:p-8 md:grid-cols-[8rem_minmax(0,15rem)_minmax(0,1fr)]"
                  >
                    <Link
                      to={`/components#${f.id}`}
                      className="text-[clamp(3.4rem,6vw,5.5rem)] leading-[0.8] font-semibold tabular-nums tracking-tight transition-colors type-display hover:text-primary"
                      aria-label={`${items.length} ${f.name} components`}
                    >
                      {items.length}
                    </Link>
                    <div>
                      <h3 className="text-xl font-semibold type-display">{f.name}</h3>
                      <p className="mt-1.5 text-sm text-muted-foreground">{f.blurb}</p>
                    </div>
                    <ul className="flex flex-wrap content-start gap-x-3 gap-y-1 font-mono text-xs leading-5">
                      {items.map((e) => (
                        <li key={e.name}>
                          <Link
                            to={`/components/${e.name}`}
                            className="text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                          >
                            {e.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Regime 2, solid: the style switch on real components, beside a window onto a dithered object. */}
        <section ref={section(2)} aria-labelledby="b-styles" className="px-4 py-24 sm:px-8 sm:py-36">
          <div className="grid gap-2 lg:grid-cols-12">
            <div className="flex flex-col bg-background p-6 sm:p-10 lg:col-span-6">
              <h2
                id="b-styles"
                className="max-w-[14ch] text-[clamp(2.2rem,5.4vw,5rem)] leading-[0.95] tracking-tight type-display"
              >
                Same components, six design languages.
              </h2>
              <p className="mt-4 mb-8 max-w-[56ch] text-muted-foreground">
                A style sets surfaces, shapes, depth, type and motion. Picking one here switches the Bibz theme for the
                whole site: the field changes the marks it draws with, and the panels reprint in the new style.
              </p>
              <StylePicker />
            </div>
            <div className="grid gap-2 lg:col-span-6 lg:grid-rows-[minmax(24rem,1fr)_auto]">
              <div ref={solid} className="relative min-h-[min(80vw,26rem)]">
                <p className="absolute bottom-3 left-3 bg-background px-2.5 py-1 font-mono text-xs text-muted-foreground">
                  {look.object}, drawn in {look.marks}
                </p>
              </div>
              <div className="bg-background p-4 sm:p-6">
                <Print printKey={skin}>
                  <TeamPanel />
                </Print>
              </div>
            </div>
          </div>
        </section>

        {/* Regime 3, terrain: where to go next. */}
        <section ref={section(3)} aria-labelledby="b-browse" className="flex min-h-svh flex-col pt-24">
          <div className="mx-4 bg-background p-6 sm:mx-8 sm:p-10">
            <h2 id="b-browse" className="sr-only">
              Start
            </h2>
            <Link
              to="/components"
              className="block max-w-[12ch] text-[clamp(2.8rem,9vw,8.5rem)] leading-[0.88] font-semibold tracking-tight transition-colors type-display hover:text-primary"
            >
              Browse {COMPONENTS.length} components
            </Link>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link to="/theme">Build a theme</Link>
              </Button>
              <code className="max-w-full overflow-x-auto bg-muted px-3 py-2 font-mono text-[13px] text-foreground">
                npx shadcn@latest add @bibz/button
              </code>
            </div>
          </div>
          <div className="min-h-[50svh] flex-1" />
          <footer className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line bg-background px-4 py-5 font-mono text-xs text-muted-foreground sm:px-8">
            <span className="text-foreground">Bibz UI</span>
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className="hover:text-foreground">
                {n.label}
              </Link>
            ))}
            <Link to="/directions" className="hover:text-foreground sm:ml-auto">
              Other directions
            </Link>
          </footer>
        </section>
      </main>

    </div>
  );
}
