/**
 * The atmosphere lab: a window on the page ground (the backdrop and what is
 * drawn under and inside surfaces), a diagram of the three places a shader can
 * be drawn with what sits on each right now, and the media and data the effect
 * signature reaches (an image reveal, a gauge, a meter, hover edges).
 */
import { Button } from "@/registry/base/ui/button";
import { Card } from "@/registry/base/ui/card";
import { SHADERS, type ShaderLayer } from "@/registry/core/lib/engine";
import { resolveThemeEffect, type Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { Sparkline } from "@/registry/data/ui/micro-chart";
import { DitherGauge } from "@/registry/fx/ui/dither-gauge";
import { DotMeter, type DotMeterItem } from "@/registry/fx/ui/dot-meter";
import { ImageReveal } from "@/registry/motion/ui/image-reveal";
import { backdropName, effectName } from "../describe";
import { useReplay } from "../motion-parts";
import { useAutoplay } from "../state";
import { Spot } from "../ui";
import { Bench, FigureCard, ReplayButton } from "./parts";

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

const QUOTAS: readonly DotMeterItem[] = [
  { id: "compute", label: "Inference GPUs", value: 68, max: 100, tone: "primary", detail: "68 of 100 nodes" },
  { id: "tokens", label: "Token budget", value: 84, max: 100, tone: "auto", detail: "8.4M / 10M tokens" },
];

interface Plane {
  readonly id: ShaderLayer;
  readonly name: string;
  readonly what: string;
}

const PLANES: readonly Plane[] = [
  { id: "over", name: "Over everything", what: "a fixed film, text included" },
  { id: "surfaces", name: "Inside surfaces", what: "in every card, menu and dialog" },
  { id: "under", name: "Under surfaces", what: "the page ground" },
];

/** Where each active shader is drawn (vignette and glow never go inside a card). */
function shadersOn(theme: Theme, plane: ShaderLayer): string[] {
  const { shaders, layer } = theme.atmosphere;
  return SHADERS.filter((s) => (shaders[s.id] ?? 0) * theme.texture > 0.001)
    .filter((s) => ((s.id === "vignette" || s.id === "glow") && layer === "surfaces" ? "over" : layer) === plane)
    .map((s) => `${s.name} ${(shaders[s.id] ?? 0).toFixed(2)}`);
}

function Layers({ theme }: { theme: Theme }) {
  const ground = backdropName(theme.atmosphere.backdrop);
  return (
    <div className="space-y-2">
      {PLANES.map((p, i) => {
        const on = shadersOn(theme, p.id);
        const chips = p.id === "under" ? [`Backdrop: ${ground}`, ...on] : on;
        const chosen = theme.atmosphere.layer === p.id;
        return (
          <div key={p.id} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4">
            <div
              aria-hidden
              className={cn(
                "h-12 -skew-x-[24deg] rounded-md border",
                chips.length ? "border-primary/70 bg-primary/15" : "border-line bg-surface-sunken",
              )}
              style={{ marginLeft: `${(PLANES.length - 1 - i) * 10}px` }}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
                {p.name}
                {chosen && <span className="font-mono text-[10px] text-primary uppercase">shaders go here</span>}
              </div>
              <div className="text-xs text-muted-foreground">{p.what}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {chips.length ? (
                  chips.map((c) => (
                    <span
                      key={c}
                      className="rounded-sm border border-primary/30 bg-primary/10 px-1.5 font-mono text-[10.5px]"
                    >
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="font-mono text-[10.5px] text-muted-foreground">nothing</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AtmosphereScene({ theme }: { theme: Theme }) {
  const { backdrop } = theme.atmosphere;
  const plain = backdrop === "style" || backdrop === "plain";
  const effect = resolveThemeEffect(theme);
  const [imageKey, replayImage] = useReplay();
  useAutoplay(["effect", "texture"], replayImage);

  return (
    <div className="space-y-3">
      <Bench
        bare
        title={`The ground · ${backdropName(backdrop)}`}
        lead={
          plain
            ? "The page ground is plain: this window shows it as it is. Pick a backdrop in the bubble to paint it."
            : "A window on the page ground: the backdrop, the shaders drawn under the surfaces, and two cards to see the ones drawn inside."
        }
      >
        <Spot on={["backdrop", "shader", "texture", "material"]} label="Page ground and what is on it">
          <div className="flex min-h-72 flex-wrap items-center justify-center gap-6 rounded-(--card-radius) border border-dashed border-line-strong p-6">
            <FigureCard className="w-64 max-w-full" />
            <Card padding="none" className="w-64 max-w-full gap-2 p-4">
              <div className="text-sm font-semibold">A surface</div>
              <p className="text-sm text-muted-foreground">
                Shaders drawn inside surfaces show here; the ones drawn under show around it.
              </p>
              <Button size="sm" variant="outline" className="w-fit">
                A control
              </Button>
            </Card>
          </div>
        </Spot>
      </Bench>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Bench
          title="Where things are drawn"
          lead="Three places, from the film over the screen down to the ground. Each lists what sits on it now."
        >
          <Spot on={["shader", "backdrop", "texture"]} label="Layers">
            <Layers theme={theme} />
          </Spot>
          {theme.texture === 0 && (
            <p className="mt-3 font-mono text-[11px] text-warning">Effect level at 0: every shader is silenced.</p>
          )}
        </Bench>

        <Bench
          title={`Effect · ${effectName(effect)}${theme.effect === "auto" ? " (as styled)" : ""}`}
          lead={
            effect === "none"
              ? "No effect: media and data are drawn plain. An effect never touches buttons, cards or text; it shows on what is below."
              : "The effect is a signature for media and data. It never touches buttons, cards or text: it shows on what is below."
          }
          action={<ReplayButton onClick={replayImage}>Reveal</ReplayButton>}
        >
          <Spot on={["effect", "texture"]} label="What the effect reaches" className="grid gap-4 md:grid-cols-2">
            <ImageReveal key={imageKey} src={ART} alt="A sunset over hills" aspectRatio="16 / 10" trigger="mount" />
            <div className="min-w-0 space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-medium">A gauge</div>
                <DitherGauge value={0.74} label="Quota used" />
              </div>
              <DotMeter label="Meters" items={QUOTAS} columns={20} size="sm" />
              <div className="space-y-1.5">
                <div className="text-xs font-medium">A chart</div>
                <Sparkline
                  values={[28, 34, 31, 44, 48, 52, 49, 63, 71, 78]}
                  variant="area"
                  tone="chart-1"
                  label="Trend"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm">
                  Hover my edge
                </Button>
                <Button variant="soft" size="sm">
                  And mine
                </Button>
              </div>
            </div>
          </Spot>
        </Bench>
      </div>
    </div>
  );
}
