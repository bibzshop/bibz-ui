/**
 * The theme builder: the five axes (colours, design, effect style, icons,
 * fonts) plus mode and motion change live on the whole site; the result
 * exports as CSS, as a theme JSON (registry/themes/presets/) and as a
 * registry item.
 */

import { type ReactNode, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { FONT_GENRES, fontsFor } from "@/registry/core/lib/fonts";
import {
  Bell,
  Check,
  Download,
  Heart,
  type IconSet,
  type IconStroke,
  Search,
  Settings,
  Sparkles,
  Trash2,
  User,
} from "@/registry/core/lib/icons";
import {
  CHROMA_RANGE,
  EFFECT_STYLES,
  resolveThemeEffect,
  slug,
  TEXTURE_RANGE,
  type Theme,
  type ThemeMode,
  themeToCss,
  themeToRegistryItem,
  useTheme,
  withStyle,
} from "@/registry/core/lib/theme";
import { PALETTES, SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { CodeBlock } from "../code-block";
import { IconSetHint } from "../icon-set-hint";
import { Page, Panel } from "../page";
import { PRESETS } from "../presets";
import { ThemePreview } from "../theme-preview";

const ICON_SET_LABELS: Record<IconSet, string> = {
  lucide: "Lucide",
  tabler: "Tabler",
  phosphor: "Phosphor",
  hugeicons: "Hugeicons",
  remix: "Remix",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-line py-5 last:border-b-0">
      <h2 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-md border border-line bg-surface-sunken p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-[calc(var(--radius)-2px)] px-2 py-1 text-sm text-muted-foreground transition-colors",
            value === o.value && "bg-background text-foreground shadow-sm",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => v.toFixed(2),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between">
        {label} <span className="font-mono text-xs text-muted-foreground">{format(value)}</span>
      </span>
      <input
        type="range"
        className="mt-1 w-full accent-(--primary)"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function FontSelect({
  label,
  fontRole,
  value,
  onChange,
}: {
  label: string;
  fontRole: "body" | "display" | "code";
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      {label}
      <select
        className="h-8 w-44 rounded-md border border-input bg-field px-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="style">Style's own</option>
        {FONT_GENRES.map((g) => {
          const fonts = fontsFor(fontRole).filter((f) => f.genre === g.id);
          return (
            fonts.length > 0 && (
              <optgroup key={g.id} label={g.name}>
                {fonts.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </optgroup>
            )
          );
        })}
      </select>
    </label>
  );
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function Export({ theme }: { theme: Theme }) {
  const [format, setFormat] = useState<"json" | "css" | "registry">("json");
  const id = slug(theme.name);
  const { name: _n, ...rest } = theme;
  const outputs = {
    json: {
      file: `${id}.json`,
      type: "application/json",
      text: `${JSON.stringify({ name: theme.name, ...rest }, null, 2)}\n`,
    },
    css: { file: `${id}.css`, type: "text/css", text: themeToCss(theme) },
    registry: {
      file: `preset-${id}.json`,
      type: "application/json",
      text: `${JSON.stringify(themeToRegistryItem(theme), null, 2)}\n`,
    },
  } as const;
  const out = outputs[format];
  return (
    <div className="space-y-3">
      <Segmented
        value={format}
        onChange={setFormat}
        options={[
          { value: "json", label: "Theme JSON" },
          { value: "css", label: "CSS" },
          { value: "registry", label: "Registry item" },
        ]}
      />
      <CodeBlock code={out.text} file={out.file} className="[&>div]:max-h-72" />
      <Button className="w-full" onClick={() => download(out.file, out.text, out.type)}>
        <Download /> Download {out.file}
      </Button>
      <p className="text-xs text-muted-foreground">
        To ship it as a preset, save the JSON in <code className="font-mono">registry/themes/presets/</code> and run{" "}
        <code className="font-mono">pnpm registry:gen</code>: it becomes{" "}
        <code className="font-mono">@bibz/preset-{id}</code>.
      </p>
    </div>
  );
}

export function ThemeBuilderPage() {
  const { theme, setTheme } = useTheme();
  const set = (patch: Partial<Theme>) => setTheme((t) => ({ ...t, ...patch }));
  const resolvedEffect = resolveThemeEffect(theme);
  const skinName = SKINS.find((s) => s.id === theme.skin)?.name ?? theme.skin;
  return (
    <Page className="lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start">
      <aside className="border border-line bg-background p-6 lg:sticky lg:top-14 lg:max-h-[calc(100svh-4rem)] lg:overflow-y-auto">
        <h1 className="text-[clamp(2rem,3vw,2.75rem)] leading-[0.95] font-semibold type-display">Theme builder</h1>
        <p className="mt-3 text-sm text-muted-foreground">Five axes, live on the whole site. Then export.</p>

        <Section title="Start from">
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map(({ id, theme: preset }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTheme(preset)}
                className={cn(
                  "rounded-md border border-line px-3 py-2 text-left text-sm hover:bg-accent",
                  theme.name === preset.name && "border-primary",
                )}
              >
                {preset.name}
                <div className="text-xs text-muted-foreground">
                  {preset.skin} · {preset.palette}
                </div>
              </button>
            ))}
          </div>
          <label className="block text-sm">
            Name
            <input
              className="mt-1 h-8 w-full rounded-md border border-input bg-field px-2"
              value={theme.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </label>
        </Section>

        <Section title="Colours">
          <div className="grid grid-cols-5 gap-2">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                title={`${p.name} — ${p.description}`}
                aria-label={p.name}
                aria-pressed={theme.palette === p.id}
                onClick={() => set({ palette: p.id })}
                className={cn(
                  "flex h-10 overflow-hidden rounded-md border-2 border-transparent ring-1 ring-line",
                  theme.palette === p.id && "border-foreground",
                )}
              >
                {p.id === "custom" ? (
                  <span className="flex-1 bg-[conic-gradient(oklch(0.65_0.17_0),oklch(0.65_0.17_120),oklch(0.65_0.17_240),oklch(0.65_0.17_360))]" />
                ) : (
                  p.swatch.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)
                )}
              </button>
            ))}
          </div>
          <div className="text-sm text-muted-foreground">{PALETTES.find((p) => p.id === theme.palette)?.name}</div>
          {theme.palette === "custom" && (
            <>
              <Range
                label="Hue"
                value={theme.hue}
                min={0}
                max={360}
                step={1}
                onChange={(hue) => set({ hue })}
                format={(v) => `${v}°`}
              />
              <Range label="Chroma" value={theme.chroma} {...CHROMA_RANGE} onChange={(chroma) => set({ chroma })} />
            </>
          )}
          <Segmented<ThemeMode>
            value={theme.mode}
            onChange={(mode) => set({ mode })}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
        </Section>

        <Section title="Design">
          <div className="grid grid-cols-2 gap-2">
            {SKINS.map((s) => (
              <button
                key={s.id}
                type="button"
                title={s.description}
                onClick={() => setTheme((t) => withStyle(t, s.id))}
                className={cn(
                  "rounded-md border border-line px-3 py-2 text-left text-sm hover:bg-accent",
                  theme.skin === s.id && "border-primary bg-selected text-selected-foreground",
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
          <Range label="Texture" value={theme.texture} {...TEXTURE_RANGE} onChange={(texture) => set({ texture })} />
          <Segmented
            value={theme.motion}
            onChange={(motion) => set({ motion })}
            options={[
              { value: "full", label: "Full motion" },
              { value: "reduced", label: "Reduced" },
            ]}
          />
        </Section>

        <Section title="Effect style">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Shapes animations, reveals, media dither, chart modes, and subtle interaction edges — never paints over
            control backgrounds.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {EFFECT_STYLES.map((fx) => {
              const selected = theme.effect === fx.id;
              return (
                <button
                  key={fx.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTheme((t) => ({ ...t, effect: fx.id }))}
                  className={cn(
                    "flex flex-col rounded-md border border-line px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
                    selected && "border-primary bg-selected text-selected-foreground",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-1 text-sm font-medium">
                    <span>{fx.name}</span>
                    {fx.id === "auto" && (
                      <span className="font-mono text-[11px] font-normal text-muted-foreground">
                        → {resolvedEffect}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 text-xs leading-snug text-muted-foreground">{fx.description}</span>
                </button>
              );
            })}
          </div>
          {theme.effect === "auto" && (
            <p className="rounded-md border border-line bg-surface-sunken px-2.5 py-1.5 font-mono text-xs text-muted-foreground">
              Auto → <span className="font-medium text-foreground">{resolvedEffect}</span> ({skinName})
            </p>
          )}
        </Section>

        <Section title="Icons">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(ICON_SET_LABELS) as IconSet[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set({ icons: { ...theme.icons, set: s } })}
                className={cn(
                  "rounded-pill border border-line px-3 py-1 text-sm hover:bg-accent",
                  theme.icons.set === s && "border-primary bg-primary text-primary-foreground hover:bg-primary",
                )}
              >
                {ICON_SET_LABELS[s]}
              </button>
            ))}
            <IconSetHint />
          </div>
          <div className="flex justify-between rounded-md border border-line bg-surface-sunken px-3 py-2 text-foreground">
            {[Search, Bell, Heart, Settings, User, Trash2, Sparkles, Check].map((Icon, i) => (
              <Icon key={i} className="size-5" />
            ))}
          </div>
          <Segmented<IconStroke>
            value={theme.icons.stroke}
            onChange={(stroke) => set({ icons: { ...theme.icons, stroke } })}
            options={[
              { value: "light", label: "Light" },
              { value: "regular", label: "Regular" },
              { value: "bold", label: "Bold" },
            ]}
          />
          {theme.icons.set === "phosphor" && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={theme.icons.duotone}
                onChange={(e) => set({ icons: { ...theme.icons, duotone: e.target.checked } })}
              />
              Duotone
            </label>
          )}
        </Section>

        <Section title="Fonts">
          <FontSelect
            label="Body"
            fontRole="body"
            value={theme.fonts.body}
            onChange={(v) => set({ fonts: { ...theme.fonts, body: v as Theme["fonts"]["body"] } })}
          />
          <FontSelect
            label="Headings"
            fontRole="display"
            value={theme.fonts.display}
            onChange={(v) => set({ fonts: { ...theme.fonts, display: v as Theme["fonts"]["display"] } })}
          />
          <FontSelect
            label="Code"
            fontRole="code"
            value={theme.fonts.code}
            onChange={(v) => set({ fonts: { ...theme.fonts, code: v as Theme["fonts"]["code"] } })}
          />
        </Section>

        <Section title="Export">
          <Export theme={theme} />
        </Section>
      </aside>
      <Panel className="min-w-0">
        <ThemePreview />
      </Panel>
    </Page>
  );
}
