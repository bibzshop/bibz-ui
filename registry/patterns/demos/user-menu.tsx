import * as React from "react";
import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { DropdownMenuItem } from "@/registry/base/ui/dropdown-menu";
import { Keyboard, LifeBuoy } from "@/registry/core/lib/icons";
import { UserMenu, type UserMenuTheme } from "@/registry/patterns/ui/user-menu";

export const layout = "center";

const USER = { name: "Camille Durand", email: "camille@halden.io", image: PEOPLE.camille };

export default function UserMenuDemo() {
  const [theme, setTheme] = React.useState<UserMenuTheme>("system");
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  // Open at first sight, but not in a hidden or inert copy of the demo.
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div
      ref={stage}
      className="flex h-[360px] w-full max-w-lg flex-col overflow-hidden rounded-(--card-radius) border border-line bg-card text-left"
    >
      <header className="flex h-14 items-center border-b border-line px-4">
        <span className="text-sm font-medium">Projects</span>
        <div className="ms-auto flex">
          <UserMenu
            user={USER}
            open={open}
            onOpenChange={setOpen}
            modal={false}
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
              Help center
            </DropdownMenuItem>
          </UserMenu>
        </div>
      </header>
    </div>
  );
}

export const variants = {
  "Row trigger (sidebar footer)": () => (
    <div className="w-64 rounded-(--card-radius) border border-line bg-sidebar p-2 text-left">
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
  { name: "modal", type: "boolean", default: "true", description: "`false` leaves the page usable behind the menu." },
  { name: "labels", type: "Partial<UserMenuLabels>" },
];
