import { ChangelogTimeline } from "@/registry/blocks/ui/changelog-timeline";

export const layout = "padded";

export default function ChangelogTimelineDemo() {
  return <ChangelogTimeline />;
}

export const variants = {
  "One kind of change": () => <ChangelogTimeline defaultCategory="breaking" />,
  Loading: () => <ChangelogTimeline loading />,
  "Nothing yet": () => <ChangelogTimeline releases={[]} searchable={false} />,
};

export const props = [
  {
    name: "releases",
    type: "ChangelogRelease[]",
    description:
      "Newest first: version, date (ISO), title, summary, changes; `media` for a picture, `technicalNotes` for the upgrade.",
  },
  { name: "title", type: "ReactNode", default: '"What’s new"' },
  { name: "description", type: "ReactNode", description: "One sentence under the title." },
  {
    name: "defaultCategory",
    type: '"all" | "added" | "improved" | "fixed" | "breaking"',
    default: '"all"',
    description: "Filter chosen at the start.",
  },
  { name: "searchable", type: "boolean", default: "true", description: "Shows the search field." },
  { name: "loading", type: "boolean", default: "false", description: "Skeletons in place of the releases." },
  { name: "locale", type: "string", default: '"en-US"', description: "Language of the dates." },
];
