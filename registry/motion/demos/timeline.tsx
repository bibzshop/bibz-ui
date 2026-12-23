import { LAKE } from "@/registry/base/demos/shared/photos";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Picture } from "@/registry/base/ui/picture";
import { Timeline, TimelineStep } from "@/registry/motion/ui/timeline";

import { Replay } from "./shared/replay";

export default function TimelineDemo() {
  return (
    <Replay>
      <Timeline className="flex w-full max-w-2xl flex-col items-center text-center">
        <TimelineStep effect="scale">
          <Badge variant="secondary">New in December</Badge>
        </TimelineStep>
        <TimelineStep>
          <h2 className="mt-4 text-4xl text-balance type-display sm:text-5xl">Plan the trip, not the spreadsheet</h2>
        </TimelineStep>
        <TimelineStep effect="fade">
          <p className="mt-4 text-pretty text-muted-foreground">
            Routes, bookings and budgets, for everyone who is coming.
          </p>
        </TimelineStep>
        <TimelineStep stagger className="mt-6 flex gap-2">
          <Button size="lg">Start planning</Button>
          <Button size="lg" variant="ghost">
            See a trip
          </Button>
        </TimelineStep>
        <TimelineStep className="mt-8 w-full" at="<<+=60">
          <Picture src={LAKE} alt="A lake at first light" ratio="21 / 9" />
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
  { name: "TimelineStep.duration", type: "number", description: "ms. Default: the pace of the style." },
  { name: "TimelineStep.stagger", type: "boolean", default: "false", description: "Stagger the step's children." },
  { name: "asChild", type: "boolean", default: "false", description: "On both parts." },
];

export const layout = "center";
