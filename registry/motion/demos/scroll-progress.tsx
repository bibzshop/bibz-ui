import * as React from "react";

import { ScrollProgress } from "@/registry/motion/ui/scroll-progress";

const paragraphs = [
  "The train leaves Stockholm at ten past six, when the platforms are already dark. Nobody hurries. Everyone who takes it has nineteen hours to fill and knows it.",
  "By eight the city is gone and the windows turn into mirrors. The dining car fills up with people who had planned to read and ended up talking to each other.",
  "You wake up in another country, or so it feels. The birches are shorter, the snow is blue, and the light comes from nowhere in particular.",
  "After Kiruna the line climbs. The conductor slows down for the lake, then says the name of the mountain over the speakers, once, without adding anything.",
  "The descent takes forty minutes. The fjord shows up on the left, disappears behind a tunnel, comes back larger. People stand up to see it, then stay standing.",
  "Narvik is the end of the line in the plainest sense: there are two tracks, a stop block and a café. The coffee is good. The bus to the islands leaves at one.",
];

export default function ScrollProgressDemo() {
  const scroller = React.useRef<HTMLElement>(null);
  return (
    <div className="relative w-full max-w-lg overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)">
      <ScrollProgress container={scroller} position="static" className="absolute inset-x-0 top-0 z-10" />
      <section
        ref={scroller}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area must be reachable from the keyboard.
        tabIndex={0}
        aria-label="Article"
        className="h-96 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <article className="space-y-4 p-6 leading-relaxed text-muted-foreground sm:p-8">
          <h3 className="text-2xl font-semibold text-balance text-foreground type-display">
            The night train to Narvik
          </h3>
          <p className="text-sm">Ines Carrow · 6 min read</p>
          {paragraphs.map((text) => (
            <p key={text} className="text-pretty">
              {text}
            </p>
          ))}
        </article>
      </section>
    </div>
  );
}

export const props = [
  { name: "container", type: "string | HTMLElement | RefObject", description: "The scroller. Default: the page." },
  { name: "smooth", type: "number", default: "0.5", description: "0 locks to the scroll; closer to 1 lags more." },
  {
    name: "position",
    type: '"top" | "static"',
    default: '"top"',
    description: "Fixed to the viewport top, or in the flow.",
  },
  { name: "className", type: "string", description: "Height and colour (default `h-1 bg-primary`)." },
];
