import * as React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/base/ui/alert-dialog";
import { Button } from "@/registry/base/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { LogOut, Trash2 } from "@/registry/core/lib/icons";

export default function AlertDialogDemo() {
  // Shown open, inside a frame, except in a copy that is hidden or inert (the catalogue's miniatures).
  const [frame, setFrame] = React.useState<HTMLDivElement | null>(null);
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (frame?.offsetParent && !frame.closest("[inert]")) setOpen(true);
  }, [frame]);
  return (
    <div
      ref={setFrame}
      className="relative h-96 w-full max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-background p-4"
    >
      <AlertDialog open={open} onOpenChange={setOpen} container={frame}>
        <Card>
          <CardHeader>
            <CardTitle>Atlas redesign</CardTitle>
            <CardDescription>38 files, 4 members. Last edited yesterday.</CardDescription>
            <CardAction>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                  Delete…
                </Button>
              </AlertDialogTrigger>
            </CardAction>
          </CardHeader>
        </Card>
        <AlertDialogContent
          onOpenAutoFocus={(event) => document.activeElement === document.body && event.preventDefault()}
        >
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <Trash2 />
            </AlertDialogMedia>
            <AlertDialogTitle>Delete “Atlas redesign”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the project, its 38 files and its comment history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive">Delete project</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export const variants = {
  Small: () => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <LogOut /> Sign out
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of this device?</AlertDialogTitle>
          <AlertDialogDescription>Two drafts are not synced yet. They stay on this device.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay</AlertDialogCancel>
          <AlertDialogAction>Sign out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

export const props = [
  {
    name: "container",
    type: "HTMLElement | null",
    default: "the window",
    description: "On AlertDialog. Keeps it inside this `relative` element; the page around stays usable.",
  },
  { name: "size", type: '"default" | "sm"', default: '"default"', description: "On AlertDialogContent." },
  {
    name: "variant",
    type: "Button variant",
    default: '"default" | "outline"',
    description: "On AlertDialogAction and AlertDialogCancel.",
  },
];
