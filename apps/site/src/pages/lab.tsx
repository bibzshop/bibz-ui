/**
 * The interactive lab:
 *  - Default view ("App examples"): real-world app shells, dashboards, AI chat,
 *    ops/admin, data viz, auth, product, media/duel and form controls tuned
 *    live across style, palette, mode, Effect style (`data-effect`), optional
 *    EffectSurface backdrop, texture intensity, icon set and viewport width,
 *    with a one-click install bar.
 *  - Primitives audit view (`?view=primitives` or `?shelf=...`): every primitive
 *    on one page, in the current theme — used by eye and by `pnpm style:audit`:
 *
 *      /lab?skin=notion&mode=dark            wear a style (with its own defaults)
 *      /lab?skin=notion&palette=ocean        …and override an axis
 *      /lab?shelf=forms                      one shelf only (primitives audit)
 *      /lab?view=primitives                  all primitive shelves
 */
import { type ComponentType, lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  AppWindow,
  ArrowRight,
  type IconSet,
  LayoutGrid,
  Maximize,
  Moon,
  Package,
  Smartphone,
  Sun,
  Tablet,
} from "@/registry/core/lib/icons";
import {
  EFFECT_STYLES,
  resolveThemeEffect,
  TEXTURE_RANGE,
  type Theme,
  type ThemeEffect,
  useTheme,
  withStyle,
} from "@/registry/core/lib/theme";
import { PALETTES, type PaletteId, SKINS, type SkinId } from "@/registry/core/lib/theme-options";
import { type ComponentEffect, cn } from "@/registry/core/lib/utils";
import { EffectSurface, type EffectSurfaceKind } from "@/registry/fx/ui/effect-surface";
import {
  ENTRIES,
  type Entry,
  entry,
  installManyCommand,
  isComponent,
  loadDemo,
  PACKAGE_MANAGERS,
  SHELVES,
} from "../catalog";
import { CopyButton } from "../code-block";
import { Preview, useAsync } from "../demo";
import { IconSetHint } from "../icon-set-hint";
import { Page, PageHeader, Panel } from "../page";
import { packageManager } from "../stores";

type LabView = "examples" | "primitives";
type TramePattern = "dot" | "block" | "led" | "ascii";

const WIDTHS = { full: undefined, tablet: 768, phone: 375 } as const;
type Width = keyof typeof WIDTHS;

const BACKDROP_OPTIONS: readonly { readonly value: EffectSurfaceKind; readonly label: string }[] = [
  { value: "none", label: "Off" },
  { value: "dither", label: "Dither" },
  { value: "grainient", label: "Grainient" },
  { value: "afterglow", label: "Afterglow" },
  { value: "mesh-gradient", label: "Mesh gradient" },
  { value: "liquid-glass", label: "Liquid glass" },
  { value: "ascii", label: "ASCII" },
];

/** Subtle token-only tonal wash behind the stage so glass refraction & grainient read immediately. */
const STAGE_TONAL_BACKDROP = {
  backgroundImage: [
    "radial-gradient(60% 55% at 18% 20%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 72%)",
    "radial-gradient(55% 55% at 84% 26%, color-mix(in oklab, var(--chart-2) 20%, transparent), transparent 70%)",
    "radial-gradient(50% 50% at 50% 88%, color-mix(in oklab, var(--chart-3) 18%, transparent), transparent 72%)",
  ].join(", "),
} as const;

const TRAME_OPTIONS: readonly { readonly value: TramePattern; readonly label: string }[] = [
  { value: "dot", label: "Dot" },
  { value: "block", label: "Block" },
  { value: "led", label: "LED" },
  { value: "ascii", label: "ASCII" },
];

const ICON_SET_OPTIONS: readonly { readonly value: IconSet; readonly label: string }[] = [
  { value: "lucide", label: "Lucide" },
  { value: "tabler", label: "Tabler" },
  { value: "phosphor", label: "Phosphor" },
  { value: "hugeicons", label: "Hugeicons" },
  { value: "remix", label: "Remix" },
];

interface ExampleSubItem {
  readonly id: string;
  readonly label: string;
  readonly description: string;
}

interface ExampleGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly ExampleSubItem[];
}

const EXAMPLE_GROUPS: readonly ExampleGroup[] = [
  {
    id: "app-shell",
    label: "App shell",
    items: [
      {
        id: "app-shell",
        label: "App shell",
        description: "Application frame with sidebar, workspace switcher, breadcrumb, search and notifications.",
      },
    ],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    items: [
      {
        id: "dashboard-shell",
        label: "Dashboard shell",
        description: "Executive dashboard shell with live KPI cards, filters and workspace layout.",
      },
      {
        id: "dashboard-analytics",
        label: "Analytics dashboard",
        description: "Web analytics overview on the dashboard grid with trends, traffic channels and goals.",
      },
    ],
  },
  {
    id: "chatbot",
    label: "Chatbot IA",
    items: [
      {
        id: "chatbot",
        label: "Chatbot IA",
        description: "Ready-made AI assistant block with streaming thread, tools and prompt composer.",
      },
      {
        id: "chat",
        label: "AI chat",
        description: "Interactive AI conversation with reasoning steps, tool calls and message actions.",
      },
    ],
  },
  {
    id: "page-shell",
    label: "Page shell",
    items: [
      {
        id: "page-shell",
        label: "Page shell",
        description: "Structured page frame with header, breadcrumbs, navigation tabs and actions.",
      },
    ],
  },
  {
    id: "ops-admin",
    label: "Ops & Admin",
    items: [
      {
        id: "env-editor",
        label: "Env editor",
        description: "Environment variables manager with secret masking, validation and import/export.",
      },
      {
        id: "api-keys",
        label: "API keys",
        description: "API key management table with scopes, expiry, rotation and revocation.",
      },
      {
        id: "ip-allowlist",
        label: "IP allowlist",
        description: "CIDR network allowlist manager for workspace access policies.",
      },
      {
        id: "job-queue",
        label: "Job queue",
        description: "Background jobs monitor with retries, payload inspection and status filters.",
      },
      {
        id: "integrations",
        label: "Integrations",
        description: "Third-party connectors gallery with connection state and configuration.",
      },
    ],
  },
  {
    id: "data-viz",
    label: "Data & Viz",
    items: [
      {
        id: "sankey-chart",
        label: "Sankey chart",
        description: "Interactive flow diagram for funnels, budgets and resource allocation.",
      },
      {
        id: "activity-heatmap",
        label: "Activity heatmap",
        description: "Calendar contribution and activity density grid.",
      },
      {
        id: "status-bars",
        label: "Status bars",
        description: "Service uptime and health timelines with incident tooltips.",
      },
      {
        id: "csv-import",
        label: "CSV import",
        description: "Multi-step spreadsheet uploader with column mapping and row validation.",
      },
      {
        id: "json-inspector",
        label: "JSON inspector",
        description: "Collapsible structured JSON tree viewer with path copy.",
      },
    ],
  },
  {
    id: "auth",
    label: "Auth",
    items: [
      {
        id: "auth-login",
        label: "Login",
        description: "Sign-in screen with email/password, magic link, OAuth and passkey.",
      },
      {
        id: "auth-otp",
        label: "OTP verification",
        description: "6-digit verification code step with resend countdown and backup code.",
      },
      {
        id: "auth-signup",
        label: "Sign up",
        description: "Account creation screen with live password strength and checklist.",
      },
    ],
  },
  {
    id: "settings-product",
    label: "Settings & Product",
    items: [
      {
        id: "settings-page",
        label: "Settings page",
        description: "Account settings: profile, appearance, notification matrix, security and billing.",
      },
      {
        id: "changelog-timeline",
        label: "Changelog timeline",
        description: "Product release notes feed with version badges, categories and highlights.",
      },
      {
        id: "team-members",
        label: "Team members",
        description: "Workspace roster with roles, invitations and member permissions.",
      },
      {
        id: "pricing",
        label: "Pricing",
        description: "Monthly/yearly switch, highlighted tiers, comparison table and FAQ.",
      },
    ],
  },
  {
    id: "duel-media",
    label: "Duel & Media",
    items: [
      {
        id: "duel",
        label: "Duel",
        description: "Swipeable comparison card deck with keyboard shortcuts, stamps and physics.",
      },
      {
        id: "image-reveal",
        label: "Image reveal",
        description: "Effect-aware image reveal with reeded glass, dither, scanline and film transitions.",
      },
      {
        id: "image-viewer",
        label: "Image viewer",
        description: "Interactive lightbox image viewer with zoom, pan, thumbnails and keyboard navigation.",
      },
      {
        id: "image-compare",
        label: "Image compare",
        description: "Before/after split image slider with draggable divider and keyboard scrubbing.",
      },
      {
        id: "image-select",
        label: "Image select",
        description: "Visual media picker grid with single and multi-selection states.",
      },
      {
        id: "dither-image",
        label: "Dither image",
        description: "Real-time Bayer halftone and dot-matrix image renderer.",
      },
    ],
  },
  {
    id: "forms-controls",
    label: "Forms & Controls",
    items: [
      {
        id: "button",
        label: "Button",
        description: "Primary, secondary, outline, ghost and effect-aware action buttons.",
      },
      {
        id: "tags-input",
        label: "Tags input",
        description: "Multi-value token field with keyboard editing, paste splitting and suggestions.",
      },
      {
        id: "date-picker",
        label: "Date picker",
        description: "Calendar popover date selector with presets and keyboard navigation.",
      },
      {
        id: "time-field",
        label: "Time field",
        description: "Segmented hour, minute and period time input with arrow-key stepping.",
      },
      {
        id: "date-time-picker",
        label: "Date & time picker",
        description: "Combined calendar, presets and time selector with timezone indicator.",
      },
      {
        id: "number-scrubber",
        label: "Number scrubber",
        description: "Draggable horizontal numeric scrubber with direct edit and fine-step modifier.",
      },
      {
        id: "choice-cards",
        label: "Choice cards",
        description: "Selectable rich option cards for single and multi-choice form steps.",
      },
    ],
  },
];

const demos = new Map<string, ComponentType>();
function demoOf(e: Entry): ComponentType {
  let Demo = demos.get(e.name);
  if (!Demo) {
    Demo = lazy(async () => (await loadDemo(e)) ?? { default: () => null });
    demos.set(e.name, Demo);
  }
  return Demo;
}

function defaultItemForGroup(group: ExampleGroup): ExampleSubItem {
  const ready = group.items.find((item) => {
    const e = entry(item.id);
    return Boolean(e?.hasDemo);
  });
  return ready ?? group.items[0]!;
}

/** The theme the URL asks for, if it asks for one. */
function useThemeFromUrl() {
  const [params] = useSearchParams();
  const { setTheme } = useTheme();
  const skin = params.get("skin");
  const palette = params.get("palette");
  const mode = params.get("mode");
  const effect = params.get("effect");
  useEffect(() => {
    if (!skin && !palette && !mode && !effect) return;
    setTheme((t) => {
      let next: Theme = SKINS.some((s) => s.id === skin) ? withStyle(t, skin as SkinId) : t;
      if (PALETTES.some((p) => p.id === palette)) next = { ...next, palette: palette as Theme["palette"] };
      if (mode === "light" || mode === "dark") next = { ...next, mode };
      if (EFFECT_STYLES.some((e) => e.id === effect)) next = { ...next, effect: effect as ThemeEffect };
      return next;
    });
  }, [skin, palette, mode, effect, setTheme]);
}

function SwatchDots({ swatch }: { swatch: readonly string[] }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center -space-x-1">
      {swatch.slice(0, 3).map((color, i) => (
        <span
          key={`${color}-${i}`}
          className="size-2.5 rounded-full border border-line"
          style={{ background: color }}
        />
      ))}
    </span>
  );
}

function ExampleFallback({ item }: { item: ExampleSubItem }) {
  return (
    <div className="flex min-h-[24rem] flex-col items-center justify-center gap-3 p-8 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg border border-line bg-surface-raised text-muted-foreground">
        <Package className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="font-mono text-xs text-muted-foreground">@bibz/{item.id}</p>
        <h3 className="text-lg font-semibold type-display">{item.label}</h3>
        <p className="max-w-md text-sm text-pretty text-muted-foreground">{item.description}</p>
      </div>
      <p className="max-w-sm rounded-md border border-line bg-surface-sunken px-3 py-1.5 font-mono text-xs text-muted-foreground">
        Pending registration in the catalog — the live preview will load automatically once registered.
      </p>
    </div>
  );
}

function DirectImplementBar({
  item,
  registered,
  skin,
  effect,
  backdrop,
}: {
  item: ExampleSubItem;
  registered: boolean;
  skin: SkinId;
  effect: ComponentEffect;
  backdrop: EffectSurfaceKind;
}) {
  const pm = packageManager.use();
  const packages = ["theme", `style-${skin}`, ...(backdrop !== "none" ? ["effect-surface"] : []), item.id];
  const cmd = installManyCommand(packages, pm, "-y -o");

  return (
    <div className="mt-4 rounded-lg border border-line bg-surface-sunken p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">Direct install</span>
          <span className="font-mono text-xs text-foreground">@bibz/{item.id}</span>
          {effect !== "none" && (
            <span className="rounded-md border border-line bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              data-effect=&quot;{effect}&quot;
            </span>
          )}
          {backdrop !== "none" && (
            <span className="rounded-md border border-line bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              + @bibz/effect-surface ({backdrop})
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Package manager"
            size="sm"
            value={pm}
            onValueChange={packageManager.set}
            options={PACKAGE_MANAGERS.map((p) => ({ value: p, label: p }))}
          />
          {registered ? (
            <Button asChild variant="outline" size="sm">
              <Link to={`/components/${item.id}`}>
                Open component <ArrowRight />
              </Link>
            </Button>
          ) : (
            <span className="rounded-md border border-line px-2 py-1 font-mono text-xs text-muted-foreground">
              Not yet in catalog
            </span>
          )}
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-2 rounded-md border border-line bg-background py-1.5 pr-1.5 pl-3 font-mono text-xs sm:text-sm">
        <span aria-hidden className="text-muted-foreground select-none">
          $
        </span>
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">{cmd}</code>
        <CopyButton text={cmd} />
      </div>
    </div>
  );
}

function AppExamplesView() {
  const { theme, setTheme } = useTheme();
  const [groupId, setGroupId] = useState<string>(EXAMPLE_GROUPS[0]!.id);
  const [itemId, setItemId] = useState<string>(() => defaultItemForGroup(EXAMPLE_GROUPS[0]!).id);
  const [backdrop, setBackdrop] = useState<EffectSurfaceKind>("none");
  const [backdropIntensity, setBackdropIntensity] = useState(0.75);
  const [trame, setTrame] = useState<TramePattern>("dot");
  const [width, setWidth] = useState<Width>("full");

  const activeGroup = useMemo(() => EXAMPLE_GROUPS.find((g) => g.id === groupId) ?? EXAMPLE_GROUPS[0]!, [groupId]);
  const activeItem = useMemo(
    () => activeGroup.items.find((i) => i.id === itemId) ?? defaultItemForGroup(activeGroup),
    [activeGroup, itemId],
  );
  const activeEntry = useMemo(() => entry(activeItem.id), [activeItem.id]);
  const demo = useAsync(
    () => (activeEntry?.hasDemo ? loadDemo(activeEntry) : undefined),
    [activeEntry?.name, activeEntry?.hasDemo],
  );

  const effectiveMode: "light" | "dark" =
    theme.mode === "system"
      ? typeof document !== "undefined" && document.documentElement.classList.contains("dark")
        ? "dark"
        : "light"
      : theme.mode;

  const resolvedEffect = resolveThemeEffect(theme);
  const skinDefaultEffect = resolveThemeEffect({ skin: theme.skin, effect: "auto" });
  const showTrame = backdrop === "dither" || backdrop === "ascii";
  const isCanvasBackdrop =
    backdrop === "dither" || backdrop === "grainient" || backdrop === "mesh-gradient" || backdrop === "ascii";
  const showTonalBackdrop = backdrop === "none" && (resolvedEffect === "glass" || resolvedEffect === "grainient");

  const handleGroupChange = (nextId: string) => {
    if (!nextId) return;
    const nextGroup = EXAMPLE_GROUPS.find((g) => g.id === nextId);
    if (!nextGroup) return;
    setGroupId(nextGroup.id);
    setItemId(defaultItemForGroup(nextGroup).id);
  };

  return (
    <>
      <Panel className="sticky top-12 z-20 flex flex-col gap-3 border-b border-line py-3 sm:py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-muted-foreground">Style</span>
            <Select value={theme.skin} onValueChange={(v) => setTheme((t) => withStyle(t, v as SkinId))}>
              <SelectTrigger size="sm" aria-label="Style" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SKINS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="inline-flex items-center gap-2">
                      <SwatchDots swatch={s.swatch} />
                      <span>{s.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-muted-foreground">Palette</span>
            <Select value={theme.palette} onValueChange={(v) => setTheme((t) => ({ ...t, palette: v as PaletteId }))}>
              <SelectTrigger size="sm" aria-label="Palette" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PALETTES.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="inline-flex items-center gap-2">
                      <SwatchDots swatch={p.swatch} />
                      <span>{p.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <SegmentedControl
            label="Color mode"
            size="sm"
            iconOnly
            value={effectiveMode}
            onValueChange={(mode) => setTheme((t) => ({ ...t, mode }))}
            options={[
              { value: "light", label: "Light", icon: <Sun /> },
              { value: "dark", label: "Dark", icon: <Moon /> },
            ]}
          />

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-muted-foreground">Effect</span>
            <Select value={theme.effect} onValueChange={(v) => setTheme((t) => ({ ...t, effect: v as ThemeEffect }))}>
              <SelectTrigger size="sm" aria-label="Effect style" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EFFECT_STYLES.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id}>
                    {opt.id === "auto" ? `Auto (${skinDefaultEffect})` : opt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-muted-foreground">Backdrop</span>
            <Select value={backdrop} onValueChange={(v) => setBackdrop(v as EffectSurfaceKind)}>
              <SelectTrigger size="sm" aria-label="Stage backdrop" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BACKDROP_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {backdrop !== "none" && (
            <label className="flex items-center gap-2 text-xs">
              <span className="font-mono text-muted-foreground">Opacity</span>
              <input
                type="range"
                aria-label="Backdrop intensity"
                min={0.15}
                max={1}
                step={0.05}
                value={backdropIntensity}
                onChange={(e) => setBackdropIntensity(Number(e.target.value))}
                className="w-20 accent-(--primary)"
              />
              <span className="w-8 font-mono tabular-nums text-muted-foreground">
                {Math.round(backdropIntensity * 100)}%
              </span>
            </label>
          )}

          {showTrame && (
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-muted-foreground">Trame</span>
              <SegmentedControl
                label="Trame pattern"
                size="sm"
                value={trame}
                onValueChange={setTrame}
                options={TRAME_OPTIONS}
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-xs">
            <span className="font-mono text-muted-foreground">Texture</span>
            <input
              type="range"
              aria-label="Texture intensity"
              min={TEXTURE_RANGE.min}
              max={TEXTURE_RANGE.max}
              step={TEXTURE_RANGE.step}
              value={theme.texture}
              onChange={(e) => setTheme((t) => ({ ...t, texture: Number(e.target.value) }))}
              className="w-24 accent-(--primary)"
            />
            <span className="w-8 font-mono tabular-nums text-muted-foreground">{theme.texture.toFixed(2)}</span>
          </label>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-muted-foreground">Icons</span>
            <Select
              value={theme.icons.set}
              onValueChange={(v) => setTheme((t) => ({ ...t, icons: { ...t.icons, set: v as IconSet } }))}
            >
              <SelectTrigger size="sm" aria-label="Icon set" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ICON_SET_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <IconSetHint />
          </div>

          <div className="ml-auto">
            <SegmentedControl
              label="Viewport width"
              size="sm"
              iconOnly
              value={width}
              onValueChange={setWidth}
              options={[
                { value: "full", label: "Full width", icon: <Maximize /> },
                { value: "tablet", label: "Tablet, 768 px", icon: <Tablet /> },
                { value: "phone", label: "Phone, 375 px", icon: <Smartphone /> },
              ]}
            />
          </div>
        </div>
      </Panel>

      <Panel className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="-mx-1 overflow-x-auto px-1 pb-0.5">
            <ToggleGroup
              type="single"
              size="sm"
              spacing={1}
              value={activeGroup.id}
              onValueChange={handleGroupChange}
              aria-label="App example groups"
              className="w-max"
            >
              {EXAMPLE_GROUPS.map((g) => (
                <ToggleGroupItem key={g.id} value={g.id}>
                  {g.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          {activeGroup.items.length > 1 && (
            <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5">
              <span className="shrink-0 font-mono text-xs text-muted-foreground">{activeGroup.label}</span>
              <ToggleGroup
                type="single"
                size="sm"
                spacing={1}
                value={activeItem.id}
                onValueChange={(v) => v && setItemId(v)}
                aria-label={`${activeGroup.label} variants`}
                className="w-max"
              >
                {activeGroup.items.map((sub) => {
                  const available = Boolean(entry(sub.id)?.hasDemo);
                  return (
                    <ToggleGroupItem key={sub.id} value={sub.id}>
                      <span>{sub.label}</span>
                      {!available && <span className="font-mono text-[10px] text-muted-foreground">soon</span>}
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold type-display">{activeEntry?.title ?? activeItem.label}</h2>
            <p className="text-sm text-muted-foreground">{activeEntry?.description ?? activeItem.description}</p>
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            {theme.skin} · {theme.palette} · {effectiveMode}
            {resolvedEffect !== "none" ? ` · fx:${resolvedEffect}` : ""}
            {backdrop !== "none" ? ` · backdrop:${backdrop}${showTrame ? ` (${trame})` : ""}` : ""}
          </span>
        </div>

        <div
          className="mx-auto w-full transition-[max-width] duration-slow ease-standard"
          style={{ maxWidth: WIDTHS[width] ?? "100%" }}
        >
          {activeEntry?.hasDemo ? (
            demo ? (
              backdrop === "none" ? (
                showTonalBackdrop ? (
                  <div
                    className={cn(
                      "relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-page",
                      demo.layout === "fullscreen" && "p-3 sm:p-5",
                    )}
                  >
                    <div aria-hidden className="pointer-events-none absolute inset-0" style={STAGE_TONAL_BACKDROP} />
                    <Preview
                      key={activeEntry.name}
                      Demo={demo.default}
                      layout={demo.layout}
                      stage
                      className={
                        demo.layout === "fullscreen"
                          ? "relative z-10 border-line"
                          : "relative z-10 border-0 bg-transparent"
                      }
                    />
                  </div>
                ) : (
                  <Preview key={activeEntry.name} Demo={demo.default} layout={demo.layout} stage />
                )
              ) : isCanvasBackdrop ? (
                <div
                  className={cn(
                    "relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-page",
                    demo.layout === "fullscreen" && "p-3 sm:p-5",
                  )}
                >
                  <EffectSurface
                    aria-hidden="true"
                    effect={backdrop}
                    gain={theme.texture}
                    opacity={backdropIntensity}
                    active
                    interactive={false}
                    data-pattern={showTrame ? trame : undefined}
                    className="pointer-events-none absolute inset-0"
                  />
                  <Preview
                    key={activeEntry.name}
                    Demo={demo.default}
                    layout={demo.layout}
                    stage
                    className={
                      demo.layout === "fullscreen"
                        ? "relative z-10 border-line"
                        : "relative z-10 border-0 bg-transparent"
                    }
                  />
                </div>
              ) : (
                <EffectSurface
                  effect={backdrop}
                  gain={theme.texture}
                  opacity={backdropIntensity}
                  active
                  className={cn(
                    "rounded-(--card-radius) border border-line bg-surface-page",
                    demo.layout === "fullscreen" && "p-3 sm:p-5",
                  )}
                >
                  <Preview
                    key={activeEntry.name}
                    Demo={demo.default}
                    layout={demo.layout}
                    stage
                    className={demo.layout === "fullscreen" ? "border-line" : "border-0 bg-transparent"}
                  />
                </EffectSurface>
              )
            ) : (
              <div className="h-[clamp(24rem,62svh,42rem)] animate-pulse rounded-(--card-radius) bg-muted" />
            )
          ) : backdrop === "none" ? (
            <div className="relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-page">
              {showTonalBackdrop && (
                <div aria-hidden className="pointer-events-none absolute inset-0" style={STAGE_TONAL_BACKDROP} />
              )}
              <div className="relative z-10">
                <ExampleFallback item={activeItem} />
              </div>
            </div>
          ) : isCanvasBackdrop ? (
            <div className="relative isolate overflow-hidden rounded-(--card-radius) border border-line bg-surface-page">
              <EffectSurface
                aria-hidden="true"
                effect={backdrop}
                gain={theme.texture}
                opacity={backdropIntensity}
                active
                interactive={false}
                data-pattern={showTrame ? trame : undefined}
                className="pointer-events-none absolute inset-0"
              />
              <div className="relative z-10">
                <ExampleFallback item={activeItem} />
              </div>
            </div>
          ) : (
            <EffectSurface
              effect={backdrop}
              gain={theme.texture}
              opacity={backdropIntensity}
              active
              className="rounded-(--card-radius) border border-line bg-surface-page"
            >
              <ExampleFallback item={activeItem} />
            </EffectSurface>
          )}
        </div>

        <DirectImplementBar
          item={activeItem}
          registered={Boolean(activeEntry)}
          skin={theme.skin}
          effect={resolvedEffect}
          backdrop={backdrop}
        />
      </Panel>
    </>
  );
}

function PrimitivesAuditView({ only }: { only: string | null }) {
  const { theme, setTheme } = useTheme();
  const shelves = SHELVES.filter((s) => (only ? s.id === only : s.section === "Primitives"));

  return (
    <>
      <Panel className="py-4 sm:py-4">
        <div className="flex flex-wrap gap-1.5">
          {SKINS.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.description}
              onClick={() => setTheme((t) => withStyle(t, s.id))}
              className={cn(
                "rounded-pill border border-line px-3 py-1 text-sm hover:bg-accent",
                theme.skin === s.id && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
      </Panel>
      {shelves.map((shelf) => {
        const items = ENTRIES.filter((e) => isComponent(e) && e.hasDemo && shelf.has(e));
        if (items.length === 0) return null;
        return (
          <Panel key={shelf.id} data-lab-shelf={shelf.id}>
            <h2 className="text-xl font-semibold type-display">
              {shelf.name} <span className="text-sm font-normal text-muted-foreground">{items.length}</span>
            </h2>
            <div className="mt-4 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {items.map((e) => {
                const Demo = demoOf(e);
                return (
                  <div key={e.name} data-lab-item={e.name}>
                    <Link
                      to={`/components/${e.name}`}
                      className="mb-1.5 block font-mono text-xs text-muted-foreground hover:text-foreground"
                    >
                      {e.name}
                    </Link>
                    <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-muted" />}>
                      <Preview Demo={Demo} layout="center" />
                    </Suspense>
                  </div>
                );
              })}
            </div>
          </Panel>
        );
      })}
    </>
  );
}

export function LabPage() {
  useThemeFromUrl();
  const { theme } = useTheme();
  const [params, setParams] = useSearchParams();
  const only = params.get("shelf");
  const view: LabView = only || params.get("view") === "primitives" ? "primitives" : "examples";

  const primitiveShelves = useMemo(
    () =>
      SHELVES.filter((s) => s.section === "Primitives" && ENTRIES.some((e) => isComponent(e) && e.hasDemo && s.has(e))),
    [],
  );

  const switchView = (next: LabView) => {
    setParams(
      (p) => {
        if (next === "primitives") {
          p.set("view", "primitives");
        } else {
          p.delete("view");
          p.delete("shelf");
        }
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  return (
    <Page width="full" data-lab>
      <PageHeader
        title="Lab"
        lead={
          view === "examples" ? (
            <>
              Interactive app examples and live FX playground in{" "}
              <span className="font-medium text-foreground">{theme.skin}</span>, {theme.palette}, {theme.mode}. Tune the
              style, overlay effects, icons and viewport width — then copy the exact install line.
            </>
          ) : (
            <>
              Every primitive in <span className="font-medium text-foreground">{theme.skin}</span>, {theme.palette},{" "}
              {theme.mode}. A style is right when this whole page is.
            </>
          )
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            label="Lab view"
            size="md"
            value={view}
            onValueChange={switchView}
            options={[
              { value: "examples", label: "App examples", icon: <AppWindow /> },
              { value: "primitives", label: "Primitives audit", icon: <LayoutGrid /> },
            ]}
          />
        </div>
      </PageHeader>

      {view === "examples" ? (
        <>
          {/* Preserves primitive shelf discovery for `scripts/style-audit.mjs` on `/lab?skin=...&mode=...`. */}
          <div hidden aria-hidden="true">
            {primitiveShelves.map((shelf) => (
              <span key={shelf.id} data-lab-shelf={shelf.id} />
            ))}
          </div>
          <AppExamplesView />
        </>
      ) : (
        <PrimitivesAuditView only={only} />
      )}
    </Page>
  );
}
