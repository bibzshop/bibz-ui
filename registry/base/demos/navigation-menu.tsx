import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/registry/base/ui/navigation-menu";

const components = [
  { title: "Alert dialog", text: "A modal that interrupts the user with important content." },
  { title: "Hover card", text: "Preview content behind a link." },
  { title: "Progress", text: "Shows the completion of a task." },
  { title: "Tabs", text: "Layered sections of content, one at a time." },
];

export default function NavigationMenuDemo() {
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState("");
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen("components");
  }, []);
  return (
    <div ref={stage} className="flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-center gap-1 rounded-(--card-radius) border border-line bg-surface-raised px-2 py-2 shadow-(--card-shadow) surface-raised">
        <span className="px-2 text-sm font-semibold tracking-tight">Bibz</span>
        <NavigationMenu value={open} onValueChange={setOpen} className="max-w-full justify-start">
          <NavigationMenuList className="justify-start">
            <NavigationMenuItem>
              <NavigationMenuTrigger>Start</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-72 max-w-[calc(100vw-3rem)] gap-1 p-1 sm:w-80">
                  <li>
                    <NavigationMenuLink href="#intro">
                      <div className="font-medium">Introduction</div>
                      <p className="text-sm text-muted-foreground">Components built with Radix and Tailwind.</p>
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink href="#install">
                      <div className="font-medium">Installation</div>
                      <p className="text-sm text-muted-foreground">Add the registry and install a component.</p>
                    </NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="components">
              <NavigationMenuTrigger>Components</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-72 max-w-[calc(100vw-3rem)] grid-cols-1 gap-1 p-1 sm:w-[28rem] sm:grid-cols-2">
                  {components.map((c) => (
                    <li key={c.title}>
                      <NavigationMenuLink href="#components">
                        <div className="font-medium">{c.title}</div>
                        <p className="line-clamp-2 text-sm text-muted-foreground">{c.text}</p>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem className="max-sm:hidden">
              <NavigationMenuLink href="#docs" className={navigationMenuTriggerStyle()}>
                Docs
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
        <Button size="sm" className="ml-auto">
          Sign in
        </Button>
      </div>
      <div className="flex h-72 flex-col justify-end rounded-(--card-radius) border border-dashed border-line p-6 text-sm text-muted-foreground">
        <h2 className="text-xl font-semibold tracking-tight text-foreground text-balance">Build the interface once.</h2>
        <p className="mt-2 max-w-sm text-pretty">
          Slide to another menu above: panels glide between triggers instead of reopening.
        </p>
      </div>
    </div>
  );
}

export const props = [
  { name: "viewport", type: "boolean", default: "true", description: "Render the panels in one shared viewport." },
];
