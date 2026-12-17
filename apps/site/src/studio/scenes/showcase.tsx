/**
 * The stage for look, style, colour and type: the theme on real components,
 * with what each mode decides laid out beside them (the shapes and the depth
 * ladder of a style, the colour roles in light and dark, the three faces and
 * the icon set).
 */
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import {
  Bell,
  Bot,
  Calendar,
  Check,
  Cloud,
  Download,
  FileText,
  Flame,
  Folder,
  Heart,
  Home,
  Image,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Terminal,
  User,
  Zap,
} from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { fontName, paletteName, skinName } from "../describe";
import { contrast, primaryOf, SCALE_STEPS, schemeOf } from "../schemes";
import { Spot, ThemeTile } from "../ui";
import {
  BadgeStrip,
  Bench,
  ControlsStrip,
  DialogSpecimen,
  FigureCard,
  FormCard,
  MenuSpecimen,
  TeamCard,
} from "./parts";

const SURFACE_KEYS = ["skin", "radius", "shadow", "material", "color.surface", "texture"] as const;
const CONTROL_KEYS = ["skin", "radius", "palette", "hue", "chroma", "color.accent", "material"] as const;
const TEXT_KEYS = ["font", "color.text"] as const;

/** The same three cards every scene starts from. */
function Screen() {
  return (
    <div className="grid gap-3 lg:grid-cols-12" data-enter>
      <Spot on={SURFACE_KEYS} label="Surface: ground, line, corners, shadow" className="lg:col-span-7">
        <FormCard className="h-full" />
      </Spot>
      <div className="grid content-start gap-3 lg:col-span-5">
        <Spot on={[...SURFACE_KEYS, "palette", "hue", "chroma", "effect"]} label="Figure and chart">
          <FigureCard />
        </Spot>
        <Spot on={SURFACE_KEYS} label="Surface">
          <TeamCard />
        </Spot>
      </div>
    </div>
  );
}

/* ── style ───────────────────────────────────────────────────────────────── */

const SHAPES = [
  { name: "Card", use: "cards, panels", cls: "rounded-(--card-radius)", box: "h-16 w-24" },
  { name: "Overlay", use: "menus, dialogs", cls: "rounded-(--overlay-radius)", box: "h-16 w-24" },
  { name: "Field", use: "inputs, selects", cls: "rounded-(--field-radius)", box: "h-9 w-24" },
  { name: "Button", use: "buttons, tabs", cls: "rounded-(--button-radius)", box: "h-9 w-20" },
] as const;

const LEVELS = [
  { name: "Sunken", use: "wells, code", cls: "bg-surface-sunken surface-sunken" },
  { name: "Page", use: "the ground", cls: "bg-background" },
  { name: "Card", use: "cards, panels", cls: "bg-card surface-card shadow-(--card-shadow)" },
  { name: "Raised", use: "hovered cards", cls: "bg-surface-raised surface-raised shadow-raised" },
  { name: "Overlay", use: "menus, popovers", cls: "bg-popover surface-overlay shadow-(--overlay-shadow)" },
  { name: "Floating", use: "dialogs, sheets", cls: "bg-surface-floating surface-floating shadow-(--overlay-shadow)" },
] as const;

/** The six levels a surface can sit on, from the well to the dialog. */
export function DepthLadder({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6", className)}>
      {LEVELS.map((l, i) => (
        <div
          key={l.name}
          className={cn(
            "flex min-h-24 flex-col justify-between rounded-(--card-radius) border border-line p-3 text-foreground",
            l.cls,
          )}
        >
          <span className="font-mono text-[10px] text-muted-foreground">{i}</span>
          <span>
            <span className="block text-sm font-medium">{l.name}</span>
            <span className="block text-xs text-muted-foreground">{l.use}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function StyleScene({ theme, anatomy }: { theme: Theme; anatomy: boolean }) {
  return (
    <div className="space-y-3">
      <Screen />
      <Bench title="Controls" lead="Every variant of a button and a badge, in this style.">
        <Spot on={CONTROL_KEYS} label="Controls: shape and accent" className="w-fit max-w-full">
          <ControlsStrip />
        </Spot>
        <BadgeStrip className="mt-3" />
      </Bench>
      {anatomy && (
        <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Bench
            title="Shape"
            lead={
              theme.tweaks.radius === undefined
                ? `${skinName(theme.skin)}'s own corners. The radius slider scales all four together.`
                : `Card corner at ${theme.tweaks.radius}px; the three others follow it.`
            }
          >
            <Spot on={["radius", "skin"]} label="Corners" className="flex flex-wrap items-end gap-4">
              {SHAPES.map((s) => (
                <div key={s.name} className="space-y-1.5">
                  <div className={cn("border-2 border-primary/70 bg-primary/10", s.cls, s.box)} />
                  <div className="text-xs font-medium">{s.name}</div>
                  <div className="text-[11px] text-muted-foreground">{s.use}</div>
                </div>
              ))}
            </Spot>
          </Bench>
          <Bench
            title="Depth"
            lead="The six levels a surface can sit on. The style draws each one; the shadow override reaches cards and above."
          >
            <Spot on={["shadow", "skin", "material", "color.surface", "color.page"]} label="Depth: grounds and shadows">
              <DepthLadder className="xl:grid-cols-3 2xl:grid-cols-6" />
            </Spot>
          </Bench>
        </div>
      )}
      <Bench
        title="Overlays"
        lead="A menu and a dialog, drawn open: the two surfaces that float over the page."
        bodyClassName="flex flex-wrap items-start gap-6"
      >
        <Spot on={SURFACE_KEYS} label="Overlay surface">
          <MenuSpecimen />
        </Spot>
        <Spot on={SURFACE_KEYS} label="Floating surface">
          <DialogSpecimen />
        </Spot>
      </Bench>
    </div>
  );
}

/* ── colour ──────────────────────────────────────────────────────────────── */

const ACCENT_KEYS = ["palette", "hue", "chroma", "color.accent", "color.accentText"] as const;

const ROLES: readonly { name: string; use: string; cls: string; on: readonly string[] }[] = [
  { name: "Page", use: "the ground", cls: "bg-background text-foreground", on: ["color.page", "mode", "skin"] },
  { name: "Surface", use: "cards, menus", cls: "bg-card text-card-foreground", on: ["color.surface", "mode", "skin"] },
  { name: "Text", use: "on the page", cls: "bg-foreground text-background", on: ["color.text", "mode", "skin"] },
  {
    name: "Muted",
    use: "quiet fills",
    cls: "bg-muted text-muted-foreground",
    on: ["color.text", "color.page", "mode"],
  },
  { name: "Primary", use: "main action", cls: "bg-primary text-primary-foreground", on: ACCENT_KEYS },
  { name: "Secondary", use: "second action", cls: "bg-secondary text-secondary-foreground", on: ["mode", "skin"] },
  { name: "Accent", use: "hover, selection", cls: "bg-accent text-accent-foreground", on: ACCENT_KEYS },
  { name: "Success", use: "done, online", cls: "bg-success text-background", on: ["mode"] },
  { name: "Warning", use: "attention", cls: "bg-warning text-foreground", on: ["mode"] },
  { name: "Danger", use: "errors, delete", cls: "bg-destructive-fill text-destructive-foreground", on: ["mode"] },
  { name: "Info", use: "notices", cls: "bg-info text-background", on: ["mode"] },
];

const SERIES = [
  { cls: "bg-chart-1", h: 72 },
  { cls: "bg-chart-2", h: 54 },
  { cls: "bg-chart-3", h: 88 },
  { cls: "bg-chart-4", h: 40 },
  { cls: "bg-chart-5", h: 63 },
] as const;

/** A CSS colour as the browser paints it, laid over `ground` when it is translucent: `#rrggbb`. */
function paint(color: string, ground = "#ffffff"): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return ground;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

interface Measured {
  readonly text: number;
  readonly muted: number;
  readonly label: number;
}

/** The contrast the tile really shows, read once its colours have settled (buttons ease their colour). */
function useContrast(theme: Theme) {
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<Measured | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const tile = ref.current?.firstElementChild;
      const button = tile?.querySelector("[data-slot=button][data-variant=default]");
      const muted = tile?.querySelector("[data-measure=muted]");
      if (!tile || !button || !muted) return;
      const page = paint(getComputedStyle(tile).backgroundColor);
      const fill = paint(getComputedStyle(button).backgroundColor, page);
      setMeasured({
        text: contrast(paint(getComputedStyle(tile).color, page), page),
        muted: contrast(paint(getComputedStyle(muted).color, page), page),
        label: contrast(paint(getComputedStyle(button).color, fill), fill),
      });
    }, 420);
    return () => window.clearTimeout(id);
  }, [theme]);
  return { ref, measured };
}

function Ratio({ name, value }: { name: string; value: number }) {
  const pass = value >= 4.5;
  return (
    <span
      title={pass ? "Passes WCAG AA for text (4.5:1)" : "Below WCAG AA for text (4.5:1)"}
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[10.5px] normal-case tabular-nums",
        pass ? "border-line text-foreground" : "border-destructive/50 bg-destructive/10 text-destructive",
      )}
    >
      {name} {value.toFixed(1)}:1
      <span className={pass ? "text-success" : "text-destructive"}>{pass ? "AA" : "low"}</span>
    </span>
  );
}

function ModeSample({ theme, mode, active }: { theme: Theme; mode: "light" | "dark"; active: boolean }) {
  const shown = { ...theme, mode };
  const { ref, measured } = useContrast(shown);
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground uppercase">
        {mode}
        {active && (
          <Badge variant="soft" size="sm">
            Showing now
          </Badge>
        )}
        {measured && (
          <Spot on={["color", "palette", "skin", "mode"]} label="Contrast" className="ml-auto flex flex-wrap gap-1">
            <Ratio name="text" value={measured.text} />
            <Ratio name="muted" value={measured.muted} />
            <Ratio name="label on primary" value={measured.label} />
          </Spot>
        )}
      </div>
      <div ref={ref}>
        <ThemeTile live theme={shown} className="rounded-(--card-radius) border border-line p-4">
          <div className="space-y-3">
            <FigureCard />
            <div className="flex flex-wrap gap-2">
              <Button size="sm">Primary</Button>
              <Button size="sm" variant="soft">
                Soft
              </Button>
              <Button size="sm" variant="outline">
                Outline
              </Button>
            </div>
            <BadgeStrip />
            <p className="text-sm text-foreground">
              Body text on the page,{" "}
              <span data-measure="muted" className="text-muted-foreground">
                muted text beside it
              </span>
              , and <span className="text-primary underline underline-offset-4">a link</span>.
            </p>
          </div>
        </ThemeTile>
      </div>
    </div>
  );
}

/** What the colours come from, in one line. */
function colorSource(theme: Theme): string {
  const scheme = schemeOf(theme.tweaks.colors, theme.tweaks.dark);
  const primary = primaryOf(theme).toUpperCase();
  if (scheme)
    return `The ${scheme.name} scheme built from ${primary}: ${scheme.description.charAt(0).toLowerCase()}${scheme.description.slice(1)}`;
  if (theme.tweaks.colors || theme.tweaks.dark) return `Your exact colours, accent ${primary}.`;
  const accent = theme.palette === "custom" ? `your hue at ${theme.hue}°` : `the ${paletteName(theme.palette)} palette`;
  return `The accent comes from ${accent}; the grounds and the text from ${skinName(theme.skin)}.`;
}

/** Each step of the scale, drawn by the role that carries it, so the board shows the style's own steps too. */
const STEP_CLASS: Record<string, string> = {
  page: "bg-background",
  surface: "bg-card",
  fill: "bg-muted",
  line: "bg-border",
  muted: "bg-muted-foreground",
  text: "bg-foreground",
  accent: "bg-primary",
  accentText: "bg-primary-foreground",
};

/** The scale of one mode: every step, what it is for, and its value when a scheme set it. */
function ScaleRow({ theme, mode }: { theme: Theme; mode: "light" | "dark" }) {
  const set = mode === "dark" ? (theme.tweaks.dark ?? theme.tweaks.colors) : theme.tweaks.colors;
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="font-mono text-[11px] text-muted-foreground uppercase">{mode}</div>
      <ThemeTile theme={{ ...theme, mode }} className="rounded-(--card-radius) border border-line p-3">
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {SCALE_STEPS.map((step, i) => (
            <div key={step.key} className="min-w-0 space-y-1">
              <div className={cn("h-12 rounded-md border border-line/60", STEP_CLASS[step.key])} />
              <div className="flex items-baseline gap-1 text-[11px] leading-tight font-medium">
                <span className="font-mono text-[9.5px] text-muted-foreground">{i + 1}</span>
                {step.name}
              </div>
              <div className="text-[10px] leading-tight text-muted-foreground">{step.use}</div>
              <div className="font-mono text-[10px] text-muted-foreground uppercase">
                {set?.[step.key] ?? "style's"}
              </div>
            </div>
          ))}
        </div>
      </ThemeTile>
    </div>
  );
}

export function ColorScene({ theme, dark }: { theme: Theme; dark: boolean }) {
  return (
    <div className="space-y-3">
      <Bench
        title="The scale"
        lead={`${colorSource(theme)} Eight steps per mode, each with one job; every component reads them through its roles.`}
      >
        <Spot
          on={["color", "palette", "hue", "chroma", "skin"]}
          label="The scale"
          className="grid gap-4 xl:grid-cols-2"
        >
          <ScaleRow theme={theme} mode="light" />
          <ScaleRow theme={theme} mode="dark" />
        </Spot>
      </Bench>

      <Bench title="Roles" lead="Every component reads these roles, never a raw colour.">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-11">
          {ROLES.map((r) => (
            <Spot key={r.name} on={r.on} label={r.name}>
              <div className={cn("flex h-20 flex-col justify-end rounded-md border border-line/70 p-2", r.cls)}>
                <span className="text-xs leading-tight font-semibold">{r.name}</span>
                <span className="text-[10px] leading-tight opacity-75">{r.use}</span>
              </div>
            </Spot>
          ))}
        </div>
      </Bench>

      <Bench
        title="Light and dark, side by side"
        lead="The same theme in both modes at once, with the contrast each one really shows: body text and muted text on the page, the label on a primary button."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <ModeSample theme={theme} mode="light" active={!dark} />
          <ModeSample theme={theme} mode="dark" active={dark} />
        </div>
      </Bench>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Bench title="Chart series" lead="Five colours derived from the accent, for charts, gauges and meters.">
          <Spot on={[...ACCENT_KEYS, "mode"]} label="Chart colours" className="flex h-28 items-end gap-2">
            {SERIES.map((s, i) => (
              <div key={s.cls} className="flex flex-1 flex-col items-center gap-1">
                <div className={cn("w-full rounded-t-sm", s.cls)} style={{ height: s.h }} />
                <span className="font-mono text-[10px] text-muted-foreground">{i + 1}</span>
              </div>
            ))}
          </Spot>
        </Bench>
        <Bench title="In use" lead="The accent on real controls: buttons, a switch, a slider, a selected tab, a link.">
          <Spot on={ACCENT_KEYS} label="Accent on controls" className="w-fit max-w-full space-y-4">
            <ControlsStrip />
            <div className="flex flex-wrap items-center gap-5">
              <Switch defaultChecked aria-label="A switch" />
              <Slider defaultValue={[60]} aria-label="A slider" className="w-40" />
              <Tabs defaultValue="week">
                <TabsList>
                  <TabsTrigger value="day">Day</TabsTrigger>
                  <TabsTrigger value="week">Week</TabsTrigger>
                  <TabsTrigger value="month">Month</TabsTrigger>
                </TabsList>
              </Tabs>
              <span className="text-sm text-primary underline underline-offset-4">A link</span>
            </div>
          </Spot>
        </Bench>
      </div>
    </div>
  );
}

/* ── type & icons ────────────────────────────────────────────────────────── */

const ICONS = [
  Home,
  Search,
  Bell,
  Mail,
  Calendar,
  User,
  Settings,
  Heart,
  Star,
  Folder,
  FileText,
  Image,
  MessageSquare,
  Bot,
  Sparkles,
  Layers,
  Zap,
  Shield,
  Lock,
  Cloud,
  Download,
  Terminal,
  Flame,
  Check,
];

export function TypeScene({ theme }: { theme: Theme }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 xl:grid-cols-2">
        <Bench title={`Display · ${fontName(theme.fonts.display)}`} lead="Headings, titles and big numbers.">
          <Spot on={["font.display", "skin"]} label="Display face">
            <div className="text-[clamp(2rem,4.2vw,3.5rem)] leading-[0.98] font-semibold tracking-tight type-display">
              One base, many design languages.
            </div>
            <div className="mt-4 flex items-baseline gap-6 type-display">
              <span className="text-4xl font-semibold tabular-nums">48,240</span>
              <span className="text-2xl font-semibold">Quarterly report</span>
              <span className="text-lg font-medium">Section title</span>
            </div>
          </Spot>
        </Bench>
        <Bench title={`Body · ${fontName(theme.fonts.body)}`} lead="Text, labels and buttons: most of the interface.">
          <Spot on={["font.body", "skin", "color.text"]} label="Body face" className="space-y-3">
            <p className="max-w-[62ch] text-base leading-relaxed">
              Sphinx of black quartz, judge my vow. Every surface, corner, line and shadow derives from roles, so a
              theme changes all of them at once without touching a component.
            </p>
            <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
              Smaller, muted text for captions and help: 0123456789, 14:32, €1,204.50, 98.6%.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">Save changes</Button>
              <Button size="sm" variant="outline">
                Cancel
              </Button>
              <Badge variant="soft">New</Badge>
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Label</span>
            </div>
          </Spot>
        </Bench>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
        <Bench title={`Code · ${fontName(theme.fonts.code)}`} lead="Code blocks, keys and numbers in tables.">
          <Spot on={["font.code", "skin"]} label="Code face">
            <pre className="overflow-x-auto rounded-(--field-radius) border border-line bg-surface-sunken p-3 font-mono text-[13px] leading-relaxed">
              {`const theme = parseTheme(json);
applyTheme(document.documentElement, theme);
// 0O 1lI {} [] => !== 0.25rem`}
            </pre>
          </Spot>
        </Bench>
        <Bench
          title={`Icons · ${theme.icons.set} · ${theme.icons.stroke}`}
          lead="One import for every icon: the set and the stroke redraw them all."
        >
          <Spot on={["icons"]} label="Icons">
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
              {ICONS.map((Icon, i) => (
                <span key={i} className="grid aspect-square place-items-center rounded-sm border border-line bg-card">
                  <Icon className="size-5" />
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-end gap-4 text-muted-foreground">
              {[16, 20, 24, 32].map((px) => (
                <span key={px} className="flex flex-col items-center gap-1">
                  <Sparkles style={{ width: px, height: px }} className="text-foreground" />
                  <span className="font-mono text-[10px]">{px}</span>
                </span>
              ))}
            </div>
          </Spot>
        </Bench>
      </div>

      <Bench title="In context" lead="The faces and the icons on a real screen.">
        <Spot on={TEXT_KEYS} label="Type in use">
          <Screen />
        </Spot>
      </Bench>
    </div>
  );
}
