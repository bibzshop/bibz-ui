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
import { useIsMobile } from "@/registry/base/hooks/use-mobile";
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

type Motif = "planet" | "arcade" | "dunes" | "dial" | "grooves" | "globe" | "threads" | "shards" | "steps";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Each motif is one subject under one light: `a` the ground, `b` the haze, `c` the light. */
const MOTIFS: Record<Motif, (a: number, b: number, c: number) => string> = {
  planet: (a, b, c) =>
    `<circle cx="360" cy="230" r="280" fill="url(#g)" opacity=".7"/><path d="M110 230A250 38 0 0 1 610 230" fill="none" stroke="hsl(${c} 60% 76%)" stroke-opacity=".5" stroke-width="3" transform="rotate(-18 360 230)"/><circle cx="360" cy="230" r="150" fill="hsl(${c} 88% 74%)"/><circle cx="360" cy="230" r="150" fill="url(#t)"/><path d="M110 230A250 38 0 0 0 610 230" fill="none" stroke="hsl(${c} 84% 88%)" stroke-opacity=".8" stroke-width="4" transform="rotate(-18 360 230)"/><path d="M0 470Q150 420 300 456T600 430V600H0z" fill="hsl(${b} 40% 26%)"/><path d="M0 530Q170 480 330 516T600 494V600H0z" fill="hsl(${a} 50% 9%)"/>`,
  arcade: (a, b, c) =>
    `${range(4)
      .map((i) => {
        const x = 40 + i * 140;
        return `<path d="M${x} 430V210a50 50 0 0 1 100 0V430z" fill="url(#v)"/><path d="M${x} 430V210a50 50 0 0 1 50-50c-20 12-28 34-28 62V430z" fill="hsl(${a} 45% 10%)" opacity=".6"/><path d="M${x} 430h100l60 170H${x + 10}z" fill="hsl(${c} 80% 74%)" opacity=".24"/>`;
      })
      .join(
        "",
      )}<rect y="96" width="600" height="14" fill="hsl(${b} 34% 44%)" opacity=".7"/><rect y="428" width="600" height="4" fill="hsl(${c} 70% 78%)" opacity=".5"/>`,
  dunes: (a, b, c) =>
    `<circle cx="430" cy="170" r="220" fill="url(#g)"/><circle cx="430" cy="170" r="46" fill="hsl(${c} 96% 88%)"/>${range(
      4,
    )
      .map((i) => {
        const y = 280 + i * 74;
        const crest = 200 + ((i * 173) % 260);
        return `<path d="M0 ${y + 40}Q${crest - 120} ${y + 26} ${crest} ${y - 34}Q${crest + 150} ${y + 40} 600 ${y + 4}V600H0z" fill="hsl(${c} ${70 - i * 6}% ${58 - i * 11}%)"/><path d="M${crest} ${y - 34}Q${crest + 150} ${y + 40} 600 ${y + 4}V600H${crest - 50}Q${crest + 50} ${y + 80} ${crest} ${y - 34}z" fill="hsl(${i % 2 ? b : a} 50% ${24 - i * 5}%)" opacity=".72"/>`;
      })
      .join("")}`,
  dial: (a, b, c) =>
    `<circle cx="300" cy="300" r="300" fill="url(#g)" opacity=".45"/>${range(72)
      .map(
        (i) =>
          `<path d="M300 ${i % 6 ? 92 : 74}V112" stroke="hsl(${c} 70% ${i % 6 ? 60 : 86}%)" stroke-width="${i % 6 ? 2 : 4}" transform="rotate(${i * 5} 300 300)" opacity="${i < 50 ? 1 : 0.28}"/>`,
      )
      .join(
        "",
      )}<circle cx="300" cy="300" r="164" fill="hsl(${a} 44% 9%)"/><circle cx="300" cy="300" r="164" fill="none" stroke="hsl(${b} 40% 40%)" stroke-width="2"/><path d="M300 300 402 178" stroke="hsl(${c} 92% 74%)" stroke-width="7" stroke-linecap="round"/><circle cx="300" cy="300" r="15" fill="hsl(${c} 92% 80%)"/>`,
  grooves: (a, b, c) =>
    `<circle cx="300" cy="300" r="258" fill="hsl(${a} 40% 7%)"/>${range(17)
      .map(
        (i) =>
          `<circle cx="300" cy="300" r="${104 + i * 9}" fill="none" stroke="hsl(${b} 34% ${i % 4 ? 22 : 34}%)" stroke-width="${i % 4 ? 2 : 1}"/>`,
      )
      .join(
        "",
      )}<path d="M300 300 60 170A272 272 0 0 1 176 58z M300 300 540 430A272 272 0 0 1 424 542z" fill="hsl(${c} 80% 82%)" opacity=".13"/><circle cx="300" cy="300" r="86" fill="hsl(${c} 84% 64%)"/><path d="M214 300a86 86 0 0 0 172 0z" fill="hsl(${b} 60% 40%)"/><circle cx="300" cy="300" r="9" fill="hsl(${a} 40% 7%)"/>`,
  globe: (a, b, c) =>
    `<circle cx="300" cy="300" r="290" fill="url(#g)" opacity=".5"/><circle cx="300" cy="300" r="190" fill="hsl(${b} 52% 28%)"/><circle cx="300" cy="300" r="190" fill="url(#t)"/><g fill="none" stroke="hsl(${c} 80% 80%)" stroke-opacity=".5" stroke-width="2">${range(
      4,
    )
      .map((i) => `<ellipse cx="300" cy="300" rx="${i * 58 + 8}" ry="190"/>`)
      .join("")}${range(5)
      .map((i) => {
        const y = 180 + i * 60;
        const r = Math.round(Math.sqrt(190 * 190 - (y - 300) ** 2));
        return `<path d="M${300 - r} ${y}q${r} 34 ${r * 2} 0"/>`;
      })
      .join("")}</g>${range(26)
      .map(
        (i) =>
          `<circle cx="${190 + ((i * 97) % 220)}" cy="${200 + ((i * 61) % 200)}" r="${3 + (i % 4) * 2.4}" fill="hsl(${(c + i * 31) % 360} 82% 68%)"/>`,
      )
      .join("")}<path d="M0 560h600" stroke="hsl(${a} 40% 30%)"/>`,
  threads: (a, b, c) =>
    `<circle cx="300" cy="280" r="300" fill="url(#g)" opacity=".4"/><g fill="none" stroke-width="3">${range(34)
      .map(
        (i) =>
          `<path d="M${-20 + i * 19} 0C${60 + i * 9} 210 ${470 - i * 13} 320 ${-20 + i * 19} 600" stroke="hsl(${i % 5 ? c : b} ${i % 5 ? 78 : 60}% ${50 + (i % 7) * 5}%)" stroke-opacity="${0.35 + (i % 4) * 0.18}"/>`,
      )
      .join("")}</g><path d="M0 560h600v40H0z" fill="hsl(${a} 50% 8%)"/>`,
  shards: (a, b, c) =>
    `<circle cx="300" cy="120" r="320" fill="url(#g)" opacity=".5"/><path d="M0 420 130 250 210 330 330 120 430 290 500 220 600 380V600H0z" fill="hsl(${c} 46% 70%)"/><path d="M330 120 430 290 380 420 300 380z M130 250 210 330 150 440 90 400z M500 220 600 380V460L510 400z" fill="hsl(${b} 46% 36%)" opacity=".82"/><path d="M0 470 120 430 240 480 380 420 600 470V600H0z" fill="hsl(${a} 52% 13%)"/><path d="M60 520h180M300 500h220M160 560h260" stroke="hsl(${c} 60% 78%)" stroke-opacity=".5" stroke-width="4"/>`,
  steps: (a, b, c) =>
    `<path d="M300 0h300v250z" fill="hsl(${c} 90% 80%)" opacity=".5"/>${range(8)
      .map(
        (i) =>
          `<path d="M${i * 62} ${600 - i * 62}V${538 - i * 62}H600V${600 - i * 62}z" fill="hsl(${c} 48% ${66 - i * 5}%)"/><path d="M${i * 62} ${600 - i * 62}V${552 - i * 62}H600V${600 - i * 62}z" fill="hsl(${b} 40% ${34 - i * 2}%)"/>`,
      )
      .join("")}<path d="M0 0h210L600 600H0z" fill="hsl(${a} 50% 8%)" opacity=".44"/>`,
};

/** A cover drawn in code, so the example never asks the network for one: a subject and its light. No filter: a cover is resized while a panel opens. */
function makeArt(a: number, b: number, c: number, motif: Motif): string {
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${a} 52% 13%)"/><stop offset=".7" stop-color="hsl(${b} 44% 30%)"/><stop offset="1" stop-color="hsl(${a} 50% 12%)"/></linearGradient>
    <radialGradient id="g"><stop offset="0" stop-color="hsl(${c} 94% 76%)" stop-opacity=".85"/><stop offset=".45" stop-color="hsl(${c} 84% 60%)" stop-opacity=".28"/><stop offset="1" stop-color="hsl(${c} 80% 50%)" stop-opacity="0"/></radialGradient>
    <radialGradient id="t" cx=".3" cy=".26" r=".85"><stop offset="0" stop-color="hsl(${c} 96% 92%)" stop-opacity=".7"/><stop offset=".5" stop-color="hsl(${b} 60% 40%)" stop-opacity=".1"/><stop offset="1" stop-color="hsl(${a} 60% 8%)" stop-opacity=".88"/></radialGradient>
    <linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${c} 60% 52%)"/><stop offset="1" stop-color="hsl(${c} 88% 80%)"/></linearGradient>
  </defs><rect width="600" height="600" fill="url(#s)"/>${MOTIFS[motif](a, b, c)}</svg>`);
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
    image: makeArt(224, 258, 34, "planet"),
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
    image: makeArt(206, 196, 38, "arcade"),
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
    image: makeArt(274, 304, 336, "threads"),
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
    image: makeArt(198, 222, 28, "dial"),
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
    image: makeArt(14, 22, 36, "dunes"),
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
    image: makeArt(152, 164, 74, "arcade"),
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
    image: makeArt(328, 286, 22, "grooves"),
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
    image: makeArt(242, 214, 192, "globe"),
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
    image: makeArt(216, 232, 176, "dunes"),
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
    image: makeArt(20, 16, 40, "steps"),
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
    image: makeArt(262, 236, 48, "threads"),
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
    image: makeArt(212, 216, 196, "shards"),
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

// A year is a number to sort by, not one to write as 2,026.
const TABLE_CELLS = { cell: { year: (item: CatalogEntry) => <span className="tabular-nums">{item.year}</span> } };

export interface ViewsCatalogProps {
  items?: readonly CatalogEntry[];
  title?: React.ReactNode;
  description?: React.ReactNode;
  defaultView?: "constellation" | "bento" | "accordion" | "carousel" | "masonry" | "table";
  effect?: EffectProp;
  className?: string;
}

const SCRIM_ACTION_CLASS =
  "flex size-6 items-center justify-center rounded-pill border border-inverse-foreground/25 bg-inverse/55 text-inverse-foreground/90 backdrop-blur-md transition-colors duration-fast press hover:bg-inverse/75 dark:border-foreground/25 dark:bg-background/60 dark:text-foreground/90 dark:hover:bg-background/80";

export function ViewsCatalog({
  items: initialItems = DEFAULT_CATALOG,
  title = "Curated archive",
  description,
  defaultView = "constellation",
  effect = "inherit",
  className,
}: ViewsCatalogProps) {
  const phone = useIsMobile();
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
            items={ctx.pageItems.map((item) => ({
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
            // Eight columns on a phone would be eight slits: the panels open downwards.
            orientation={phone ? "vertical" : "horizontal"}
            expandRatio={phone ? 2.4 : 4.2}
            height={phone ? 880 : 430}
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
            enableRowColor={false}
            label="Catalog"
            locale="en-US"
            overrides={TABLE_CELLS}
            pagination={ctx.items.length > 12}
            effect={ctx.effect}
            onRowClick={(row) => ctx.openDetail(row)}
          />
        ),
      },
    ],
    [dissolvingIds, finishArchive, triggerSandArchive, phone],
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
              <Badge key={tag} variant="outline" size="sm">
                {tag}
              </Badge>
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
