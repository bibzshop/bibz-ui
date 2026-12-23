import { Button } from "@/registry/base/ui/button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ViewHeader } from "@/registry/base/ui/view-header";
import { Kanban, MoreHorizontal, Plus } from "@/registry/core/lib/icons";

const MISSIONS = [
  ["MYN-142", "Migrate billing webhooks to the new queue", "In review"],
  ["MYN-139", "Empty states for the Inbox", "In progress"],
  ["MYN-131", "Audit focus rings in dark mode", "To do"],
] as const;

export default function ViewHeaderDemo() {
  return (
    <Tabs
      defaultValue="list"
      className="w-full max-w-3xl gap-0 overflow-hidden rounded-(--card-radius) border border-line bg-background"
    >
      <ViewHeader
        icon={<Kanban />}
        title="Missions"
        subtitle="12 open"
        tabs={
          <TabsList variant="line">
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="board">Board</TabsTrigger>
          </TabsList>
        }
        actions={
          <>
            <Button size="sm" className="max-sm:px-2" aria-label="New">
              <Plus /> <span className="max-sm:hidden">New</span>
            </Button>
            <IconButton label="More" size="sm">
              <MoreHorizontal />
            </IconButton>
          </>
        }
      />
      <TabsContent value="list">
        <ul className="divide-y divide-line text-sm">
          {MISSIONS.map(([id, title, status]) => (
            <li key={id} className="flex items-center gap-3 px-4 py-3">
              <span className="font-mono text-xs text-muted-foreground tabular-nums">{id}</span>
              <span className="min-w-0 flex-1 truncate">{title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{status}</span>
            </li>
          ))}
        </ul>
      </TabsContent>
      <TabsContent value="board" className="grid grid-cols-3 divide-x divide-line text-sm">
        {MISSIONS.map(([id, title, status]) => (
          <div key={id} className="space-y-1 p-3">
            <p className="text-xs text-muted-foreground">{status}</p>
            <p className="line-clamp-2">{title}</p>
          </div>
        ))}
      </TabsContent>
    </Tabs>
  );
}

export const props = [
  { name: "title", type: "ReactNode" },
  { name: "subtitle", type: "ReactNode" },
  { name: "icon", type: "ReactNode", description: "16 px, accent colour." },
  { name: "tabs", type: "ReactNode", description: "Usually a TabsList." },
  { name: "actions", type: "ReactNode", description: "Right-aligned." },
];
