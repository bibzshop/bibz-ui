import * as React from "react";
import { WorkspaceSwitcher } from "@/registry/patterns/ui/workspace-switcher";

export const layout = "center";

const WORKSPACES = [
  { id: "halden", name: "Halden", kind: "team" as const, plan: "Team, 8 members" },
  { id: "halden-labs", name: "Halden Labs", kind: "team" as const, plan: "Business, 23 members" },
  { id: "personal", name: "Camille Durand", kind: "personal" as const },
];

export default function WorkspaceSwitcherDemo() {
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  // Open at first sight, but not in a hidden or inert copy of the demo.
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen(true);
  }, []);
  const [workspaces, setWorkspaces] = React.useState(WORKSPACES);
  const [active, setActive] = React.useState("halden");
  const [invitations, setInvitations] = React.useState([
    { id: "inv-1", name: "Northfield Studio", from: "Yann Lefèvre", role: "editor" },
  ]);
  return (
    <div ref={stage} className="h-[400px] w-76 rounded-(--card-radius) border border-line bg-sidebar p-2 text-left">
      <WorkspaceSwitcher
        open={open}
        onOpenChange={setOpen}
        modal={false}
        workspaces={workspaces}
        value={active}
        onValueChange={setActive}
        invitations={invitations}
        onAnswerInvitation={(id, accept) => {
          const inv = invitations.find((i) => i.id === id);
          setInvitations((all) => all.filter((i) => i.id !== id));
          if (accept && inv) {
            setWorkspaces((all) => [...all, { id, name: inv.name, kind: "team", plan: "Team, 5 members" }]);
            setActive(id);
          }
        }}
        onCreate={async (name) => {
          await new Promise((r) => setTimeout(r, 500));
          if (workspaces.some((w) => w.name.toLowerCase() === name.toLowerCase())) return "That name is taken.";
          const id = name.toLowerCase().replace(/\W+/g, "-");
          setWorkspaces((all) => [...all, { id, name, kind: "team", plan: "Free, 1 member" }]);
          setActive(id);
        }}
      />
    </div>
  );
}

export const variants = {
  "Compact (top bar)": () => <WorkspaceSwitcher workspaces={WORKSPACES} trigger="compact" />,
};

export const props = [
  {
    name: "workspaces",
    type: "{ id, name, kind?, plan?, logo? }[]",
    description: "Initials on the accent stand in for a logo.",
  },
  {
    name: "value / defaultValue / onValueChange",
    type: "string",
    description: "The active workspace; ⌘1…⌘9 switch too.",
  },
  {
    name: "invitations / onAnswerInvitation",
    type: "{ id, name, from?, role? }[] / (id, accept) => unknown",
    description: "Pending invitations with Join and Decline, counted on the trigger.",
  },
  {
    name: "onCreate",
    type: "(name) => unknown",
    description: "The create dialog; return an error message to keep it open. Hidden when absent.",
  },
  { name: "trigger", type: '"row" | "compact" | ReactElement', default: '"row"' },
  { name: "modal", type: "boolean", default: "true", description: "`false` leaves the page usable behind the menu." },
  { name: "labels", type: "Partial<WorkspaceSwitcherLabels>" },
];
