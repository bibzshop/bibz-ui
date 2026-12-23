import * as React from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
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
import { ChevronRight } from "@/registry/core/lib/icons";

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

const sides = ["left", "top", "bottom", "right"] as const;

export const variants = {
  Sides: () => (
    <div className="flex flex-wrap justify-center gap-2">
      {sides.map((side) => (
        <Sheet key={side}>
          <SheetTrigger asChild>
            <Button variant="outline" className="capitalize">
              {side}
            </Button>
          </SheetTrigger>
          <SheetContent side={side}>
            <SheetHeader>
              <SheetTitle>From the {side}</SheetTitle>
              <SheetDescription>Escape, the × or a click on the page closes it.</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      ))}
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
