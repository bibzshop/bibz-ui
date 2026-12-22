import { AppShell } from "@/registry/blocks/ui/app-shell";

export const layout = "fullscreen";

export default function AppShellDemo() {
  return (
    <div className="h-svh">
      <AppShell contained />
    </div>
  );
}

export const variants = {
  "Your page inside": () => (
    <div className="h-[30rem]">
      <AppShell contained active="tasks" breadcrumb={["My tasks", "This week"]}>
        <div className="p-6 text-sm text-muted-foreground">Your page renders here, under the top bar.</div>
      </AppShell>
    </div>
  ),
  "Flyout sidebar": () => (
    <div className="h-[30rem]">
      <AppShell contained sidebarAppearance={{ design: "flyout", variant: "floating" }} />
    </div>
  ),
};

export const props = [
  { name: "children", type: "ReactNode", description: "The page; default a small home page." },
  {
    name: "nav / projects",
    type: "{ id, label, icon, badge? }[] / { id, name, tone? }[]",
    description: "The sidebar's links and project list.",
  },
  {
    name: "active / onNavigate",
    type: "string / (id) => void",
    description: "The current link; also profile and settings from the user menu.",
  },
  {
    name: "breadcrumb",
    type: "string[]",
    description: "The page's path after the workspace; default the active label.",
  },
  { name: "user", type: "{ name, email?, image? }", description: "For the user menu." },
  {
    name: "workspaces / workspace / onWorkspaceChange",
    type: "Workspace[] / string / (id) => void",
    description: "The switcher; plus `invitations` and `onCreateWorkspace`.",
  },
  { name: "notifications", type: "Notification[]", description: "The bell's rows (read state is kept inside)." },
  {
    name: "theme / onThemeChange",
    type: '"light" | "dark" | "system"',
    description: "The top-bar toggle and the user menu's theme; wire it to your ThemeProvider.",
  },
  { name: "onSignOut", type: "() => void" },
  {
    name: "contained",
    type: "boolean",
    default: "false",
    description: "Keep the sidebar inside the shell's box rather than the viewport.",
  },
  {
    name: "sidebarAppearance / onSidebarAppearanceChange",
    type: "Partial<SidebarAppearance> / (appearance) => void",
    default: '{ collapsible: "icon" }',
    description:
      "The sidebar's design, collapse, hover and mobile modes; the toggle and its separator hide when it cannot fold.",
  },
];
