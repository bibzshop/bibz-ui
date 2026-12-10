/**
 * Explore tab: searchable, genre-filterable catalog of all Fontsource faces
 * with live typography controls, card vs waterfall preview, one-click role
 * assignment to the live theme, and "+ Compare" selection.
 */
import { useMemo, useRef, useState } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import {
  FONT_GENRES,
  FONTS,
  type FontGenre,
  type FontId,
  type FontOption,
  type FontRole,
} from "@/registry/core/lib/fonts";
import { ArrowLeftRight, Check, LayoutGrid, LayoutList, Plus, Search, X } from "@/registry/core/lib/icons";
import { useTheme } from "@/registry/core/lib/theme";
import { cn } from "@/registry/core/lib/utils";
import { CopyButton } from "../code-block";
import { TypographyControlBar } from "./controls";
import {
  fontInstallCommand,
  GENRE_SHORT,
  isVariableFont,
  ROLE_META,
  type TypographyControls,
  useLazyFont,
} from "./data";

type ExploreLayout = "grid" | "waterfall";

const WATERFALL_STEPS = [42, 28, 20, 15, 12] as const;

function FontSpecimenCard({
  font,
  controls,
  layout,
  inCompare,
  compareFull,
  onToggleCompare,
}: {
  font: FontOption;
  controls: TypographyControls;
  layout: ExploreLayout;
  inCompare: boolean;
  compareFull: boolean;
  onToggleCompare: (id: FontId) => void;
}) {
  const { theme, setTheme } = useTheme();
  const ref = useRef<HTMLElement>(null);
  const id = font.id as FontId;
  const ready = useLazyFont(id, ref);
  const install = fontInstallCommand([id]);
  const sampleText = controls.sample.trim() || font.name;
  const variable = isVariableFont(font);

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
    <article
      ref={ref}
      className={cn(
        "flex flex-col gap-3 rounded-(--card-radius) border border-line bg-card p-4 shadow-(--card-shadow) transition-colors",
        inCompare && "border-primary/50 ring-1 ring-primary/20",
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-foreground">{font.name}</h3>
          <Badge variant="outline" size="sm">
            {GENRE_SHORT[font.genre]}
          </Badge>
          <span className="font-mono text-[11px] text-muted-foreground">{variable ? "var" : "static"}</span>
        </div>
        <Button
          type="button"
          size="xs"
          variant={inCompare ? "soft" : "outline"}
          disabled={!inCompare && compareFull}
          aria-pressed={inCompare}
          title={!inCompare && compareFull ? "Maximum of 4 fonts in compare bench" : undefined}
          onClick={() => onToggleCompare(id)}
        >
          {inCompare ? <Check className="size-3" /> : <Plus className="size-3" />}
          {inCompare ? "In compare" : "Compare"}
        </Button>
      </header>

      {layout === "grid" ? (
        <div
          className={cn(
            "min-h-24 overflow-hidden rounded-md border border-line/60 bg-surface-sunken/40 px-3.5 py-3 break-words transition-opacity duration-base",
            !ready && "opacity-40",
          )}
          style={{
            fontFamily: font.family,
            fontSize: `${controls.size}px`,
            fontWeight: controls.weight,
            letterSpacing: `${controls.tracking}em`,
            lineHeight: controls.leading,
          }}
        >
          {sampleText}
        </div>
      ) : (
        <div
          className={cn(
            "space-y-2 overflow-hidden rounded-md border border-line/60 bg-surface-sunken/40 px-4 py-3 transition-opacity duration-base",
            !ready && "opacity-40",
          )}
        >
          {WATERFALL_STEPS.map((px) => (
            <div key={px} className="flex items-baseline gap-3">
              <span className="w-9 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">{px}px</span>
              <p
                className="min-w-0 flex-1 truncate"
                style={{
                  fontFamily: font.family,
                  fontSize: `${px}px`,
                  fontWeight: controls.weight,
                  letterSpacing: `${controls.tracking}em`,
                  lineHeight: Math.max(1.1, controls.leading - 0.1),
                }}
              >
                {sampleText}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] text-muted-foreground">Set as:</span>
          {ROLE_META.map(({ role, label }) => {
            const active = theme.fonts[role] === id;
            const natural = (font.roles as readonly FontRole[]).includes(role);
            return (
              <Button
                key={role}
                type="button"
                size="xs"
                variant={active ? "default" : natural ? "outline" : "ghost"}
                aria-pressed={active}
                title={
                  active
                    ? `Reset ${label.toLowerCase()} to style default`
                    : `Apply ${font.name} as site ${label.toLowerCase()}`
                }
                onClick={() => applyRole(role)}
              >
                {active && <Check className="size-3" />}
                {label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-md bg-surface-sunken py-1 pr-1 pl-2.5 font-mono text-[11px] text-muted-foreground">
        <span className="flex-1 truncate">{install}</span>
        <CopyButton text={install} />
      </div>
    </article>
  );
}

export function ExploreView({
  controls,
  onControlsChange,
  compareIds,
  onToggleCompare,
  onOpenCompare,
}: {
  controls: TypographyControls;
  onControlsChange: (next: TypographyControls) => void;
  compareIds: readonly FontId[];
  onToggleCompare: (id: FontId) => void;
  onOpenCompare: () => void;
}) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<FontGenre | "all">("all");
  const [layout, setLayout] = useState<ExploreLayout>("grid");

  const genreCounts = useMemo(() => {
    const map: Record<FontGenre, number> = { sans: 0, serif: 0, mono: 0, display: 0, pixel: 0 };
    for (const f of FONTS) map[f.genre] += 1;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FONTS.filter((f) => {
      if (genre !== "all" && f.genre !== genre) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.genre.toLowerCase().includes(q) ||
        f.pkg.toLowerCase().includes(q)
      );
    });
  }, [query, genre]);

  const sections = useMemo(() => {
    const targetGenres = genre === "all" ? FONT_GENRES : FONT_GENRES.filter((g) => g.id === genre);
    return targetGenres
      .map((g) => ({
        genre: g,
        fonts: filtered.filter((f) => f.genre === g.id),
      }))
      .filter((s) => s.fonts.length > 0);
  }, [filtered, genre]);

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);
  const compareFull = compareIds.length >= 4;

  return (
    <div className="space-y-6">
      {/* Sticky toolbar */}
      <div className="z-20 -mx-4 space-y-3 border-b border-line bg-background px-4 pb-4 sm:-mx-8 sm:px-8 md:sticky md:top-12 md:pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-8 pr-7 pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${FONTS.length} fonts…`}
              aria-label="Search fonts"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by genre">
            <button
              type="button"
              aria-pressed={genre === "all"}
              onClick={() => setGenre("all")}
              className={cn(
                "cursor-pointer rounded-pill border border-line px-3 py-1 text-xs font-medium transition-colors hover:bg-accent",
                genre === "all" && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              All <span className="opacity-70">{FONTS.length}</span>
            </button>
            {FONT_GENRES.map((g) => {
              const active = genre === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGenre(g.id)}
                  className={cn(
                    "cursor-pointer rounded-pill border border-line px-3 py-1 text-xs font-medium transition-colors hover:bg-accent",
                    active && "border-primary bg-primary text-primary-foreground hover:bg-primary",
                  )}
                >
                  {GENRE_SHORT[g.id]} <span className="opacity-70">{genreCounts[g.id]}</span>
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {compareIds.length > 0 && (
              <Button type="button" size="xs" variant="soft" onClick={onOpenCompare}>
                <ArrowLeftRight className="size-3" />
                Compare ({compareIds.length}/4)
              </Button>
            )}
            <SegmentedControl<ExploreLayout>
              label="Preview layout"
              size="sm"
              value={layout}
              onValueChange={setLayout}
              options={[
                { value: "grid", label: "Cards", icon: <LayoutGrid /> },
                { value: "waterfall", label: "Waterfall", icon: <LayoutList /> },
              ]}
            />
          </div>
        </div>

        <TypographyControlBar controls={controls} onChange={onControlsChange} />

        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
          aria-live="polite"
        >
          <span>
            Showing <strong className="font-medium text-foreground">{filtered.length}</strong> of {FONTS.length} faces
          </span>
          <span>Click any role button to preview live across the entire site.</span>
        </div>
      </div>

      {/* Results */}
      {sections.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-(--card-radius) border border-dashed border-line bg-surface-sunken/40 py-14 text-center">
          <p className="text-sm font-medium text-foreground">No fonts match “{query}”</p>
          <p className="text-xs text-muted-foreground">Try another name or clear your active genre filter.</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setQuery("");
              setGenre("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="space-y-10">
          {sections.map(({ genre: g, fonts }) => (
            <section key={g.id}>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {g.name} · {fonts.length}
                </h2>
              </div>
              <div className={cn("grid gap-3", layout === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1")}>
                {fonts.map((font) => {
                  const id = font.id as FontId;
                  return (
                    <FontSpecimenCard
                      key={font.id}
                      font={font}
                      controls={controls}
                      layout={layout}
                      inCompare={compareSet.has(id)}
                      compareFull={compareFull}
                      onToggleCompare={onToggleCompare}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
