/**
 * Compare tab: side-by-side, stacked, and direct-overlay comparison bench for
 * 2 to 4 fonts with synchronized editable specimen text, live sliders,
 * readability prose, glyph/ligature strips, relative width metric, and live UI
 * control previews.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import type { FontId, FontOption, FontRole } from "@/registry/core/lib/fonts";
import { ArrowLeftRight, Check, Columns2, Layers, Plus, Rows2, TrendingUp, X } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { CopyButton } from "../code-block";
import { FontPicker, TypographyControlBar } from "./controls";
import {
  COMPARE_PRESETS,
  fontInstallCommand,
  GENRE_SHORT,
  getFont,
  isVariableFont,
  ROLE_META,
  type TypographyControls,
  useFontsLoaded,
} from "./data";

type CompareLayout = "side-by-side" | "stacked" | "overlay";

const READABILITY_COPY =
  "Good typography disappears when you read and reveals its character when you pause. Compare aperture openness, x-height, numeral clarity (0123456789), and paragraph rhythm side by side.";

const METRIC_PROBE = "Hamburgefonstiv 0123456789";

function useWidthRatio(
  fonts: readonly FontOption[],
  loaded: ReadonlySet<FontId>,
  weight: number,
  tracking: number,
): ReadonlyMap<FontId, number> {
  const [ratios, setRatios] = useState<ReadonlyMap<FontId, number>>(() => new Map());
  const key = `${fonts.map((f) => f.id).join(",")}:${loaded.size}:${weight}:${tracking}`;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const measure = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const widths = fonts.map((font) => {
        ctx.font = `${weight} 16px ${font.family}`;
        const raw = ctx.measureText(METRIC_PROBE).width;
        const tracked = raw + tracking * 16 * Math.max(0, METRIC_PROBE.length - 1);
        return { id: font.id as FontId, width: Math.max(1, tracked) };
      });
      const base = widths[0]?.width ?? 1;
      setRatios(new Map(widths.map((w) => [w.id, Math.round((w.width / base) * 100)])));
    };
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [key]);

  return ratios;
}

function CompareColumn({
  font,
  index,
  total,
  ready,
  widthPct,
  controls,
  layout,
  onSampleChange,
  onSwapNext,
  onRemove,
  onReplace,
  disabledIds,
}: {
  font: FontOption;
  index: number;
  total: number;
  ready: boolean;
  widthPct: number | undefined;
  controls: TypographyControls;
  layout: Exclude<CompareLayout, "overlay">;
  onSampleChange: (next: string) => void;
  onSwapNext: () => void;
  onRemove: () => void;
  onReplace: (nextId: FontId) => void;
  disabledIds: ReadonlySet<FontId>;
}) {
  const { theme, setTheme } = useTheme();
  const id = font.id as FontId;
  const install = fontInstallCommand([id]);
  const variable = isVariableFont(font);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyRole = (role: FontRole) => {
    setTheme((t) => ({
      ...t,
      fonts: {
        ...t.fonts,
        [role]: t.fonts[role] === id ? "style" : id,
      },
    }));
  };

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-(--card-radius) border border-line bg-card p-4 shadow-(--card-shadow)">
      {/* Card Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-surface-sunken font-mono text-[11px] font-medium text-muted-foreground">
            {String.fromCharCode(65 + index)}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-semibold text-foreground">{font.name}</h3>
              <Badge variant="outline" size="sm">
                {GENRE_SHORT[font.genre]}
              </Badge>
            </div>
            <p className="font-mono text-[11px] text-muted-foreground">
              {variable ? "Variable" : "Static"}
              {widthPct !== undefined && (
                <>
                  {" · "}
                  <span className="tabular-nums">{index === 0 ? "100% width ref" : `${widthPct}% width`}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <FontPicker
            value={id}
            onChange={onReplace}
            disabledIds={disabledIds}
            ariaLabel={`Replace font ${font.name}`}
            className="h-7 w-36 min-w-0 text-xs"
          />
          {total > 1 && (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Swap position with neighbor"
              aria-label={`Swap ${font.name} position`}
              onClick={onSwapNext}
            >
              <ArrowLeftRight />
            </Button>
          )}
          {total > 2 && (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title={`Remove ${font.name}`}
              aria-label={`Remove ${font.name} from compare`}
              onClick={onRemove}
            >
              <X />
            </Button>
          )}
        </div>
      </header>

      {/* Synchronized Editable Specimen */}
      <div className={cn("transition-opacity duration-base", !ready && "opacity-40")}>
        <label className="sr-only" htmlFor={`compare-specimen-${id}`}>
          Editable specimen for {font.name}
        </label>
        <textarea
          ref={textareaRef}
          id={`compare-specimen-${id}`}
          rows={layout === "stacked" ? 2 : 3}
          value={controls.sample}
          onChange={(e) => onSampleChange(e.target.value)}
          spellCheck={false}
          className="w-full resize-y rounded-md border border-line/70 bg-surface-sunken/40 px-3.5 py-3 text-foreground outline-none transition-colors focus:border-primary/50 focus:bg-surface-sunken/70"
          style={{
            fontFamily: font.family,
            fontSize: `${controls.size}px`,
            fontWeight: controls.weight,
            letterSpacing: `${controls.tracking}em`,
            lineHeight: controls.leading,
          }}
        />
      </div>

      {/* Metrics & Readability Grid */}
      <div
        className={cn(
          "grid gap-4 transition-opacity duration-base",
          layout === "stacked" ? "md:grid-cols-3" : "grid-cols-1",
          !ready && "opacity-40",
        )}
      >
        {/* Paragraph Readability */}
        <div className="space-y-2 rounded-md border border-line/60 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Paragraph readability</span>
            <span className="font-mono">14px / 1.6</span>
          </div>
          <p className="text-sm leading-relaxed text-foreground/90" style={{ fontFamily: font.family }}>
            {READABILITY_COPY}
          </p>
          {widthPct !== undefined && (
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground tabular-nums">
                <span>Horizontal economy</span>
                <span>{widthPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/70 transition-[width] duration-base"
                  style={{ width: `${Math.min(100, Math.round((widthPct / 135) * 100))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Glyph & Ligature Strip */}
        <div className="space-y-2 rounded-md border border-line/60 bg-background/60 p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Glyphs & ligatures</span>
            <span className="font-mono">A–Z · 0–9</span>
          </div>
          <div
            className="space-y-1.5 text-sm break-all text-foreground"
            style={{ fontFamily: font.family, fontWeight: controls.weight }}
          >
            <p className="tracking-wide">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
            <p className="text-foreground/85">abcdefghijklmnopqrstuvwxyz</p>
            <p className="tabular-nums text-foreground/85">0123456789 !?&amp;@#$%€£¥—…</p>
            <p className="rounded bg-surface-sunken px-2 py-1 text-xs text-muted-foreground">
              {"fi fl ff ffi · -> => !== === <= >= :: //"}
            </p>
          </div>
        </div>

        {/* UI Control Preview */}
        <div
          className="flex flex-col justify-between gap-3 rounded-md border border-line/60 bg-background/60 p-3"
          style={{ fontFamily: font.family }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-muted-foreground">UI preview</span>
            <Badge variant="success" size="sm" dot>
              Live
            </Badge>
          </div>
          <div>
            <p className="text-base leading-tight font-semibold text-foreground">Design System v2.4</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Subtle hierarchy across buttons, badges, and KPI figures.
            </p>
          </div>
          <div className="flex items-baseline justify-between rounded-md bg-surface-sunken/70 px-2.5 py-1.5">
            <span className="text-lg font-semibold tabular-nums text-foreground">$48,290</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-success tabular-nums">
              <TrendingUp className="size-3" />
              +14.8%
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="xs" style={{ fontFamily: font.family }}>
              Publish
            </Button>
            <Button type="button" size="xs" variant="outline" style={{ fontFamily: font.family }}>
              Preview
            </Button>
            <Badge variant="soft" size="sm" style={{ fontFamily: font.family }}>
              v2.4
            </Badge>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1">
          {ROLE_META.map(({ role, label }) => {
            const active = theme.fonts[role] === id;
            return (
              <Button
                key={role}
                type="button"
                size="xs"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => applyRole(role)}
              >
                {active && <Check className="size-3" />}
                {label}
              </Button>
            );
          })}
        </div>
        <div className="flex items-center gap-1 rounded-md bg-surface-sunken py-0.5 pr-1 pl-2 font-mono text-[11px] text-muted-foreground">
          <span className="max-w-44 truncate">{`@bibz/font-${font.id}`}</span>
          <CopyButton text={install} />
        </div>
      </footer>
    </article>
  );
}

function OverlayBench({ fonts, controls }: { fonts: readonly FontOption[]; controls: TypographyControls }) {
  const [leftId, setLeftId] = useState<FontId>((fonts[0]?.id ?? "inter") as FontId);
  const [rightId, setRightId] = useState<FontId>((fonts[1]?.id ?? fonts[0]?.id ?? "fraunces") as FontId);
  const [showGuides, setShowGuides] = useState(true);

  const fontA = getFont(leftId);
  const fontB = getFont(rightId);
  const overlayLoaded = useFontsLoaded([leftId, rightId]);
  const sampleText = controls.sample.trim() || "Hamburgefonstiv 0123456789";

  return (
    <div className="space-y-4 rounded-(--card-radius) border border-line bg-card p-5 shadow-(--card-shadow)">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-full bg-primary" aria-hidden="true" />
            <span className="text-xs font-medium text-muted-foreground">Layer A</span>
            <FontPicker
              value={fontA.id as FontId}
              onChange={setLeftId}
              ariaLabel="Overlay font A"
              className="h-8 w-44"
            />
          </div>
          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            title="Swap overlay layers"
            aria-label="Swap overlay layers"
            onClick={() => {
              const prevA = fontA.id as FontId;
              setLeftId(fontB.id as FontId);
              setRightId(prevA);
            }}
          >
            <ArrowLeftRight />
          </Button>
          <div className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-full bg-destructive" aria-hidden="true" />
            <span className="text-xs font-medium text-muted-foreground">Layer B</span>
            <FontPicker
              value={fontB.id as FontId}
              onChange={setRightId}
              ariaLabel="Overlay font B"
              className="h-8 w-44"
            />
          </div>
        </div>

        <Button
          type="button"
          size="xs"
          variant={showGuides ? "soft" : "outline"}
          aria-pressed={showGuides}
          onClick={() => setShowGuides((v) => !v)}
        >
          {showGuides ? "Guides on" : "Guides off"}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Both faces are rendered at the exact same pixel size, weight, and tracking so you can compare x-height,
        ascenders, kerning, and horizontal width directly.
      </p>

      <div className="relative overflow-x-auto rounded-lg border border-line bg-surface-sunken/50 px-6 py-10">
        {showGuides && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-y border-dashed border-line-strong/60"
            style={{ height: `${Math.round(controls.size * 0.72)}px` }}
          />
        )}
        <div
          className="relative grid"
          style={{
            fontSize: `${Math.max(28, controls.size + 14)}px`,
            fontWeight: controls.weight,
            letterSpacing: `${controls.tracking}em`,
            lineHeight: controls.leading,
          }}
        >
          <span
            className={cn(
              "col-start-1 row-start-1 text-primary/75 transition-opacity",
              !overlayLoaded.has(fontA.id as FontId) && "opacity-30",
            )}
            style={{ fontFamily: fontA.family }}
          >
            {sampleText}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "col-start-1 row-start-1 text-destructive/65 transition-opacity",
              !overlayLoaded.has(fontB.id as FontId) && "opacity-30",
            )}
            style={{ fontFamily: fontB.family }}
          >
            {sampleText}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { label: "Layer A", dot: "bg-primary", font: fontA },
          { label: "Layer B", dot: "bg-destructive", font: fontB },
        ].map(({ label, dot, font }) => (
          <div key={label} className="rounded-md border border-line/70 bg-background p-3">
            <div className="mb-1.5 flex items-center gap-2 text-xs">
              <span className={cn("size-2 rounded-full", dot)} aria-hidden="true" />
              <span className="font-medium text-foreground">{font.name}</span>
              <span className="text-muted-foreground">· {GENRE_SHORT[font.genre]}</span>
            </div>
            <p className="text-lg tracking-wide text-foreground" style={{ fontFamily: font.family }}>
              AaBbCcDdEeFfGg 0123456789
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CompareView({
  compareIds,
  onCompareIdsChange,
  controls,
  onControlsChange,
}: {
  compareIds: readonly FontId[];
  onCompareIdsChange: (next: readonly FontId[]) => void;
  controls: TypographyControls;
  onControlsChange: (next: TypographyControls) => void;
}) {
  const [layout, setLayout] = useState<CompareLayout>("side-by-side");
  const [addSlotKey, setAddSlotKey] = useState(0);

  const activeIds = compareIds.length >= 2 ? compareIds : (["inter", "fraunces"] as const);
  const fonts = useMemo(() => activeIds.map((id) => getFont(id)), [activeIds]);
  const loaded = useFontsLoaded(activeIds);
  const widthRatios = useWidthRatio(fonts, loaded, controls.weight, controls.tracking);
  const selectedSet = useMemo(() => new Set(activeIds), [activeIds]);

  const addFont = (id: FontId) => {
    if (selectedSet.has(id) || activeIds.length >= 4) return;
    onCompareIdsChange([...activeIds, id]);
    setAddSlotKey((k) => k + 1);
  };

  const replaceFont = (index: number, nextId: FontId) => {
    if (selectedSet.has(nextId)) return;
    const next = [...activeIds];
    next[index] = nextId;
    onCompareIdsChange(next);
  };

  const removeFont = (index: number) => {
    if (activeIds.length <= 2) return;
    onCompareIdsChange(activeIds.filter((_, i) => i !== index));
  };

  const swapWithNext = (index: number) => {
    const next = [...activeIds];
    const target = (index + 1) % next.length;
    const current = next[index];
    const neighbor = next[target];
    if (current === undefined || neighbor === undefined) return;
    next[index] = neighbor;
    next[target] = current;
    onCompareIdsChange(next);
  };

  return (
    <div className="space-y-6">
      {/* Bench Toolbar */}
      <div className="space-y-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Active font chips & add picker */}
          <div className="flex flex-wrap items-center gap-2">
            {fonts.map((font, index) => (
              <div
                key={font.id}
                className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface-raised py-1 pr-1.5 pl-2.5 text-xs"
              >
                <span className="font-mono text-[10px] text-muted-foreground">{String.fromCharCode(65 + index)}</span>
                <span className="font-medium text-foreground">{font.name}</span>
                {fonts.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Remove ${font.name}`}
                    onClick={() => removeFont(index)}
                    className="cursor-pointer rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            ))}

            {fonts.length < 4 && (
              <div className="flex items-center gap-1.5">
                <Plus className="size-3.5 text-muted-foreground" />
                <FontPicker
                  key={addSlotKey}
                  value=""
                  onChange={addFont}
                  disabledIds={selectedSet}
                  placeholder={`Add font (${fonts.length}/4)…`}
                  ariaLabel="Add font to comparison bench"
                  className="h-8 w-44"
                />
              </div>
            )}
          </div>

          <SegmentedControl<CompareLayout>
            label="Comparison layout"
            size="sm"
            value={layout}
            onValueChange={setLayout}
            options={[
              { value: "side-by-side", label: "Side by side", icon: <Columns2 /> },
              { value: "stacked", label: "Stacked", icon: <Rows2 /> },
              { value: "overlay", label: "Overlay", icon: <Layers /> },
            ]}
          />
        </div>

        {/* Quick Compare Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted-foreground">Quick matchups:</span>
          {COMPARE_PRESETS.map((preset) => {
            const active =
              preset.ids.length === activeIds.length && preset.ids.every((id, idx) => activeIds[idx] === id);
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() => onCompareIdsChange(preset.ids)}
                className={cn(
                  "cursor-pointer rounded-pill border border-line px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  active && "border-primary/40 bg-primary/10 font-medium text-primary hover:bg-primary/15",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <TypographyControlBar controls={controls} onChange={onControlsChange} sizeRange={{ min: 16, max: 64 }} />
      </div>

      {/* Comparison Surface */}
      {layout === "overlay" ? (
        <OverlayBench fonts={fonts} controls={controls} />
      ) : (
        <div
          className={cn(
            "grid gap-4",
            layout === "stacked"
              ? "grid-cols-1"
              : fonts.length === 2
                ? "lg:grid-cols-2"
                : fonts.length === 3
                  ? "md:grid-cols-2 xl:grid-cols-3"
                  : "md:grid-cols-2 2xl:grid-cols-4",
          )}
        >
          {fonts.map((font, index) => (
            <CompareColumn
              key={font.id}
              font={font}
              index={index}
              total={fonts.length}
              ready={loaded.has(font.id as FontId)}
              widthPct={widthRatios.get(font.id as FontId)}
              controls={controls}
              layout={layout}
              onSampleChange={(sample) => onControlsChange({ ...controls, sample })}
              onSwapNext={() => swapWithNext(index)}
              onRemove={() => removeFont(index)}
              onReplace={(nextId) => replaceFont(index, nextId)}
              disabledIds={selectedSet}
            />
          ))}
        </div>
      )}
    </div>
  );
}
