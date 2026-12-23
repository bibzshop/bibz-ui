import { Button } from "@/registry/base/ui/button";
import { ArrowUp } from "@/registry/core/lib/icons";
import { TextTypewriter } from "@/registry/motion/ui/text-typewriter";

import { Replay } from "./shared/replay";

export default function TextTypewriterDemo() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-8 rounded-(--card-radius) bg-surface-raised p-5 shadow-(--card-shadow) ring-1 ring-line sm:p-6">
      <p className="min-h-[2lh] text-2xl text-balance sm:text-3xl">
        <TextTypewriter
          words={[
            "Summarise this week’s support tickets",
            "Find me a table for six on Friday",
            "Why did the build fail?",
          ]}
        />
      </p>
      <Button size="icon" aria-label="Send" className="self-end">
        <ArrowUp />
      </Button>
    </div>
  );
}

export const variants = {
  "Once, in a terminal": () => (
    <Replay>
      <TextTypewriter
        as="p"
        className="font-mono text-lg text-muted-foreground"
        words="$ pnpm dlx shadcn add @bibz/text-typewriter"
        speed={35}
      />
    </Replay>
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
