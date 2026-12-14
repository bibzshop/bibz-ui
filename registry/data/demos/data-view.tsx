import { Columns3, LayoutDashboard, LayoutGrid, List, Orbit } from "@/registry/core/lib/icons";
import { AccordionGallery } from "@/registry/data/ui/accordion-gallery";
import { ConstellationGrid } from "@/registry/data/ui/constellation-grid/constellation-grid";
import { DataViews } from "@/registry/data/ui/data-view";
import { MediaGrid } from "@/registry/data/ui/media-grid";

const svg = (markup: string) => `data:image/svg+xml,${encodeURIComponent(markup)}`;

const img = (h1: number, h2: number, accent: number) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="hsl(${h1} 45% 14%)"/><stop offset="100%" stop-color="hsl(${h2} 42% 24%)"/></linearGradient></defs>
    <rect width="600" height="450" fill="url(#g)"/>
    <circle cx="390" cy="175" r="95" fill="hsl(${accent} 88% 72%)" opacity="0.82"/>
  </svg>`);

interface Specimen {
  id: string;
  title: string;
  subtitle: string;
  kind: "visual" | "system" | "motion";
  score: number;
  image: string;
}

const DATA: readonly Specimen[] = [
  {
    id: "s1",
    title: "Liquid Lens Sheet",
    subtitle: "Continuous bulge & velocity stretch",
    kind: "visual",
    score: 9.5,
    image: img(224, 256, 36),
  },
  {
    id: "s2",
    title: "Fibonacci Globe",
    subtitle: "Orbital 3D sphere morph target",
    kind: "visual",
    score: 9.3,
    image: img(198, 226, 176),
  },
  {
    id: "s3",
    title: "Bento Editorial",
    subtitle: "Dense asymmetric magazine spans",
    kind: "system",
    score: 9.0,
    image: img(278, 310, 336),
  },
  {
    id: "s4",
    title: "Accordion Strips",
    subtitle: "Parallax + 3D tilt expansion",
    kind: "motion",
    score: 8.9,
    image: img(26, 40, 50),
  },
  {
    id: "s5",
    title: "Sand Away Grains",
    subtitle: "Bidirectional Canvas2D dissolve",
    kind: "motion",
    score: 9.4,
    image: img(152, 178, 90),
  },
  {
    id: "s6",
    title: "Faceted Collection",
    subtitle: "Shared chips, search, pagination",
    kind: "system",
    score: 9.1,
    image: img(244, 212, 196),
  },
];

export default function DataViewDemo() {
  return (
    <DataViews
      title="Component specimens"
      description="One dataset, shared search/facets/pagination, pluggable views."
      data={DATA}
      getRowId={(d) => d.id}
      defaultView="bento"
      pageSize={6}
      selectable
      facets={[
        {
          id: "kind",
          label: "Kind",
          getValue: (d) => d.kind,
          options: [
            { value: "visual", label: "Visual" },
            { value: "system", label: "System" },
            { value: "motion", label: "Motion" },
          ],
        },
      ]}
      sorts={[
        { id: "score", label: "Top score", compare: (a, b) => b.score - a.score },
        { id: "title", label: "Title (A–Z)", compare: (a, b) => a.title.localeCompare(b.title) },
      ]}
      views={[
        {
          id: "bento",
          label: "Bento",
          icon: <LayoutDashboard className="size-3.5" />,
          kind: "paged",
          render: (ctx) => (
            <MediaGrid
              layout="bento"
              items={ctx.pageItems.map((i) => ({ ...i, badge: i.kind, meta: `★ ${i.score}` }))}
              selectable
              selectedIds={ctx.selectedIds}
              onToggleSelect={ctx.toggleSelect}
              onItemClick={(item) => ctx.openDetail(item)}
            />
          ),
        },
        {
          id: "constellation",
          label: "Constellation",
          icon: <Orbit className="size-3.5" />,
          kind: "stream",
          render: (ctx) => (
            <ConstellationGrid
              items={ctx.allItems.map((i) => ({
                ...i,
                badge: i.kind,
                meta: `★ ${i.score}`,
                lit: ctx.matchedIds.has(i.id),
              }))}
              onSelect={(t) => {
                const found = ctx.allItems.find((i) => i.id === t.id);
                if (found) ctx.openDetail(found);
              }}
              height={420}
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
              items={ctx.pageItems.map((i) => ({ ...i, badge: i.kind, meta: `★ ${i.score}` }))}
              selectedIds={ctx.selectedIds}
              onToggleSelect={ctx.toggleSelect}
              onSelect={(p) => {
                const found = ctx.items.find((i) => i.id === p.id);
                if (found) ctx.openDetail(found);
              }}
              height={360}
            />
          ),
        },
        {
          id: "cards",
          label: "Cards",
          icon: <LayoutGrid className="size-3.5" />,
          kind: "paged",
          render: (ctx) => (
            <MediaGrid
              layout="cards"
              columns={3}
              items={ctx.pageItems.map((i) => ({ ...i, badge: i.kind, meta: `★ ${i.score}` }))}
              selectable
              selectedIds={ctx.selectedIds}
              onToggleSelect={ctx.toggleSelect}
              onItemClick={(item) => ctx.openDetail(item)}
            />
          ),
        },
        {
          id: "list",
          label: "List",
          icon: <List className="size-3.5" />,
          kind: "paged",
          render: (ctx) => (
            <MediaGrid
              layout="list"
              items={ctx.pageItems.map((i) => ({ ...i, badge: i.kind, meta: `★ ${i.score}` }))}
              selectable
              selectedIds={ctx.selectedIds}
              onToggleSelect={ctx.toggleSelect}
              onItemClick={(item) => ctx.openDetail(item)}
            />
          ),
        },
      ]}
      getDetailTitle={(d) => d.title}
      renderDetail={(d) => (
        <div className="flex flex-col gap-3">
          <img src={d.image} alt={d.title} className="aspect-[16/10] w-full rounded-lg object-cover" />
          <p className="text-sm text-muted-foreground">{d.subtitle}</p>
          <span className="font-mono text-xs text-muted-foreground">
            kind={d.kind} · score={d.score}
          </span>
        </div>
      )}
    />
  );
}

export const layout = "padded";

export const props = [
  { name: "data", type: "T[]", description: "Source items shared across every view." },
  { name: "getRowId", type: "(item: T) => string", description: "Stable item id extractor." },
  { name: "views", type: "DataViewDefinition<T>[]", description: "Tabbable views (paged or stream)." },
  { name: "facets", type: "DataViewFacet<T>[]", description: "Faceted multi-select filters with live counts & chips." },
  { name: "sorts", type: "DataViewSort<T>[]", description: "Available sort orders." },
  { name: "selectable", type: "boolean", default: "false", description: "Enable selection & bulk action bar." },
  {
    name: "renderDetail",
    type: "(item: T, close: () => void) => ReactNode",
    description: "Shared detail sheet renderer.",
  },
];
