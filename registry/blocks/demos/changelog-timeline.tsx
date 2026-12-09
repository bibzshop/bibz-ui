import { ChangelogTimeline } from "@/registry/blocks/ui/changelog-timeline";

export const layout = "padded";

export default function ChangelogTimelineDemo() {
  return <ChangelogTimeline />;
}

export const variants = {
  "Breaking changes filter": () => <ChangelogTimeline defaultCategory="breaking" />,
  "Compact without scrubber": () => <ChangelogTimeline showScrubber={false} searchable={false} />,
};

export const props = [
  {
    name: "releases",
    type: "ChangelogRelease[]",
    description: "Versioned release entries with changes, highlights, and technical notes.",
  },
  { name: "title", type: "ReactNode", default: '"Changelog"', description: "Heading rendered above the timeline." },
  { name: "description", type: "ReactNode", description: "Optional subtitle describing the product stream." },
  {
    name: "defaultCategory",
    type: '"all" | "added" | "improved" | "fixed" | "breaking"',
    default: '"all"',
    description: "Initial active category filter pill.",
  },
  { name: "searchable", type: "boolean", default: "true", description: "Shows the inline search input." },
  {
    name: "showScrubber",
    type: "boolean",
    default: "true",
    description: "Displays the sticky version index rail on desktop containers.",
  },
];
