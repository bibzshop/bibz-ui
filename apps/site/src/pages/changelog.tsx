import { ChangelogTimeline } from "@/registry/blocks/ui/changelog-timeline";
import { RELEASES } from "../changelog";
import { Meta } from "../meta";
import { Page } from "../page";

const releases = RELEASES.map((r, i) => ({ ...r, latest: i === 0 }));

export function ChangelogPage() {
  return (
    <Page className="max-w-[64rem]">
      <Meta title="Changelog" description="What changed in each version of @bibzshop/ui." />
      {/* The block titles itself under a page: here it is the page. */}
      <h1 className="sr-only">Changelog</h1>
      <ChangelogTimeline
        releases={releases}
        description="What changed in each version of @bibzshop/ui. A change names the items it touches: add them again to take it."
      />
    </Page>
  );
}
