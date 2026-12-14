import * as React from "react";
import { DropdownMenuItem } from "@/registry/base/ui/dropdown-menu";
import { Keyboard, LifeBuoy } from "@/registry/core/lib/icons";
import { UserMenu, type UserMenuTheme } from "@/registry/patterns/ui/user-menu";

export const layout = "center";

const USER = { name: "Camille Durand", email: "camille@halden.io" };

export default function UserMenuDemo() {
  const [theme, setTheme] = React.useState<UserMenuTheme>("system");
  return (
    <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised surface-raised">
      <header className="flex h-14 items-center gap-3 border-b border-line px-4">
        <span className="text-sm font-semibold tracking-tight">Halden</span>
        <nav aria-label="Primary" className="hidden gap-1 text-sm text-muted-foreground sm:flex">
          <span className="rounded-md px-2.5 py-1 text-foreground">Projects</span>
          <span className="rounded-md px-2.5 py-1">Billing</span>
          <span className="rounded-md px-2.5 py-1">Members</span>
        </nav>
        <div className="ms-auto">
          <UserMenu
            user={USER}
            theme={theme}
            onThemeChange={setTheme}
            onProfile={() => {}}
            onSettings={() => {}}
            onSignOut={() => {}}
          >
            <DropdownMenuItem>
              <Keyboard aria-hidden />
              Keyboard shortcuts
            </DropdownMenuItem>
            <DropdownMenuItem>
              <LifeBuoy aria-hidden />
              Help centre
            </DropdownMenuItem>
          </UserMenu>
        </div>
      </header>
      <div className="grid h-48 place-items-center px-6 text-center text-sm text-muted-foreground text-pretty">
        Open the avatar to see the account menu: profile, settings, theme and sign out.
      </div>
    </div>
  );
}

export const variants = {
  "Row trigger (sidebar footer)": () => (
    <div className="w-64 rounded-(--card-radius) border border-line bg-sidebar p-2">
      <UserMenu user={USER} trigger="row" align="start" onSettings={() => {}} onSignOut={() => {}} />
    </div>
  ),
};

export const props = [
  { name: "user", type: "{ name, email?, image? }", description: "Initials stand in without an image." },
  {
    name: "trigger",
    type: '"avatar" | "row" | ReactElement',
    default: '"avatar"',
    description: "An avatar button, a row with name and email, or your own trigger.",
  },
  {
    name: "theme / onThemeChange",
    type: '"light" | "dark" | "system"',
    description: "The theme submenu; hidden without the callback.",
  },
  {
    name: "onProfile / onSettings / onSignOut",
    type: "() => void",
    description: "Each item shows only when its callback is given.",
  },
  { name: "children", type: "ReactNode", description: "Your own `DropdownMenuItem`s, after Settings." },
  { name: "side / align", type: "Radix side / align", description: "Where the menu opens; a row opens upward." },
  { name: "labels", type: "Partial<UserMenuLabels>" },
];
