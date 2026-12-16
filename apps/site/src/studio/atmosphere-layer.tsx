/**
 * The atmosphere layer: the backdrop painted under the interface, shaders
 * (grain, scanlines, glow…) and where they are drawn, the effect signature of
 * media and charts, and the effect level that scales all of it.
 */
import { Button } from "@/registry/base/ui/button";
import { BACKDROPS, SHADER_LAYERS, SHADERS, type ShaderId, type ShaderLayer } from "@/registry/core/lib/engine";
import { X } from "@/registry/core/lib/icons";
import { resolveThemeEffect, TEXTURE_RANGE, type Theme, type ThemeEffect } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { STUDIO_EFFECT_STYLES } from "../theme-builder/theme-utils";
import { effectName } from "./describe";
import { LayerIntro, type LayerProps, OptionCard, Section, SliderField, ThemeTile, TileSample } from "./ui";

const LAYER_WORDS: Record<ShaderLayer, string> = {
  under: "On the page ground, behind every card.",
  surfaces: "Inside every card, menu and dialog (vignette and glow stay over).",
  over: "A fixed film over the whole interface, text included.",
};

const EFFECT_WHERE: Partial<Record<ThemeEffect, string>> = {
  dither: "images, reveals, chart fills",
  dot: "charts, gauges, image reveals",
  glass: "image reveals, media controls",
  afterglow: "hover and focus edges, reveals",
  grainient: "gradient fills",
  shimmer: "hover on borders and surfaces",
};

const TICKS = [
  { label: "Off", value: 0 },
  { label: "Subtle", value: 0.5 },
  { label: "As designed", value: 1 },
  { label: "Bold", value: 1.6 },
  { label: "Max", value: 2.2 },
];

const withAtmosphere = (theme: Theme, patch: Partial<Theme["atmosphere"]>): Theme => ({
  ...theme,
  atmosphere: { ...theme.atmosphere, ...patch },
});

export function AtmosphereLayer({ theme, onChange }: LayerProps) {
  const { backdrop, shaders, layer, colors } = theme.atmosphere;
  const set = (patch: Partial<Theme["atmosphere"]>) => onChange((t) => withAtmosphere(t, patch));
  const setShader = (id: ShaderId, amount: number) => {
    const { [id]: _drop, ...rest } = shaders;
    set({ shaders: amount > 0 ? { ...rest, [id]: amount } : rest });
  };
  const setColor = (i: number, value: string | undefined) => {
    const next = [...colors];
    if (value) next[i] = value;
    else next.splice(i, 1);
    set({ colors: next.filter(Boolean).slice(0, 3) });
  };

  return (
    <div>
      <LayerIntro
        title="Atmosphere"
        lead="Everything around and over the interface: a backdrop under the page, shaders such as film grain or scanlines, and the effect signature of images and charts. The effect level at the bottom turns all of it, and the material's decoration, up or down."
        affects={["page ground", "texture", "images", "charts", "hover edges"]}
      />

      <Section
        title="Backdrop"
        hint="Painted under everything. Without colours of its own it uses the accent and the chart colours."
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BACKDROPS.map((b) => (
            <OptionCard
              key={b.id}
              selected={backdrop === b.id}
              onSelect={() => set({ backdrop: b.id })}
              title={b.name}
              description={b.description}
              preview={
                <ThemeTile theme={withAtmosphere(theme, { backdrop: b.id, shaders: {} })} className="h-16">
                  <TileSample title={b.name} />
                </ThemeTile>
              }
            />
          ))}
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-medium">Backdrop colours</div>
          <div className="flex flex-wrap items-center gap-2">
            {[0, 1, 2].map((i) => {
              const value = colors[i];
              if (i > colors.length) return null;
              return (
                <span
                  key={i}
                  className="flex items-center gap-1 rounded-(--field-radius) border border-line bg-card p-1"
                >
                  <input
                    type="color"
                    aria-label={`Backdrop colour ${i + 1}`}
                    value={value?.startsWith("#") ? value : "#7c5cff"}
                    onChange={(e) => setColor(i, e.target.value)}
                    className={cn("size-6 cursor-pointer rounded-xs border border-line p-0", !value && "opacity-40")}
                  />
                  {value && (
                    <button
                      type="button"
                      aria-label={`Remove colour ${i + 1}`}
                      onClick={() => setColor(i, undefined)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </span>
              );
            })}
            {colors.length > 0 && (
              <Button type="button" size="xs" variant="ghost" onClick={() => set({ colors: [] })}>
                Use the accent
              </Button>
            )}
          </div>
        </div>
      </Section>

      <Section title="Shaders" hint="Each one is a texture; 0 is off. They work on any style.">
        <div className="space-y-3">
          {SHADERS.map((s) => (
            <div key={s.id} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
              <ThemeTile
                theme={withAtmosphere(theme, { shaders: { [s.id]: 0.9 }, layer: "under", backdrop: "plain" })}
                className="h-12 border border-line"
              >
                <span />
              </ThemeTile>
              <SliderField
                label={s.name}
                hint={s.description}
                value={shaders[s.id] ?? 0}
                min={0}
                max={1}
                step={0.05}
                format={(v) => (v ? v.toFixed(2) : "off")}
                onChange={(v) => setShader(s.id, v)}
              />
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-medium">Where shaders are drawn</div>
          <div className="grid grid-cols-3 gap-2">
            {SHADER_LAYERS.map((l) => (
              <OptionCard
                key={l.id}
                selected={layer === l.id}
                onSelect={() => set({ layer: l.id })}
                title={l.name}
                description={LAYER_WORDS[l.id]}
              />
            ))}
          </div>
        </div>
      </Section>

      <Section
        title="Effect"
        hint="A signature for media and data: how images appear, how charts are filled, how edges light up on hover."
      >
        <div className="grid grid-cols-2 gap-2">
          {STUDIO_EFFECT_STYLES.map((fx) => (
            <OptionCard
              key={fx.id}
              selected={theme.effect === fx.id}
              onSelect={() => onChange((t) => ({ ...t, effect: fx.id }))}
              title={
                fx.id === "auto"
                  ? `As styled (${effectName(resolveThemeEffect({ skin: theme.skin, effect: "auto" }))})`
                  : fx.name
              }
              meta={EFFECT_WHERE[fx.id] && `on ${EFFECT_WHERE[fx.id]}`}
              description={fx.description}
            />
          ))}
        </div>
      </Section>

      <Section
        title="Effect level"
        hint="One dial for the loudness of the material's decoration, the shaders and the style's own effects."
      >
        <SliderField
          label="Level"
          value={theme.texture}
          min={TEXTURE_RANGE.min}
          max={TEXTURE_RANGE.max}
          step={TEXTURE_RANGE.step}
          format={(v) => `${v.toFixed(2)}×`}
          onChange={(texture) => onChange((t) => ({ ...t, texture }))}
        />
        <div className="flex flex-wrap gap-1">
          {TICKS.map((tick) => (
            <Button
              key={tick.label}
              type="button"
              size="xs"
              variant={Math.abs(theme.texture - tick.value) < 0.03 ? "soft" : "ghost"}
              onClick={() => onChange((t) => ({ ...t, texture: tick.value }))}
            >
              {tick.label}
            </Button>
          ))}
        </div>
      </Section>
    </div>
  );
}
