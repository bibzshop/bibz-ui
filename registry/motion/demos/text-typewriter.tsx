import { TextTypewriter } from "@/registry/motion/ui/text-typewriter";

import { Replay } from "./shared/replay";

export default function TextTypewriterDemo() {
  return (
    <h2 className="text-4xl font-semibold tracking-tight text-foreground">
      Build{" "}
      <TextTypewriter className="text-primary" words={["dashboards", "landing pages", "design systems", "anything"]} />
    </h2>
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
  { name: "speed", type: "number", default: "55", description: "ms per typed character." },
  { name: "deleteSpeed", type: "number", default: "28", description: "ms per deleted character." },
  { name: "hold", type: "number", default: "1600", description: "ms a line stays." },
  { name: "loop", type: "boolean", default: "true", description: "Cycle forever (with several lines)." },
  { name: "caret", type: "boolean", default: "true" },
  { name: "delay", type: "number", default: "0" },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
