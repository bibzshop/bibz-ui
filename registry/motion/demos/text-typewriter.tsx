import { Button } from "@/registry/base/ui/button";
import { ArrowUp } from "@/registry/core/lib/icons";
import { TextTypewriter } from "@/registry/motion/ui/text-typewriter";

import { Replay } from "./shared/replay";

export default function TextTypewriterDemo() {
  return (
    <div className="w-full max-w-lg rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow)">
      <p className="min-h-16 text-xl sm:text-2xl">
        <TextTypewriter
          words={[
            "Summarize this week’s support tickets",
            "Find me a table for six on Friday",
            "Why did the build fail?",
          ]}
        />
      </p>
      <div className="mt-4 flex justify-end">
        <Button size="icon" aria-label="Send" className="rounded-full">
          <ArrowUp />
        </Button>
      </div>
    </div>
  );
}

export const variants = {
  "Once, no loop": () => (
    <Replay>
      <TextTypewriter
        as="p"
        className="font-mono text-lg text-muted-foreground"
        words="$ pnpm dlx shadcn add @bibz/text-typewriter"
        speed={35}
      />
    </Replay>
  ),
  "Without caret": () => (
    <TextTypewriter
      className="text-2xl text-foreground"
      caret={false}
      words={["Fast.", "Quiet.", "Yours."]}
      hold={900}
    />
  ),
};

export const props = [
  { name: "words", type: "string | string[]", description: "One line, or lines to cycle." },
  { name: "speed", type: "number", default: "45", description: "ms per typed character." },
  { name: "deleteSpeed", type: "number", default: "20", description: "ms per deleted character." },
  { name: "hold", type: "number", default: "1600", description: "ms a line stays." },
  { name: "loop", type: "boolean", default: "true", description: "Cycle forever (with several lines)." },
  { name: "caret", type: "boolean", default: "true" },
  { name: "delay", type: "number", default: "0" },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
