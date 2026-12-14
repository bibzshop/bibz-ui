import { Button } from "@/registry/base/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/registry/base/ui/empty";
import { FolderOpen, Inbox, Plus, Search, Upload } from "@/registry/core/lib/icons";

export const layout = "center";

export default function EmptyDemo() {
  return (
    <Empty className="mx-auto max-w-xl border" data-enter>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpen />
        </EmptyMedia>
        <EmptyTitle>No projects yet</EmptyTitle>
        <EmptyDescription>
          Projects group your files, tasks and teammates in one place. Create the first one, or import a folder you
          already have.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <div className="flex flex-wrap justify-center gap-2">
          <Button>
            <Plus /> New project
          </Button>
          <Button variant="outline">
            <Upload /> Import folder
          </Button>
        </div>
      </EmptyContent>
    </Empty>
  );
}

export const variants = {
  "No search results": () => (
    <Empty variant="card" size="sm" className="mx-auto max-w-md">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Search />
        </EmptyMedia>
        <EmptyTitle>No results for “quarterly invoice”</EmptyTitle>
        <EmptyDescription>Check the spelling, or try a broader term like “invoice”.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm">
          Clear search
        </Button>
      </EmptyContent>
    </Empty>
  ),
  "Inbox zero": () => (
    <Empty variant="dashed" className="mx-auto max-w-md">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Inbox />
        </EmptyMedia>
        <EmptyTitle>You're all caught up</EmptyTitle>
        <EmptyDescription>New mentions and replies will show up here as they arrive.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "card" | "dashed"',
    default: '"default"',
    description: "Surface of the Empty.",
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and gaps." },
  { name: "variant", type: '"default" | "icon"', default: '"default"', description: "On EmptyMedia." },
];
