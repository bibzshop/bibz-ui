import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/registry/base/ui/sheet";
import { ChevronRight, Package, Settings, SlidersHorizontal, Users } from "@/registry/core/lib/icons";

const orders = [
  { id: "#4821", customer: "Northwind Traders", total: "$2,450.00", status: "Paid", items: 6 },
  { id: "#4820", customer: "Globex Logistics", total: "$1,180.50", status: "Pending", items: 3 },
  { id: "#4819", customer: "Umbra Studio", total: "$640.25", status: "Paid", items: 2 },
];

export default function SheetDemo() {
  // Shown open, inside a frame, except in a copy that is hidden or inert (the catalogue's miniatures).
  const [frame, setFrame] = React.useState<HTMLDivElement | null>(null);
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (frame?.offsetParent && !frame.closest("[inert]")) setOpen(true);
  }, [frame]);
  const [order, setOrder] = React.useState(orders[0]!);
  return (
    <div
      ref={setFrame}
      className="relative h-104 w-full max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-background p-4"
    >
      <Sheet open={open} onOpenChange={setOpen} container={frame}>
        <ul className="divide-y divide-line-subtle overflow-hidden rounded-(--card-radius) border bg-card shadow-(--card-shadow)">
          {orders.map((entry) => (
            <li key={entry.id}>
              <SheetTrigger
                onClick={() => setOrder(entry)}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm transition-colors duration-fast outline-none hover:bg-accent/50 focus-visible:bg-accent"
              >
                <span className="text-muted-foreground tabular-nums">{entry.id}</span>
                <span className="min-w-0 truncate font-medium">{entry.customer}</span>
                <span className="ml-auto tabular-nums">{entry.total}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </SheetTrigger>
            </li>
          ))}
        </ul>
        <SheetContent onOpenAutoFocus={(event) => document.activeElement === document.body && event.preventDefault()}>
          <SheetHeader>
            <SheetTitle>Order {order.id}</SheetTitle>
            <SheetDescription>{order.customer}</SheetDescription>
          </SheetHeader>
          <SheetBody>
            <dl className="grid grid-cols-2 gap-y-3 text-sm *:even:text-right">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <Badge variant={order.status === "Paid" ? "success" : "warning"}>{order.status}</Badge>
              </dd>
              <dt className="text-muted-foreground">Items</dt>
              <dd className="tabular-nums">{order.items}</dd>
              <dt className="text-muted-foreground">Shipping</dt>
              <dd>Express, 2 days</dd>
              <dt className="font-medium">Total</dt>
              <dd className="font-medium tabular-nums">{order.total}</dd>
            </dl>
          </SheetBody>
          <SheetFooter>
            <Button>Print the invoice</Button>
            <SheetClose asChild>
              <Button variant="outline">Close</Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

const filters = [
  { title: "Status", options: ["Paid", "Pending", "Refunded", "Cancelled"] },
  { title: "Shipping", options: ["Express", "Standard", "Pick-up"] },
  { title: "Channel", options: ["Online store", "Point of sale", "Marketplace", "Phone"] },
  { title: "Country", options: ["France", "Germany", "Italy", "Spain", "Netherlands", "Portugal"] },
];

function Filters() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          <SlidersHorizontal /> Filters
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filter orders</SheetTitle>
          <SheetDescription>1,284 orders this year.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <div className="grid gap-6 py-2">
            {filters.map((group, index) => (
              <fieldset key={group.title} className="grid gap-3">
                <legend className="mb-3 text-sm font-medium">{group.title}</legend>
                {group.options.map((option, at) => (
                  <Label key={option} className="font-normal">
                    <Checkbox defaultChecked={index === 0 && at < 2} /> {option}
                  </Label>
                ))}
              </fieldset>
            ))}
          </div>
        </SheetBody>
        <SheetFooter className="flex-row *:flex-1">
          <SheetClose asChild>
            <Button variant="outline">Clear</Button>
          </SheetClose>
          <SheetClose asChild>
            <Button>Show 412 orders</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

const places = [
  { label: "Orders", icon: Package },
  { label: "Customers", icon: Users },
  { label: "Settings", icon: Settings },
];

export const variants = {
  "Header and footer stay": Filters,
  "From the other sides": () => (
    <div className="flex flex-wrap justify-center gap-2">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Left</Button>
        </SheetTrigger>
        <SheetContent side="left" className="sm:max-w-72">
          <SheetHeader>
            <SheetTitle>Northwind</SheetTitle>
            <SheetDescription>ada@northwind.co</SheetDescription>
          </SheetHeader>
          <nav aria-label="Shop" className="grid gap-0.5 px-3">
            {places.map(({ label, icon: Icon }) => (
              <SheetClose key={label} asChild>
                <Button variant="ghost" className="justify-start px-2">
                  <Icon className="text-muted-foreground" /> {label}
                </Button>
              </SheetClose>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Top</Button>
        </SheetTrigger>
        <SheetContent side="top">
          <SheetHeader className="mx-auto w-full max-w-2xl pb-6">
            <SheetTitle>Maintenance on Sunday, 02:00 to 04:00</SheetTitle>
            <SheetDescription>Orders keep coming in; invoices are printed once it is over.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Bottom</Button>
        </SheetTrigger>
        <SheetContent side="bottom">
          <div className="mx-auto w-full max-w-md">
            <SheetHeader>
              <SheetTitle>Share order #4821</SheetTitle>
              <SheetDescription>Anyone with the link sees its status, not its price.</SheetDescription>
            </SheetHeader>
            <SheetFooter className="flex-row pt-1">
              <Input readOnly aria-label="Link" defaultValue="https://northwind.co/o/4821" className="flex-1" />
              <SheetClose asChild>
                <Button>Copy link</Button>
              </SheetClose>
            </SheetFooter>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  ),
};

export const props = [
  { name: "side", type: '"top" | "right" | "bottom" | "left"', default: '"right"', description: "On SheetContent." },
  {
    name: "container",
    type: "HTMLElement | null",
    default: "the window",
    description: "Keeps it inside this `relative` element; the page around stays usable.",
  },
  { name: "showCloseButton", type: "boolean", default: "true", description: "On SheetContent: the corner × button." },
  {
    name: "SheetBody",
    type: "part",
    description: "The middle that scrolls when the content is long; header and footer stay put.",
  },
];
