import { Button } from "@/registry/base/ui/button";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "@/registry/base/ui/description-list";
import {
  StatCard,
  StatCardHelper,
  StatCardLabel,
  StatCardSparkline,
  StatCardValue,
} from "@/registry/base/ui/stat-card";
import { PageShell } from "@/registry/blocks/ui/page-shell";

export const layout = "fullscreen";

function Summary() {
  return (
    <div className="space-y-6">
      <StatCard>
        <StatCardLabel>Went live this week</StatCardLabel>
        <StatCardValue>18</StatCardValue>
        <StatCardHelper>Three more than last week</StatCardHelper>
        <StatCardSparkline values={[2, 1, 3, 2, 4, 3, 3]} />
      </StatCard>
      <DescriptionList>
        {[
          ["Rolled back", "1"],
          ["Usual wait", "6 min"],
          ["Longest today", "11 min"],
        ].map(([term, value]) => (
          <DescriptionItem key={term}>
            <DescriptionTerm>{term}</DescriptionTerm>
            <DescriptionDetails className="tabular-nums">{value}</DescriptionDetails>
          </DescriptionItem>
        ))}
      </DescriptionList>
    </div>
  );
}

export default function PageShellDemo() {
  return (
    <div className="min-h-svh">
      <PageShell aside={<Summary />} onItemSelect={() => {}} />
    </div>
  );
}

export const variants = {
  "Without a rail": () => <PageShell onItemSelect={() => {}} />,
  Announcement: () => (
    <PageShell
      bannerEffect="grainient"
      banner={
        <>
          <span className="font-medium">Slow releases now stop on their own.</span>
          <Button type="button" variant="outline" size="sm">
            Set the limit
          </Button>
        </>
      }
    />
  ),
  Empty: () => (
    <PageShell
      breadcrumb={[]}
      title="Webhooks"
      tabs={[]}
      hideToolbar
      actions={null}
      empty
      emptyTitle="No webhook yet"
      emptyDescription="Get a call each time something ships or fails."
      emptyAction={<Button size="sm">Add a webhook</Button>}
    />
  ),
  Loading: () => <PageShell loading />,
};

export const props = [
  {
    name: "breadcrumb",
    type: "(string | { label, href })[]",
    description: "The path to the page; the last one is the page itself.",
  },
  { name: "title / description / eyebrow / meta", type: "ReactNode", description: "Only the title has a default." },
  { name: "actions", type: "ReactNode", description: "Beside the title: one main action." },
  {
    name: "tabs / activeTab / onTabChange",
    type: "{ id, label, count? }[] / string / (id) => void",
    description: "Tabs under the title; `[]` for none.",
  },
  {
    name: "banner / bannerEffect",
    type: "ReactNode / EffectSurfaceKind",
    description: "An announcement on an effect.",
  },
  { name: "toolbar / hideToolbar", type: "ReactNode / boolean", description: "Replaces or removes the filters." },
  {
    name: "aside / asidePosition",
    type: 'ReactNode / "left" | "right"',
    default: '— / "right"',
    description: "A rail beside the content, under it on a phone.",
  },
  {
    name: "items / onItemSelect",
    type: "PageShellItem[] / (item) => void",
    description: "The list shown without `children`.",
  },
  {
    name: "empty / emptyTitle / emptyDescription / emptyAction",
    type: "boolean / ReactNode",
    description: "The empty state.",
  },
  { name: "loading", type: "boolean", default: "false", description: "Skeleton rows." },
];
