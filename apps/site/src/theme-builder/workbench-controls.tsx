/**
 * Tabbed control panels for the Theme Studio workbench:
 * Presets, Style & Effect, Color & OKLCH, Typography & Icons, and Export.
 */
import { type ReactNode, useMemo, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { FONT_GENRES, type FontChoice, type FontId, type FontRole, fontsFor } from "@/registry/core/lib/fonts";
import {
  Bell,
  Check,
  Code2,
  Dices,
  Download,
  FileCode,
  FileJson,
  Flame,
  Heart,
  type IconStroke,
  Laptop,
  Layers,
  Lock,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Terminal,
  User,
  Wand2,
  Zap,
} from "@/registry/core/lib/icons";
import {
  CHROMA_RANGE,
  DEFAULT_THEME,
  resolveThemeEffect,
  slug,
  TEXTURE_RANGE,
  type Theme,
  type ThemeEffect,
  type ThemeMode,
  themeToCss,
  themeToRegistryItem,
  withStyle,
} from "@/registry/core/lib/theme";
import { PALETTES, SKINS, type SkinId, type StyleKind } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { CodeBlock, CopyButton } from "../code-block";
import { loadFont } from "../fonts";
import { IconSetHint } from "../icon-set-hint";
import { PRESETS } from "../presets";
import { lookOf } from "../signal/looks";
import { STYLE_GROUPS } from "../signal/style-switch";
import {
  buildCliCommand,
  buildHtmlSnippet,
  downloadTextFile,
  EFFECT_BADGE_LABEL,
  fontLabel,
  ICON_SET_LABELS,
  ICON_SETS,
  STUDIO_EFFECT_STYLES,
} from "./theme-utils";

export interface WorkbenchControlProps {
  readonly theme: Theme;
  readonly onChange: (next: Theme | ((current: Theme) => Theme)) => void;
  readonly onRandomize: () => void;
  readonly onReset: () => void;
}

export function GroupBlock({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-line py-4 first:pt-1 last:border-b-0 last:pb-1">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground/85">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ── 1. Presets tab ──────────────────────────────────────────────────────── */

export function PresetsTab({ theme, onChange, onRandomize, onReset }: WorkbenchControlProps) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      PRESETS.filter(({ id, theme: p }) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          id.toLowerCase().includes(q) ||
          p.skin.toLowerCase().includes(q) ||
          p.palette.toLowerCase().includes(q)
        );
      }),
    [q],
  );

  const presetId = slug(theme.name);

  return (
    <div>
      <GroupBlock
        title="Theme identity"
        hint="Name your snapshot for CSS, JSON, and registry export."
        action={
          <span className="truncate rounded-(--badge-radius) border border-line bg-surface-sunken px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            @bibz/preset-{presetId}
          </span>
        }
      >
        <div className="flex items-center gap-2">
          <Input
            aria-label="Theme name"
            value={theme.name}
            onChange={(e) => onChange((t) => ({ ...t, name: e.target.value }))}
            placeholder="My studio theme"
            className="h-8 text-sm"
          />
          <Button type="button" variant="outline" size="icon-sm" onClick={onRandomize} title="Randomize theme">
            <Dices className="size-3.5" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onReset} title="Reset to default theme">
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </GroupBlock>

      <GroupBlock
        title={`Curated presets (${PRESETS.length})`}
        hint="Complete starting points pairing style, palette, fonts, and icons."
      >
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter presets by name, style, or palette…"
            className="h-8 pl-8 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {filtered.map(({ id, theme: preset }) => {
            const skinMeta = SKINS.find((s) => s.id === preset.skin);
            const paletteMeta = PALETTES.find((p) => p.id === preset.palette);
            const resolvedFx = resolveThemeEffect(preset);
            const active = theme.skin === preset.skin && theme.palette === preset.palette && theme.name === preset.name;
            const swatches = [...(skinMeta?.swatch.slice(0, 2) ?? []), ...(paletteMeta?.swatch.slice(0, 1) ?? [])];

            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(preset)}
                className={cn(
                  "group relative flex flex-col gap-2 rounded-(--card-radius) border border-line bg-card p-2.5 text-left transition-[border-color,background-color,box-shadow] duration-fast hover:border-line-strong hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring",
                  active && "border-primary bg-selected/60 ring-1 ring-primary/40",
                )}
              >
                {/* Mini visual card swatch */}
                <div className="flex h-7 w-full overflow-hidden rounded-[calc(var(--card-radius)-4px)] border border-line/70">
                  {swatches.map((color, idx) => (
                    <span key={`${id}-${idx}`} className="flex-1" style={{ backgroundColor: color }} />
                  ))}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-medium text-foreground">{preset.name}</span>
                    {active && <Check className="size-3.5 shrink-0 text-primary" />}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 font-mono text-[10px] text-muted-foreground">
                    <span>{preset.skin}</span>
                    <span>·</span>
                    <span>{preset.palette}</span>
                    {resolvedFx !== "none" && (
                      <>
                        <span>·</span>
                        <span className="text-primary">{resolvedFx}</span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <p className="rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-muted-foreground">
            No preset matches "{query}".
          </p>
        )}
      </GroupBlock>
    </div>
  );
}

/* ── 2. Style & Effect tab ───────────────────────────────────────────────── */

function EffectPreviewChip({ id }: { id: ThemeEffect }) {
  const base = "relative h-6 w-10 shrink-0 overflow-hidden rounded-sm border border-line/80 bg-surface-sunken";
  if (id === "dither") {
    return (
      <span
        aria-hidden
        className={base}
        style={{
          backgroundImage:
            "radial-gradient(color-mix(in oklab, var(--primary) 65%, transparent) 1px, transparent 0), radial-gradient(color-mix(in oklab, var(--foreground) 30%, transparent) 1px, transparent 0)",
          backgroundSize: "4px 4px",
          backgroundPosition: "0 0, 2px 2px",
        }}
      />
    );
  }
  if (id === "dot") {
    return (
      <span
        aria-hidden
        className={base}
        style={{
          backgroundImage: "radial-gradient(var(--primary) 1.2px, transparent 1.2px)",
          backgroundSize: "5px 5px",
        }}
      />
    );
  }
  if (id === "glass") {
    return (
      <span
        aria-hidden
        className={cn(base, "backdrop-blur-xs")}
        style={{
          background:
            "linear-gradient(135deg, color-mix(in oklab, var(--primary) 28%, transparent), color-mix(in oklab, var(--background) 65%, transparent) 55%, color-mix(in oklab, var(--foreground) 12%, transparent))",
        }}
      />
    );
  }
  if (id === "afterglow") {
    return (
      <span
        aria-hidden
        className={base}
        style={{
          background:
            "radial-gradient(circle at 75% 25%, color-mix(in oklab, var(--primary) 55%, transparent), transparent 70%)",
          boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--primary) 50%, transparent)",
        }}
      />
    );
  }
  if (id === "grainient") {
    return (
      <span
        aria-hidden
        className={base}
        style={{
          background:
            "radial-gradient(circle at 20% 20%, color-mix(in oklab, var(--primary) 55%, transparent), transparent 65%), radial-gradient(circle at 80% 80%, color-mix(in oklab, var(--chart-2) 55%, transparent), transparent 65%)",
        }}
      />
    );
  }
  if (id === "shimmer") {
    return (
      <span
        aria-hidden
        className={base}
        style={{
          background:
            "linear-gradient(110deg, transparent 22%, color-mix(in oklab, var(--primary) 42%, transparent) 50%, transparent 78%)",
        }}
      />
    );
  }
  if (id === "auto") {
    return (
      <span aria-hidden className={cn(base, "grid place-items-center bg-primary/10 text-primary")}>
        <Sparkles className="size-3" />
      </span>
    );
  }
  return (
    <span aria-hidden className={cn(base, "grid place-items-center bg-card")}>
      <span className="h-px w-5 bg-line-strong" />
    </span>
  );
}

export function StyleEffectTab({ theme, onChange, after }: WorkbenchControlProps & { readonly after?: ReactNode }) {
  const [kindFilter, setKindFilter] = useState<"all" | StyleKind>("all");
  const [lockCustomAxes, setLockCustomAxes] = useState(false);

  const resolvedEffect = resolveThemeEffect(theme);
  const activeSkin = SKINS.find((s) => s.id === theme.skin);

  const handleSkinPick = (skinId: SkinId) => {
    onChange((current) => withStyle(current, skinId, lockCustomAxes ? ["palette", "fonts", "icons", "effect"] : []));
  };

  const groups = kindFilter === "all" ? STYLE_GROUPS : STYLE_GROUPS.filter((g) => g.kind === kindFilter);

  return (
    <div>
      <GroupBlock title="Appearance mode">
        <SegmentedControl<ThemeMode>
          label="Color mode"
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
      </GroupBlock>

      <GroupBlock
        title={`Design style (${SKINS.length})`}
        hint="Shapes surfaces, depth, radii, borders, and type defaults."
        action={
          <div
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
            title="Preserve your current palette, fonts, icons and effect when switching styles"
          >
            <label htmlFor="studio-keep-axes" className="flex cursor-pointer items-center gap-1">
              <Lock className="size-3" />
              <span>Keep axes</span>
            </label>
            <Switch id="studio-keep-axes" checked={lockCustomAxes} onCheckedChange={setLockCustomAxes} />
          </div>
        }
      >
        <SegmentedControl<"all" | StyleKind>
          label="Filter styles"
          stretch
          size="sm"
          value={kindFilter}
          onValueChange={setKindFilter}
          options={[
            { value: "all", label: `All (${SKINS.length})` },
            { value: "aesthetic", label: `Design (${STYLE_GROUPS[0]?.skins.length ?? 0})` },
            { value: "brand", label: `Brands (${STYLE_GROUPS[1]?.skins.length ?? 0})` },
          ]}
        />

        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.kind} className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {group.label}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">{group.skins.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {group.skins.map((skin) => {
                  const selected = theme.skin === skin.id;
                  const look = lookOf(skin.id);
                  const [bg, surface, ink] = skin.swatch;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      aria-pressed={selected}
                      title={skin.description}
                      onClick={() => handleSkinPick(skin.id)}
                      className={cn(
                        "group flex flex-col gap-2 rounded-(--card-radius) border border-line bg-card p-2.5 text-left transition-[border-color,background-color,box-shadow] duration-fast hover:border-line-strong hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring",
                        selected && "border-primary bg-selected/60 ring-1 ring-primary/40",
                      )}
                    >
                      {/* Miniature skin window thumbnail */}
                      <div
                        className="flex h-8 items-center justify-between rounded-[calc(var(--card-radius)-4px)] border border-line/60 px-2"
                        style={{ backgroundColor: bg }}
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="size-2.5 rounded-xs border border-black/10"
                            style={{ backgroundColor: surface }}
                          />
                          <span className="h-1.5 w-6 rounded-full opacity-75" style={{ backgroundColor: ink }} />
                        </div>
                        <span className="size-2.5 rounded-full" style={{ backgroundColor: ink }} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-sm font-medium text-foreground">{skin.name}</span>
                          {selected && <Check className="size-3.5 shrink-0 text-primary" />}
                        </div>
                        <div className="truncate font-mono text-[10px] text-muted-foreground">{look.marks}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {activeSkin && (
          <p className="rounded-md border border-line bg-surface-sunken px-2.5 py-2 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{activeSkin.name}:</span> {activeSkin.description}
          </p>
        )}
      </GroupBlock>

      {after}

      <GroupBlock
        title="Global effect axis"
        hint="Shapes reveals, charts, media, and hover edges across the entire UI."
        action={
          <Badge variant="soft" size="sm" className="font-mono">
            {theme.effect === "auto" ? `auto → ${resolvedEffect}` : theme.effect}
          </Badge>
        }
      >
        <div className="grid grid-cols-2 gap-2">
          {STUDIO_EFFECT_STYLES.map((fx) => {
            const selected = theme.effect === fx.id;
            return (
              <button
                key={fx.id}
                type="button"
                aria-pressed={selected}
                title={fx.description}
                onClick={() => onChange((t) => ({ ...t, effect: fx.id }))}
                className={cn(
                  "flex flex-col gap-1.5 rounded-(--card-radius) border border-line bg-card p-2.5 text-left transition-[border-color,background-color] duration-fast hover:border-line-strong hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring",
                  selected && "border-primary bg-selected/60 ring-1 ring-primary/40",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <EffectPreviewChip id={fx.id} />
                  <span className="font-mono text-[10px] text-muted-foreground">{EFFECT_BADGE_LABEL[fx.id]}</span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1 text-sm font-medium text-foreground">
                    <span className="truncate">{fx.name}</span>
                    {selected && <Check className="size-3.5 shrink-0 text-primary" />}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{fx.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </GroupBlock>

      <GroupBlock title="Effect level & motion">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Effect level</span>
            <span className="font-mono text-muted-foreground tabular-nums">{theme.texture.toFixed(2)}×</span>
          </div>
          <Slider
            aria-label="Effect level"
            value={[theme.texture]}
            min={TEXTURE_RANGE.min}
            max={TEXTURE_RANGE.max}
            step={TEXTURE_RANGE.step}
            onValueChange={([v]) => {
              if (v !== undefined) onChange((t) => ({ ...t, texture: v }));
            }}
          />
          <div className="flex items-center justify-between gap-1">
            {[
              { label: "Off", value: 0 },
              { label: "Subtle", value: 0.5 },
              { label: "Default", value: 1 },
              { label: "Bold", value: 1.6 },
              { label: "Max", value: 2.2 },
            ].map((tick) => (
              <button
                key={tick.label}
                type="button"
                onClick={() => onChange((t) => ({ ...t, texture: tick.value }))}
                className={cn(
                  "rounded-sm px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  Math.abs(theme.texture - tick.value) < 0.03 && "bg-primary/15 font-medium text-primary",
                )}
              >
                {tick.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Motion preset</span>
            <span className="font-mono text-muted-foreground">
              {theme.motion === "reduced" ? "distances = 0" : "style spring"}
            </span>
          </div>
          <SegmentedControl<"full" | "reduced">
            label="Motion preference"
            stretch
            size="sm"
            value={theme.motion}
            onValueChange={(motion) => onChange((t) => ({ ...t, motion }))}
            options={[
              { value: "full", label: "Full motion", icon: <Zap className="size-3.5" /> },
              { value: "reduced", label: "Reduced motion" },
            ]}
          />
        </div>
      </GroupBlock>
    </div>
  );
}

/* ── 3. Color & OKLCH tab ────────────────────────────────────────────────── */

const OKLCH_HUE_GRADIENT =
  "linear-gradient(90deg, oklch(0.62 0.17 0), oklch(0.62 0.17 60), oklch(0.62 0.17 120), oklch(0.62 0.17 180), oklch(0.62 0.17 240), oklch(0.62 0.17 300), oklch(0.62 0.17 360))";

const SEMANTIC_TOKENS = [
  { label: "Primary", bg: "bg-primary", fg: "text-primary-foreground" },
  { label: "Secondary", bg: "bg-secondary", fg: "text-secondary-foreground" },
  { label: "Accent", bg: "bg-accent", fg: "text-accent-foreground" },
  { label: "Success", bg: "bg-success", fg: "text-background" },
  { label: "Warning", bg: "bg-warning", fg: "text-foreground" },
  { label: "Danger", bg: "bg-destructive-fill", fg: "text-destructive-foreground" },
  { label: "Info", bg: "bg-info", fg: "text-background" },
] as const;

const CHART_TOKENS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"] as const;

export function ColorTab({ theme, onChange }: WorkbenchControlProps) {
  const activePalette = PALETTES.find((p) => p.id === theme.palette);
  const customPreviewColor = `oklch(0.58 ${(0.17 * theme.chroma).toFixed(3)} ${theme.hue})`;
  const chromaGradient = `linear-gradient(90deg, oklch(0.58 0 ${theme.hue}), oklch(0.58 0.17 ${theme.hue}), oklch(0.58 0.27 ${theme.hue}))`;

  return (
    <div>
      <GroupBlock
        title={`Colour palettes (${PALETTES.length})`}
        hint="OKLCH-balanced semantic accents that respect every style's surfaces."
      >
        <div className="grid grid-cols-2 gap-2">
          {PALETTES.map((p) => {
            const selected = theme.palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={selected}
                title={p.description}
                onClick={() => onChange((t) => ({ ...t, palette: p.id }))}
                className={cn(
                  "flex items-center gap-2.5 rounded-(--card-radius) border border-line bg-card p-2 text-left transition-[border-color,background-color] duration-fast hover:border-line-strong hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring",
                  selected && "border-primary bg-selected/60 ring-1 ring-primary/40",
                )}
              >
                <span className="flex h-7 w-9 shrink-0 overflow-hidden rounded-sm border border-line/70">
                  {p.id === "custom" ? (
                    <span
                      className="flex-1"
                      style={{
                        background:
                          theme.palette === "custom"
                            ? customPreviewColor
                            : "conic-gradient(oklch(0.65 0.17 0), oklch(0.65 0.17 120), oklch(0.65 0.17 240), oklch(0.65 0.17 360))",
                      }}
                    />
                  ) : (
                    p.swatch.map((color) => <span key={color} className="flex-1" style={{ backgroundColor: color }} />)
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1 text-sm font-medium text-foreground">
                    <span className="truncate">{p.name}</span>
                    {selected && <Check className="size-3.5 shrink-0 text-primary" />}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">{p.description}</span>
                </span>
              </button>
            );
          })}
        </div>
        {activePalette && (
          <p className="rounded-md border border-line bg-surface-sunken px-2.5 py-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{activePalette.name}:</span> {activePalette.description}
          </p>
        )}
      </GroupBlock>

      <GroupBlock
        title="Custom OKLCH dial"
        hint="Dial in any hue angle and perceptual chroma intensity."
        action={
          theme.palette !== "custom" ? (
            <Button
              type="button"
              variant="soft"
              size="xs"
              onClick={() => onChange((t) => ({ ...t, palette: "custom" }))}
            >
              <Palette className="size-3" /> Use custom
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-foreground">
              <span
                className="size-2.5 rounded-full border border-line"
                style={{ backgroundColor: customPreviewColor }}
              />
              {theme.hue}° · {theme.chroma.toFixed(2)}
            </span>
          )
        }
      >
        <div className={cn("space-y-4 transition-opacity", theme.palette !== "custom" && "opacity-75")}>
          {/* Hue control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Hue angle</span>
              <span className="font-mono text-muted-foreground tabular-nums">{theme.hue}°</span>
            </div>
            <div
              className="h-2.5 w-full rounded-pill border border-line/60"
              style={{ background: OKLCH_HUE_GRADIENT }}
            />
            <Slider
              aria-label="Custom OKLCH hue"
              value={[theme.hue]}
              min={0}
              max={360}
              step={1}
              onValueChange={([hue]) => {
                if (hue !== undefined) onChange((t) => ({ ...t, palette: "custom", hue }));
              }}
            />
          </div>

          {/* Chroma control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Chroma multiplier</span>
              <span className="font-mono text-muted-foreground tabular-nums">{theme.chroma.toFixed(2)}×</span>
            </div>
            <div className="h-2.5 w-full rounded-pill border border-line/60" style={{ background: chromaGradient }} />
            <Slider
              aria-label="Custom OKLCH chroma"
              value={[theme.chroma]}
              min={CHROMA_RANGE.min}
              max={CHROMA_RANGE.max}
              step={CHROMA_RANGE.step}
              onValueChange={([chroma]) => {
                if (chroma !== undefined) onChange((t) => ({ ...t, palette: "custom", chroma }));
              }}
            />
          </div>
        </div>
      </GroupBlock>

      <GroupBlock title="Live token ramp" hint="Computed roles for the active style, palette, and mode.">
        <div className="grid grid-cols-4 gap-1.5">
          {SEMANTIC_TOKENS.map((tok) => (
            <div key={tok.label} className="flex flex-col overflow-hidden rounded-md border border-line bg-card">
              <span className={cn("h-6 w-full", tok.bg)} />
              <span className="px-1.5 py-1 text-center font-mono text-[10px] text-muted-foreground">{tok.label}</span>
            </div>
          ))}
        </div>
        <div className="space-y-1.5 pt-1">
          <div className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">Chart series 1–5</div>
          <div className="flex h-3 overflow-hidden rounded-pill border border-line">
            {CHART_TOKENS.map((cls) => (
              <span key={cls} className={cn("flex-1", cls)} />
            ))}
          </div>
        </div>
      </GroupBlock>
    </div>
  );
}

/* ── 4. Typography & Icons tab ───────────────────────────────────────────── */

const ICON_SAMPLE = [Search, Bell, Heart, Settings, User, Sparkles, Layers, Zap, Shield, Terminal, Flame, Check];

function FontRolePicker({
  label,
  fontRole,
  value,
  onChange,
}: {
  label: string;
  fontRole: FontRole;
  value: FontChoice;
  onChange: (next: FontChoice) => void;
}) {
  const options = fontsFor(fontRole);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="truncate font-mono text-[11px] text-muted-foreground">{fontLabel(value)}</span>
      </div>
      <select
        aria-label={`${label} font`}
        value={value}
        onChange={(e) => {
          const next = e.target.value as FontChoice;
          if (next !== "style") void loadFont(next as FontId);
          onChange(next);
        }}
        className="h-8 w-full rounded-(--field-radius) border border-input bg-field px-2.5 text-sm text-foreground shadow-(--field-shadow) outline-none transition-colors hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value="style">Style&apos;s own face</option>
        {FONT_GENRES.map((genre) => {
          const inGenre = options.filter((f) => f.genre === genre.id);
          if (inGenre.length === 0) return null;
          return (
            <optgroup key={genre.id} label={genre.name}>
              {inGenre.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.name}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
}

export function TypeIconsTab({ theme, onChange }: WorkbenchControlProps) {
  return (
    <div>
      <GroupBlock title="Icon system" hint="Five swappable libraries behind one import path." action={<IconSetHint />}>
        <div className="flex flex-wrap gap-1.5">
          {ICON_SETS.map((setId) => {
            const selected = theme.icons.set === setId;
            return (
              <button
                key={setId}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange((t) => ({ ...t, icons: { ...t.icons, set: setId } }))}
                className={cn(
                  "rounded-pill border border-line bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-line-strong hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
                  selected && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                {ICON_SET_LABELS[setId]}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-6 gap-1.5 rounded-(--card-radius) border border-line bg-surface-sunken p-2.5 text-foreground">
          {ICON_SAMPLE.map((Icon, index) => (
            <span
              key={index}
              className="grid h-8 place-items-center rounded-sm bg-card/70 text-foreground transition-colors hover:bg-accent"
            >
              <Icon className="size-4" />
            </span>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Stroke weight</span>
            <span className="font-mono text-muted-foreground">{theme.icons.stroke}</span>
          </div>
          <SegmentedControl<IconStroke>
            label="Icon stroke weight"
            stretch
            size="sm"
            value={theme.icons.stroke}
            onValueChange={(stroke) => onChange((t) => ({ ...t, icons: { ...t.icons, stroke } }))}
            options={[
              { value: "light", label: "Light" },
              { value: "regular", label: "Regular" },
              { value: "bold", label: "Bold" },
            ]}
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-sunken px-3 py-2">
          <div className="min-w-0">
            <label htmlFor="studio-duotone" className="block text-xs font-medium text-foreground">
              Duotone fill
            </label>
            <p className="text-[11px] text-muted-foreground">
              {theme.icons.set === "phosphor"
                ? "Two-tone Phosphor icon shading active."
                : "Available when Phosphor icon set is selected."}
            </p>
          </div>
          <Switch
            id="studio-duotone"
            checked={theme.icons.duotone}
            disabled={theme.icons.set !== "phosphor"}
            onCheckedChange={(duotone) => onChange((t) => ({ ...t, icons: { ...t.icons, duotone } }))}
          />
        </div>
      </GroupBlock>

      <GroupBlock
        title="Typography"
        hint="Self-hosted Fontsource faces loaded on demand."
        action={
          (theme.fonts.display !== "style" || theme.fonts.body !== "style" || theme.fonts.code !== "style") && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onChange((t) => ({ ...t, fonts: { ...DEFAULT_THEME.fonts } }))}
            >
              Reset faces
            </Button>
          )
        }
      >
        <div className="space-y-3">
          <FontRolePicker
            label="Display & headings"
            fontRole="display"
            value={theme.fonts.display}
            onChange={(display) => onChange((t) => ({ ...t, fonts: { ...t.fonts, display } }))}
          />
          <FontRolePicker
            label="Body & UI"
            fontRole="body"
            value={theme.fonts.body}
            onChange={(body) => onChange((t) => ({ ...t, fonts: { ...t.fonts, body } }))}
          />
          <FontRolePicker
            label="Code & mono"
            fontRole="code"
            value={theme.fonts.code}
            onChange={(code) => onChange((t) => ({ ...t, fonts: { ...t.fonts, code } }))}
          />
        </div>

        {/* Live miniature typography specimen */}
        <div className="space-y-2 rounded-(--card-radius) border border-line bg-surface-sunken p-3">
          <div className="text-lg leading-tight font-semibold type-display">Design languages, composed.</div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Sphinx of black quartz, judge my vow — 0123456789.
          </p>
          <code className="block truncate rounded-sm border border-line bg-card px-2 py-1 font-mono text-[11px] text-foreground">
            {`skin: "${theme.skin}" · effect: "${resolveThemeEffect(theme)}"`}
          </code>
        </div>
      </GroupBlock>
    </div>
  );
}

/* ── 5. Export tab ───────────────────────────────────────────────────────── */

type ExportFormat = "cli" | "css" | "json" | "registry";

export function ExportTab({ theme }: { readonly theme: Theme }) {
  const [format, setFormat] = useState<ExportFormat>("cli");
  const id = slug(theme.name);
  const cliCommand = buildCliCommand(theme);
  const htmlSnippet = buildHtmlSnippet(theme);
  const cssCode = themeToCss(theme);
  const jsonCode = `${JSON.stringify(theme, null, 2)}\n`;
  const registryCode = `${JSON.stringify(themeToRegistryItem(theme), null, 2)}\n`;

  const downloadable =
    format === "css"
      ? { file: `${id}.css`, mime: "text/css", text: cssCode }
      : format === "json"
        ? { file: `${id}.json`, mime: "application/json", text: jsonCode }
        : format === "registry"
          ? { file: `preset-${id}.json`, mime: "application/json", text: registryCode }
          : null;

  return (
    <div>
      <GroupBlock title="Active configuration" hint="Every axis currently baked into your export.">
        <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
          <div className="rounded-md border border-line bg-surface-sunken px-2.5 py-1.5">
            <span className="text-muted-foreground">style </span>
            <span className="font-medium text-foreground">{theme.skin}</span>
          </div>
          <div className="rounded-md border border-line bg-surface-sunken px-2.5 py-1.5">
            <span className="text-muted-foreground">effect </span>
            <span className="font-medium text-foreground">{resolveThemeEffect(theme)}</span>
          </div>
          <div className="rounded-md border border-line bg-surface-sunken px-2.5 py-1.5">
            <span className="text-muted-foreground">palette </span>
            <span className="font-medium text-foreground">
              {theme.palette === "custom" ? `oklch(${theme.hue}°)` : theme.palette}
            </span>
          </div>
          <div className="rounded-md border border-line bg-surface-sunken px-2.5 py-1.5">
            <span className="text-muted-foreground">icons </span>
            <span className="font-medium text-foreground">
              {theme.icons.set}/{theme.icons.stroke}
            </span>
          </div>
        </div>
      </GroupBlock>

      <GroupBlock title="Export output">
        <SegmentedControl<ExportFormat>
          label="Export format"
          stretch
          size="sm"
          value={format}
          onValueChange={setFormat}
          options={[
            { value: "cli", label: "CLI", icon: <Terminal className="size-3" /> },
            { value: "css", label: "CSS", icon: <FileCode className="size-3" /> },
            { value: "json", label: "JSON", icon: <FileJson className="size-3" /> },
            { value: "registry", label: "Registry", icon: <Code2 className="size-3" /> },
          ]}
        />

        {format === "cli" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">1. Install style, icons &amp; fonts</span>
                <CopyButton text={cliCommand} />
              </div>
              <CodeBlock code={cliCommand} file="install.sh" dense />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">2. Apply attributes on &lt;html&gt;</span>
                <CopyButton text={htmlSnippet} />
              </div>
              <CodeBlock code={htmlSnippet} file="index.html" dense />
            </div>

            <div className="rounded-md border border-line bg-surface-sunken p-3 text-xs leading-relaxed text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-foreground">
                <Wand2 className="size-3.5 text-primary" /> Ship as a reusable preset
              </div>
              Save the JSON tab into{" "}
              <code className="font-mono text-foreground">registry/themes/presets/{id}.json</code> and run{" "}
              <code className="font-mono text-foreground">pnpm gen</code> to register{" "}
              <code className="font-mono text-foreground">@bibz/preset-{id}</code>.
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <CodeBlock code={downloadable?.text ?? ""} file={downloadable?.file ?? "theme.json"} dense />
            {downloadable && (
              <Button
                type="button"
                className="w-full"
                onClick={() => downloadTextFile(downloadable.file, downloadable.text, downloadable.mime)}
              >
                <Download className="size-4" /> Download {downloadable.file}
              </Button>
            )}
          </div>
        )}
      </GroupBlock>
    </div>
  );
}
