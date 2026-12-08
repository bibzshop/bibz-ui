import * as React from "react";
import { DropdownMenuItem } from "@/registry/base/ui/dropdown-menu";
import { Keyboard, LifeBuoy } from "@/registry/core/lib/icons";
import { UserMenu, type UserMenuTheme } from "@/registry/patterns/ui/user-menu";

export const layout = "center";

const USER = { name: "Camille Durand", email: "camille@halden.io" };

export default function UserMenuDemo() {
  const [theme, setTheme] = React.useState<UserMenuTheme>("system");
  return (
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
