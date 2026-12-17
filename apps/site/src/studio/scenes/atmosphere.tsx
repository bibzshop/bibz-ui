/**
 * The atmosphere lab: the page ground, then one specimen per target a
 * texture can reach (big blocks, primary controls, secondary controls, data,
 * the film), each lit by its own Reach row, and the style's signature on
 * media and hover. The data here is plain (charts, progress, meters, a ring):
 * what it wears comes from the atmosphere, not from a dithered component.
 */
import type { ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, XAxis } from "recharts";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { Input } from "@/registry/base/ui/input";
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/registry/base/ui/meter";
import { Progress } from "@/registry/base/ui/progress";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { TARGETS, type TargetId, TEXTURES } from "@/registry/core/lib/engine";
import { resolveThemeEffect, type Theme } from "@/registry/core/lib/theme";
import { type ChartConfig, ChartContainer } from "@/registry/data/ui/chart";
import { ProgressRing, SparkBars, Sparkline } from "@/registry/data/ui/micro-chart";
import { ImageReveal } from "@/registry/motion/ui/image-reveal";
import { backdropName, effectName } from "../describe";
import { useReplay } from "../motion-parts";
import { useAutoplay } from "../state";
import { Spot } from "../ui";
import { Bench, FigureCard, MenuSpecimen, ReplayButton } from "./parts";

const ART = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="hsl(222 44% 14%)"/><stop offset="55%" stop-color="hsl(256 38% 30%)"/>
      <stop offset="88%" stop-color="hsl(22 78% 56%)"/><stop offset="100%" stop-color="hsl(42 92% 78%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#sky)"/>
  <circle cx="570" cy="170" r="58" fill="hsl(46 100% 90%)"/>
  <path d="M0 340 L170 236 L330 296 L500 210 L680 286 L800 240 L800 500 L0 500 Z" fill="hsl(236 34% 18%)"/>
  <path d="M0 400 L220 318 L420 380 L620 322 L800 372 L800 500 L0 500 Z" fill="hsl(232 40% 11%)"/>
</svg>`)}`;

const SERIES = [
  { m: "Jan", a: 32, b: 18 },
  { m: "Feb", a: 41, b: 24 },
  { m: "Mar", a: 38, b: 29 },
  { m: "Apr", a: 52, b: 31 },
  { m: "May", a: 61, b: 36 },
  { m: "Jun", a: 58, b: 44 },
  { m: "Jul", a: 72, b: 47 },
];

const CONFIG = {
  a: { label: "Revenue", color: "var(--chart-1)" },
  b: { label: "Costs", color: "var(--chart-2)" },
} satisfies ChartConfig;

const TREND = [28, 34, 31, 44, 48, 52, 49, 63, 71, 78];

/** A target's specimen: its name, what it is made of now, and the components it reaches. */
function Target({
  theme,
  id,
  extra = [],
  className,
  children,
}: {
  theme: Theme;
  id: TargetId;
  /** Other keys that reach it. */
  extra?: readonly string[];
  className?: string;
  children: ReactNode;
}) {
  const name = TARGETS.find((t) => t.id === id)?.name ?? id;
  const finish = theme.atmosphere.targets[id];
  const texture = TEXTURES.find((t) => t.id === finish.texture)?.name.toLowerCase();
  return (
    <Spot on={[`finish.${id}`, "texture", ...extra]} label={name} className={className}>
      <div className="mb-2.5 flex items-baseline justify-between gap-2 border-b border-line pb-1.5">
        <span className="font-mono text-[10.5px] tracking-[0.09em] text-muted-foreground uppercase">{name}</span>
        <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
          {finish.texture === "none" ? "plain" : `${texture} ${Math.round(finish.amount * 100)}%`}
        </span>
      </div>
      {children}
    </Spot>
  );
}

function DataSpecimen() {
  return (
    <div className="grid gap-x-6 gap-y-4 md:grid-cols-2 2xl:grid-cols-4">
      <ChartContainer config={CONFIG} className="aspect-auto h-36 w-full">
        <BarChart data={SERIES} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} accessibilityLayer>
          <XAxis dataKey="m" tickLine={false} axisLine={false} tickMargin={6} />
          <Bar dataKey="a" fill="var(--color-a)" radius={3} isAnimationActive={false} />
          <Bar dataKey="b" fill="var(--color-b)" radius={3} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
      <ChartContainer config={CONFIG} className="aspect-auto h-36 w-full">
        <AreaChart data={SERIES} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} accessibilityLayer>
          <XAxis dataKey="m" tickLine={false} axisLine={false} tickMargin={6} />
          <Area
            dataKey="a"
            type="monotone"
            fill="var(--color-a)"
            fillOpacity={0.5}
            stroke="var(--color-a)"
            strokeWidth={1.5}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
      <div className="space-y-3.5">
        <Meter value={72}>
          <MeterLabel>Storage</MeterLabel>
          <MeterValue />
          <MeterTrack className="h-3">
            <MeterIndicator />
          </MeterTrack>
        </Meter>
        <Progress value={58} size="lg" showValue />
        <Progress value={84} tone="success" size="lg" />
      </div>
      <div className="flex flex-wrap items-center justify-around gap-3">
        <ProgressRing value={68} size={72} thickness={10} label="Quota used">
          68%
        </ProgressRing>
        <Sparkline values={TREND} variant="area" tone="chart-1" label="Trend" className="h-14 w-32" />
        <SparkBars values={TREND} tone="chart-2" label="Weekly" className="h-14 w-28" />
      </div>
    </div>
  );
}

export function AtmosphereScene({ theme }: { theme: Theme }) {
  const { backdrop, targets } = theme.atmosphere;
  const plain = backdrop === "style" || backdrop === "plain";
  const finished = TARGETS.filter((t) => targets[t.id].texture !== "none").length;
  const effect = resolveThemeEffect(theme);
  const [imageKey, replayImage] = useReplay();
  useAutoplay(["effect", "texture"], replayImage);

  return (
    <div className="space-y-3">
      <Bench
        bare
        title={`The ground · ${backdropName(backdrop)}`}
        lead={
          plain && targets.ground.texture === "none"
            ? "The page ground is plain: pick a backdrop, or give the ground a finish."
            : "The page itself: the backdrop, its finish and the pointer glow, around a card."
        }
      >
        <Spot on={["backdrop", "finish.ground", "glow", "texture", "material"]} label="Page ground">
          <div className="flex min-h-56 items-center justify-center rounded-(--card-radius) border border-dashed border-line-strong p-6">
            <FigureCard className="w-64 max-w-full" />
          </div>
        </Spot>
      </Bench>

      <Bench
        title={`What each part is made of · ${finished ? `${finished} with a finish` : "all plain"}`}
        lead={
          finished
            ? "One specimen per part. Change a part's finish in the bubble: only its specimen changes."
            : "Every part is plain: give one a texture in the bubble (dots on the data, paper on the cards…)."
        }
      >
        <div className="grid gap-x-8 gap-y-6 xl:grid-cols-2">
          <Target theme={theme} id="blocks">
            <div className="flex flex-wrap items-start gap-4">
              <Card padding="none" className="w-60 max-w-full gap-1.5 p-4">
                <div className="text-sm font-semibold">A card</div>
                <p className="text-sm text-muted-foreground">Cards, panels, menus and dialogs carry the texture.</p>
              </Card>
              <MenuSpecimen className="w-44" />
            </div>
          </Target>

          <div className="space-y-6">
            <Target theme={theme} id="primary">
              <div className="flex flex-wrap items-center gap-3">
                <Button>Publish</Button>
                <Button variant="destructive">Delete</Button>
                <Switch defaultChecked aria-label="Notifications" />
                <Badge>New</Badge>
                <Tabs defaultValue="week">
                  <TabsList>
                    <TabsTrigger value="day">Day</TabsTrigger>
                    <TabsTrigger value="week">Week</TabsTrigger>
                    <TabsTrigger value="month">Month</TabsTrigger>
                  </TabsList>
                </Tabs>
                <Slider defaultValue={[62]} className="w-36" aria-label="Volume" />
              </div>
            </Target>

            <Target theme={theme} id="secondary">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline">Cancel</Button>
                <Button variant="secondary">Draft</Button>
                <Button variant="soft">Share</Button>
                <Badge variant="secondary">Beta</Badge>
                <Badge variant="outline">v2</Badge>
                <Input className="w-56" placeholder="Search projects…" defaultValue="Quarterly report" />
              </div>
            </Target>
          </div>

          <Target theme={theme} id="data" className="xl:col-span-2">
            <DataSpecimen />
          </Target>

          <Target theme={theme} id="film" extra={["vignette"]} className="xl:col-span-2">
            <p className="text-sm text-muted-foreground">
              A fixed layer over the whole screen, text included: this page, the bubble, everything. The vignette is
              drawn here too.
            </p>
          </Target>
        </div>
      </Bench>

      <Bench
        title={`Signature · ${effectName(effect)}${theme.effect === "auto" ? " (as styled)" : ""}`}
        lead="The style's signature on media and hover: it dithers images, lights edges, draws reveals. Fills are the atmosphere's."
        action={<ReplayButton onClick={replayImage}>Reveal</ReplayButton>}
      >
        <Spot on={["effect", "texture"]} label="What the signature reaches" className="grid gap-4 md:grid-cols-2">
          <ImageReveal key={imageKey} src={ART} alt="A sunset over hills" aspectRatio="16 / 9" trigger="mount" />
          <div className="flex flex-wrap content-start gap-2">
            <Button variant="outline" size="sm">
              Hover my edge
            </Button>
            <Button variant="soft" size="sm">
              And mine
            </Button>
          </div>
        </Spot>
      </Bench>
    </div>
  );
}
