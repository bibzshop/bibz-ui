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
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Getting started</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-80 gap-1 p-1">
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
        <NavigationMenuItem>
          <NavigationMenuTrigger>Components</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-[28rem] grid-cols-2 gap-1 p-1">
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
        <NavigationMenuItem>
          <NavigationMenuLink href="#docs" className={navigationMenuTriggerStyle()}>
            Docs
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

export const layout = "padded";

export const props = [
  { name: "viewport", type: "boolean", default: "true", description: "Render the panels in one shared viewport." },
];
