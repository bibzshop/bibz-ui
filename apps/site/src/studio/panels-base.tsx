/**
 * The bubble's controls for look, style, colour, type and export. Each control
 * names what it reaches (`k`) so the stage points at it, and carries a line of
 * explanation for the bubble's footer.
 */
import { useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { ColorPicker, ColorPickerContent, ColorPickerTrigger, parseColor } from "@/registry/base/ui/color-picker";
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
import {
  ChevronDown,
  Dices,
  Download,
  type IconStroke,
  Laptop,
  Moon,
  RotateCcw,
  Sun,
  Wand2,
  X,
} from "@/registry/core/lib/icons";
import {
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
import { materialName, paletteName, skinName } from "./describe";
import { primaryOf, schemeOf, schemesFor, styleColors, withPrimary, withScheme } from "./schemes";
import { type ExportFormat, exportFormat, styleKeep, useExportFormat, useStyleKeep } from "./state";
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

type Axis = "palette" | "fonts" | "icons" | "texture" | "effect";
const ALL_AXES: readonly Axis[] = ["palette", "fonts", "icons", "texture", "effect"];
const AXES: readonly { id: Axis; label: string; k: string }[] = [
  { id: "palette", label: "Colours", k: "palette" },
  { id: "fonts", label: "Faces", k: "font" },
  { id: "icons", label: "Icons", k: "icons" },
  { id: "texture", label: "Effect level", k: "texture" },
  { id: "effect", label: "Effect", k: "effect" },
];

/** An axis's values; colours include the accent's hue and the exact colours. */
function axisOf(t: Theme, axis: Axis): Partial<Theme> {
  if (axis === "palette")
    return {
      palette: t.palette,
      hue: t.hue,
      chroma: t.chroma,
      tweaks: { colors: t.tweaks.colors, dark: t.tweaks.dark },
    };
  return { [axis]: t[axis] };
}

function withAxes(t: Theme, values: Partial<Theme>): Theme {
  const { tweaks, ...rest } = values;
  return { ...t, ...rest, tweaks: tweaks ? { ...t.tweaks, ...tweaks } : t.tweaks };
}

/** The current style's own proposal for every axis, exact colours dropped. */
const styleOwn = (t: Theme): Theme =>
  withAxes(withStyle(t, t.skin), { tweaks: { colors: undefined, dark: undefined } });

const sameAxis = (a: Theme, b: Theme, axis: Axis) =>
  JSON.stringify(axisOf(a, axis)) === JSON.stringify(axisOf(b, axis));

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

const PICK_HINT =
  '"Its whole look": the style\'s colours, faces, icons and effects, now and on every style you pick. "Keep mine": yours come back and stay.';

export function StylePanel({ theme, onChange }: PanelProps) {
  const { keep, mine } = useStyleKeep();
  const own = styleOwn(theme);
  /** Puts a style's proposal on these axes now, remembering what was there. */
  const takeStyle = (axes: readonly Axis[], skin = theme.skin) => {
    const target = styleOwn({ ...theme, skin });
    const replaced = axes.filter((a) => !sameAxis(theme, target, a)).map((a) => axisOf(theme, a));
    if (replaced.length) styleKeep.set((s) => ({ ...s, mine: Object.assign({}, s.mine, ...replaced) }));
    onChange((t) => axes.reduce((next, a) => withAxes(next, axisOf(styleOwn({ ...t, skin }), a)), { ...t, skin }));
  };
  const pick = (skin: SkinId) => (keep ? onChange((t) => withStyle(t, skin, ALL_AXES)) : takeStyle(ALL_AXES, skin));
  /** Brings back what "its whole look" replaced on these axes. */
  const takeMine = (axes: readonly Axis[]) => {
    if (mine) onChange((t) => axes.reduce((next, a) => withAxes(next, axisOf(withAxes(t, mine), a)), t));
  };
  const hasMine = (axis: Axis) => Boolean(mine) && !sameAxis(withAxes(theme, mine ?? {}), theme, axis);

  return (
    <>
      <Group title="Picking a style">
        <Control k="skin" label="Picking a style" hint={PICK_HINT} className="space-y-2">
          <SegmentedControl<"style" | "mine">
            label="Picking a style"
            stretch
            size="sm"
            value={keep ? "mine" : "style"}
            onValueChange={(v) => {
              styleKeep.set((s) => ({ ...s, keep: v === "mine" }));
              if (v === "style") takeStyle(ALL_AXES);
              else takeMine(ALL_AXES);
            }}
            options={[
              { value: "style", label: "Its whole look" },
              { value: "mine", label: "Keep mine" },
            ]}
          />
        </Control>
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-[11px] text-muted-foreground">Now:</span>
          {AXES.map(({ id, label, k }) => {
            const styles = sameAxis(theme, own, id);
            const back = hasMine(id);
            return (
              <Control
                key={id}
                k={k}
                label={`${label}: ${styles ? "the style's" : "yours"}`}
                hint={
                  styles
                    ? back
                      ? `${label} are the style's. Click to bring yours back.`
                      : `${label} are the style's own.`
                    : `${label} are yours. Click to take the style's instead.`
                }
              >
                <button
                  type="button"
                  disabled={styles && !back}
                  onClick={() => (styles ? takeMine([id]) : takeStyle([id]))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default",
                    styles
                      ? "border-line text-muted-foreground enabled:hover:text-foreground"
                      : "border-primary/50 bg-primary/10 text-foreground hover:bg-primary/15",
                  )}
                >
                  <span className="font-medium">{label}</span>
                  <span className="font-mono text-[10px] opacity-80">{styles ? "style's" : "mine"}</span>
                </button>
              </Control>
            );
          })}
        </div>
      </Group>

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
                  <ThemeTile
                    theme={
                      keep
                        ? {
                            ...withStyle(bare(theme), skin.id, ALL_AXES),
                            tweaks: { colors: theme.tweaks.colors, dark: theme.tweaks.dark },
                          }
                        : withStyle(bare(theme), skin.id)
                    }
                    className="h-11 rounded-sm"
                  >
                    <TileSample />
                  </ThemeTile>
                }
              />
            ))}
          </div>
        </Group>
      ))}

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

const EXACT: readonly { key: keyof TweakColors; label: string; hint: string }[] = [
  { key: "page", label: "Page", hint: "The ground. Sunken wells derive from it." },
  { key: "surface", label: "Surface", hint: "Cards, menus and dialogs. Fields and selected rows derive from it." },
  { key: "text", label: "Text", hint: "Body text. Muted text and lines derive from it." },
  { key: "fill", label: "Fill", hint: "Wells and secondary controls; hover steps from it." },
  { key: "line", label: "Line", hint: "Borders; the subtle and strong lines step from it." },
  { key: "muted", label: "Muted text", hint: "Secondary text and captions." },
  { key: "accent", label: "Accent", hint: "Primary buttons, links and focus rings." },
  { key: "accentText", label: "On accent", hint: "The label on a primary button." },
];

type Target = "colors" | "dark";

/** A scheme drawn small: the same sample in light and in dark, side by side. */
function SchemePreview({ theme }: { theme: Theme }) {
  return (
    <div className="grid h-14 grid-cols-2 overflow-hidden rounded-sm border border-line/60">
      {(["light", "dark"] as const).map((mode) => (
        <ThemeTile key={mode} theme={{ ...theme, mode }}>
          <TileSample />
        </ThemeTile>
      ))}
    </div>
  );
}

const PALETTE_SWATCHES = PALETTES.filter((p) => p.id !== "custom");

export function ColorPanel({ theme, onChange }: PanelProps) {
  const [target, setTarget] = useState<Target>(theme.tweaks.dark ? "dark" : "colors");
  const [fine, setFine] = useState(false);
  const primary = primaryOf(theme);
  const schemes = schemesFor(primary);
  const current = schemeOf(theme.tweaks.colors, theme.tweaks.dark);
  const anyExact = Boolean(theme.tweaks.colors || theme.tweaks.dark);
  const asDesigned = !anyExact && theme.palette === styleColors(theme).palette;
  const source = current
    ? `${current.name} scheme`
    : anyExact
      ? "Your exact colours"
      : asDesigned
        ? "The style's colours"
        : `${paletteName(theme.palette)} on the style's grounds`;
  const preview = bare(theme);
  const exact = theme.tweaks[target] ?? {};
  const setExact = (key: keyof TweakColors, value: string | undefined) =>
    onChange((t) => {
      const { [key]: _drop, ...rest } = t.tweaks[target] ?? {};
      const next = value ? { ...rest, [key]: value } : rest;
      return { ...t, tweaks: { ...t.tweaks, [target]: Object.keys(next).length ? next : undefined } };
    });

  return (
    <>
      <Group title="Primary colour">
        <Control
          k="color.accent"
          label="Primary colour"
          hint="Any colour. The schemes below are rebuilt around it, and charts follow its hue."
          className="flex items-center gap-2"
        >
          <ColorPicker
            label="Primary colour"
            value={primary}
            onValueChange={(hex) => onChange((t) => withPrimary(t, hex))}
          >
            <ColorPickerTrigger asChild>
              <button
                type="button"
                aria-label="Primary colour"
                className="h-9 w-12 shrink-0 rounded-(--field-radius) border border-line-strong shadow-(--button-shadow) focus-visible:outline-2 focus-visible:outline-ring"
                style={{ backgroundColor: primary }}
              />
            </ColorPickerTrigger>
            <ColorPickerContent />
          </ColorPicker>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium">{source}</span>
            <span className="block font-mono text-[11px] text-muted-foreground uppercase">{primary}</span>
          </span>
        </Control>
        <div className="flex flex-wrap gap-1.5">
          {PALETTE_SWATCHES.map((p) => {
            const hex = parseColor(p.swatch[0]) ?? "#000000";
            const on = theme.palette === p.id && primary === hex;
            return (
              <Control
                key={p.id}
                k="palette"
                label={`${p.name} palette`}
                hint={`${p.description} Sets the primary to it.`}
              >
                <button
                  type="button"
                  aria-label={`${p.name} palette`}
                  aria-pressed={on}
                  onClick={() => onChange((t) => withPrimary(t, hex, p.id))}
                  className={cn(
                    "size-6 rounded-full border border-line-strong transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    on && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                  )}
                  style={{ backgroundColor: hex }}
                />
              </Control>
            );
          })}
        </div>
      </Group>

      <Group
        title="Scheme"
        action={
          !asDesigned && (
            <GroupAction onClick={() => onChange(styleColors)}>
              <RotateCcw /> Style's colours
            </GroupAction>
          )
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          <Tile
            k="color.page"
            label="The style's colours"
            hint="The style as designed: its grounds, its text and its own palette. No exact colour."
            selected={asDesigned}
            onSelect={() => onChange(styleColors)}
            title="Style's"
            meta="as designed"
            preview={<SchemePreview theme={styleColors(preview)} />}
          />
          {schemes.map((s) => (
            <Tile
              key={s.id}
              k="color.page"
              label={`${s.name} scheme`}
              hint={`${s.description} Light and dark both set: text at 7:1, muted text and labels at 4.5:1 or more.`}
              selected={current?.id === s.id}
              onSelect={() => onChange((t) => withScheme(t, s.id, primary))}
              title={s.name}
              meta={s.id === "neutral" ? "accent only" : "8-step scale"}
              preview={<SchemePreview theme={{ ...preview, tweaks: { colors: s.light, dark: s.dark } }} />}
            />
          ))}
        </div>
      </Group>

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

      <Group
        title="Exact colours"
        action={
          <GroupAction onClick={() => setFine((f) => !f)}>
            <ChevronDown className={cn("transition-transform", fine && "rotate-180")} /> {fine ? "Hide" : "Fine-tune"}
          </GroupAction>
        }
      >
        {!fine ? (
          <p className="text-[11.5px] leading-snug text-muted-foreground">
            The scheme's eight steps per mode. Open to change one by hand; what derives from it follows.
          </p>
        ) : (
          <>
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
                            !value &&
                              "bg-[repeating-linear-gradient(45deg,var(--color-line)_0_3px,transparent_3px_6px)]",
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
          </>
        )}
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
