import * as React from "react";

import {
  BranchedMenu,
  BranchedMenuBranch,
  BranchedMenuGroup,
  BranchedMenuItem,
  BranchedMenuTrigger,
} from "@/registry/base/ui/branched-menu";
import {
  CodeIcon,
  DatabaseIcon,
  FileTextIcon,
  GitBranchIcon,
  LayersIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  ShieldIcon,
  TerminalIcon,
  UsersIcon,
} from "@/registry/core/lib/icons";

export default function BranchedMenuDemo() {
  const [active, setActive] = React.useState("deployments");

  return (
    <div className="w-full max-w-xs rounded-(--card-radius) border border-line bg-surface-raised p-2 shadow-(--card-shadow) surface-card">
      <BranchedMenu aria-label="Workspace navigation">
        <BranchedMenuGroup defaultOpen>
          <BranchedMenuTrigger icon={<LayersIcon />}>Platform</BranchedMenuTrigger>
          <BranchedMenuBranch>
            <BranchedMenuItem
              active={active === "overview"}
              icon={<LayoutDashboardIcon />}
              onClick={() => setActive("overview")}
            >
              Overview
            </BranchedMenuItem>
            <BranchedMenuItem
              active={active === "deployments"}
              icon={<GitBranchIcon />}
              badge="3"
              onClick={() => setActive("deployments")}
            >
              Deployments
            </BranchedMenuItem>
            <BranchedMenuItem
              active={active === "databases"}
              icon={<DatabaseIcon />}
              onClick={() => setActive("databases")}
            >
              Databases
            </BranchedMenuItem>
            <BranchedMenuItem active={active === "logs"} icon={<TerminalIcon />} onClick={() => setActive("logs")}>
              Runtime logs
            </BranchedMenuItem>
          </BranchedMenuBranch>
        </BranchedMenuGroup>

        <BranchedMenuGroup defaultOpen>
          <BranchedMenuTrigger icon={<SettingsIcon />}>Settings</BranchedMenuTrigger>
          <BranchedMenuBranch>
            <BranchedMenuItem
              active={active === "members"}
              icon={<UsersIcon />}
              badge="12"
              onClick={() => setActive("members")}
            >
              Team members
            </BranchedMenuItem>
            <BranchedMenuItem
              active={active === "security"}
              icon={<ShieldIcon />}
              onClick={() => setActive("security")}
            >
              Access & keys
            </BranchedMenuItem>
          </BranchedMenuBranch>
        </BranchedMenuGroup>
      </BranchedMenu>
    </div>
  );
}

export const variants = {
  "Compact docs tree": () => {
    const [section, setSection] = React.useState("tokens");
    return (
      <div className="w-full max-w-xs rounded-(--card-radius) border border-line bg-surface-raised p-2">
        <BranchedMenu aria-label="Documentation">
          <BranchedMenuGroup defaultOpen>
            <BranchedMenuTrigger icon={<FileTextIcon />}>Foundations</BranchedMenuTrigger>
            <BranchedMenuBranch>
              <BranchedMenuItem active={section === "tokens"} onClick={() => setSection("tokens")}>
                Design tokens
              </BranchedMenuItem>
              <BranchedMenuItem active={section === "motion"} onClick={() => setSection("motion")}>
                Motion preset
              </BranchedMenuItem>
              <BranchedMenuItem active={section === "icons"} onClick={() => setSection("icons")}>
                Swappable icons
              </BranchedMenuItem>
            </BranchedMenuBranch>
          </BranchedMenuGroup>
          <BranchedMenuGroup defaultOpen={false}>
            <BranchedMenuTrigger icon={<CodeIcon />} badge="API">
              Primitives
            </BranchedMenuTrigger>
            <BranchedMenuBranch>
              <BranchedMenuItem active={section === "button"} onClick={() => setSection("button")}>
                Button
              </BranchedMenuItem>
              <BranchedMenuItem active={section === "dialog"} onClick={() => setSection("dialog")}>
                Dialog
              </BranchedMenuItem>
            </BranchedMenuBranch>
          </BranchedMenuGroup>
        </BranchedMenu>
      </div>
    );
  },
};

export const props = [
  {
    name: "open / defaultOpen / onOpenChange",
    type: "boolean / boolean / (open: boolean) => void",
    default: "— / true",
    description: "On BranchedMenuGroup: controls collapsed state.",
  },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description: "On BranchedMenuItem: anchors the highlighted trunk elbow and sets aria-current.",
  },
  { name: "icon", type: "ReactNode", description: "Leading icon on BranchedMenuTrigger or BranchedMenuItem." },
  {
    name: "badge",
    type: "ReactNode",
    description: "Trailing pill count or tag on BranchedMenuTrigger or BranchedMenuItem.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Render Trigger or Item as a custom child element (e.g. a link).",
  },
];
