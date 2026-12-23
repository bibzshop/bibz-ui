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
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartLine,
  FileText,
  LifeBuoy,
  Receipt,
  Users,
} from "@/registry/core/lib/icons";

const product = [
  { title: "Bookings", text: "Rooms, tables and people in one calendar.", icon: CalendarDays },
  { title: "Invoices", text: "Sent the day the work is done.", icon: Receipt },
  { title: "Team", text: "Shifts, leave and who is on call.", icon: Users },
  { title: "Reports", text: "Last month, before your coffee is ready.", icon: ChartLine },
];
const learn = [
  { title: "Guides", text: "Ten minutes each.", icon: BookOpen },
  { title: "Changelog", text: "What moved this week.", icon: FileText },
  { title: "Help", text: "A person answers, 9 to 18.", icon: LifeBuoy },
];

function Row({ title, text, icon: Icon }: (typeof product)[number]) {
  return (
    <li>
      <NavigationMenuLink href={`#${title.toLowerCase()}`} className="grid grid-cols-[auto_1fr] items-start gap-x-3">
        <Icon className="mt-0.5" />
        <span className="grid gap-0.5">
          <span className="font-medium">{title}</span>
          <span className="text-[0.8125rem] leading-snug text-pretty text-muted-foreground">{text}</span>
        </span>
      </NavigationMenuLink>
    </li>
  );
}

export default function NavigationMenuDemo() {
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState("");
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen("product");
  }, []);
  return (
    <div ref={stage} className="flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-center gap-1 rounded-(--card-radius) border border-line bg-surface-raised p-2 shadow-(--card-shadow) surface-raised">
        <span className="type-display px-2 font-heading">Atlas</span>
        <NavigationMenu
          value={open}
          onValueChange={setOpen}
          className="max-w-full justify-start [--navigation-menu-gap:0.875rem]"
        >
          <NavigationMenuList className="justify-start">
            <NavigationMenuItem value="product">
              <NavigationMenuTrigger>Product</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-72 max-w-[calc(100vw-9.5rem)] grid-cols-1 gap-0.5 sm:w-[31rem] sm:grid-cols-2">
                  {product.map((item) => (
                    <Row key={item.title} {...item} />
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="learn">
              <NavigationMenuTrigger>Learn</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-64 max-w-[calc(100vw-9.5rem)] gap-0.5">
                  {learn.map((item) => (
                    <Row key={item.title} {...item} />
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem className="max-sm:hidden">
              <NavigationMenuLink active href="#pricing" className={navigationMenuTriggerStyle()}>
                Pricing
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
        <Button variant="ghost" size="sm" className="ml-auto max-sm:hidden">
          Sign in
        </Button>
        <Button size="sm" className="max-sm:hidden">
          Try it
        </Button>
      </div>
      <div className="flex h-72 flex-col justify-end gap-2 px-4 pb-2">
        <h2 className="type-display text-2xl font-heading text-balance">One price, every seat included.</h2>
        <p className="max-w-sm text-sm text-pretty text-muted-foreground">
          29 € a month for the whole team. Cancel from the same page you signed up on.
        </p>
        <a href="#compare" className="flex w-fit items-center gap-1.5 text-sm font-medium text-primary">
          Compare with your current tool <ArrowRight className="size-4" />
        </a>
      </div>
    </div>
  );
}

export const props = [
  { name: "viewport", type: "boolean", default: "true", description: "Render the panels in one shared viewport." },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description: "On NavigationMenuLink: the page one is on. In the bar, the mark rests on it.",
  },
  {
    name: "--navigation-menu-gap",
    type: "CSS length",
    default: "0.375rem",
    description: "On NavigationMenu: the space under the list, for a bar with its own padding.",
  },
];
