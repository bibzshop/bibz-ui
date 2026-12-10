/**
 * Source Engine Deck:
 * 1. Starter Templates (15 hand-crafted pixel/dot icons)
 * 2. Import / Rasterize ANY Bibz Icon with live Threshold, Padding & Invert sliders
 * 3. Procedural Pattern / Glyph Generator with Seed, Style, Symmetry, Density & 8-icon Pattern Deck
 */

import { type ComponentType, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import {
  Dices,
  Grid3x3,
  type IconProps,
  RefreshCw,
  Search,
  Shapes,
  Sparkles,
  WandSparkles,
} from "@/registry/core/lib/icons";
import * as Icons from "@/registry/core/lib/icons/icons";
import { cn } from "@/registry/core/lib/utils";
import { GENERATOR_STYLES, generatePattern, generatePatternDeck, randomSeedString } from "./generators";
import { decodeStringsToGrid } from "./grid-ops";
import { PixelIconSvg } from "./pixel-preview-svg";
import { sampleSvgAlphaMatrix, thresholdAlphaMatrix } from "./rasterize";
import { ICON_TEMPLATES } from "./templates";
import type { GeneratorConfig, GeneratorSymmetry, GridSize, IconTemplate, RenderStyle } from "./types";

const iconComponent = (name: string) =>
  (Icons as unknown as Record<string, ComponentType<IconProps> | undefined>)[name];

const POPULAR_BIBZ_ICONS = [
  "Sparkles",
  "Heart",
  "Star",
  "Zap",
  "Ghost",
  "Bot",
  "Terminal",
  "Lock",
  "Bell",
  "Search",
  "Home",
  "Sun",
  "Moon",
  "Rocket",
  "Flame",
  "Shield",
  "Crown",
  "Compass",
  "Cpu",
  "Globe",
  "Layers",
  "Music",
  "Camera",
  "Send",
].filter((n) => Boolean(iconComponent(n)));

export type SourceTab = "templates" | "import" | "generate";

export interface SourceDeckProps {
  activeTab: SourceTab;
  onTabChange: (tab: SourceTab) => void;
  size: GridSize;
  renderStyle: RenderStyle;
  /** Optional icon name pushed from the Explorer's "Edit in Builder" action. */
  incomingIconName: string | null;
  onConsumeIncomingIcon: () => void;
  onApplyTemplate: (template: IconTemplate) => void;
  onApplyGrid: (grid: boolean[], name?: string, commit?: boolean) => void;
}

export function SourceDeck({
  activeTab,
  onTabChange,
  size,
  renderStyle,
  incomingIconName,
  onConsumeIncomingIcon,
  onApplyTemplate,
  onApplyGrid,
}: SourceDeckProps) {
  // --- Bibz Icon Rasterizer state ---
  const [iconQuery, setIconQuery] = useState("");
  const [selectedBibzIcon, setSelectedBibzIcon] = useState<string>("Sparkles");
  const [threshold, setThreshold] = useState(0.32);
  const [padding, setPadding] = useState(1);
  const [invertImport, setInvertImport] = useState(false);
  const [alphaMatrix, setAlphaMatrix] = useState<Float32Array | null>(null);
  const [rasterizing, setRasterizing] = useState(false);
  const [importNonce, setImportNonce] = useState(0);
  const hiddenHostRef = useRef<HTMLDivElement>(null);
  const shouldApplyAfterSampleRef = useRef(false);
  const thresholdRef = useRef(threshold);
  thresholdRef.current = threshold;
  const invertRef = useRef(invertImport);
  invertRef.current = invertImport;

  // --- Procedural Generator state ---
  const [genConfig, setGenConfig] = useState<GeneratorConfig>({
    seed: "bibz-404",
    style: "identicon",
    symmetry: "vertical",
    density: 0.48,
  });

  // Handle incoming icon clicked from Explorer
  useEffect(() => {
    if (!incomingIconName) return;
    setSelectedBibzIcon(incomingIconName);
    setIconQuery("");
    onTabChange("import");
    shouldApplyAfterSampleRef.current = true;
    setImportNonce((n) => n + 1);
    onConsumeIncomingIcon();
  }, [incomingIconName, onTabChange, onConsumeIncomingIcon]);

  // Sample the hidden rendered Bibz icon whenever icon name, grid size, or padding changes
  const resampleIcon = useCallback(
    async (applyImmediately: boolean) => {
      const host = hiddenHostRef.current;
      if (!host) return;
      const svg = host.querySelector("svg");
      if (!svg) return;
      setRasterizing(true);
      try {
        const matrix = await sampleSvgAlphaMatrix(svg, size, padding);
        setAlphaMatrix(matrix);
        if (applyImmediately) {
          onApplyGrid(thresholdAlphaMatrix(matrix, thresholdRef.current, invertRef.current), selectedBibzIcon, true);
        }
      } finally {
        setRasterizing(false);
      }
    },
    [size, padding, selectedBibzIcon, onApplyGrid],
  );

  // Re-sample when in import tab and icon/size/padding changes
  useEffect(() => {
    if (activeTab !== "import") return;
    const id = window.requestAnimationFrame(() => {
      const apply = shouldApplyAfterSampleRef.current;
      shouldApplyAfterSampleRef.current = false;
      void resampleIcon(apply);
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeTab, selectedBibzIcon, size, padding, importNonce, resampleIcon]);

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase().replace(/[\s-]/g, "");
    if (!q) return POPULAR_BIBZ_ICONS;
    return Icons.ICON_NAMES.filter((n) => n.toLowerCase().includes(q)).slice(0, 48);
  }, [iconQuery]);

  const SelectedSvgComp = iconComponent(selectedBibzIcon);

  const handleThresholdDrag = (nextThreshold: number) => {
    setThreshold(nextThreshold);
    if (alphaMatrix) {
      onApplyGrid(thresholdAlphaMatrix(alphaMatrix, nextThreshold, invertImport), selectedBibzIcon, false);
    }
  };

  const handleThresholdCommit = (nextThreshold: number) => {
    setThreshold(nextThreshold);
    if (alphaMatrix) {
      onApplyGrid(thresholdAlphaMatrix(alphaMatrix, nextThreshold, invertImport), selectedBibzIcon, true);
    }
  };

  const handleToggleInvert = (nextInvert: boolean) => {
    setInvertImport(nextInvert);
    if (alphaMatrix) {
      onApplyGrid(thresholdAlphaMatrix(alphaMatrix, threshold, nextInvert), selectedBibzIcon, true);
    }
  };

  const pickBibzIcon = (name: string) => {
    setSelectedBibzIcon(name);
    shouldApplyAfterSampleRef.current = true;
    setImportNonce((n) => n + 1);
  };

  // Procedural Pattern Deck (8 variations for instant browsing)
  const deck = useMemo(() => generatePatternDeck(size, genConfig, 8), [size, genConfig]);

  const applyGenerated = (cfg: GeneratorConfig, commit = true) => {
    const grid = generatePattern(size, cfg);
    onApplyGrid(grid, `${cfg.style}-${cfg.seed}`, commit);
  };

  const randomizeSeed = () => {
    const nextCfg = { ...genConfig, seed: randomSeedString() };
    setGenConfig(nextCfg);
    applyGenerated(nextCfg, true);
  };

  const updateGen = (patch: Partial<GeneratorConfig>) => {
    const nextCfg = { ...genConfig, ...patch };
    setGenConfig(nextCfg);
    applyGenerated(nextCfg, true);
  };

  return (
    <div className="space-y-3 rounded-(--card-radius) border border-line bg-card p-3 sm:p-4">
      {/* Hidden offscreen icon renderer for rasterization */}
      <div ref={hiddenHostRef} aria-hidden="true" className="pointer-events-none fixed -left-[9999px] opacity-0">
        {SelectedSvgComp && <SelectedSvgComp className="size-12" strokeWidth={2} />}
      </div>

      {/* Mode selector strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "templates", label: "Templates", icon: Shapes },
            { id: "import", label: "Import Bibz Icon", icon: Grid3x3 },
            { id: "generate", label: "Pattern Engine", icon: Sparkles },
          ] as const
        ).map((tab) => {
          const TabIcon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-line bg-surface-sunken text-muted-foreground hover:border-line-strong hover:text-foreground",
              )}
            >
              <TabIcon className="size-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: STARTER TEMPLATES */}
      {activeTab === "templates" && (
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {ICON_TEMPLATES.map((tpl) => {
            const previewGrid = decodeStringsToGrid(tpl.rows, 16);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="group flex flex-col items-center gap-1 rounded-md border border-line bg-surface-sunken/70 p-2 text-muted-foreground transition-colors hover:border-primary hover:bg-accent hover:text-foreground"
              >
                <PixelIconSvg
                  grid={previewGrid}
                  gridSize={16}
                  renderStyle={{ ...renderStyle, ...tpl.style }}
                  pixelSize={24}
                  className="text-foreground transition-transform group-hover:scale-110"
                />
                <span className="truncate text-[11px] font-medium">{tpl.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 2: RASTERIZE / IMPORT BIBZ ICONS */}
      {activeTab === "import" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={iconQuery}
                onChange={(e) => setIconQuery(e.target.value)}
                placeholder={`Search ${Icons.ICON_NAMES.length} Bibz icons to pixelize…`}
                className="h-8 pl-8 text-xs"
                aria-label="Search Bibz icons to import"
              />
            </div>
            <Button
              type="button"
              size="xs"
              variant="soft"
              disabled={rasterizing}
              onClick={() => void resampleIcon(true)}
            >
              <RefreshCw className={cn("size-3", rasterizing && "animate-spin")} />
              Apply {selectedBibzIcon}
            </Button>
          </div>

          {/* Controls: Threshold, Padding, Invert */}
          <div className="grid gap-3 rounded-md border border-line bg-surface-sunken p-2.5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Threshold</span>
                <span className="font-mono text-foreground">{Math.round(threshold * 100)}%</span>
              </div>
              <Slider
                min={0.08}
                max={0.85}
                step={0.02}
                value={[threshold]}
                onValueChange={([v]) => v !== undefined && handleThresholdDrag(v)}
                onValueCommit={([v]) => v !== undefined && handleThresholdCommit(v)}
                aria-label="Rasterize threshold"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Padding</span>
                <span className="font-mono text-foreground">{padding}px</span>
              </div>
              <Slider
                min={0}
                max={3}
                step={1}
                value={[padding]}
                onValueChange={([v]) => {
                  if (v === undefined) return;
                  setPadding(v);
                  shouldApplyAfterSampleRef.current = true;
                }}
                aria-label="Icon padding"
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end sm:gap-2">
              <label htmlFor="raster-invert" className="text-xs text-muted-foreground">
                Invert mask
              </label>
              <Switch id="raster-invert" checked={invertImport} onCheckedChange={handleToggleInvert} />
            </div>
          </div>

          {/* Searchable icon grid */}
          <div className="grid max-h-40 grid-cols-6 gap-1 overflow-y-auto pr-1 sm:grid-cols-8">
            {filteredIcons.map((name) => {
              const IconComp = iconComponent(name);
              const isSelected = name === selectedBibzIcon;
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  onClick={() => pickBibzIcon(name)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-md border p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                    isSelected ? "border-primary bg-selected text-selected-foreground" : "border-transparent",
                  )}
                >
                  {IconComp && <IconComp className="size-4" />}
                  <span className="w-full truncate text-center text-[9px]">{name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROCEDURAL PATTERN / GLYPH GENERATOR */}
      {activeTab === "generate" && (
        <div className="space-y-3">
          {/* Style pills */}
          <div className="flex flex-wrap gap-1.5">
            {GENERATOR_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                title={st.hint}
                onClick={() => updateGen({ style: st.id })}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs transition-colors",
                  genConfig.style === st.id
                    ? "border-primary bg-selected font-medium text-selected-foreground"
                    : "border-line bg-surface-sunken text-muted-foreground hover:text-foreground",
                )}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Seed, Symmetry & Density controls */}
          <div className="grid gap-2.5 rounded-md border border-line bg-surface-sunken p-2.5 sm:grid-cols-3">
            <div className="space-y-1">
              <span className="text-[11px] text-muted-foreground">Seed</span>
              <div className="flex gap-1">
                <Input
                  value={genConfig.seed}
                  onChange={(e) => updateGen({ seed: e.target.value })}
                  className="h-7 font-mono text-xs"
                  aria-label="Generator seed"
                />
                <Button type="button" size="icon-xs" variant="outline" onClick={randomizeSeed} title="Randomize seed">
                  <Dices className="size-3.5" />
                </Button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-muted-foreground">Symmetry</span>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: "vertical", label: "X" },
                    { id: "horizontal", label: "Y" },
                    { id: "quad", label: "4×" },
                    { id: "radial", label: "8×" },
                  ] as const satisfies readonly { id: GeneratorSymmetry; label: string }[]
                ).map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => updateGen({ symmetry: sym.id })}
                    className={cn(
                      "h-7 rounded border font-mono text-xs transition-colors",
                      genConfig.symmetry === sym.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-line bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {sym.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Density</span>
                <span className="font-mono text-foreground">{Math.round(genConfig.density * 100)}%</span>
              </div>
              <Slider
                min={0.15}
                max={0.85}
                step={0.03}
                value={[genConfig.density]}
                onValueChange={([v]) => v !== undefined && updateGen({ density: v })}
                aria-label="Pattern density"
              />
            </div>
          </div>

          {/* 8-variation Pattern Set Deck */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <WandSparkles className="size-3 text-primary" />
                Cohesive Set Variations — click any glyph to load
              </span>
              <button
                type="button"
                onClick={randomizeSeed}
                className="font-medium text-foreground underline-offset-2 hover:underline"
              >
                New batch
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {deck.map((item) => (
                <button
                  key={item.seed}
                  type="button"
                  title={`Load seed "${item.seed}"`}
                  onClick={() => {
                    setGenConfig((c) => ({ ...c, seed: item.seed }));
                    onApplyGrid(item.grid, `${genConfig.style}-${item.seed}`, true);
                  }}
                  className={cn(
                    "grid aspect-square place-items-center rounded-md border bg-background p-2 text-foreground transition-all hover:border-primary hover:scale-[1.03]",
                    item.seed === genConfig.seed ? "border-primary ring-1 ring-primary/30" : "border-line",
                  )}
                >
                  <PixelIconSvg grid={item.grid} gridSize={size} renderStyle={renderStyle} pixelSize={28} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
