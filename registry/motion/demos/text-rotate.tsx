import { TextRotate } from "@/registry/motion/ui/text-rotate";

export default function TextRotateDemo() {
  return (
    <div className="flex max-w-xl flex-col items-center gap-4 text-center">
      <h2 className="text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
        Make it{" "}
        <TextRotate
          className="rounded-(--radius) bg-primary px-3 text-primary-foreground"
          words={["move", "flow", "land", "breathe"]}
        />{" "}
        today
      </h2>
      <p className="text-pretty text-muted-foreground">
        Components that animate with your design system, not against it.
      </p>
    </div>
  );
}

export const variants = {
  "By words": () => (
    <p className="text-2xl text-muted-foreground">
      Built for{" "}
      <TextRotate by="words" className="font-medium text-foreground" words={["small teams", "big launches", "you"]} />
    </p>
  ),
  Slow: () => (
    <TextRotate
      interval={3500}
      className="text-3xl font-semibold text-foreground"
      words={["Design", "Build", "Ship"]}
    />
  ),
};

export const props = [
  { name: "words", type: "string[]", description: "The words to cycle through." },
  { name: "interval", type: "number", default: "2200", description: "ms a word stays." },
  { name: "by", type: '"chars" | "words"', default: '"chars"' },
  { name: "stagger", type: "number", description: "ms between letters. Default from the style." },
  { name: "duration", type: "number", description: "ms of a swap. Default from the style." },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
