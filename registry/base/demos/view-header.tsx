import { Button } from "@/registry/base/ui/button";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { ViewHeader } from "@/registry/base/ui/view-header";
import { Kanban, MoreHorizontal, Plus } from "@/registry/core/lib/icons";

export default function ViewHeaderDemo() {
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border">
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
      <div className="h-24 bg-background" />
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
