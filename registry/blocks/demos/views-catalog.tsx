import { ViewsCatalog } from "@/registry/blocks/ui/views-catalog";

export default function ViewsCatalogDemo() {
  return <ViewsCatalog defaultView="constellation" />;
}

export const layout = "padded";

export const variants = {
  Bento: () => <ViewsCatalog defaultView="bento" />,
  Accordion: () => <ViewsCatalog defaultView="accordion" />,
  FlexCarousel: () => <ViewsCatalog defaultView="carousel" />,
};

export const props = [
  {
    name: "items",
    type: "CatalogEntry[]",
    description: "Catalog items shared across Constellation, Bento, Accordion, Carousel, Masonry, and Table.",
  },
  {
    name: "defaultView",
    type: '"constellation" | "bento" | "accordion" | "carousel" | "masonry" | "table"',
    default: '"constellation"',
    description: "Opening view tab.",
  },
];
