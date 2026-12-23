import { ScrollArea, ScrollBar } from "@/registry/base/ui/scroll-area";
import { Separator } from "@/registry/base/ui/separator";

const releases = [
  { tag: "v2.4.0", date: "Dec 9" },
  { tag: "v2.4.0-rc.2", date: "Dec 4" },
  { tag: "v2.4.0-rc.1", date: "Nov 28" },
  { tag: "v2.3.3", date: "Nov 21" },
  { tag: "v2.3.2", date: "Nov 14" },
  { tag: "v2.3.1", date: "Nov 6" },
  { tag: "v2.3.0", date: "Oct 30" },
  { tag: "v2.2.7", date: "Oct 18" },
  { tag: "v2.2.6", date: "Oct 3" },
  { tag: "v2.2.5", date: "Sep 22" },
  { tag: "v2.2.4", date: "Sep 9" },
  { tag: "v2.2.3", date: "Aug 29" },
];

export default function ScrollAreaDemo() {
  return (
    <ScrollArea
      type="always"
      className="h-72 w-64 rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow) surface-raised"
    >
      <div className="p-4">
        <h4 className="mb-3 type-display text-sm leading-none font-heading">Releases</h4>
        {releases.map((release, i) => (
          <div key={release.tag}>
            {i > 0 && <Separator className="my-2" />}
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-mono">{release.tag}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{release.date}</span>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

const frames = ["Cover", "Intro", "Problem", "Demo", "Pricing", "Roadmap", "Team", "Q&A", "Thanks"];

export const variants = {
  Horizontal: () => (
    <ScrollArea
      type="always"
      className="w-80 rounded-(--card-radius) border border-line bg-surface-raised surface-raised whitespace-nowrap"
    >
      <div className="flex gap-3 p-4 pb-5">
        {frames.map((frame, i) => (
          <figure key={frame} className="shrink-0">
            <div className="grid h-20 w-32 place-items-center rounded-(--button-radius) border border-line-subtle bg-surface-sunken type-display text-2xl font-heading text-muted-foreground tabular-nums">
              {i + 1}
            </div>
            <figcaption className="pt-2 text-xs text-muted-foreground">{frame}</figcaption>
          </figure>
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  ),
};

export const props = [
  {
    name: "type",
    type: '"auto" | "always" | "scroll" | "hover"',
    default: '"hover"',
    description: "When the scrollbar shows.",
  },
];
