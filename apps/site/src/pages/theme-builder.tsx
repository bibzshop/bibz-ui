/**
 * The Studio: the theme as a stack of layers (start, style, colour, material,
 * motion, atmosphere, type, export). The rail lists them with what each is set
 * to; the middle column edits one, with live previews of every choice; the
 * right column shows the site in the theme, or what the theme writes under the
 * hood. Every change applies to the whole site at once, with undo.
 */
import { type ComponentType, useEffect } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  Activity,
  Box,
  CloudFog,
  Download,
  Layers,
  Moon,
  Palette,
  Redo2,
  RotateCcw,
  Sparkles,
  Sun,
  Type,
  Undo2,
} from "@/registry/core/lib/icons";
import type { Theme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { PANEL, Page } from "../page";
import { AtmosphereLayer } from "../studio/atmosphere-layer";
import { ColorLayer } from "../studio/color-layer";
import {
  animationName,
  atmosphereSummary,
  colorSummary,
  materialSummary,
  skinName,
  typeSummary,
} from "../studio/describe";
import { ExportLayer } from "../studio/export-layer";
import { Inspector } from "../studio/inspector";
import { MaterialLayer } from "../studio/material-layer";
import { MotionLayer } from "../studio/motion-layer";
import { StartLayer } from "../studio/start-layer";
import { useStudio } from "../studio/state";
import { StyleLayer } from "../studio/style-layer";
import { TypeLayer } from "../studio/type-layer";
import type { LayerProps } from "../studio/ui";
import { ThemePreview } from "../theme-preview";

interface LayerDef {
  readonly id: string;
  readonly label: string;
  readonly icon: ComponentType<{ className?: string }>;
  readonly summary: (t: Theme) => string;
  readonly Component: ComponentType<LayerProps>;
}

const LAYERS: readonly LayerDef[] = [
  { id: "start", label: "Start", icon: Sparkles, summary: (t) => t.name, Component: StartLayer },
  {
    id: "style",
    label: "Style",
    icon: Layers,
    summary: (t) => `${skinName(t.skin)}${t.tweaks.radius === undefined ? "" : ` · ${t.tweaks.radius}px`}`,
    Component: StyleLayer,
  },
  { id: "color", label: "Colour", icon: Palette, summary: colorSummary, Component: ColorLayer },
  { id: "material", label: "Material", icon: Box, summary: materialSummary, Component: MaterialLayer },
  {
    id: "motion",
    label: "Motion",
    icon: Activity,
    summary: (t) => (t.motion === "reduced" ? "Reduced" : animationName(t.animation)),
    Component: MotionLayer,
  },
  { id: "atmosphere", label: "Atmosphere", icon: CloudFog, summary: atmosphereSummary, Component: AtmosphereLayer },
  { id: "type", label: "Type & icons", icon: Type, summary: typeSummary, Component: TypeLayer },
  { id: "export", label: "Export", icon: Download, summary: () => "CLI, CSS, JSON, registry", Component: ExportLayer },
];

type Side = "preview" | "inspect";

export function ThemeBuilderPage() {
  const studio = useStudio();
  const { theme, update, undo, redo, revert, canUndo, canRedo } = studio;
  const [params, setParams] = useSearchParams();
  const layer = LAYERS.find((l) => l.id === params.get("layer")) ?? (LAYERS[0] as LayerDef);
  const side: Side = params.get("side") === "inspect" ? "inspect" : "preview";
  const setParam = (key: string, value: string) =>
    setParams(
      (p) => {
        p.set(key, value);
        return p;
      },
      { replace: true, preventScrollReset: true },
    );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const dark =
    theme.mode === "dark" || (theme.mode === "system" && document.documentElement.classList.contains("dark"));
  const { Component } = layer;

  return (
    <Page width="full" className="gap-3">
      <header className={cn(PANEL, "flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5")}>
        <div className="min-w-0">
          <h1 className="text-xl leading-none font-semibold tracking-tight type-display">Studio</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Editing <span className="font-medium text-foreground">{theme.name}</span>. Changes apply to the whole site
            as you make them.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" disabled={!canUndo} onClick={undo} title="Undo (⌘Z)">
            <Undo2 /> Undo
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={!canRedo} onClick={redo} title="Redo (⇧⌘Z)">
            <Redo2 /> Redo
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!canUndo}
            onClick={revert}
            title="Back to the theme the site had when you opened the studio"
          >
            <RotateCcw /> Revert
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => update((t) => ({ ...t, mode: dark ? "light" : "dark" }))}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-3 lg:grid-cols-[14rem_minmax(0,1fr)] 2xl:grid-cols-[14rem_minmax(0,44rem)_minmax(0,1fr)]">
        <nav
          aria-label="Theme layers"
          className={cn(PANEL, "flex gap-1 overflow-x-auto p-1.5 lg:sticky lg:top-15 lg:flex-col lg:overflow-visible")}
        >
          {LAYERS.map((l, i) => {
            const active = l.id === layer.id;
            const Icon = l.icon;
            return (
              <button
                key={l.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setParam("layer", l.id)}
                className={cn(
                  "flex min-w-36 shrink-0 items-start gap-2.5 rounded-(--button-radius) px-2.5 py-2 text-left transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring lg:min-w-0",
                  active && "bg-selected text-foreground",
                )}
              >
                <Icon className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground", active && "text-primary")} />
                <span className="min-w-0">
                  <span className="flex items-baseline gap-1.5 text-sm font-medium">
                    <span className="font-mono text-[10px] text-muted-foreground">{i + 1}</span>
                    {l.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">{l.summary(theme)}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <section
          aria-label={`${layer.label} layer`}
          className={cn(
            PANEL,
            "min-w-0 px-4 pt-4 pb-2 sm:px-5 2xl:sticky 2xl:top-15 2xl:max-h-[calc(100svh-4.75rem)] 2xl:overflow-y-auto",
          )}
        >
          <Component key={layer.id} theme={theme} onChange={update} />
        </section>

        <section
          aria-label="The theme on the site"
          className={cn(PANEL, "min-w-0 overflow-hidden lg:col-span-2 2xl:col-span-1 2xl:sticky 2xl:top-15")}
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
            <SegmentedControl<Side>
              label="Right panel"
              size="sm"
              value={side}
              onValueChange={(v) => setParam("side", v)}
              options={[
                { value: "preview", label: "Preview" },
                { value: "inspect", label: "Under the hood" },
              ]}
            />
          </div>
          <div className="2xl:max-h-[calc(100svh-8rem)] 2xl:overflow-y-auto">
            {side === "preview" ? <ThemePreview /> : <Inspector theme={theme} log={studio.log} />}
          </div>
        </section>
      </div>
    </Page>
  );
}
