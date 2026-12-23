import { useState } from "react";

import { DUNES, LAKE, PEOPLE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Picture } from "@/registry/base/ui/picture";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { RENDERS, type RenderId } from "@/registry/core/lib/engine/render";
import { useRender } from "@/registry/core/lib/live-theme";

export default function PictureDemo() {
  const page = useRender();
  const [picked, setPicked] = useState<RenderId>();
  // A plain page shows what the component is for.
  const render = picked ?? (page === "plain" ? "dot" : page);
  return (
    <figure className="flex w-full max-w-xl flex-col gap-3">
      <Picture
        src={LAKE}
        alt="A sailing boat on a lake at first light, four ridges in the haze"
        ratio={16 / 10}
        render={render}
        reveal
      />
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-sm text-muted-foreground">Lake Orrin, 6:12 in the morning</span>
        <Tabs value={render} onValueChange={(value) => setPicked(value as RenderId)} className="max-w-full">
          <TabsList aria-label="Render">
            {RENDERS.map(({ id, name }) => (
              <TabsTrigger key={id} value={id} className="px-2 text-xs">
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </figcaption>
    </figure>
  );
}

const MARKS = RENDERS.filter((r) => r.id !== "plain");

export const variants = {
  "Every render": () => (
    <div className="grid w-full max-w-3xl grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
      {MARKS.map(({ id, name, description }) => (
        <figure key={id} className="flex flex-col gap-2">
          <Picture src={STAIRS} alt={`A stair in hard sun, drawn in ${name.toLowerCase()}`} ratio={4 / 3} render={id} />
          <figcaption className="text-xs text-muted-foreground">
            <span className="block text-sm font-medium text-foreground">{name}</span>
            {description}
          </figcaption>
        </figure>
      ))}
    </div>
  ),
  "Its own colours": () => (
    <div className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3">
      {MARKS.map(({ id, name }) => (
        <Picture
          key={id}
          src={DUNES}
          alt={`Dunes at the end of the day, drawn in ${name.toLowerCase()}`}
          ratio={4 / 3}
          render={id}
          tone="color"
          reveal
        />
      ))}
    </div>
  ),
  "Every size": () => (
    <div className="flex flex-wrap items-end justify-center gap-5">
      {[24, 40, 64, 112, 200].map((size) => (
        <figure key={size} className="flex flex-col items-center gap-2">
          <Picture
            src={PEOPLE.camille}
            alt="Camille, lit from the left"
            ratio={1}
            render="dot"
            radius="md"
            style={{ width: size }}
          />
          <figcaption className="text-xs text-muted-foreground tabular-nums">{size}px</figcaption>
        </figure>
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "render",
    type: '"plain" | "dot" | "pixel" | "dither" | "halftone" | "lines" | "noise"',
    default: "the page's",
    description: "What the photo is drawn with. `plain` is the image and nothing else.",
  },
  {
    name: "tone",
    type: '"ink" | "color"',
    default: '"ink"',
    description: "The theme's two inks, or the photo's own colour in each mark.",
  },
  { name: "fit", type: '"cover" | "contain"', default: '"cover"', description: "How the photo fills its frame." },
  { name: "ratio", type: "number | string", description: "Width over height. The image's own when left out." },
  {
    name: "radius",
    type: '"none" | "sm" | "md" | "lg" | "card" | "inherit" | "full"',
    default: '"card"',
    description: "The corners, on the style's scale. `inherit` follows the box it fills.",
  },
  {
    name: "reveal",
    type: "boolean",
    default: "false",
    description: "The photo itself comes back on hover, its own or that of the interactive card around it.",
  },
];
