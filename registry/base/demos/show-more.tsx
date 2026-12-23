import { Badge } from "@/registry/base/ui/badge";
import { ShowMore } from "@/registry/base/ui/show-more";

export default function ShowMoreDemo() {
  return (
    <article className="flex w-full max-w-md flex-col gap-2 text-left">
      <h3 className="type-display font-heading">A quiet cabin by the lake</h3>
      <ShowMore lines={3} contentClassName="text-sm leading-relaxed text-pretty text-muted-foreground">
        We arrived after dark and the fire was already lit. The kitchen has everything you need for a long weekend, the
        beds are firm, and the only sound in the morning is the water against the jetty. There is a small rowing boat
        you can take out, and a path that goes all the way around the lake in about two hours. The nearest shop is ten
        minutes by car, so bring milk and coffee for the first day. We would come back in autumn without thinking twice.
      </ShowMore>
    </article>
  );
}

const TOPICS = [
  "Design systems",
  "Accessibility",
  "Typography",
  "Motion",
  "Color",
  "Icons",
  "Forms",
  "Data tables",
  "Charts",
  "Dark mode",
  "Performance",
  "Testing",
  "Writing",
  "Research",
  "Prototyping",
  "Grids",
];

export const variants = {
  "Any content, by height": () => (
    <ShowMore
      maxHeight={64}
      className="w-full max-w-sm"
      labels={{ more: `All ${TOPICS.length} topics`, less: "Fewer topics" }}
    >
      <div className="flex flex-wrap gap-2">
        {TOPICS.map((topic) => (
          <Badge key={topic} variant="secondary">
            {topic}
          </Badge>
        ))}
      </div>
    </ShowMore>
  ),
  "Short enough: no button": () => (
    <ShowMore className="w-full max-w-sm text-sm text-left">Everything fits, so there is nothing to open.</ShowMore>
  ),
};

export const props = [
  { name: "lines", type: "number", default: "3", description: "How many lines stay visible." },
  {
    name: "maxHeight",
    type: "number",
    description: "A height in pixels instead, for content that is not text.",
  },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "— / false" },
  { name: "labels", type: "{ more, less }", description: "The words of the button." },
  { name: "fade", type: "boolean", default: "true", description: "The end of the cut content dissolves." },
  {
    name: "contentClassName",
    type: "string",
    description: "Classes of the cut box: set the text size and line height here, `lines` follows them.",
  },
];
