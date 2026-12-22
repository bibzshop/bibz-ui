import { Button } from "@/registry/base/ui/button";
import { SiteLink } from "../link";
import { Meta } from "../meta";
import { Page, PageHeader } from "../page";
import { palette } from "../stores";

export function NotFound() {
  return (
    <Page width="text" className="min-h-[70svh] justify-center">
      <Meta title="Not found" description="No page by that name on Bibz UI." />
      <PageHeader title="Nothing here" lead="No page, and no component, goes by that name." />
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <SiteLink to="/components">All components</SiteLink>
        </Button>
        <Button variant="outline" onClick={() => palette.set(true)}>
          Search
        </Button>
      </div>
    </Page>
  );
}
