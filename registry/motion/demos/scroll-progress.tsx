import * as React from "react";

import { ScrollProgress } from "@/registry/motion/ui/scroll-progress";

export default function ScrollProgressDemo() {
  const scroller = React.useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-lg overflow-hidden rounded-(--card-radius) border border-line">
      <ScrollProgress container={scroller} position="static" className="absolute inset-x-0 top-0 z-10" />
      <div ref={scroller} className="h-80 overflow-auto">
        <article className="space-y-4 p-6 text-sm leading-relaxed text-muted-foreground">
          <h3 className="text-xl font-semibold text-foreground">Reading progress</h3>
          {Array.from({ length: 10 }, (_, i) => (
            <p key={i}>
              Paragraph {i + 1}. The bar above fills with the scroll of this container. It is feedback the reader
              drives, so under reduced motion it keeps working, only without the smoothing.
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
