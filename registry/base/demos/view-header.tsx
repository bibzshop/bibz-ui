import { Button } from "@/registry/base/ui/button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ViewHeader } from "@/registry/base/ui/view-header";
import { Kanban, MoreHorizontal, Plus } from "@/registry/core/lib/icons";

export default function ViewHeaderDemo() {
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border border-line bg-background">
      <ViewHeader
        icon={<Kanban />}
        title="Missions"
        subtitle="12 open · 3 in review"
        tabs={
          <Tabs defaultValue="board">
            <TabsList variant="line">
              <TabsTrigger value="board">Board</TabsTrigger>
              <TabsTrigger value="list">List</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        actions={
          <>
            <Button size="sm">
              <Plus /> New
            </Button>
            <IconButton label="More" size="sm">
              <MoreHorizontal />
            </IconButton>
          </>
        }
      />
      <ul className="divide-y divide-line bg-background text-sm">
        {[
          ["MYN-142", "Migrate billing webhooks to the new queue", "In review"],
          ["MYN-139", "Empty states for the Inbox", "In progress"],
          ["MYN-131", "Audit focus rings in dark mode", "To do"],
        ].map(([id, title, status]) => (
          <li key={id} className="flex items-center gap-3 px-4 py-3">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">{id}</span>
            <span className="min-w-0 flex-1 truncate">{title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const layout = "padded";

export const props = [
  { name: "title", type: "ReactNode" },
  { name: "subtitle", type: "ReactNode" },
  { name: "icon", type: "ReactNode", description: "16 px, accent colour." },
  { name: "tabs", type: "ReactNode", description: "Usually a TabsList." },
  { name: "actions", type: "ReactNode", description: "Right-aligned." },
];
