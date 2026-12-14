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
  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-center gap-3 rounded-(--card-radius) border border-line bg-surface-raised px-3 py-2 shadow-(--card-shadow) surface-raised">
        <span className="px-1 text-sm font-semibold tracking-tight">Bibz</span>
        <NavigationMenu className="max-w-full justify-start">
          <NavigationMenuList className="flex-wrap justify-start">
            <NavigationMenuItem>
              <NavigationMenuTrigger>Getting started</NavigationMenuTrigger>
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
            <NavigationMenuItem>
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
            <NavigationMenuItem>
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
          Open a menu above: panels glide between triggers instead of reopening.
        </p>
      </div>
    </div>
  );
}

export const layout = "padded";

export const props = [
  { name: "viewport", type: "boolean", default: "true", description: "Render the panels in one shared viewport." },
];
