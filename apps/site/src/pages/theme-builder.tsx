/**
 * Bibz UI Theme Studio: configure all five theme axes (design style, global
 * effect, colour palette / OKLCH, icons, typography) plus mode and motion,
 * preview live or scoped across realistic interactive scenes, and export as
 * CLI install command, CSS tokens, Theme JSON, or shadcn Registry Item.
 */
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Switch } from "@/registry/base/ui/switch";
import {
  AlignLeft,
  Check,
  Dices,
  Download,
  Layers,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Wand2,
} from "@/registry/core/lib/icons";
import { DEFAULT_THEME, resolveThemeEffect, type Theme, useTheme } from "@/registry/core/lib/theme";
import { PALETTES, SKINS } from "@/registry/core/lib/theme-options";
import { cn } from "@/registry/core/lib/utils";
import { CopyButton } from "../code-block";
import { PANEL, Page } from "../page";
import { PRESETS } from "../presets";
import { EngineControls } from "../theme-builder/engine-controls";
import { buildCliCommand, createRandomTheme, themesEqual, type WorkbenchTab } from "../theme-builder/theme-utils";
import { ColorTab, ExportTab, PresetsTab, StyleEffectTab, TypeIconsTab } from "../theme-builder/workbench-controls";
import { ThemePreview } from "../theme-preview";

const WORKBENCH_TABS: readonly {
  readonly id: WorkbenchTab;
  readonly label: string;
  readonly icon: typeof Sparkles;
}[] = [
  { id: "presets", label: "Presets", icon: Sparkles },
  { id: "style", label: "Style", icon: Layers },
  { id: "color", label: "Color", icon: Palette },
  { id: "type", label: "Type", icon: AlignLeft },
  { id: "export", label: "Export", icon: Download },
];

export function ThemeBuilderPage() {
  const { theme: siteTheme, setTheme: setSiteTheme } = useTheme();
  const [liveSync, setLiveSync] = useState(true);
  const [draft, setDraft] = useState<Theme>(siteTheme);
  const [tab, setTab] = useState<WorkbenchTab>("style");
  const [replay, setReplay] = useState(0);

  // Keep draft aligned with siteTheme whenever liveSync is enabled (e.g. if user changes style from top bar).
  useEffect(() => {
    if (liveSync) setDraft(siteTheme);
  }, [liveSync, siteTheme]);

  const activeTheme = liveSync ? siteTheme : draft;
  const hasUnsavedDraft = !liveSync && !themesEqual(draft, siteTheme);

  const updateTheme = useCallback(
    (next: Theme | ((current: Theme) => Theme)) => {
      if (liveSync) {
        setSiteTheme(next);
      } else {
        setDraft((current) => (typeof next === "function" ? next(current) : next));
      }
    },
    [liveSync, setSiteTheme],
  );

  const handleToggleLiveSync = (nextLive: boolean) => {
    setLiveSync(nextLive);
    if (nextLive) {
      setSiteTheme(draft);
    } else {
      setDraft(siteTheme);
    }
  };

  const handleApplyToSite = () => {
    setSiteTheme(draft);
  };

  const handleRandomize = useCallback(() => {
    updateTheme((current) => createRandomTheme(current));
  }, [updateTheme]);

  const handleReset = useCallback(() => {
    updateTheme(DEFAULT_THEME);
  }, [updateTheme]);

  const isDark =
    activeTheme.mode === "dark" ||
    (activeTheme.mode === "system" &&
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"));

  const resolvedEffect = resolveThemeEffect(activeTheme);
  const skinMeta = SKINS.find((s) => s.id === activeTheme.skin);
  const paletteMeta = PALETTES.find((p) => p.id === activeTheme.palette);
  const cliCommand = buildCliCommand(activeTheme);

  return (
    <Page width="wide" className="gap-3">
      {/* Studio Top Bar + Quick Presets Rail */}
      <header className={cn(PANEL, "overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl leading-none font-semibold tracking-tight sm:text-2xl type-display">
                Theme Studio
              </h1>
              <Badge variant="soft" size="sm" className="font-mono">
                {skinMeta?.name ?? activeTheme.skin}
              </Badge>
              <Badge variant="outline" size="sm" className="hidden font-mono sm:inline-flex">
                {paletteMeta?.name ?? activeTheme.palette}
              </Badge>
              {resolvedEffect !== "none" && (
                <Badge variant="outline" size="sm" className="hidden font-mono md:inline-flex">
                  <Sparkles className="size-2.5 text-primary" /> {resolvedEffect}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              19 design styles, global effects, OKLCH palettes, 5 icon sets, and 54 self-hosted fonts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => updateTheme((t) => ({ ...t, mode: isDark ? "light" : "dark" }))}
            >
              {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </Button>

            <Button type="button" variant="outline" size="sm" onClick={handleRandomize}>
              <Dices className="size-3.5" />
              <span className="hidden sm:inline">Randomize</span>
            </Button>

            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="size-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>

            <div
              className="flex items-center gap-2 rounded-(--button-radius) border border-line bg-surface-sunken px-2.5 py-1.5 text-xs font-medium text-foreground"
              title="When enabled, edits apply live to the entire site; disable to draft inside the scoped preview canvas."
            >
              <label htmlFor="studio-live-sync" className="cursor-pointer">
                <span className="hidden sm:inline">{liveSync ? "Live on site" : "Scoped draft"}</span>
                <span className="sm:hidden">{liveSync ? "Live" : "Draft"}</span>
              </label>
              <Switch id="studio-live-sync" checked={liveSync} onCheckedChange={handleToggleLiveSync} />
            </div>

            {hasUnsavedDraft && (
              <Button type="button" size="sm" onClick={handleApplyToSite}>
                <Wand2 className="size-3.5" /> Apply to site
              </Button>
            )}
          </div>
        </div>

        {/* Clickable Visual Presets Rail */}
        <div className="flex items-center gap-2 overflow-x-auto bg-surface-sunken/60 px-4 py-2.5 sm:px-6">
          <span className="shrink-0 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Presets</span>
          <div className="flex items-center gap-1.5">
            {PRESETS.map(({ id, theme: preset }) => {
              const pSkin = SKINS.find((s) => s.id === preset.skin);
              const pPalette = PALETTES.find((p) => p.id === preset.palette);
              const active =
                activeTheme.skin === preset.skin &&
                activeTheme.palette === preset.palette &&
                activeTheme.name === preset.name;
              const chips = [...(pSkin?.swatch.slice(0, 2) ?? []), ...(pPalette?.swatch.slice(0, 1) ?? [])];
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateTheme(preset)}
                  className={cn(
                    "group flex shrink-0 items-center gap-2 rounded-(--button-radius) border border-line bg-card px-2.5 py-1.5 text-left transition-[border-color,background-color] duration-fast hover:border-line-strong hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring",
                    active && "border-primary bg-selected/70 ring-1 ring-primary/35",
                  )}
                >
                  <span className="flex h-4 w-6 overflow-hidden rounded-xs border border-line/70">
                    {chips.map((c, idx) => (
                      <span key={`${id}-c-${idx}`} className="flex-1" style={{ backgroundColor: c }} />
                    ))}
                  </span>
                  <span className="text-xs font-medium text-foreground">{preset.name}</span>
                  {active && <Check className="size-3 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Split Studio: Left Sticky Workbench + Right Live Preview Canvas */}
      <div className="grid items-start gap-3 lg:grid-cols-[24.5rem_minmax(0,1fr)] xl:grid-cols-[26.5rem_minmax(0,1fr)]">
        {/* Left Control Workbench */}
        <aside
          aria-label="Theme controls"
          className={cn(PANEL, "flex flex-col overflow-hidden lg:sticky lg:top-15 lg:max-h-[calc(100svh-4.75rem)]")}
        >
          {/* Workbench Tabs */}
          <nav
            aria-label="Theme builder sections"
            className="grid grid-cols-5 border-b border-line bg-surface-sunken/70 p-1"
          >
            {WORKBENCH_TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-[calc(var(--radius)-2px)] px-1 py-2 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                    active && "bg-background text-foreground shadow-control",
                  )}
                >
                  <Icon className={cn("size-3.5", active && "text-primary")} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Scrollable Tab Body */}
          <div className="flex-1 overflow-y-auto px-4 py-3">
            {tab === "presets" && (
              <PresetsTab
                theme={activeTheme}
                onChange={updateTheme}
                onRandomize={handleRandomize}
                onReset={handleReset}
              />
            )}
            {tab === "style" && (
              <StyleEffectTab
                theme={activeTheme}
                onChange={updateTheme}
                onRandomize={handleRandomize}
                onReset={handleReset}
                after={
                  <EngineControls
                    theme={activeTheme}
                    onChange={updateTheme}
                    onRandomize={handleRandomize}
                    onReset={handleReset}
                    onReplay={() => setReplay((n) => n + 1)}
                  />
                }
              />
            )}
            {tab === "color" && (
              <ColorTab
                theme={activeTheme}
                onChange={updateTheme}
                onRandomize={handleRandomize}
                onReset={handleReset}
              />
            )}
            {tab === "type" && (
              <TypeIconsTab
                theme={activeTheme}
                onChange={updateTheme}
                onRandomize={handleRandomize}
                onReset={handleReset}
              />
            )}
            {tab === "export" && <ExportTab theme={activeTheme} />}
          </div>

          {/* Persistent Workbench Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-line bg-surface-sunken/70 px-3.5 py-2">
            <div className="min-w-0 flex-1">
              <div className="truncate font-mono text-[11px] text-muted-foreground" title={cliCommand}>
                {cliCommand}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <CopyButton text={cliCommand} />
              {tab !== "export" && (
                <Button type="button" variant="soft" size="xs" onClick={() => setTab("export")}>
                  Export
                </Button>
              )}
            </div>
          </div>
        </aside>

        {/* Right Live Preview Canvas */}
        <section aria-label="Live theme preview" className={cn(PANEL, "min-w-0 overflow-hidden")}>
          <ThemePreview key={replay} theme={activeTheme} scoped={!liveSync} />
        </section>
      </div>
    </Page>
  );
}
