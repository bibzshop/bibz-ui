import * as React from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/base/ui/dialog";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";

const people = [
  { name: "Ada Lovelace", role: "Owner", initials: "AL" },
  { name: "Grace Hopper", role: "Editor", initials: "GH" },
  { name: "Alan Turing", role: "Viewer", initials: "AT" },
];

export default function DialogDemo() {
  // Shown open, inside a frame, except in a copy that is hidden or inert (the catalogue's miniatures).
  const [frame, setFrame] = React.useState<HTMLDivElement | null>(null);
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (frame?.offsetParent && !frame.closest("[inert]")) setOpen(true);
  }, [frame]);
  return (
    <div
      ref={setFrame}
      className="relative h-104 w-full max-sm:h-118 max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-background p-4"
    >
      <Dialog open={open} onOpenChange={setOpen} container={frame}>
        <Card>
          <CardHeader>
            <CardTitle>Members</CardTitle>
            <CardDescription>3 of 10 seats used.</CardDescription>
            <CardAction>
              <DialogTrigger asChild>
                <Button size="sm">Invite</Button>
              </DialogTrigger>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line-subtle">
              {people.map((person) => (
                <li key={person.name} className="flex items-center gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                  <Avatar size="md">
                    <AvatarFallback className="text-xs">{person.initials}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{person.name}</span>
                  <span className="ml-auto text-muted-foreground">{person.role}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <DialogContent
          className="sm:max-w-md"
          onOpenAutoFocus={(event) => document.activeElement === document.body && event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Invite a teammate</DialogTitle>
            <DialogDescription>They get an email with a link to join “Atlas”.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="dialog-name">Name</Label>
              <Input id="dialog-name" placeholder="Katherine Johnson" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dialog-email">Email</Label>
              <Input id="dialog-email" type="email" placeholder="katherine@example.com" />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button>Send invite</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const terms = [
  ["Your data", "Files stay yours. We store them in the region you picked and never use them to train a model."],
  ["Billing", "Seats are billed on the first of the month. A seat added midway is charged for the days that remain."],
  ["Availability", "We aim for 99.9% a month. Below that, the next invoice is reduced by the time you lost."],
  ["Support", "Weekdays, 9 to 18 CET, by email. Incidents that stop your work are answered around the clock."],
  ["Leaving", "Export everything at any time. A closed workspace is deleted after thirty days, backups included."],
  ["Changes", "We announce a change to these terms thirty days ahead, by email and in the changelog."],
];

export const variants = {
  "Long content": () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Read the terms</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Terms of service</DialogTitle>
          <DialogDescription>The title and the buttons stay put while the text scrolls.</DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-72">
          <div className="grid gap-4 py-3 text-sm">
            {terms.map(([title, text]) => (
              <section key={title} className="grid gap-1">
                <h3 className="font-medium">{title}</h3>
                <p className="text-pretty text-muted-foreground">{text}</p>
              </section>
            ))}
          </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Decline</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>Accept</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const props = [
  { name: "open", type: "boolean", description: "Controlled state, with `onOpenChange`." },
  { name: "defaultOpen", type: "boolean", default: "false" },
  {
    name: "container",
    type: "HTMLElement | null",
    default: "the window",
    description: "Keeps it inside this `relative` element; the page around stays usable.",
  },
  { name: "showCloseButton", type: "boolean", default: "true", description: "On DialogContent: the corner × button." },
  { name: "overlayClassName", type: "string", description: "On DialogContent: restyles the scrim." },
  {
    name: "DialogBody",
    type: "part",
    description: "The middle that scrolls when the dialog is taller than the window; header and footer stay put.",
  },
];
