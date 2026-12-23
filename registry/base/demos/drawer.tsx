import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/registry/base/ui/drawer";
import { Label } from "@/registry/base/ui/label";
import { Switch } from "@/registry/base/ui/switch";
import { Minus, Plus } from "@/registry/core/lib/icons";

export default function DrawerDemo() {
  // Shown open, inside a frame, except in a copy that is hidden or inert (the catalogue's miniatures).
  const [frame, setFrame] = React.useState<HTMLDivElement | null>(null);
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (frame?.offsetParent && !frame.closest("[inert]")) setOpen(true);
  }, [frame]);
  const [goal, setGoal] = React.useState(350);
  const step = (by: number) => setGoal((value) => Math.min(900, Math.max(100, value + by)));
  return (
    <div
      ref={setFrame}
      className="relative h-112 w-full max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-background p-4"
    >
      <Drawer open={open} onOpenChange={setOpen} container={frame}>
        <Card>
          <CardHeader>
            <CardTitle className="tabular-nums">{goal} kcal a day</CardTitle>
            <CardDescription>Your activity goal, Monday to Sunday.</CardDescription>
            <CardAction>
              <DrawerTrigger asChild>
                <Button variant="outline" size="sm">
                  Adjust
                </Button>
              </DrawerTrigger>
            </CardAction>
          </CardHeader>
        </Card>
        <DrawerContent>
          <div className="mx-auto w-full max-w-sm">
            <DrawerHeader>
              <DrawerTitle>Move goal</DrawerTitle>
              <DrawerDescription>Drag the panel down to keep it as it is.</DrawerDescription>
            </DrawerHeader>
            <div className="flex items-center justify-between px-5 py-6">
              <Button variant="outline" size="icon" aria-label="Less" disabled={goal <= 100} onClick={() => step(-50)}>
                <Minus />
              </Button>
              <output className="text-center">
                <span className="block text-5xl leading-none font-semibold tracking-tight tabular-nums">{goal}</span>
                <span className="mt-2 block text-sm text-muted-foreground">kcal a day</span>
              </output>
              <Button variant="outline" size="icon" aria-label="More" disabled={goal >= 900} onClick={() => step(50)}>
                <Plus />
              </Button>
            </div>
            <DrawerFooter>
              <DrawerClose asChild>
                <Button>Save goal</Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

const filters = ["In stock", "On sale", "Free shipping", "Refurbished"];

export const variants = {
  "From the right": () => (
    <Drawer direction="right">
      <DrawerTrigger asChild>
        <Button variant="outline">Filters</Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Drag the panel away to close it.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <div className="grid gap-4 py-2">
            {filters.map((filter, index) => (
              <div key={filter} className="flex items-center justify-between">
                <Label htmlFor={`drawer-filter-${index}`}>{filter}</Label>
                <Switch id={`drawer-filter-${index}`} defaultChecked={index === 0} />
              </div>
            ))}
          </div>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button>Show 24 results</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
};

export const props = [
  { name: "direction", type: '"top" | "bottom" | "left" | "right"', default: '"bottom"' },
  {
    name: "container",
    type: "HTMLElement | null",
    default: "the window",
    description: "Keeps it inside this `relative` element; the page around stays usable.",
  },
  { name: "dismissible", type: "boolean", default: "true", description: "`false`: only a Close part closes it." },
  { name: "DrawerBody", type: "part", description: "The middle that scrolls; header and footer stay put." },
];
