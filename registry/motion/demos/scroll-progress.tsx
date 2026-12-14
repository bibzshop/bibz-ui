import * as React from "react";

import { ScrollProgress } from "@/registry/motion/ui/scroll-progress";

const paragraphs = [
  "Most interfaces tell you where you are only after you have stopped. A progress bar tells you while you move.",
  "The bar above fills with the scroll of this container, from the first line to the last.",
  "It is feedback the reader drives, so under reduced motion it keeps working, only without the smoothing.",
  "Pin it to the viewport top for a long article, or keep it in the flow inside a card, a modal or a docs panel.",
  "Its colour is the accent of the active palette, and its height follows the style's line weight.",
  "That is the whole idea: one thin line, always telling the truth about how much is left.",
];

export default function ScrollProgressDemo() {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-lg overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised">
      <ScrollProgress container={scroller} position="static" className="absolute inset-x-0 top-0 z-10" />
      <div ref={scroller} className="h-80 overflow-auto">
        <article className="space-y-4 p-6 text-sm leading-relaxed text-muted-foreground">
          <div className="text-xs font-medium uppercase tracking-widest text-primary">Field notes</div>
          <h3 className="text-balance text-xl font-semibold tracking-tight text-foreground">
            Why a thin line beats a percentage
          </h3>
          {[...paragraphs, ...paragraphs].map((text, i) => (
            <p key={i} className="text-pretty">
              {text}
            </p>
          ))}
        </article>
      </div>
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
