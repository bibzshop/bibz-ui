/**
 * The bubble's controls for look, style, colour, type and export. Each control
 * names what it reaches (`k`) so the stage points at it, and carries a line of
 * explanation for the bubble's footer.
 */
import { useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from "@/registry/base/ui/color-picker";
import { Input } from "@/registry/base/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/registry/base/ui/native-select";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Switch } from "@/registry/base/ui/switch";
import {
  resolveMaterial,
  SHADOW_KINDS,
  type ShadowKind,
  seedTheme,
  type TweakColors,
} from "@/registry/core/lib/engine";
import { FONT_GENRES, type FontChoice, type FontId, type FontRole, fontsFor } from "@/registry/core/lib/fonts";
import { Dices, Download, type IconStroke, Laptop, Moon, RotateCcw, Sun, Wand2, X } from "@/registry/core/lib/icons";
import {
  CHROMA_RANGE,
  DEFAULT_THEME,
  parseTheme,
  slug,
  type Theme,
  type ThemeMode,
  themeToCss,
  themeToRegistryItem,
  withStyle,
} from "@/registry/core/lib/theme";
import { PALETTES, type SkinId } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { CopyButton } from "../code-block";
import { loadFont } from "../fonts";
import { IconSetHint } from "../icon-set-hint";
import { PRESETS } from "../presets";
import { lookOf } from "../signal/looks";
import { STYLE_GROUPS } from "../signal/style-switch";
import { downloadTextFile, ICON_SET_LABELS, ICON_SETS } from "../theme-builder/theme-utils";
import { materialName, skinName } from "./describe";
import { type ExportFormat, exportFormat, useExportFormat } from "./state";
import { Control, Group, GroupAction, type PanelProps, SliderRow, ThemeTile, Tile, TileSample } from "./ui";

/* ── look ────────────────────────────────────────────────────────────────── */

const WORDS = ["harbour", "neon", "orchard", "glacier", "ember", "atlas", "velvet", "signal", "dune", "quartz"];

export function LookPanel({ theme, onChange }: PanelProps) {
  const [word, setWord] = useState("");
  const draw = (w: string) => onChange(parseTheme(seedTheme(w)));
  return (
    <>
      <Group title="Name">
        <Control
          k="name"
          label="Theme name"
          hint={`Names the files and the registry item you export: @bibz/preset-${slug(theme.name)}.`}
        >
          <Input
            aria-label="Theme name"
            value={theme.name}
            onChange={(e) => onChange((t) => ({ ...t, name: e.target.value }))}
            className="h-8 text-sm"
          />
        </Control>
      </Group>

      <Group title="From a word">
        <Control
          k="look"
          label="Draw from a word"
          hint="Any word gives a whole coherent theme: material, style, hue, faces, motion, atmosphere. Same word, same theme."
        >
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (word.trim()) draw(word);
            }}
          >
            <Input
              aria-label="A word"
              placeholder="harbour, neon, ember…"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              className="h-8 text-sm"
            />
            <Button type="submit" size="sm" disabled={!word.trim()}>
              <Wand2 /> Draw
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Draw from a random word"
              onClick={() => {
                const w = `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${Math.floor(Math.random() * 1000)}`;
                setWord(w);
                draw(w);
              }}
            >
              <Dices />
            </Button>
          </form>
        </Control>
      </Group>

      <Group
        title={`Ready-made · ${PRESETS.length}`}
        action={
          <GroupAction onClick={() => onChange(DEFAULT_THEME)}>
            <RotateCcw /> Default
          </GroupAction>
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map(({ id, theme: preset }) => (
            <Tile
              key={id}
              k="look"
              hint="Replaces every layer with this look. Undo brings yours back."
              selected={theme.name === preset.name}
              onSelect={() => onChange(preset)}
              title={preset.name}
              meta={`${skinName(preset.skin)} · ${materialName(resolveMaterial(preset.material))}`}
              preview={
                <ThemeTile theme={preset} className="h-14 rounded-sm">
                  <TileSample title={preset.name} />
                </ThemeTile>
              }
            />
          ))}
        </div>
      </Group>
    </>
  );
}

/* ── style ───────────────────────────────────────────────────────────────── */

type Keep = "palette" | "fonts" | "icons" | "texture" | "effect";
const KEEP: readonly { id: Keep; label: string }[] = [
  { id: "palette", label: "palette" },
  { id: "fonts", label: "faces" },
  { id: "icons", label: "icons" },
  { id: "texture", label: "effect level" },
  { id: "effect", label: "effect" },
];

const SHADOW_WORDS: Record<ShadowKind, string> = {
  style: "Whatever the style draws.",
  none: "Flat: no shadow at all.",
  soft: "A wide, faint shadow.",
  float: "Lifted high off the page.",
  hard: "A solid offset block, poster-like.",
  glow: "A coloured halo in the accent.",
};

/** The theme without what hides a style in a small tile: its material, its backdrop, its exact colours. */
const bare = (theme: Theme): Theme => ({
  ...theme,
  material: DEFAULT_THEME.material,
  atmosphere: DEFAULT_THEME.atmosphere,
  tweaks: {},
});

export function StylePanel({ theme, onChange }: PanelProps) {
  const [keep, setKeep] = useState<readonly Keep[]>([]);
  const pick = (skin: SkinId) => onChange((t) => withStyle(t, skin, keep));
  return (
    <>
      {STYLE_GROUPS.map((group) => (
        <Group key={group.kind} title={`${group.label} · ${group.skins.length}`}>
          <div className="grid grid-cols-3 gap-1.5">
            {group.skins.map((skin) => (
              <Tile
                key={skin.id}
                k="skin"
                hint={`${skin.description} Drawn with ${lookOf(skin.id).marks}.`}
                selected={theme.skin === skin.id}
                onSelect={() => pick(skin.id)}
                title={skin.name}
                preview={
                  <ThemeTile theme={withStyle(bare(theme), skin.id, keep)} className="h-11 rounded-sm">
                    <TileSample />
                  </ThemeTile>
                }
              />
            ))}
          </div>
        </Group>
      ))}

      <Group title="A style brings its own…">
        <Control
          k="skin"
          label="Keep mine"
          hint="A style comes with its palette, faces, icons and effects so it looks as designed. Tick what the next style you pick must leave alone."
          className="flex flex-wrap gap-1"
        >
          {KEEP.map(({ id, label }) => {
            const on = keep.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setKeep((ks) => (on ? ks.filter((x) => x !== id) : [...ks, id]))}
                className={cn(
                  "rounded-full border border-line px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                  on && "border-primary bg-primary/10 text-foreground",
                )}
              >
                {on ? "keep my " : ""}
                {label}
              </button>
            );
          })}
        </Control>
      </Group>

      <Group title="Shape over the style">
        <SliderRow
          k="radius"
          label="Corner radius"
          hint="A card's corner. Buttons, fields and menus take smaller steps of it."
          value={theme.tweaks.radius ?? 12}
          min={0}
          max={40}
          format={(v) => (theme.tweaks.radius === undefined ? "style's" : `${v}px`)}
          onChange={(radius) => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, radius } }))}
          onReset={
            theme.tweaks.radius === undefined
              ? undefined
              : () => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, radius: undefined } }))
          }
        />
        <div className="grid grid-cols-3 gap-1.5">
          {SHADOW_KINDS.map((s) => (
            <Tile
              key={s.id}
              k="shadow"
              label={`Shadow: ${s.name}`}
              hint={SHADOW_WORDS[s.id]}
              selected={(theme.tweaks.shadow ?? "style") === s.id}
              onSelect={() => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, shadow: s.id } }))}
              title={s.name}
              preview={
                <ThemeTile
                  theme={{ ...bare(theme), skin: theme.skin, tweaks: { radius: theme.tweaks.radius, shadow: s.id } }}
                  className="h-10 rounded-sm bg-surface-sunken"
                >
                  <div className="grid h-full place-items-center">
                    <div className="h-5 w-10 rounded-(--card-radius) border border-line bg-card surface-card shadow-(--card-shadow)" />
                  </div>
                </ThemeTile>
              }
            />
          ))}
        </div>
      </Group>
    </>
  );
}

/* ── colour ──────────────────────────────────────────────────────────────── */

const HUE_TRACK =
  "linear-gradient(90deg, oklch(0.62 0.17 0), oklch(0.62 0.17 60), oklch(0.62 0.17 120), oklch(0.62 0.17 180), oklch(0.62 0.17 240), oklch(0.62 0.17 300), oklch(0.62 0.17 360))";

const EXACT: readonly { key: keyof TweakColors; label: string; hint: string }[] = [
  { key: "page", label: "Page", hint: "The ground. Sunken wells derive from it." },
  { key: "surface", label: "Surface", hint: "Cards, menus and dialogs." },
  { key: "text", label: "Text", hint: "Body text. Muted text and lines derive from it." },
  { key: "accent", label: "Accent", hint: "Primary buttons, links and focus rings." },
];

type Target = "colors" | "dark";

export function ColorPanel({ theme, onChange }: PanelProps) {
  const [target, setTarget] = useState<Target>(theme.tweaks.dark ? "dark" : "colors");
  const exact = theme.tweaks[target] ?? {};
  const setExact = (key: keyof TweakColors, value: string | undefined) =>
    onChange((t) => {
      const { [key]: _drop, ...rest } = t.tweaks[target] ?? {};
      const next = value ? { ...rest, [key]: value } : rest;
      return { ...t, tweaks: { ...t.tweaks, [target]: Object.keys(next).length ? next : undefined } };
    });
  const anyExact = Boolean(theme.tweaks.colors || theme.tweaks.dark);

  return (
    <>
      <Group title="Mode">
        <Control k="mode" label="Mode" hint="Light, dark, or whatever the visitor's system asks for.">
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
        </Control>
      </Group>

      <Group title="Accent palette">
        <div className="grid grid-cols-3 gap-1.5">
          {PALETTES.filter((p) => p.id !== "custom").map((p) => (
            <Tile
              key={p.id}
              k="palette"
              hint={`${p.description} The accent colours primary buttons, links, focus, selections and charts.`}
              selected={theme.palette === p.id}
              onSelect={() => onChange((t) => ({ ...t, palette: p.id }))}
              title={p.name}
              preview={
                <ThemeTile theme={{ ...theme, palette: p.id }} className="flex h-6 overflow-hidden rounded-sm">
                  <span className="flex-[3] bg-primary" />
                  <span className="flex-1 bg-chart-2" />
                  <span className="flex-1 bg-chart-3" />
                </ThemeTile>
              }
            />
          ))}
        </div>
      </Group>

      <Group title={theme.palette === "custom" ? "Your own hue · active" : "Your own hue"}>
        <SliderRow
          k="hue"
          label="Hue"
          hint="Any angle of the colour wheel. Moving it switches the accent to your own hue."
          value={theme.hue}
          min={0}
          max={360}
          format={(v) => `${v}°`}
          track={HUE_TRACK}
          onChange={(hue) => onChange((t) => ({ ...t, palette: "custom", hue }))}
        />
        <SliderRow
          k="chroma"
          label="Intensity"
          hint="0 is grey, 1 is the palettes' usual strength, above is louder."
          value={theme.chroma}
          min={CHROMA_RANGE.min}
          max={CHROMA_RANGE.max}
          step={CHROMA_RANGE.step}
          format={(v) => `${v.toFixed(2)}×`}
          track={`linear-gradient(90deg, oklch(0.58 0 ${theme.hue}), oklch(0.58 0.17 ${theme.hue}), oklch(0.58 0.27 ${theme.hue}))`}
          onChange={(chroma) => onChange((t) => ({ ...t, palette: "custom", chroma }))}
        />
      </Group>

      <Group
        title="Exact colours"
        action={
          anyExact && (
            <GroupAction
              onClick={() => onChange((t) => ({ ...t, tweaks: { ...t.tweaks, colors: undefined, dark: undefined } }))}
            >
              <RotateCcw /> Style's
            </GroupAction>
          )
        }
      >
        <SegmentedControl<Target>
          label="Which mode the colours are for"
          stretch
          size="sm"
          value={target}
          onValueChange={setTarget}
          options={[
            { value: "colors", label: "Light / both" },
            { value: "dark", label: "Dark only" },
          ]}
        />
        <div className="space-y-1.5">
          {EXACT.map(({ key, label, hint }) => {
            const value = exact[key];
            return (
              <Control
                key={key}
                k={`color.${key}`}
                label={label}
                hint={`${hint} Set it and the style's own is replaced.`}
                className="flex items-center gap-2"
              >
                <ColorPicker
                  label={`${label} colour`}
                  value={value?.startsWith("#") ? value : "#808080"}
                  onValueChange={(v) => setExact(key, v)}
                >
                  <ColorPickerTrigger asChild>
                    <button
                      type="button"
                      aria-label={`${label} colour`}
                      className={cn(
                        "size-7 shrink-0 rounded-(--field-radius) border border-line-strong focus-visible:outline-2 focus-visible:outline-ring",
                        !value && "bg-[repeating-linear-gradient(45deg,var(--color-line)_0_3px,transparent_3px_6px)]",
                      )}
                      style={value ? { backgroundColor: value } : undefined}
                    />
                  </ColorPickerTrigger>
                  <ColorPickerContent />
                </ColorPicker>
                <span className="min-w-0 flex-1 text-xs font-medium">{label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">{value ?? "style's"}</span>
                {value && (
                  <button
                    type="button"
                    aria-label={`Clear ${label}`}
                    onClick={() => setExact(key, undefined)}
                    className="text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </Control>
            );
          })}
        </div>
      </Group>
    </>
  );
}

/* ── type & icons ────────────────────────────────────────────────────────── */

const FACES: readonly { role: FontRole; label: string; hint: string }[] = [
  { role: "display", label: "Display", hint: "Headings, titles and big numbers." },
  { role: "body", label: "Body", hint: "Text, labels and buttons: most of the interface." },
  { role: "code", label: "Code", hint: "Code blocks, keys and numbers in tables." },
];

export function TypePanel({ theme, onChange }: PanelProps) {
  const custom = FACES.some(({ role }) => theme.fonts[role] !== "style");
  return (
    <>
      <Group
        title="Faces"
        action={
          custom && (
            <GroupAction onClick={() => onChange((t: Theme) => ({ ...t, fonts: { ...DEFAULT_THEME.fonts } }))}>
              <RotateCcw /> Style's
            </GroupAction>
          )
        }
      >
        {FACES.map(({ role, label, hint }) => (
          <Control
            key={role}
            k={`font.${role}`}
            label={`${label} face`}
            hint={`${hint} Self-hosted and loaded only when used.`}
            className="grid grid-cols-[4rem_1fr] items-center gap-2"
          >
            <span className="text-xs font-medium">{label}</span>
            <NativeSelect
              size="sm"
              aria-label={`${label} face`}
              value={theme.fonts[role]}
              onChange={(e) => {
                const next = e.target.value as FontChoice;
                if (next !== "style") void loadFont(next as FontId);
                onChange((t) => ({ ...t, fonts: { ...t.fonts, [role]: next } }));
              }}
            >
              <NativeSelectOption value="style">The style's face</NativeSelectOption>
              {FONT_GENRES.map((genre) => {
                const fonts = fontsFor(role).filter((f) => f.genre === genre.id);
                return fonts.length ? (
                  <NativeSelectOptGroup key={genre.id} label={genre.name}>
                    {fonts.map((f) => (
                      <NativeSelectOption key={f.id} value={f.id}>
                        {f.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                ) : null;
              })}
            </NativeSelect>
          </Control>
        ))}
      </Group>

      <Group title="Icon set" action={<IconSetHint />}>
        <div className="grid grid-cols-3 gap-1.5">
          {ICON_SETS.map((set) => (
            <Tile
              key={set}
              k="icons.set"
              label={`Icons: ${ICON_SET_LABELS[set]}`}
              hint="Five libraries behind one import, the same names everywhere: switching redraws every icon."
              selected={theme.icons.set === set}
              onSelect={() => onChange((t) => ({ ...t, icons: { ...t.icons, set } }))}
              title={ICON_SET_LABELS[set]}
            />
          ))}
        </div>
        <Control k="icons.stroke" label="Stroke" hint="How heavy every icon is drawn.">
          <SegmentedControl<IconStroke>
            label="Stroke"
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
        </Control>
        <Control
          k="icons.duotone"
          label="Duotone"
          hint={
            theme.icons.set === "phosphor"
              ? "A second, lighter tone inside each icon."
              : "Phosphor only: pick the Phosphor set to use it."
          }
          className="flex items-center justify-between gap-3"
        >
          <label htmlFor="studio-duotone" className="text-xs font-medium">
            Duotone
          </label>
          <Switch
            id="studio-duotone"
            checked={theme.icons.duotone}
            disabled={theme.icons.set !== "phosphor"}
            onCheckedChange={(duotone) => onChange((t) => ({ ...t, icons: { ...t.icons, duotone } }))}
          />
        </Control>
      </Group>
    </>
  );
}

/* ── export ──────────────────────────────────────────────────────────────── */

const FORMAT_WORDS: Record<ExportFormat, string> = {
  json: "The theme as data: keep it in your repository, or load it with parseTheme().",
  css: "A stylesheet that reproduces the theme without JavaScript (needs bibz.css). Reveals and liquid refraction still need the engine's runtime.",
  registry: "A shadcn registry item that installs the style, the fonts and the icon set the theme uses.",
};

export function exportFile(theme: Theme, format: ExportFormat) {
  const id = slug(theme.name);
  if (format === "css") return { file: `${id}.css`, mime: "text/css", text: themeToCss(theme) };
  if (format === "registry")
    return {
      file: `preset-${id}.json`,
      mime: "application/json",
      text: `${JSON.stringify(themeToRegistryItem(theme), null, 2)}\n`,
    };
  return { file: `${id}.json`, mime: "application/json", text: `${JSON.stringify(theme, null, 2)}\n` };
}

export function ExportPanel({ theme }: PanelProps) {
  const format = useExportFormat();
  const out = exportFile(theme, format);
  return (
    <>
      <Group title="File">
        <Control k="export" label="Format" hint={FORMAT_WORDS[format]}>
          <SegmentedControl<ExportFormat>
            label="Format"
            stretch
            size="sm"
            value={format}
            onValueChange={(f) => exportFormat.set({ format: f })}
            options={[
              { value: "json", label: "JSON" },
              { value: "css", label: "CSS" },
              { value: "registry", label: "Registry" },
            ]}
          />
        </Control>
        <p className="text-[11.5px] leading-snug text-muted-foreground">{FORMAT_WORDS[format]}</p>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            className="min-w-0 flex-1"
            onClick={() => downloadTextFile(out.file, out.text, out.mime)}
          >
            <Download /> <span className="truncate">{out.file}</span>
          </Button>
          <CopyButton text={out.text} />
        </div>
      </Group>
      <Group title="Ship it as a preset">
        <p className="text-[11.5px] leading-snug text-muted-foreground">
          Save the JSON as{" "}
          <code className="font-mono text-foreground">registry/themes/presets/{slug(theme.name)}.json</code> and run{" "}
          <code className="font-mono text-foreground">pnpm gen</code>: it joins the ready-made looks.
        </p>
      </Group>
    </>
  );
}
