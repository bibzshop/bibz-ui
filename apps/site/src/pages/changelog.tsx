import { ChangelogTimeline } from "@/registry/blocks/ui/changelog-timeline";
import { RELEASES } from "../changelog";
import { Page, Panel } from "../page";

export function ChangelogPage() {
  return (
    <Page>
      <Panel className="sm:p-12">
        <ChangelogTimeline
          releases={RELEASES.map((r, i) => ({ ...r, latest: i === 0 }))}
          description="What changed in each version of @bibzshop/ui. Installed by copy? Re-add the items named on a change to take it."
        />
      </Panel>
    </Page>
  );
}
