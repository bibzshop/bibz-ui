import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Timeline, TimelineStep } from "@/registry/motion/ui/timeline";

import { Replay } from "./shared/replay";

export default function TimelineDemo() {
  return (
    <Replay>
      <Timeline className="flex max-w-xl flex-col items-center gap-5 text-center">
        <TimelineStep effect="scale">
          <Badge variant="secondary">Motion family</Badge>
        </TimelineStep>
        <TimelineStep effect="blur" duration={1100}>
          <h2 className="text-5xl font-semibold tracking-tight text-foreground">Choreography, declared</h2>
        </TimelineStep>
        <TimelineStep at="<<+=260">
          <p className="text-lg text-muted-foreground">
            Each step enters in order on one Anime.js timeline, timed by the active style.
          </p>
        </TimelineStep>
        <TimelineStep stagger className="flex gap-3">
          <Button>Get started</Button>
          <Button variant="outline">Read the docs</Button>
        </TimelineStep>
        <TimelineStep
          effect="clip"
          at="-=300"
          className="h-32 w-full rounded-(--card-radius) bg-gradient-to-br from-primary/60 to-primary/5"
        />
      </Timeline>
    </Replay>
  );
}

export const props = [
  { name: "Timeline.trigger", type: '"mount" | "view"', default: '"mount"' },
  { name: "Timeline.once", type: "boolean", default: "true" },
  { name: "Timeline.delay", type: "number", default: "0" },
  { name: "Timeline.gap", type: "number", description: "ms between step starts. Default: the style's stagger × 3." },
  { name: "TimelineStep.effect", type: "RevealEffect", default: '"rise"' },
  {
    name: "TimelineStep.at",
    type: "string | number",
    description: 'Anime.js position: "<", "<<+=80", "-=200", or ms.',
  },
  { name: "TimelineStep.duration", type: "number", description: "ms. Default: the style's slower duration × 2." },
  { name: "TimelineStep.stagger", type: "boolean", default: "false", description: "Stagger the step's children." },
  { name: "asChild", type: "boolean", default: "false", description: "On both parts." },
];

export const layout = "padded";
