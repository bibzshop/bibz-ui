import { Link } from "react-router";
import { Button } from "@/registry/base/ui/button";
import { Page, PageHeader } from "../page";
import { palette } from "../stores";

export function NotFound() {
  return (
    <Page width="text" className="min-h-[70svh] justify-center">
      <PageHeader title="Nothing here." lead="No page, and no component, by that name. The field is all there is.">
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/components">All components</Link>
          </Button>
          <Button variant="outline" onClick={() => palette.set(true)}>
            Search
          </Button>
        </div>
      </PageHeader>
    </Page>
  );
}
