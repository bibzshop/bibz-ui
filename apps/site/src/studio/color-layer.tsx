/**
 * The colour layer: light or dark, the accent palette (or a hue of your own),
 * exact colours over the style, and the roles they produce.
 */
import { useState } from "react";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import type { TweakColors } from "@/registry/core/lib/engine";
import { Laptop, Moon, Sun, X } from "@/registry/core/lib/icons";
import { CHROMA_RANGE, type ThemeMode } from "@/registry/core/lib/theme";
import { PALETTES } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import {
  Field,
  LayerIntro,
  type LayerProps,
  Note,
  OptionCard,
  Section,
  SliderField,
  ThemeTile,
  TileSample,
} from "./ui";

const HUE_GRADIENT =
  "linear-gradient(90deg, oklch(0.62 0.17 0), oklch(0.62 0.17 60), oklch(0.62 0.17 120), oklch(0.62 0.17 180), oklch(0.62 0.17 240), oklch(0.62 0.17 300), oklch(0.62 0.17 360))";

const ROLES = [
  { label: "Primary", cls: "bg-primary" },
  { label: "Secondary", cls: "bg-secondary" },
  { label: "Accent", cls: "bg-accent" },
  { label: "Success", cls: "bg-success" },
  { label: "Warning", cls: "bg-warning" },
  { label: "Danger", cls: "bg-destructive-fill" },
  { label: "Info", cls: "bg-info" },
  { label: "Muted", cls: "bg-muted" },
] as const;

const CHARTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"] as const;

const EXACT: readonly { key: keyof TweakColors; label: string; hint: string }[] = [
  { key: "page", label: "Page", hint: "The ground; sunken wells derive from it." },
  { key: "surface", label: "Surface", hint: "Cards, menus, dialogs." },
  { key: "text", label: "Text", hint: "Body text; muted text and lines derive from it." },
  { key: "accent", label: "Accent", hint: "Primary buttons, links, focus." },
];

type Target = "colors" | "dark";

export function ColorLayer({ theme, onChange }: LayerProps) {
  const [target, setTarget] = useState<Target>(theme.tweaks.dark ? "dark" : "colors");
  const custom = theme.palette === "custom";
  const customColor = `oklch(0.58 ${(0.17 * theme.chroma).toFixed(3)} ${theme.hue})`;
  const exact = theme.tweaks[target] ?? {};
  const setExact = (key: keyof TweakColors, value: string | undefined) =>
    onChange((t) => {
      const { [key]: _drop, ...rest } = t.tweaks[target] ?? {};
      const next = value ? { ...rest, [key]: value } : rest;
      return { ...t, tweaks: { ...t.tweaks, [target]: Object.keys(next).length ? next : undefined } };
    });

  return (
    <div>
      <LayerIntro
        title="Colour"
        lead="Light or dark, then the accent: the colour of primary buttons, links, focus rings, selections and charts. The style keeps its own grounds and lines; exact colours at the bottom override them."
        affects={["accent", "charts", "status colours", "light and dark"]}
      />

      <Section title="Mode" hint="System follows the visitor's setting.">
        <SegmentedControl<ThemeMode>
          label="Mode"
          stretch
          size="sm"
          value={theme.mode}
          onValueChange={(mode) => onChange((t) => ({ ...t, mode }))}
          options={[
            { value: "light", label: "Light", icon: <Sun className="size-3.5" /> },
            { value: "dark", label: "Dark", icon: <Moon className="size-3.5" /> },
            { value: "system", label: "System", icon: <Laptop className="size-3.5" /> },
          ]}
        />
      </Section>

      <Section title="Palette" hint="Each palette is balanced in OKLCH so it reads on every style, light and dark.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PALETTES.filter((p) => p.id !== "custom").map((p) => (
            <OptionCard
              key={p.id}
              selected={theme.palette === p.id}
              onSelect={() => onChange((t) => ({ ...t, palette: p.id }))}
              title={p.name}
              description={p.description}
              preview={
                <ThemeTile theme={{ ...theme, palette: p.id }} className="h-16">
                  <TileSample title={p.name} />
                </ThemeTile>
              }
            />
          ))}
        </div>
      </Section>

      <Section
        title="Your own hue"
        hint="Any angle of the colour wheel, at any intensity. Moving a slider switches to it."
        action={
          custom && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
              <span className="size-3 rounded-full border border-line" style={{ backgroundColor: customColor }} />
              {theme.hue}° · {theme.chroma.toFixed(2)}×
            </span>
          )
        }
      >
        <div className={cn("space-y-4", !custom && "opacity-70")}>
          <div className="space-y-1.5">
            <div className="h-2.5 rounded-full border border-line/60" style={{ background: HUE_GRADIENT }} />
            <SliderField
              label="Hue"
              value={theme.hue}
              min={0}
              max={360}
              format={(v) => `${v}°`}
              onChange={(hue) => onChange((t) => ({ ...t, palette: "custom", hue }))}
            />
          </div>
          <div className="space-y-1.5">
            <div
              className="h-2.5 rounded-full border border-line/60"
              style={{
                background: `linear-gradient(90deg, oklch(0.58 0 ${theme.hue}), oklch(0.58 0.17 ${theme.hue}), oklch(0.58 0.27 ${theme.hue}))`,
              }}
            />
            <SliderField
              label="Intensity"
              hint="0 is grey; 1 is the palettes' usual strength."
              value={theme.chroma}
              min={CHROMA_RANGE.min}
              max={CHROMA_RANGE.max}
              step={CHROMA_RANGE.step}
              format={(v) => `${v.toFixed(2)}×`}
              onChange={(chroma) => onChange((t) => ({ ...t, palette: "custom", chroma }))}
            />
          </div>
        </div>
      </Section>

      <Section title="What it produces" hint="The roles every component reads, for this style, palette and mode.">
        <div className="grid grid-cols-4 gap-1.5">
          {ROLES.map((r) => (
            <div key={r.label} className="overflow-hidden rounded-md border border-line bg-card">
              <span className={cn("block h-6", r.cls)} />
              <span className="block px-1 py-0.5 text-center font-mono text-[10px] text-muted-foreground">
                {r.label}
              </span>
            </div>
          ))}
        </div>
        <Field label="Chart series">
          <div className="flex h-3 overflow-hidden rounded-full border border-line">
            {CHARTS.map((c) => (
              <span key={c} className={cn("flex-1", c)} />
            ))}
          </div>
        </Field>
      </Section>

      <Section
        title="Exact colours"
        hint="Set a colour and the style's own is replaced; lines, fills and muted text are derived from what you give."
      >
        <SegmentedControl<Target>
          label="Which mode"
          stretch
          size="sm"
          value={target}
          onValueChange={setTarget}
          options={[
            { value: "colors", label: "Both modes (or light)" },
            { value: "dark", label: "Dark only" },
          ]}
        />
        {target === "colors" && theme.tweaks.dark && (
          <Note>This theme has separate dark colours: in dark mode those win over these.</Note>
        )}
        <div className="grid grid-cols-2 gap-2">
          {EXACT.map(({ key, label, hint }) => {
            const value = exact[key];
            return (
              <div key={key} className="flex items-start gap-2 rounded-(--field-radius) border border-line bg-card p-2">
                <input
                  type="color"
                  aria-label={`${label} colour`}
                  value={value?.startsWith("#") ? value : "#808080"}
                  onChange={(e) => setExact(key, e.target.value)}
                  className={cn(
                    "size-7 shrink-0 cursor-pointer rounded-xs border border-line bg-transparent p-0",
                    !value && "opacity-40",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium">{label}</span>
                  <span className="block truncate font-mono text-[10px] text-muted-foreground">
                    {value ?? "style's"}
                  </span>
                  <span className="block text-[10px] leading-snug text-muted-foreground">{hint}</span>
                </span>
                {value && (
                  <button
                    type="button"
                    aria-label={`Clear ${label}`}
                    onClick={() => setExact(key, undefined)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
