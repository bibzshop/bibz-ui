import { Link } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Bot, Boxes, Palette, Sparkles, Table } from "@/registry/core/lib/icons";
import { useTheme, withStyle } from "@/registry/core/lib/theme";
import { SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { Dither } from "@/registry/fx/ui/dither";
import { DitherLogo } from "@/registry/fx/ui/dither-logo";
import { ENTRIES, FAMILIES, isComponent } from "../catalog";
import { PRESETS } from "../presets";

const FAMILY_ICON = { base: Boxes, ai: Bot, data: Table, fx: Sparkles, gantt: Table } as const;

export function HomePage() {
  const { theme, setTheme } = useTheme();
  const components = ENTRIES.filter(isComponent);
  return (
    <main>
      <section className="relative overflow-hidden border-b border-line">
        <Dither opacity={0.55} className="[mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-24 sm:py-32 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface-raised/70 px-3 py-1 text-xs text-muted-foreground surface-raised">
              <span className="size-1.5 rounded-full bg-primary" /> shadcn registry{" "}
              <span className="font-mono">@bibz</span>
            </div>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold tracking-tight type-display sm:text-6xl">
              One component library, every project.
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
              {components.length} components on shadcn and Radix, with a theme on four axes: colours, design style, icon
              set and fonts. Install them by copy with the shadcn CLI, or import them from <code>@bibzshop/ui</code>.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link to="/components">
                  Browse components <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/theme">
                  <Palette /> Build a theme
                </Link>
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Try a style:</span>
              {SKINS.filter((s) => s.id !== "nothing").map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setTheme((t) => withStyle(t, s.id))}
                  className={cn(
                    "rounded-pill border border-line px-3 py-1 transition-colors hover:bg-accent",
                    theme.skin === s.id && "border-primary bg-primary text-primary-foreground hover:bg-primary",
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          <DitherLogo text="BIBZ" pitch={14} className="hidden lg:block" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-2xl font-semibold type-display">Families</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FAMILIES.filter((f) => f.id in FAMILY_ICON).map((f) => {
            const Icon = FAMILY_ICON[f.id as keyof typeof FAMILY_ICON];
            const count = ENTRIES.filter((e) => e.family === f.id).length;
            return (
              <Link
                key={f.id}
                to={`/components#${f.id}`}
                className="rounded-(--card-radius) border border-line bg-card p-5 surface-card shadow-(--card-shadow) lift"
              >
                <Icon className="size-5 text-primary" />
                <div className="mt-3 font-medium">
                  {f.name} <span className="text-sm text-muted-foreground">{count}</span>
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{f.blurb}</div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16">
        <h2 className="text-2xl font-semibold type-display">Themes</h2>
        <p className="mt-1 text-muted-foreground">A theme is a named mix of the four axes. Click one to wear it.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRESETS.map(({ id, theme: preset }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(preset)}
              className="rounded-(--card-radius) border border-line bg-card p-5 text-left surface-card shadow-(--card-shadow) lift"
            >
              <div className="font-medium">{preset.name}</div>
              <div className="mt-1 text-sm text-muted-foreground">
                {preset.skin} · {preset.palette} · {preset.icons.set} · {preset.mode}
              </div>
              <div className="mt-3 font-mono text-xs text-muted-foreground">@bibz/preset-{id}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-surface-base surface-base">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:grid-cols-3">
          <div>
            <h3 className="font-semibold type-display">By copy</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Declare <code className="font-mono">@bibz</code> in <code className="font-mono">components.json</code>,
              then <code className="font-mono">npx shadcn add @bibz/button</code>. The code is yours.
            </p>
          </div>
          <div>
            <h3 className="font-semibold type-display">By import</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              <code className="font-mono">@bibzshop/ui</code> ships the same sources, one entry per family, for a
              project that follows updates.
            </p>
          </div>
          <div>
            <h3 className="font-semibold type-display">For agents</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              <a className="underline underline-offset-4" href="/llms.txt">
                llms.txt
              </a>{" "}
              lists every item in one line, and the shadcn MCP server reads <code className="font-mono">@bibz</code>.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
