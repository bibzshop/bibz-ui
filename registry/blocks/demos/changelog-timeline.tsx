import { Card } from "@/registry/base/ui/card";
import { ChangelogTimeline, DEFAULT_RELEASES } from "@/registry/blocks/ui/changelog-timeline";

export const layout = "padded";

/** What the release is about, shown: a decision and the work it settles. */
function DecisionShot() {
  return (
    <div className="surface-sunken grid gap-4 overflow-hidden rounded-(--card-radius) bg-surface-sunken p-5 @2xl/changelog:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @2xl/changelog:items-center @2xl/changelog:p-8">
      <Card variant="elevated" padding="sm" className="gap-2 px-(--card-px)">
        <p className="text-xs text-muted-foreground">Decision, December 4</p>
        <p className="type-display text-lg leading-snug font-heading text-balance">
          The yearly toggle is on by default on the pricing page.
        </p>
        <p className="text-sm text-muted-foreground">Taken by Inès Moreau, with Hugo and Nadia.</p>
      </Card>
      <ul className="divide-y divide-line text-sm">
        {[
          ["Pricing page copy", "Page"],
          ["Bill yearly plans up front", "Ticket"],
          ["Refund answer, 14 days", "Ticket"],
        ].map(([name, kind]) => (
          <li key={name} className="flex justify-between gap-4 py-2.5">
            <span className="min-w-0 truncate">{name}</span>
            <span className="shrink-0 text-muted-foreground">{kind}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const RELEASES = DEFAULT_RELEASES.map((release) =>
  release.latest ? { ...release, media: <DecisionShot /> } : release,
);

export default function ChangelogTimelineDemo() {
  return <ChangelogTimeline releases={RELEASES} />;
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
