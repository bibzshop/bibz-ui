"use client";

/**
 * ViewsCatalog — Notion-style visual catalog combining spatial Constellation ↔
 * Sphere, Bento, Accordion Gallery, Flex Carousel, Masonry, and DataTable over
 * one filtered dataset, with SandAway archive transitions and a shared detail
 * sheet.
 *
 *   <ViewsCatalog items={catalog} />
 */
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Archive,
  Columns3,
  GalleryHorizontal,
  LayoutDashboard,
  LayoutGrid,
  Orbit,
  RotateCcw,
  Table2,
  Wind,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import { AccordionGallery } from "@/registry/data/ui/accordion-gallery";
import { ConstellationGrid } from "@/registry/data/ui/constellation-grid/constellation-grid";
import { DataTable } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";
import { type DataViewDefinition, DataViews } from "@/registry/data/ui/data-view";
import { FlexCarousel } from "@/registry/data/ui/flex-carousel/flex-carousel";
import { type BentoSpan, MediaGrid } from "@/registry/data/ui/media-grid";
import { SandAway } from "@/registry/motion/ui/sand-away";

export type CatalogCategory = "cinema" | "architecture" | "sound" | "interactive";
export type CatalogStatus = "featured" | "watchlist" | "archived-ready";

export interface CatalogEntry {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: CatalogCategory;
  readonly status: CatalogStatus;
  readonly year: number;
  readonly rating: number;
  readonly tags: readonly string[];
  readonly image: string;
  readonly span?: BentoSpan;
  readonly aspectRatio?: string;
}

const svgUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

function makeArt(h1: number, h2: number, h3: number, motif: "orb" | "arch" | "wave" | "grid"): string {
  const shape =
    motif === "orb"
      ? `<circle cx="380" cy="240" r="145" fill="hsl(${h3} 92% 76%)" opacity="0.88"/><circle cx="380" cy="240" r="210" fill="none" stroke="hsl(${h3} 90% 85%)" stroke-opacity="0.35" stroke-width="2"/>`
      : motif === "arch"
        ? `<path d="M160 560 V260 A140 140 0 0 1 440 260 V560 Z" fill="hsl(${h3} 74% 64%)" opacity="0.82"/><rect x="250" y="310" width="100" height="250" fill="hsl(${h1} 42% 12%)" opacity="0.72"/>`
        : motif === "wave"
          ? `<path d="M0 360 Q180 240 340 340 T600 300 L600 600 L0 600 Z" fill="hsl(${h3} 82% 62%)" opacity="0.85"/><path d="M0 440 Q200 350 380 430 T600 410 L600 600 L0 600 Z" fill="hsl(${h1} 48% 14%)" opacity="0.9"/>`
          : `<g stroke="hsl(${h3} 86% 78%)" stroke-opacity="0.38" stroke-width="2"><line x1="120" y1="0" x2="120" y2="600"/><line x1="300" y1="0" x2="300" y2="600"/><line x1="480" y1="0" x2="480" y2="600"/><line x1="0" y1="180" x2="600" y2="180"/><line x1="0" y1="380" x2="600" y2="380"/></g><rect x="190" y="160" width="220" height="260" rx="14" fill="hsl(${h3} 84% 66%)" opacity="0.8"/>`;

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${h1} 48% 15%)"/>
        <stop offset="55%" stop-color="hsl(${h2} 44% 24%)"/>
        <stop offset="100%" stop-color="hsl(${h1} 52% 9%)"/>
      </linearGradient>
    </defs>
    <rect width="600" height="600" fill="url(#g)"/>
    ${shape}
  </svg>`);
}

const DEFAULT_CATALOG: readonly CatalogEntry[] = [
  {
    id: "m1",
    title: "Solaris Meridian",
    subtitle: "Orbital glass observatory suspended above a twilight cloud deck.",
    category: "cinema",
    status: "featured",
    year: 2026,
    rating: 9.4,
    tags: ["Sci-Fi", "4K", "Dolby"],
    image: makeArt(224, 258, 34, "orb"),
    span: "hero",
    aspectRatio: "4 / 5",
  },
  {
    id: "m2",
    title: "Brutalist Pavilion 09",
    subtitle: "Cast-in-place limestone colonnade over a mirror reflection pool.",
    category: "architecture",
    status: "featured",
    year: 2025,
    rating: 9.1,
    tags: ["Concrete", "Light"],
    image: makeArt(206, 192, 168, "arch"),
    span: "sm",
    aspectRatio: "16 / 10",
  },
  {
    id: "m3",
    title: "Drift & Refraction",
    subtitle: "Generative WebGL2 soundscape reactive to phase dispersion.",
    category: "sound",
    status: "watchlist",
    year: 2026,
    rating: 8.8,
    tags: ["Ambient", "Spatial"],
    image: makeArt(274, 304, 336, "wave"),
    span: "tall",
    aspectRatio: "3 / 4",
  },
  {
    id: "m4",
    title: "Monolith Telemetry",
    subtitle: "Minimalist instrument cluster rendered on low-power e-ink matrices.",
    category: "interactive",
    status: "featured",
    year: 2026,
    rating: 9.0,
    tags: ["UI", "Hardware"],
    image: makeArt(198, 222, 186, "grid"),
    span: "wide",
    aspectRatio: "16 / 10",
  },
  {
    id: "m5",
    title: "Dune Echoes",
    subtitle: "Sand-blown topographic plates captured at golden hour.",
    category: "cinema",
    status: "watchlist",
    year: 2024,
    rating: 8.9,
    tags: ["70mm", "Desert"],
    image: makeArt(24, 38, 46, "wave"),
    span: "sm",
    aspectRatio: "1 / 1",
  },
  {
    id: "m6",
    title: "Glasshouse Atelier",
    subtitle: "Botanical conservatory built with fluted reeded acrylic panels.",
    category: "architecture",
    status: "featured",
    year: 2025,
    rating: 8.7,
    tags: ["Glass", "Botanical"],
    image: makeArt(152, 174, 88, "arch"),
    span: "sm",
    aspectRatio: "4 / 5",
  },
  {
    id: "m7",
    title: "Nocturne Tape 04",
    subtitle: "Warm analog poly-synth sketches recorded onto quarter-inch tape.",
    category: "sound",
    status: "featured",
    year: 2025,
    rating: 8.6,
    tags: ["Analog", "Vinyl"],
    image: makeArt(328, 286, 22, "orb"),
    span: "wide",
    aspectRatio: "16 / 10",
  },
  {
    id: "m8",
    title: "Chromatic Atlas",
    subtitle: "Interactive globe indexing 2,400 colour studies across print eras.",
    category: "interactive",
    status: "watchlist",
    year: 2026,
    rating: 9.3,
    tags: ["WebGL", "Print"],
    image: makeArt(242, 214, 192, "grid"),
    span: "sm",
    aspectRatio: "3 / 4",
  },
  {
    id: "m9",
    title: "Kuroshio Current",
    subtitle: "Underwater cinematography tracing bioluminescent thermal plumes.",
    category: "cinema",
    status: "featured",
    year: 2026,
    rating: 9.2,
    tags: ["Ocean", "IMAX"],
    image: makeArt(204, 232, 174, "wave"),
    aspectRatio: "4 / 3",
  },
  {
    id: "m10",
    title: "Sunken Courtyard",
    subtitle: "Subterranean timber and basalt library carved into coastal cliff.",
    category: "architecture",
    status: "watchlist",
    year: 2024,
    rating: 8.5,
    tags: ["Timber", "Cliff"],
    image: makeArt(28, 16, 44, "arch"),
    aspectRatio: "4 / 5",
  },
  {
    id: "m11",
    title: "Kinetic Loom",
    subtitle: "Procedural cloth and sand-grain simulation tuned for touchscreens.",
    category: "interactive",
    status: "featured",
    year: 2026,
    rating: 9.1,
    tags: ["Physics", "Canvas"],
    image: makeArt(262, 236, 48, "orb"),
    aspectRatio: "1 / 1",
  },
  {
    id: "m12",
    title: "Subzero Harmonics",
    subtitle: "Field recordings from Arctic sea-ice fractures mixed in binaural audio.",
    category: "sound",
    status: "watchlist",
    year: 2025,
    rating: 8.8,
    tags: ["Field", "Binaural"],
    image: makeArt(196, 216, 200, "grid"),
    aspectRatio: "3 / 4",
  },
];

const CATEGORY_LABELS: Record<CatalogCategory, string> = {
  cinema: "Cinema",
  architecture: "Architecture",
  sound: "Sound",
  interactive: "Interactive",
};

const CATALOG_PROFILE = defineGrid<CatalogEntry>({
  id: "views-catalog",
  columns: {
    title: { type: "text", label: "Title", width: 200, sort: true, search: true },
    category: {
      type: "enum",
      label: "Category",
      width: 130,
      sort: true,
      options: [
        { value: "cinema", label: "Cinema", color: "amber" },
        { value: "architecture", label: "Architecture", color: "sky" },
        { value: "sound", label: "Sound", color: "violet" },
        { value: "interactive", label: "Interactive", color: "green" },
      ],
    },
    year: { type: "number", label: "Year", width: 88, sort: true },
    rating: { type: "number", label: "Score", width: 92, precision: 1, sort: true },
    subtitle: { type: "text", label: "Synopsis", width: 280 },
  },
  pageSize: 12,
});

export interface ViewsCatalogProps {
  items?: readonly CatalogEntry[];
  title?: React.ReactNode;
  description?: React.ReactNode;
  defaultView?: "constellation" | "bento" | "accordion" | "carousel" | "masonry" | "table";
  effect?: EffectProp;
  className?: string;
}

const SCRIM_ACTION_CLASS =
  "flex size-6 items-center justify-center rounded-full border border-inverse-foreground/25 bg-inverse/55 text-inverse-foreground/90 backdrop-blur-md transition-colors duration-fast press hover:bg-inverse/75 dark:border-foreground/25 dark:bg-background/60 dark:text-foreground/90 dark:hover:bg-background/80";

export function ViewsCatalog({
  items: initialItems = DEFAULT_CATALOG,
  title = "Curated archive",
  description,
  defaultView = "constellation",
  effect = "inherit",
  className,
}: ViewsCatalogProps) {
  const [archivedIds, setArchivedIds] = React.useState<Set<string>>(() => new Set());
  const [dissolvingIds, setDissolvingIds] = React.useState<Set<string>>(() => new Set());

  const liveItems = React.useMemo(
    () => initialItems.filter((item) => !archivedIds.has(item.id)),
    [initialItems, archivedIds],
  );

  const triggerSandArchive = React.useCallback((ids: readonly string[]) => {
    setDissolvingIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  }, []);

  const finishArchive = React.useCallback((id: string) => {
    setArchivedIds((prev) => new Set(prev).add(id));
    setDissolvingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const restoreAll = React.useCallback(() => {
    setArchivedIds(new Set());
    setDissolvingIds(new Set());
  }, []);

  const views = React.useMemo<DataViewDefinition<CatalogEntry>[]>(
    () => [
      {
        id: "constellation",
        label: "Constellation",
        icon: <Orbit className="size-3.5" />,
        kind: "stream",
        render: (ctx) => (
          <ConstellationGrid
            items={ctx.allItems.map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: item.subtitle,
              image: item.image,
              badge: CATEGORY_LABELS[item.category],
              meta: `${item.year} · ${item.rating.toFixed(1)}`,
              lit: ctx.matchedIds.has(item.id),
            }))}
            selectedId={ctx.activeItem?.id ?? null}
            onSelect={(tile) => {
              const found = ctx.allItems.find((i) => i.id === tile.id);
              if (found) ctx.openDetail(found);
            }}
            effect={ctx.effect}
            height={520}
          />
        ),
      },
      {
        id: "bento",
        label: "Bento",
        icon: <LayoutDashboard className="size-3.5" />,
        kind: "paged",
        render: (ctx) => (
          <MediaGrid
            layout="bento"
            items={ctx.pageItems.map((item) => ({
              ...item,
              badge: CATEGORY_LABELS[item.category],
              meta: `${item.year} · ★ ${item.rating.toFixed(1)}`,
            }))}
            selectable
            selectedIds={ctx.selectedIds}
            onToggleSelect={ctx.toggleSelect}
            onItemClick={(item) => ctx.openDetail(item)}
            dissolvingIds={dissolvingIds}
            onDissolveComplete={finishArchive}
            effect={ctx.effect}
            renderActions={(item) => (
              <button
                type="button"
                title="Archive"
                aria-label={`Archive ${item.title}`}
                onClick={() => triggerSandArchive([item.id])}
                className={SCRIM_ACTION_CLASS}
              >
                <Wind className="size-3" />
              </button>
            )}
          />
        ),
      },
      {
        id: "accordion",
        label: "Accordion",
        icon: <Columns3 className="size-3.5" />,
        kind: "paged",
        render: (ctx) => (
          <AccordionGallery
            items={ctx.pageItems.slice(0, 6).map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: item.subtitle,
              image: item.image,
              badge: CATEGORY_LABELS[item.category],
              meta: `${item.year} · ★ ${item.rating.toFixed(1)}`,
            }))}
            selectedIds={ctx.selectedIds}
            onToggleSelect={ctx.toggleSelect}
            onSelect={(panel) => {
              const found = ctx.items.find((i) => i.id === panel.id);
              if (found) ctx.openDetail(found);
            }}
            effect={ctx.effect}
            height={430}
          />
        ),
      },
      {
        id: "carousel",
        label: "Carousel",
        icon: <GalleryHorizontal className="size-3.5" />,
        kind: "stream",
        render: (ctx) => (
          <FlexCarousel
            items={ctx.items.map((item) => ({
              id: item.id,
              title: item.title,
              subtitle: item.subtitle,
              image: item.image,
              badge: CATEGORY_LABELS[item.category],
              meta: `${item.year} · ★ ${item.rating.toFixed(1)}`,
            }))}
            selectedIds={ctx.selectedIds}
            onSelect={(card) => {
              const found = ctx.items.find((i) => i.id === card.id);
              if (found) ctx.openDetail(found);
            }}
            effect={ctx.effect}
            height={440}
          />
        ),
      },
      {
        id: "masonry",
        label: "Masonry",
        icon: <LayoutGrid className="size-3.5" />,
        kind: "paged",
        render: (ctx) => (
          <MediaGrid
            layout="masonry"
            columns={4}
            items={ctx.pageItems.map((item) => ({
              ...item,
              badge: CATEGORY_LABELS[item.category],
              meta: `${item.year} · ★ ${item.rating.toFixed(1)}`,
            }))}
            selectable
            selectedIds={ctx.selectedIds}
            onToggleSelect={ctx.toggleSelect}
            onItemClick={(item) => ctx.openDetail(item)}
            dissolvingIds={dissolvingIds}
            onDissolveComplete={finishArchive}
            effect={ctx.effect}
            renderActions={(item) => (
              <button
                type="button"
                title="Archive"
                aria-label={`Archive ${item.title}`}
                onClick={() => triggerSandArchive([item.id])}
                className={SCRIM_ACTION_CLASS}
              >
                <Wind className="size-3" />
              </button>
            )}
          />
        ),
      },
      {
        id: "table",
        label: "Table",
        icon: <Table2 className="size-3.5" />,
        kind: "stream",
        render: (ctx) => (
          <DataTable
            profile={CATALOG_PROFILE}
            data={[...ctx.items]}
            getRowId={(r) => r.id}
            searchable={false}
            pagination={ctx.items.length > 12}
            effect={ctx.effect}
            onRowClick={(row) => ctx.openDetail(row)}
          />
        ),
      },
    ],
    [dissolvingIds, finishArchive, triggerSandArchive],
  );

  return (
    <DataViews
      data-slot="views-catalog"
      title={title}
      description={description}
      effect={effect}
      data={liveItems}
      getRowId={(item) => item.id}
      views={views}
      defaultView={defaultView}
      pageSize={8}
      selectable
      searchPlaceholder="Search…"
      searchBy={(item) => `${item.title} ${item.subtitle} ${item.category} ${item.tags.join(" ")}`}
      facets={[
        {
          id: "category",
          label: "Category",
          getValue: (item) => item.category,
          options: (Object.keys(CATEGORY_LABELS) as CatalogCategory[]).map((value) => ({
            value,
            label: CATEGORY_LABELS[value],
          })),
        },
        {
          id: "status",
          label: "Shelf",
          getValue: (item) => item.status,
          options: [
            { value: "featured", label: "Featured" },
            { value: "watchlist", label: "Watchlist" },
          ],
        },
      ]}
      sorts={[
        { id: "rating-desc", label: "Score (high → low)", compare: (a, b) => b.rating - a.rating },
        { id: "year-desc", label: "Newest first", compare: (a, b) => b.year - a.year },
        { id: "title-asc", label: "Title (A → Z)", compare: (a, b) => a.title.localeCompare(b.title) },
      ]}
      actions={
        archivedIds.size > 0 ? (
          <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={restoreAll}>
            <RotateCcw className="size-3" />
            Restore {archivedIds.size}
          </Button>
        ) : null
      }
      bulkActions={(picked, clear) => (
        <Button
          size="sm"
          variant="outline"
          className="h-7 gap-1.5 text-xs"
          onClick={() => {
            triggerSandArchive(picked.map((p) => p.id));
            clear();
          }}
        >
          <Archive className="size-3" />
          Archive ({picked.length})
        </Button>
      )}
      getDetailTitle={(item) => item.title}
      renderDetail={(item, close) => (
        <div className="flex flex-col gap-4">
          <SandAway
            dissolved={dissolvingIds.has(item.id)}
            direction="right"
            src={item.image}
            alt={item.title}
            aspectRatio="16 / 10"
            onComplete={(state) => {
              if (state === "dissolved") {
                finishArchive(item.id);
                close();
              }
            }}
          />
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{CATEGORY_LABELS[item.category]}</Badge>
            <span className="text-xs text-muted-foreground tabular-nums">
              {item.year} · ★ {item.rating.toFixed(1)}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">{item.subtitle}</p>
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-line bg-surface-sunken surface-sunken px-2 py-0.5 text-2xs text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-fit gap-1.5"
            onClick={() => triggerSandArchive([item.id])}
          >
            <Wind className="size-3.5" />
            Archive
          </Button>
        </div>
      )}
      // Six views: on a phone the tabs scroll on one line instead of wrapping.
      className={cn(
        "max-sm:[&_[data-slot=data-view-tabs]]:-mx-1 max-sm:[&_[data-slot=data-view-tabs]]:flex-nowrap max-sm:[&_[data-slot=data-view-tabs]]:overflow-x-auto max-sm:[&_[data-slot=data-view-tabs]]:px-1 max-sm:[&_[data-slot=data-view-tabs]]:[scrollbar-width:none] max-sm:[&_[data-slot=data-view-tabs]>*]:shrink-0",
        className,
      )}
    />
  );
}
