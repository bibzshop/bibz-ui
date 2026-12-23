import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Timeline, TimelineStep } from "@/registry/motion/ui/timeline";

import { Replay } from "./shared/replay";
import { Scenery } from "./shared/scenery";

export default function TimelineDemo() {
  return (
    <Replay>
      <Timeline className="flex w-full max-w-2xl flex-col items-center text-center">
        <TimelineStep effect="scale">
          <Badge variant="secondary">New in December</Badge>
        </TimelineStep>
        <TimelineStep effect="blur">
          <h2 className="mt-4 text-4xl font-semibold text-balance type-display sm:text-5xl">
            Plan the trip, not the spreadsheet
          </h2>
        </TimelineStep>
        <TimelineStep>
          <p className="mt-3 text-pretty text-muted-foreground">
            Routes, bookings and budgets for everyone on the same page.
          </p>
        </TimelineStep>
        <TimelineStep stagger className="mt-6 flex gap-2">
          <Button>Start planning</Button>
          <Button variant="outline">See a sample trip</Button>
        </TimelineStep>
        <TimelineStep className="mt-8 h-44 w-full overflow-hidden rounded-(--card-radius) border border-line">
          <Scenery />
        </TimelineStep>
      </Timeline>
    </Replay>
  );
}

export const props = [
  { name: "Timeline.trigger", type: '"mount" | "view"', default: '"mount"' },
  { name: "Timeline.once", type: "boolean", default: "true" },
  { name: "Timeline.delay", type: "number", default: "0" },
  { name: "Timeline.gap", type: "number", description: "ms between step starts. Default: the style's stagger × 1.6." },
  { name: "TimelineStep.effect", type: "RevealEffect", default: '"rise"' },
  {
    name: "TimelineStep.at",
    type: "string | number",
    description: 'Anime.js position: "<", "<<+=80", "-=200", or ms.',
  },
  { name: "TimelineStep.duration", type: "number", description: "ms. Default: the style's slower duration × 1.3." },
  { name: "TimelineStep.stagger", type: "boolean", default: "false", description: "Stagger the step's children." },
  { name: "asChild", type: "boolean", default: "false", description: "On both parts." },
];

export const layout = "center";
