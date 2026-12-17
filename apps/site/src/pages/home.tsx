/**
 * The home page, in the Signal direction: the page is cut out of one living
 * dither field. The headline assembles out of its cells, the pointer is a
 * magnet in it, the scroll moves it through its regimes (noise, scanlines, a
 * ray-marched solid, a ray-marched terrain), and switching the Bibz style
 * changes the marks it is drawn with while the real components reprint.
 */
import { animate, splitText, stagger } from "animejs";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { useTheme } from "@/registry/core/lib/theme";
import { SKINS } from "@/registry/core/lib/theme-options";
import { motionAllowed } from "@/registry/fx/lib/dither-kit/theme-watch";
import { COMPONENTS, SECTIONS, SHELVES, shelfItems } from "../catalog";
import { CopyButton } from "../code-block";
import { PartsList } from "../exploded/anatomy";
import { type ExplodedPart, ExplodedView, partComponent } from "../exploded/exploded-view";
import { useMedia, useReducedMotion } from "../hooks";
import { PRESETS } from "../presets";
import { useFieldCalm, useFieldReady, useFieldSection, useFieldSolid } from "../signal/field";
import { KineticHeadline } from "../signal/headline";
import { lookOf } from "../signal/looks";
import { Print } from "../signal/print";
import { StyleGrid, StyleStrip } from "../signal/style-switch";
import { PublishCard, ReleaseCard, TeamPanel } from "./home-panels";

const H2 = "text-[clamp(2.2rem,5.4vw,5rem)] leading-[0.95] tracking-tight type-display";
const INSTALL = "npx shadcn@latest add @bibz/button";

function Hero() {
  const { theme } = useTheme();
  const ready = useFieldReady();
  const section = useRef<HTMLElement>(null);
  const lead = useRef<HTMLParagraphElement>(null);
  const leadPanel = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useFieldSection(section, 0);
  useFieldCalm(leadPanel);
  useFieldCalm(card);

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

  return (
    <section ref={section} aria-labelledby="home-title" className="flex min-h-[calc(100svh-3rem)] flex-col">
      <KineticHeadline
        id="home-title"
        wide={["BIBZ UI"]}
        narrow={["BIBZ", "UI"]}
        className="mx-4 mt-[4svh] h-[28svh] sm:mx-8 sm:h-[36svh]"
      />
      <div className="mt-auto grid items-end gap-2 px-2 pt-6 sm:px-8 lg:grid-cols-12">
        <div ref={leadPanel} className="bg-background p-6 sm:px-8 sm:py-7 lg:col-span-7 xl:col-span-6">
          <p
            ref={lead}
            className="max-w-[24ch] text-[clamp(1.6rem,2.8vw,2.5rem)] leading-[1.06] tracking-tight type-display"
          >
            React components that change their whole look with one switch.
          </p>
          <p className="mt-4 max-w-[58ch] font-mono text-[13px] leading-relaxed text-muted-foreground">
            {COMPONENTS.length} components in the <span className="text-foreground">@bibz</span> shadcn registry, on
            Radix and Tailwind 4. Move the pointer through the field, then pick a style: the field redraws itself and
            every component on this site follows.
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
        <div ref={card} className="lg:col-span-4 lg:col-start-9">
          <Print printKey={theme.skin} delay={ready ? 0 : 1500}>
            <ReleaseCard />
          </Print>
        </div>
      </div>
      <div className="mx-2 mt-2 mb-2 flex flex-wrap items-center gap-x-4 gap-y-2 bg-background px-4 py-2.5 sm:mx-8">
        <span className="font-mono text-[13px] text-muted-foreground">Style</span>
        <StyleStrip />
      </div>
    </section>
  );
}

const LAYERS = [
  {
    name: "Primitives",
    line: "Radix, Base UI or UI SDK under every component: same names, props and look.",
    to: "/docs",
  },
  {
    name: "Style",
    line: `One of ${SKINS.length} design languages: colours, lines, shapes, type, depth.`,
    to: "/theme",
  },
  { name: "Material", line: "What surfaces are made of: glass, liquid, pixel, holo, riso, paper, clay.", to: "/theme" },
  { name: "Animation", line: "How everything moves: calm, spring, cinema, glitch, or your own spec.", to: "/theme" },
  {
    name: "Atmosphere",
    line: "A backdrop and textures that reach the page, the cards, the buttons, the charts: grain, dots, pixels.",
    to: "/theme",
  },
  {
    name: "Components",
    line: `${COMPONENTS.length} parts you compose; they get every layer above for free.`,
    to: "/components",
  },
] as const;

/** The whole model in one glance: each layer is plain data, and a theme is a JSON of them. */
function Layers() {
  const section = useRef<HTMLElement>(null);
  useFieldSection(section, 1);
  return (
    <section ref={section} aria-labelledby="home-layers" className="px-2 py-16 sm:px-8 sm:py-24">
      <div className="bg-background p-6 sm:p-10 lg:mx-auto lg:max-w-4xl">
        <h2 id="home-layers" className="text-[clamp(1.8rem,3.2vw,2.75rem)] leading-[1] tracking-tight type-display">
          A theme is a stack of layers.
        </h2>
        <p className="mt-3 max-w-[56ch] text-muted-foreground">
          Each layer is plain JSON and changes every component at once. Mix them in the studio, or hand the JSON to an
          agent.
        </p>
        <ol className="mt-6 divide-y divide-line border border-line">
          {LAYERS.map((layer, i) => (
            <li key={layer.name}>
              <Link
                to={layer.to}
                className="group grid grid-cols-[2rem_8rem_minmax(0,1fr)] items-baseline gap-x-3 px-4 py-3 transition-colors hover:bg-muted sm:grid-cols-[2rem_9rem_minmax(0,1fr)_auto]"
              >
                <span className="font-mono text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="font-semibold type-display">{layer.name}</span>
                <span className="text-sm text-muted-foreground">{layer.line}</span>
                <span className="hidden font-mono text-xs text-muted-foreground group-hover:text-primary sm:block">
                  {layer.to}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Catalogue() {
  const section = useRef<HTMLElement>(null);
  useFieldSection(section, 1);
  return (
    <section ref={section} aria-labelledby="home-shelves" className="py-24 sm:py-36">
      <div className="px-2 sm:px-8 lg:grid lg:grid-cols-12">
        <div className="flex flex-col gap-2 lg:col-span-10 lg:col-start-3">
          <header className="bg-background p-6 sm:p-10">
            <h2 id="home-shelves" className={`max-w-[16ch] ${H2}`}>
              {COMPONENTS.length} components on {SHELVES.length} shelves.
            </h2>
            <p className="mt-4 max-w-[60ch] text-muted-foreground">
              Primitives sorted by what they are for, the compositions built from them, and the specialised families.
              Every name below opens its page: a live preview, its anatomy, the props, and the line that installs it.
            </p>
          </header>
          {SECTIONS.map((heading) => (
            <div key={heading} className="flex flex-col gap-2">
              <h3 className="mt-6 w-fit bg-background px-4 py-2 font-mono text-[13px] text-muted-foreground">
                {heading}
              </h3>
              {SHELVES.filter((s) => s.section === heading).map((shelf) => {
                const items = shelfItems(shelf);
                if (items.length === 0) return null;
                return (
                  <article
                    key={shelf.id}
                    className="grid gap-x-10 gap-y-4 bg-background p-6 sm:p-8 md:grid-cols-[7rem_minmax(0,15rem)_minmax(0,1fr)]"
                  >
                    <Link
                      to={`/components?shelf=${shelf.id}`}
                      className="text-[clamp(3.2rem,5.4vw,5rem)] leading-[0.8] font-semibold tabular-nums tracking-tight transition-colors type-display hover:text-primary"
                      aria-label={`${items.length} components on the ${shelf.name} shelf`}
                    >
                      {items.length}
                    </Link>
                    <div>
                      <h4 className="text-xl font-semibold type-display">{shelf.name}</h4>
                      <p className="mt-1.5 text-sm text-muted-foreground">{shelf.blurb}</p>
                    </div>
                    <ul className="flex flex-wrap content-start gap-x-3 gap-y-1 font-mono text-xs leading-5">
                      {items.slice(0, 14).map((e) => (
                        <li key={e.name}>
                          <Link
                            to={`/components/${e.name}`}
                            className="text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                          >
                            {e.name}
                          </Link>
                        </li>
                      ))}
                      {items.length > 14 && (
                        <li>
                          <Link
                            to={`/components?shelf=${shelf.id}`}
                            className="text-foreground underline-offset-4 hover:underline"
                          >
                            +{items.length - 14} more
                          </Link>
                        </li>
                      )}
                    </ul>
                  </article>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** One real card, taken apart in depth; scrolling through the section puts it back together. */
function AnatomySection() {
  const reduced = useReducedMotion();
  const wide = useMedia("(min-width: 768px)");
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [parts, setParts] = useState<readonly ExplodedPart[]>([]);
  const [active, setActive] = useState<string | null>(null);
  useFieldSection(section, 1);
  useFieldCalm(stage);
  const scrolled = wide && !reduced;
  return (
    <section ref={section} aria-labelledby="home-anatomy" className="relative md:h-[230svh]">
      <div className="grid items-center gap-2 px-2 py-12 sm:px-8 md:sticky md:top-12 md:h-[calc(100svh-3rem)] md:grid-cols-[minmax(0,30rem)_1fr] md:py-0">
        <div className="bg-background p-6 sm:p-10">
          <h2 id="home-anatomy" className="text-[clamp(2rem,3.6vw,3.25rem)] leading-[0.98] tracking-tight type-display">
            Built from parts you can replace.
          </h2>
          <p className="mt-4 max-w-[46ch] text-pretty text-muted-foreground">
            A card is not one component. Each part takes a <code className="font-mono text-foreground">className</code>,
            passes its props through and names itself with a{" "}
            <code className="font-mono text-foreground">data-slot</code>. Keep the header, swap the footer, put a chart
            where the content was. Every component page has this view.
          </p>
          <PartsList
            parts={parts}
            active={active}
            onActiveChange={setActive}
            format={(name) => `<${partComponent(name)}>`}
            className="mt-6 border border-line py-2"
          />
        </div>
        <div ref={stage} className="min-w-0">
          <ExplodedView
            trigger={scrolled ? "scroll" : "manual"}
            amount={0.6}
            scrollRef={section}
            active={active}
            onActiveChange={setActive}
            onParts={setParts}
            className="h-[26rem] md:h-[34rem]"
          >
            <PublishCard />
          </ExplodedView>
        </div>
      </div>
    </section>
  );
}

function Styles() {
  const { theme, setTheme } = useTheme();
  const section = useRef<HTMLElement>(null);
  const solid = useRef<HTMLDivElement>(null);
  const look = lookOf(theme.skin);
  useFieldSection(section, 2);
  useFieldSolid(solid);
  return (
    <section ref={section} aria-labelledby="home-styles" className="px-2 py-24 sm:px-8 sm:py-36">
      <div className="grid gap-2 lg:grid-cols-12">
        <div className="flex flex-col bg-background p-6 sm:p-10 lg:col-span-6">
          <h2 id="home-styles" className={`max-w-[14ch] ${H2}`}>
            Same components, {SKINS.length} design languages.
          </h2>
          <p className="mt-4 mb-8 max-w-[56ch] text-muted-foreground">
            A style sets surfaces, shapes, depth, type and motion. Picking one here switches the Bibz theme for the
            whole site: the field changes the marks it draws with, and the panels reprint in the new style.
          </p>
          <StyleGrid />
          <h3 className="mt-8 font-mono text-[13px] text-muted-foreground">Or wear a ready-made theme</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRESETS.map(({ id, theme: preset }) => (
              <Button
                key={id}
                variant="outline"
                size="sm"
                title={`${preset.skin}, ${preset.palette}, ${preset.icons.set} icons, ${preset.mode}`}
                onClick={() => setTheme(preset)}
              >
                {preset.name}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid gap-2 lg:col-span-6 lg:grid-rows-[minmax(24rem,1fr)_auto]">
          <div ref={solid} className="relative min-h-[min(80vw,26rem)]">
            <p className="absolute bottom-3 left-3 bg-background px-2.5 py-1 font-mono text-xs text-muted-foreground">
              {look.object}, drawn in {look.marks}
            </p>
          </div>
          <div className="bg-background p-4 sm:p-6">
            <Print printKey={theme.skin}>
              <TeamPanel />
            </Print>
          </div>
        </div>
      </div>
    </section>
  );
}

const WAYS = [
  {
    title: "By copy",
    body: (
      <>
        Declare <code className="font-mono text-foreground">@bibz</code> in{" "}
        <code className="font-mono text-foreground">components.json</code>, then add what you need with the shadcn CLI.
        The code is yours.
      </>
    ),
  },
  {
    title: "By import",
    body: (
      <>
        <code className="font-mono text-foreground">@bibzshop/ui</code> ships the same sources, one entry per family,
        for a project that follows updates.
      </>
    ),
  },
  {
    title: "For agents",
    body: (
      <>
        <a className="text-foreground underline underline-offset-4" href="/llms.txt">
          llms.txt
        </a>{" "}
        lists every item in one line, and the shadcn MCP server reads{" "}
        <code className="font-mono text-foreground">@bibz</code>.
      </>
    ),
  },
];

function Start() {
  const section = useRef<HTMLElement>(null);
  useFieldSection(section, 3);
  return (
    <section ref={section} aria-labelledby="home-start" className="flex min-h-svh flex-col gap-2 px-2 pt-24 sm:px-8">
      <div className="bg-background p-6 sm:p-10">
        <h2 id="home-start" className="sr-only">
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
            <Link to="/docs">Get started</Link>
          </Button>
          <div className="flex max-w-full items-center gap-1 bg-muted py-1 pr-1 pl-3 font-mono text-[13px]">
            <code className="overflow-x-auto whitespace-nowrap">{INSTALL}</code>
            <CopyButton text={INSTALL} />
          </div>
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        {WAYS.map((w) => (
          <div key={w.title} className="bg-background p-6 sm:p-8">
            <h3 className="text-xl font-semibold type-display">{w.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{w.body}</p>
          </div>
        ))}
      </div>
      <div className="min-h-[46svh] flex-1" />
    </section>
  );
}

export function HomePage() {
  return (
    <main>
      <Hero />
      <Layers />
      <Catalogue />
      <AnatomySection />
      <Styles />
      <Start />
    </main>
  );
}
